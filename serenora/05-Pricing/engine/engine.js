/*
 * Flagship pricing engine (12D/11N Tanzania safari + Zanzibar).
 * Runs in Node and in the browser (UMD). There are no dependencies.
 *
 * quote(rates, { tier, month, travellers:[{age}], options }) returns line items,
 * cost, sell price and margin. Every line item carries the `status` of its input
 * (rack_published / public_third_party / estimate / net_verified), so the output
 * shows how much of the price rests on verified data.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SafariPricing = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const round = (n) => Math.round(n * 100) / 100;

  function seasonFor(rates, mapName, month) {
    const map = rates.seasons_2027[mapName];
    for (const [season, months] of Object.entries(map)) {
      if (Array.isArray(months) && months.includes(month)) return season;
    }
    throw new Error(`No season for month ${month} in map ${mapName}`);
  }

  function lodgeRate(rates, lodgeKey, month) {
    const l = rates.lodges[lodgeKey];
    if (!l) throw new Error('Unknown lodge ' + lodgeKey);
    const season = seasonFor(rates, l.season_map, month);
    let pps = l.pps[season];
    if (pps == null) {
      // A lodge sheet may name its seasons differently. Fall back in a fixed order.
      pps = l.pps.mid ?? l.pps.high ?? Object.values(l.pps)[0];
    }
    // Rate sheets that expire mid-2027 get an estimated uplift from `uplift_from_month` on (else for the whole year).
    if (l.uplift_to_2027 && (!l.uplift_from_month || month >= l.uplift_from_month)) pps = pps * (1 + l.uplift_to_2027);
    return { lodge: l, season, pps };
  }

  /** Per-traveller multiplier on the per-person-sharing rate.
   *  Elewana policy comes from the 2027 PDF. Lodges without a published
   *  child policy use a conservative ESTIMATE. */
  function occupancyFactors(lodge, travellers) {
    const adults = travellers.filter((t) => t.age >= 18);
    const kids = travellers.filter((t) => t.age < 12);
    const teens = travellers.filter((t) => t.age >= 12 && t.age < 18);
    const factors = [];
    const elewana = lodge.child_policy === 'elewana';
    const singleAdult = adults.length % 2 === 1;
    adults.forEach((t, i) => factors.push({ t, f: singleAdult && i === adults.length - 1 ? 1.5 : 1, why: singleAdult && i === adults.length - 1 ? 'single room' : 'sharing' }));
    // Children under 12: Elewana lets up to 2 share free with 2 adults.
    let freeSlots = elewana ? Math.min(2, Math.floor(adults.length / 2) * 2) : 0;
    kids.forEach((t) => {
      if (lodge.child_flat) { factors.push({ t, f: null, flat: lodge.child_flat, why: 'published child rate' }); return; }
      if (freeSlots > 0) { factors.push({ t, f: 0, why: 'child <12 sharing (Elewana: free)' }); freeSlots--; }
      else factors.push({ t, f: elewana ? 0.75 : 0.5, why: elewana ? 'child in own room (75%)' : 'child (estimate 50%)' });
    });
    // Teenagers 12–17: Elewana charges 25% when 1 teen shares with 2 adults and 75% when teens have their own room.
    if (teens.length === 1 && adults.length >= 2) factors.push({ t: teens[0], f: elewana ? 0.25 : 0.5, why: elewana ? 'teen sharing with 2 adults (25%)' : 'teen (estimate 50%)' });
    else teens.forEach((t) => factors.push({ t, f: 0.75, why: 'teens in own room (75%)' }));
    return factors;
  }

  function parkAdult(fee, band) { return typeof fee.adult === 'object' ? fee.adult[band] : fee.adult; }

  function quote(rates, input) {
    const tier = rates.tiers[input.tier];
    if (!tier) throw new Error('Unknown tier ' + input.tier);
    const month = Number(input.month);
    const travellers = input.travellers;
    const opt = Object.assign({ balloon: true, bushDinner: input.tier === 'ultra' || !!tier.bush_dinner, netScenario: false }, input.options || {});
    const lines = [];
    const add = (group, label, amount, status, note) => lines.push({ group, label, amount: round(amount), status, note: note || '' });
    const zone = rates.migration_zone_by_month[String(month)];
    const vehicles = Math.ceil(travellers.length / rates.ground.max_guests_per_vehicle);
    const isChildPark = (a) => a >= 5 && a < 16;
    const isFreePark = (a) => a < 5;
    const netFactor = opt.netScenario ? 1 - rates.assumed_net_discount_vs_rack.value : 1;

    // 1) Accommodation
    const N = Object.assign({}, rates.nights, tier.nights || {});
    const stayKeys = Object.entries(tier.stays).map(([area, v]) => [area, typeof v === 'string' ? v : v[zone]]);
    const used = {};
    for (let [area, key] of stayKeys) {
      const nights = N[area];
      if (!nights) continue;
      const planned = rates.lodges[key];
      if (planned && planned.closed_months && planned.closed_months.includes(month)) {
        if (planned.closed_substitute) {
          add('Accommodation', `${planned.name} is closed in this month → priced with ${rates.lodges[planned.closed_substitute].name}`, 0, 'estimate', 'substituted');
          key = planned.closed_substitute;
        } else add('Accommodation', `${planned.name} – CLOSED in this month. Pick an alternative.`, 0, 'estimate', 'closed');
      }
      used[area] = key;
      const { lodge, season, pps } = lodgeRate(rates, key, month);
      let total = 0;
      for (const f of occupancyFactors(lodge, travellers)) total += f.flat != null ? f.flat : pps * f.f;
      total *= nights * (lodge.status === 'rack_published' ? netFactor : 1);
      add('Accommodation', `${lodge.name} · ${nights}N · ${season}${opt.netScenario && lodge.status === 'rack_published' ? ' · NET scenario' : ''}`, total, lodge.status);
      if (lodge.extra_pppn) {
        const extra = travellers.reduce((s, t) => s + (t.age < 15 && key === 'chem_chem_lodge' ? 180 : lodge.extra_pppn), 0) * nights;
        add('Park & conservation fees', `${lodge.name} – ${lodge.extra_note}`, extra, lodge.status);
      }
    }

    // 2) Park fees (per person per 24h)
    const pf = rates.park_fees;
    const serBand = seasonFor(rates, 'serengeti_np_entry', month);
    const concBand = seasonFor(rates, 'serengeti_np_concession', month);
    const tarBand = serBand; // Tarangire uses the same high/low windows as Serengeti entry
    let tar = 0, ncaa = 0, ser = 0, conc = 0;
    const ngLodge = rates.lodges[used.ngorongoro || tier.stays.ngorongoro];
    const ncaaDays = ngLodge && ngLodge.inside_ncaa ? (N.ngorongoro || 0) + 1 : 2;
    for (const t of travellers) {
      if (isFreePark(t.age)) continue;
      const child = isChildPark(t.age);
      tar += Math.max(1, N.tarangire || 0) * (child ? pf.tarangire_entry.child : parkAdult(pf.tarangire_entry, tarBand));
      ncaa += ncaaDays * (child ? pf.ncaa_entry.child : pf.ncaa_entry.adult); // crater day plus transit day; a camp inside the NCA pays per 24h
      ser += N.serengeti * (child ? pf.serengeti_entry.child : parkAdult(pf.serengeti_entry, serBand));
      conc += N.serengeti * (child ? pf.serengeti_concession.child : parkAdult(pf.serengeti_concession, concBand));
    }
    add('Park & conservation fees', `Tarangire NP entry × ${Math.max(1, N.tarangire || 0)} day(s)`, tar, pf.tarangire_entry.status);
    add('Park & conservation fees', `Ngorongoro CA entry × ${ncaaDays} (${ncaaDays > 2 ? 'camp inside the NCA' : 'crater day + transit'})`, ncaa, pf.ncaa_entry.status);
    add('Park & conservation fees', `Serengeti NP entry × ${N.serengeti} (${serBand})`, ser, pf.serengeti_entry.status);
    add('Park & conservation fees', `Serengeti concession × ${N.serengeti} nights (${concBand})`, conc, pf.serengeti_concession.status);
    const craterIncluded = rates.lodges[used.ngorongoro || tier.stays.ngorongoro].includes_crater_fee;
    if (!craterIncluded) add('Park & conservation fees', `Ngorongoro crater service fee × ${vehicles} vehicle(s)`, pf.crater_service_fee_per_vehicle.amount * vehicles, pf.crater_service_fee_per_vehicle.status);
    add('Park & conservation fees', `Vehicle entry × ${rates.ground.safari_days} days × ${vehicles}`, pf.vehicle_entry_per_day.amount * rates.ground.safari_days * vehicles, pf.vehicle_entry_per_day.status);

    // 3) Ground
    const g = rates.ground;
    add('Private guide & vehicle', `Private Land Cruiser + senior guide × ${g.safari_days} days × ${vehicles}`, g.private_vehicle_guide_per_day.amount * g.safari_days * vehicles, g.private_vehicle_guide_per_day.status);
    add('Transfers', `JRO → Arusha private transfer × ${vehicles}`, g.jro_arusha_transfer_per_vehicle.amount * vehicles, g.jro_arusha_transfer_per_vehicle.status);
    const zanzibarLodge = rates.lodges[used.zanzibar || tier.stays.zanzibar];
    if (!zanzibarLodge.includes_transfers) add('Transfers', `Zanzibar airport ⇄ resort × 2 × ${vehicles}`, g.znz_transfers_per_vehicle_each_way.amount * 2 * vehicles, g.znz_transfers_per_vehicle_each_way.status);
    add('Park & conservation fees', 'Zanzibar infrastructure tax', g.zanzibar_infra_tax_pppn.amount * N.zanzibar * travellers.length, g.zanzibar_infra_tax_pppn.status);

    // 4) Flights
    const f = rates.flights;
    const cabin = opt.cabin || tier.intl_cabin;
    const intl = f.intl_open_jaw_TLV_JRO_ZNZ_TLV[cabin];
    const intlTotal = travellers.reduce((s, t) => s + (t.age < 12 ? intl.adult * intl.child_factor : intl.adult), 0);
    // landOnly: the land package a travel agent abroad buys (no flights from Israel).
    if (!opt.landOnly) add('Flights', `International open-jaw TLV→JRO / ZNZ→TLV (${cabin}) incl. baggage`, intlTotal, intl.status, intl.note);
    add('Flights', 'Scheduled light aircraft Serengeti → Zanzibar', travellers.reduce((s, t) => s + (t.age < 12 ? f.serengeti_to_zanzibar.child : f.serengeti_to_zanzibar.adult), 0), f.serengeti_to_zanzibar.status);
    if (zone === 'north') {
      add('Flights', 'Fly-in Manyara → Kogatende (northern Serengeti, river crossings)', travellers.reduce((s, t) => s + (t.age < 12 ? f.manyara_to_kogatende.child : f.manyara_to_kogatende.adult), 0), f.manyara_to_kogatende.status);
      add('Private guide & vehicle', `Vehicle repositioning to the north × ${vehicles}`, g.north_reposition_per_vehicle.amount * vehicles, g.north_reposition_per_vehicle.status);
    }

    // 5) Experiences
    const ex = rates.experiences;
    if (opt.balloon) {
      const eligible = travellers.filter((t) => t.age >= ex.balloon_serengeti.min_age);
      add('Experiences', `Serengeti balloon safari with champagne breakfast × ${eligible.length}`, eligible.length * ex.balloon_serengeti.adult, ex.balloon_serengeti.status);
    }
    if (opt.bushDinner) add('Experiences', 'Private bush dinner (group)', ex.private_bush_dinner.per_group, ex.private_bush_dinner.status);

    // 6) Entry and protection
    const ep = rates.entry_and_protection;
    add('Entry, visa & protection', 'Tanzania visa (we arrange the e-Visa)', ep.tz_visa_pp.amount * travellers.length, ep.tz_visa_pp.status);
    add('Entry, visa & protection', 'Tanzania mandatory inbound insurance (from 1 Oct 2026)', ep.tz_mandatory_insurance_pp.amount * travellers.length, ep.tz_mandatory_insurance_pp.status);
    add('Entry, visa & protection', 'Air evacuation membership', ep.evac_cover_pp.amount * travellers.length, ep.evac_cover_pp.status);

    // 7) Service
    const sc = rates.service_costs;
    add('Service', 'Concierge travel kit', sc.concierge_kit_pp.amount * travellers.length, sc.concierge_kit_pp.status);
    add('Service', 'Hebrew 24/7 on-trip support', sc.hebrew_support_per_booking.amount, sc.hebrew_support_per_booking.status);

    const direct = lines.reduce((s, l) => s + l.amount, 0);
    const buffers = {
      fx: direct * sc.fx_buffer_pct,
      contingency: direct * sc.contingency_pct,
    };
    const costBeforeProcessing = direct + buffers.fx + buffers.contingency;

    // Margin: target % of the sell price, clamped to the ILS band per booking.
    const fx = rates._meta.fx.USD_ILS;
    const mp = rates.margin_policy[input.tier] || rates.margin_policy[tier.margin_policy || 'luxury'];
    let marginUSD = costBeforeProcessing / (1 - mp.target_pct) - costBeforeProcessing;
    const marginILSraw = marginUSD * fx;
    const marginILS = Math.min(Math.max(marginILSraw, mp.min_ils_per_booking), mp.max_ils_per_booking);
    marginUSD = marginILS / fx;
    // Card or processing fee is charged on the final sell price.
    const sellUSD = (costBeforeProcessing + marginUSD) / (1 - sc.card_processing_pct);
    const processing = sellUSD * sc.card_processing_pct;

    const statusWeight = {};
    for (const l of lines) statusWeight[l.status] = (statusWeight[l.status] || 0) + l.amount;
    for (const k of Object.keys(statusWeight)) statusWeight[k] = round(statusWeight[k] / direct);

    return {
      tier: input.tier, month, zone, vehicles, travellers: travellers.length, stays: used, nights: N,
      lines,
      totals: {
        direct_cost_usd: round(direct),
        fx_buffer_usd: round(buffers.fx),
        contingency_usd: round(buffers.contingency),
        processing_usd: round(processing),
        total_cost_usd: round(costBeforeProcessing + processing),
        margin_usd: round(marginUSD),
        sell_usd: round(sellUSD),
        sell_ils: Math.round(sellUSD * fx / 100) * 100,
        sell_ils_per_person: Math.round(sellUSD * fx / travellers.length / 10) * 10,
        margin_ils: Math.round(marginILS),
        margin_pct_of_sell: round(marginUSD / sellUSD),
      },
      confidence: statusWeight,
      fx,
    };
  }

  return { quote, lodgeRate, seasonFor, occupancyFactors };
});
