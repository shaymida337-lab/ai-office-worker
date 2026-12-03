/*
 * NYIKARA pricing engine v3 (phase 3).
 * v1 (engine.js) keeps serving the site's flagship 12D budget calculator.
 * v3 prices any catalog itinerary (segments), 1–8+ travellers, 3 procurement models,
 * and adds a commercial layer: margin, net profit after CAC/ops/VAT/reserves, break-even and minimum price.
 * Runs in Node and the browser (UMD). No dependencies.
 *
 * costV3(rates, { segments:[{area,nights,zone?}], tier, month, travellers:[{age}], model, options })
 * economics(cost, { marginPct, channel, cacIls, installments }) → ILS sell / profit
 *
 * EVERY number is only as good as its input `status`. No output may be published as a
 * NYIKARA price until net_verified supplier quotes replace the rack/estimate inputs.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.SafariPricingV3 = factory(root.SafariPricing);
})(typeof self !== 'undefined' ? self : this, function (V1) {
  'use strict';
  const { lodgeRate, seasonFor, occupancyFactors } = V1;
  const round = (n) => Math.round(n * 100) / 100;

  // Assumptions not in rates-2027.json. Same values as 17-Procurement/analysis.js (phase 2) so the two agree.
  const ASSUME = {
    net_discount_vs_rack: { value: 0.2, status: 'estimate', note: 'Contract (STO/NET) discount vs rack. Replace per lodge with signed NET.' },
    dmc_markup_on_net: { value: 0.15, status: 'estimate', note: 'DMC margin on lodge NET + its own ground.' },
    dmc_vehicle_day: { value: 300, status: 'estimate', note: 'DMC own-fleet cost per vehicle-day before its markup.' },
    dmc_markup_domestic_flights: { value: 0.05, status: 'estimate', note: 'DMC handling on scheduled light aircraft tickets.' },
    wire_fee_per_supplier_usd: { value: 35, status: 'public_third_party', note: 'Order of magnitude of a USD SWIFT transfer; confirm with the bank.' },
    cancellation_reserve_pct_sell: { value: 0.015, status: 'estimate' },
    wire_fees_pct_cost: { value: 0.006, status: 'public_third_party' },
    fx_buffer_consumed: { value: 0.33, status: 'estimate' },
    contingency_consumed: { value: 0.5, status: 'estimate' },
    cac_direct_ils: { value: 2500, status: 'estimate', note: 'Overwritten by the CAC model (08-Marketing/ads) per budget level.' },
    ops_per_booking_ils: { value: 1200, status: 'estimate' },
    ops_extra_by_model_ils: { value: { rack: 1200, M1: 0, M2: 400, M3: 1200 }, status: 'estimate', note: 'Extra coordination work when we buy from more suppliers.' },
    agent_commission_pct_sell: { value: 0.08, status: 'estimate', note: 'Commission to an Israeli travel agent/partner on sell price (see 21-Partners). Direct = 0.' },
    agent_support_ils: { value: 600, status: 'estimate' },
    vat_on_margin_pct: { value: 0.18, status: 'to_confirm', note: 'Conservative: 18% of the margin (margin is VAT-inclusive: VAT = margin × 18/118). Confirm with an accountant.' },
    installments_extra_pct: { value: 0.015, status: 'estimate' },
  };

  const MODELS = {
    rack: { he: 'מחיר מדף (ייחוס)', en: 'Rack reference – buy everything retail' },
    M1: { he: 'DMC יחיד לכל הטיול', en: 'M1 · One DMC for safari + Zanzibar' },
    M2: { he: 'DMC לספארי + זנזיבר ישירות', en: 'M2 · Safari DMC + Zanzibar hotel direct' },
    M3: { he: 'מלונות ישירות + ספק קרקע נפרד', en: 'M3 · Lodges direct (NET contracts) + separate ground operator' },
  };

  const mealsLine = (basis) => (/\bB&B\b/i.test(basis) ? 'bb' : /\bHB\b|half board/i.test(basis) ? 'hb' : null);

  function costV3(rates, input) {
    const tier = rates.tiers[input.tier];
    if (!tier) throw new Error('Unknown tier ' + input.tier);
    const month = Number(input.month);
    const T = input.travellers;
    const model = input.model || 'rack';
    const opt = Object.assign({ balloon: false, bushDinner: false, landOnly: false, vehicleMax: rates.ground.max_guests_per_vehicle }, input.options || {});
    const A = ASSUME;
    const net = 1 - A.net_discount_vs_rack.value;
    const dmc = 1 + A.dmc_markup_on_net.value;
    const lines = [];
    const add = (group, label, amount, status, supplier) => lines.push({ group, label, amount: round(amount), status, supplier: supplier || 'other' });
    const monthZone = rates.migration_zone_by_month[String(month)];
    const vehicles = Math.ceil(T.length / opt.vehicleMax);
    const pax = (fn) => T.reduce((s, t) => s + fn(t), 0);
    const isChildPark = (a) => a >= 5 && a < 16;
    const isFreePark = (a) => a < 5;

    // Lodge price factor by procurement model. Lodges already priced as estimates stay as they are (no discount assumed on an estimate).
    const lodgeFactor = (lodge, area) => {
      if (model === 'rack') return { f: 1, via: 'retail' };
      if (lodge.status !== 'rack_published') return { f: model === 'M1' || (model === 'M2' && area !== 'zanzibar') ? dmc : 1, via: model };
      if (model === 'M1') return { f: net * dmc, via: 'DMC' };
      if (model === 'M2') return area === 'zanzibar' ? { f: net, via: 'direct' } : { f: net * dmc, via: 'DMC' };
      return { f: net, via: 'direct' }; // M3
    };

    // 1) Accommodation, per segment
    const used = [];
    const safariNights = { tarangire: 0, ngorongoro: 0, serengeti: 0 };
    let zanzibarNights = 0;
    let north = false;
    for (const seg of input.segments) {
      const v = tier.stays[seg.area];
      if (!v) throw new Error(`Tier ${input.tier} has no stay for ${seg.area}`);
      const zone = seg.area === 'serengeti' ? seg.zone || monthZone : null;
      let key = typeof v === 'string' ? v : v[zone] || v[monthZone];
      if (seg.area === 'serengeti' && zone === 'north') north = true;
      const planned = rates.lodges[key];
      if (planned.closed_months && planned.closed_months.includes(month)) {
        if (planned.closed_substitute) { add('Accommodation', `${planned.name} closed in month ${month} → priced with ${rates.lodges[planned.closed_substitute].name}`, 0, 'estimate'); key = planned.closed_substitute; }
        else add('Accommodation', `${planned.name} – CLOSED in month ${month}. Pick an alternative.`, 0, 'estimate');
      }
      const { lodge, season, pps } = lodgeRate(rates, key, month);
      let ppsTotal = 0;
      for (const f of occupancyFactors(lodge, T)) ppsTotal += f.flat != null ? f.flat : pps * f.f;
      const lf = lodgeFactor(lodge, seg.area);
      add('Accommodation', `${lodge.name} · ${seg.nights}N · ${season}${lf.f !== 1 ? ` · ${model} ×${lf.f.toFixed(3)}` : ''}`, ppsTotal * seg.nights * lf.f, lodge.status === 'rack_published' && model !== 'rack' ? 'estimate' : lodge.status, seg.area === 'zanzibar' && model !== 'M1' ? 'zanzibar_hotel' : model === 'M3' ? 'lodge:' + key : 'dmc');
      const meals = mealsLine(lodge.basis);
      if (meals) {
        const m = rates.meals_extra[meals + '_pppd'];
        add('Accommodation', `${lodge.name} – meals not in ${meals.toUpperCase()} basis`, m * seg.nights * pax((t) => (t.age < 12 ? 0.5 : 1)), rates.meals_extra.status || 'estimate', 'other');
      }
      if (lodge.extra_pppn) add('Park & conservation fees', `${lodge.name} – ${lodge.extra_note}`, pax((t) => (t.age < 15 && key === 'chem_chem_lodge' ? 180 : lodge.extra_pppn)) * seg.nights, lodge.status, 'dmc');
      used.push({ area: seg.area, zone, key, nights: seg.nights });
      if (seg.area in safariNights) safariNights[seg.area] += seg.nights;
      if (seg.area === 'zanzibar') zanzibarNights += seg.nights;
    }
    const safariN = safariNights.tarangire + safariNights.ngorongoro + safariNights.serengeti;
    const safariDays = safariN + 1;
    const hasZnz = zanzibarNights > 0;
    const lastSafari = [...used].reverse().find((u) => u.area in safariNights);
    const flyOut = lastSafari && lastSafari.area === 'serengeti';

    // 2) Park fees
    const pf = rates.park_fees;
    const serBand = seasonFor(rates, 'serengeti_np_entry', month);
    const concBand = seasonFor(rates, 'serengeti_np_concession', month);
    const ad = (fee, band) => (typeof fee.adult === 'object' ? fee.adult[band] : fee.adult);
    const ngUsed = used.find((u) => u.area === 'ngorongoro');
    const ncaaDays = ngUsed ? (rates.lodges[ngUsed.key].inside_ncaa ? safariNights.ngorongoro + 1 : 2) : safariNights.serengeti && !north ? 1 : 0; // no crater stop: transit only
    const tarDays = safariNights.tarangire ? Math.max(1, safariNights.tarangire) : 0;
    const fee = (days, f, band) => pax((t) => (isFreePark(t.age) ? 0 : days * (isChildPark(t.age) ? f.child : ad(f, band))));
    if (tarDays) add('Park & conservation fees', `Tarangire NP entry × ${tarDays}`, fee(tarDays, pf.tarangire_entry, serBand), pf.tarangire_entry.status, 'dmc');
    if (ncaaDays) add('Park & conservation fees', `Ngorongoro CA entry × ${ncaaDays}`, fee(ncaaDays, pf.ncaa_entry, null), pf.ncaa_entry.status, 'dmc');
    if (safariNights.serengeti) {
      add('Park & conservation fees', `Serengeti NP entry × ${safariNights.serengeti} (${serBand})`, fee(safariNights.serengeti, pf.serengeti_entry, serBand), pf.serengeti_entry.status, 'dmc');
      add('Park & conservation fees', `Serengeti concession × ${safariNights.serengeti} (${concBand})`, fee(safariNights.serengeti, pf.serengeti_concession, concBand), pf.serengeti_concession.status, 'dmc');
    }
    if (ngUsed && !rates.lodges[ngUsed.key].includes_crater_fee) add('Park & conservation fees', `Crater service fee × ${vehicles} vehicle(s)`, pf.crater_service_fee_per_vehicle.amount * vehicles, pf.crater_service_fee_per_vehicle.status, 'dmc');
    add('Park & conservation fees', `Vehicle entry × ${safariDays} days × ${vehicles}`, pf.vehicle_entry_per_day.amount * safariDays * vehicles, pf.vehicle_entry_per_day.status, 'dmc');

    // 3) Ground
    const g = rates.ground;
    const vday = model === 'M1' || model === 'M2' ? A.dmc_vehicle_day.value * dmc : g.private_vehicle_guide_per_day.amount;
    add('Private guide & vehicle', `Private Land Cruiser + senior guide × ${safariDays} days × ${vehicles} (max ${opt.vehicleMax}/vehicle)`, vday * safariDays * vehicles, 'estimate', model === 'M3' ? 'ground' : 'dmc');
    add('Transfers', `JRO → Arusha × ${vehicles}`, g.jro_arusha_transfer_per_vehicle.amount * vehicles, g.jro_arusha_transfer_per_vehicle.status, model === 'M3' ? 'ground' : 'dmc');
    if (hasZnz) {
      const zl = rates.lodges[used.find((u) => u.area === 'zanzibar').key];
      if (!zl.includes_transfers) add('Transfers', `Zanzibar airport ⇄ resort × 2 × ${vehicles}`, g.znz_transfers_per_vehicle_each_way.amount * 2 * vehicles, g.znz_transfers_per_vehicle_each_way.status, model === 'M1' ? 'dmc' : 'zanzibar_hotel');
      add('Park & conservation fees', 'Zanzibar infrastructure tax', g.zanzibar_infra_tax_pppn.amount * zanzibarNights * T.length, g.zanzibar_infra_tax_pppn.status, 'other');
    }

    // 4) Flights
    const f = rates.flights;
    const domMk = model === 'M1' || model === 'M2' ? 1 + A.dmc_markup_domestic_flights.value : 1;
    const air = (fare) => pax((t) => (t.age < 12 ? fare.child : fare.adult)) * domMk;
    if (!opt.landOnly) {
      const cabin = opt.cabin || tier.intl_cabin;
      const intl = f.intl_open_jaw_TLV_JRO_ZNZ_TLV[cabin];
      add('Flights', `International ${hasZnz ? 'open-jaw TLV→JRO / ZNZ→TLV' : 'TLV⇄JRO'} (${cabin})`, pax((t) => (t.age < 12 ? intl.adult * intl.child_factor : intl.adult)), intl.status, 'airline');
    }
    if (north) {
      add('Flights', 'Fly-in Manyara → Kogatende', air(f.manyara_to_kogatende), f.manyara_to_kogatende.status, 'airline');
      add('Private guide & vehicle', `Vehicle repositioning north × ${vehicles}`, g.north_reposition_per_vehicle.amount * vehicles, g.north_reposition_per_vehicle.status, model === 'M3' ? 'ground' : 'dmc');
    }
    if (flyOut) {
      const leg = hasZnz ? f.serengeti_to_zanzibar : f.serengeti_to_arusha;
      add('Flights', `Light aircraft Serengeti → ${hasZnz ? 'Zanzibar' : 'Arusha/JRO'}`, air(leg), leg.status, 'airline');
    } else if (hasZnz) {
      add('Flights', 'Arusha → Zanzibar (scheduled)', air(f.serengeti_to_zanzibar) * 0.7, 'estimate', 'airline');
    }

    // 5) Experiences
    const ex = rates.experiences;
    if (opt.balloon && safariNights.serengeti) {
      const n = T.filter((t) => t.age >= ex.balloon_serengeti.min_age).length;
      add('Experiences', `Serengeti balloon × ${n}`, n * ex.balloon_serengeti.adult, ex.balloon_serengeti.status, 'dmc');
    }
    if (opt.bushDinner) add('Experiences', 'Private bush dinner', ex.private_bush_dinner.per_group, ex.private_bush_dinner.status, 'dmc');

    // 6) Entry & protection, service
    const ep = rates.entry_and_protection;
    add('Entry, visa & protection', 'Tanzania e-Visa', ep.tz_visa_pp.amount * T.length, ep.tz_visa_pp.status, 'other');
    add('Entry, visa & protection', 'Tanzania mandatory inbound insurance', ep.tz_mandatory_insurance_pp.amount * T.length, ep.tz_mandatory_insurance_pp.status, 'other');
    add('Entry, visa & protection', 'Air evacuation cover', ep.evac_cover_pp.amount * T.length, ep.evac_cover_pp.status, 'other');
    const sc = rates.service_costs;
    add('Service', 'Concierge travel kit', sc.concierge_kit_pp.amount * T.length, sc.concierge_kit_pp.status, 'other');
    add('Service', 'Hebrew 24/7 on-trip support', sc.hebrew_support_per_booking.amount, sc.hebrew_support_per_booking.status, 'other');

    const direct = lines.reduce((s, l) => s + l.amount, 0);
    const suppliers = new Set(lines.filter((l) => l.amount > 0 && !['other', 'airline'].includes(l.supplier)).map((l) => l.supplier));
    const wireUsd = suppliers.size * A.wire_fee_per_supplier_usd.value;
    const fxBuf = direct * sc.fx_buffer_pct;
    const cont = direct * sc.contingency_pct;
    const conf = {};
    for (const l of lines) conf[l.status] = (conf[l.status] || 0) + l.amount / direct;
    for (const k in conf) conf[k] = round(conf[k]);
    return {
      tier: input.tier, model, month, monthZone, vehicles, travellers: T.length, safariDays, stays: used,
      lines, suppliers: [...suppliers], confidence: conf,
      cost: { direct_usd: round(direct), fx_buffer_usd: round(fxBuf), contingency_usd: round(cont), wire_usd: wireUsd, cost_usd: round(direct + fxBuf + cont) },
      fx: rates._meta.fx.USD_ILS, card_pct: sc.card_processing_pct,
    };
  }

  /** Commercial layer in ILS. channel: 'direct' | 'agent'. */
  function economics(c, o) {
    const A = ASSUME;
    o = Object.assign({ marginPct: 0.2, channel: 'direct', cacIls: A.cac_direct_ils.value, installments: false }, o || {});
    const fx = c.fx;
    const C = c.cost.cost_usd * fx; // cost incl. FX buffer + contingency
    const p = c.card_pct + (o.installments ? A.installments_extra_pct.value : 0);
    const ag = o.channel === 'agent' ? A.agent_commission_pct_sell.value : 0;
    const opsFixed = A.ops_per_booking_ils.value + A.ops_extra_by_model_ils.value[c.model] + (o.channel === 'agent' ? A.agent_support_ils.value : 0);
    const cac = o.channel === 'agent' ? 0 : o.cacIls;
    const pnl = (sell) => {
      const processing = sell * p;
      const gross = sell - C - processing; // gross profit = our margin before sales & ops
      const vat = Math.max(0, gross) * (A.vat_on_margin_pct.value / (1 + A.vat_on_margin_pct.value));
      const buffersBack = c.cost.fx_buffer_usd * fx * (1 - A.fx_buffer_consumed.value) + c.cost.contingency_usd * fx * (1 - A.contingency_consumed.value);
      const wire = c.cost.wire_usd * fx + C * A.wire_fees_pct_cost.value;
      const reserve = sell * A.cancellation_reserve_pct_sell.value;
      const commission = sell * ag;
      const net = gross - vat - commission - cac - opsFixed - wire - reserve + buffersBack;
      return { sell, processing, gross, vat, commission, cac, ops: opsFixed, wire, reserve, buffersBack, net };
    };
    // Either a target margin (% of sell) or a fixed market sell price (to compare procurement models at the same price).
    const sell = o.sellIls != null ? o.sellIls : C / (1 - o.marginPct - p);
    const solve = (fn, target) => { let lo = C * 0.8, hi = C * 3; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (fn(mid) < target) lo = mid; else hi = mid; } return hi; };
    const couples = c.travellers / 2;
    const r = pnl(sell);
    const R = (n) => Math.round(n);
    return {
      margin_pct: o.sellIls != null ? Math.round((r.gross / r.sell) * 1000) / 1000 : o.marginPct, channel: o.channel,
      sell_ils: R(r.sell), sell_ils_pp: R(r.sell / c.travellers), cost_ils: R(C),
      gross_ils: R(r.gross), gross_per_couple_ils: R(r.gross / couples),
      vat_ils: R(r.vat), commission_ils: R(r.commission), cac_ils: R(r.cac), ops_ils: R(r.ops), wire_ils: R(r.wire), reserve_ils: R(r.reserve), buffers_back_ils: R(r.buffersBack),
      net_profit_ils: R(r.net), net_pct_of_sell: Math.round((r.net / r.sell) * 1000) / 10,
      breakeven_sell_ils: R(solve((s) => pnl(s).net, 0)),
      min_price_9k_gross_per_couple_ils: R(solve((s) => pnl(s).gross, 9000 * couples)),
    };
  }

  return { costV3, economics, ASSUME, MODELS };
});
