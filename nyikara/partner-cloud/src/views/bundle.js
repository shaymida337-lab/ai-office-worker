'use strict';
// Client-facing sales bundle: one renderer for the agent's preview, the secure shared link and the
// print/PDF version. Shows only verified catalogue content, rights-cleared media, and a price only
// when the quote is FINAL. Branding: co-branded (agency + NYIKARA) or white label (agency only,
// only when the admin approved white label for that agency's agreement).
const db = require('../db');
const i18n = require('../i18n');
const { h } = require('../security');
const ui = require('./ui');
const cat = require('../catalog');

const ITEMS = ['itinerary', 'quote', 'catalogue', 'hotels', 'gallery', 'video', 'faq', 'terms', 'enquiry'];
const ITEM_LABELS = {
  itinerary: ['מסלול יום אחר יום ומפה', 'Day-by-day itinerary and map'], quote: ['הצעת מחיר', 'Price quote'], catalogue: ['קטלוג PDF ממותג', 'Branded PDF catalogue'],
  hotels: ['מידע על המלונות', 'Hotel information'], gallery: ['גלריה (תוכן מורשה בלבד)', 'Gallery (licensed media only)'], video: ['סרטון', 'Video'],
  faq: ['שאלות נפוצות', 'FAQ'], terms: ['תנאים', 'Terms'], enquiry: ['טופס פנייה', 'Enquiry form'],
};

function licensedMedia(p, type) {
  return db.all(`SELECT * FROM media_assets WHERE status='approved' AND may_distribute=1 AND media_type=? AND (license_expires IS NULL OR license_expires >= date('now'))
    AND (product_code IS NULL OR product_code = ?) ORDER BY id DESC LIMIT 8`, type, p.code);
}

/**
 * @param ctx      request context (lang is overridden by payload.lang)
 * @param payload  {product_slug, items[], quote_ref, client_name, lang, currency, note}
 * @param opts     {mode: 'preview'|'share'|'print', agent: user row joined with agency, quote (enriched) or null, token}
 */
function render(ctx, payload, opts) {
  const lang = payload.lang === 'en' ? 'en' : 'he';
  const t = (he, en) => i18n.t(lang, he, en);
  const p = cat.product(payload.product_slug);
  if (!p) return '';
  const items = new Set((payload.items || []).filter((x) => ITEMS.includes(x)));
  const a = opts.agent;
  const white = a.branding_mode === 'white_label' && a.white_label_approved;
  const q = opts.quote && opts.quote.product?.slug === p.slug ? opts.quote : null;
  const stays = q?.paramsObj?.stays?.length ? q.paramsObj.stays : cat.displayStays(p, q?.paramsObj?.tier || 'signature');
  const tier = q?.paramsObj?.tier || (p.tiers.includes('signature') ? 'signature' : p.tiers[0]);
  const color = /^#[0-9a-f]{6}$/i.test(a.brand_color || '') ? a.brand_color : '#173726';

  let s = `<article class="doc" lang="${lang}" dir="${lang === 'he' ? 'rtl' : 'ltr'}" style="--brand:${color}">`;
  s += `<header class="dhead" style="border-color:${color}">
    <div class="row">${a.logo_data ? `<img src="${h(a.logo_data)}" alt="${h(a.agency_name)}">` : ''}<div><b>${h(a.agency_name)}</b><div class="xs muted">${h(a.name)}${a.phone ? ' · <bdi class="ltr">' + h(a.phone) + '</bdi>' : ''}</div></div></div>
    ${white ? '' : `<div class="xs muted" style="text-align:end">${h(t('בשיתוף', 'In collaboration with'))}<br><b style="font-family:var(--display);font-size:18px;letter-spacing:.12em;color:var(--green)">NYIKARA</b></div>`}
  </header>`;
  s += `<section class="dsec hero-doc"><img src="${ui.art(p.type === 'migration' ? 'migration' : p.segments.some((x) => x.area === 'zanzibar') ? 'zanzibar' : 'savanna')}" alt="" style="width:100%;border-radius:12px;max-height:260px;object-fit:cover">
    <p class="eyebrow">${h(t(`${p.days} ימים · ${p.nights} לילות · ספארי פרטי`, `${p.days} days · ${p.nights} nights · private safari`))}</p>
    <h1>${h(i18n.pick(lang, p.title))}</h1>${payload.client_name ? `<p class="muted">${h(t('הוכן עבור', 'Prepared for'))} ${h(payload.client_name)}</p>` : ''}
    <p class="lede">${h(i18n.pick(lang, p.pitch))}</p>${payload.note ? `<blockquote>${h(payload.note)}</blockquote>` : ''}</section>`;

  if (items.has('itinerary')) {
    s += `<section class="dsec"><h2>${h(t('המסלול', 'The route'))}</h2><div class="grid g2">
      <ol class="days">${(p.plan || []).map((d) => `<li><span class="d">${h(t('יום', 'Day'))} ${h(d.day)}</span><p>${h(d[lang] || d.en)}</p></li>`).join('')}</ol>
      <div>${ui.routeMap({ lang }, stays)}</div></div></section>`;
    s += `<section class="dsec"><h2>${h(t('מה כלול', 'What is included'))}</h2><ul class="ticks">${(p.incl?.[lang] || p.incl?.en || []).map((x) => `<li>${h(x)}</li>`).join('')}</ul></section>`;
  }
  if (items.has('quote')) {
    if (q && q.pricing_state === 'final') {
      const so = q.sellObj;
      s += `<section class="dsec price"><h2>${h(t('המחיר', 'Price'))}</h2>
        <p class="num" style="font-size:30px;font-family:var(--display);margin:0">${h(i18n.money(lang, so.total, so.currency))}</p>
        <p class="muted">${h(t(`לכל הקבוצה (${q.paramsObj.pax} נוסעים) · ${i18n.money(lang, so.per_person, so.currency)} לאדם · רמת ${cat.tierLabel(lang, tier)}`, `For the party (${q.paramsObj.pax} travellers) · ${i18n.money(lang, so.per_person, so.currency)} per person · ${cat.tierLabel(lang, tier)} level`))}</p>
        <p class="xs">${h(t(`יציאה ${i18n.date(lang, q.paramsObj.departure)} · ההצעה בתוקף עד ${i18n.date(lang, q.valid_until)} · אסמכתה ${q.ref}`, `Departure ${i18n.date(lang, q.paramsObj.departure)} · valid until ${i18n.date(lang, q.valid_until)} · ref ${q.ref}`))}</p>
        <p class="xs muted">${h(t('המחיר כפוף לזמינות בעת ההזמנה. אין זו הזמנה מחייבת.', 'Subject to availability at the time of booking. This is not a binding booking.'))}</p></section>`;
    } else {
      s += `<section class="dsec price"><h2>${h(t('המחיר', 'Price'))}</h2><p>${h(t('המחיר המדויק יישלח בהצעה כתובה לאחר אימות זמינות ותעריפים מול הספקים לתאריכים שלכם.', 'The exact price will follow in a written proposal once availability and rates are verified with suppliers for your dates.'))}</p></section>`;
    }
  }
  if (items.has('hotels')) {
    s += `<section class="dsec"><h2>${h(t(`המלונות — רמת ${cat.tierLabel(lang, tier)}`, `Where you stay — ${cat.tierLabel(lang, tier)} level`))}</h2><div class="grid g2">${cat.lodgesFor(p, tier).map((g) => `<div class="card flat"><p class="eyebrow">${h(cat.areaLabel(lang, g.area))} · ${g.nights} ${h(t('לילות', 'nights'))}</p>
      ${g.lodges.map((l) => `<h3 style="margin:.2em 0">${h(l.name)}</h3><p class="xs muted" style="margin:0 0 8px">${h([l.area, l.room, l.meal_basis].filter(Boolean).join(' · '))}</p>`).join(g.lodges.length > 1 ? `<p class="xs faint">${h(t('או, לפי עונת הנדידה:', 'or, depending on the migration season:'))}</p>` : '')}</div>`).join('')}</div>
      <p class="xs muted">${h(t('הלודג׳ים הם נכסים עצמאיים. המיקום הסופי נקבע לפי החודש והזמינות.', 'Lodges are independent properties. Final placement depends on the month and availability.'))}</p></section>`;
  }
  if (items.has('gallery')) {
    const imgs = licensedMedia(p, 'image');
    const scenes = ['savanna', 'migration', 'crater', 'tarangire', 'zanzibar', 'balloon'];
    s += `<section class="dsec"><h2>${h(t('גלריה', 'Gallery'))}</h2><div class="pgrid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr))">
      ${imgs.length ? imgs.map((m) => `<figure style="margin:0"><img src="${h(m.url)}" alt="${h(m.title)}" style="border-radius:10px"><figcaption class="xs muted">${h(m.title)} · © ${h(m.owner)}</figcaption></figure>`).join('')
        : scenes.map((x) => `<img src="${ui.art(x)}" alt="" style="border-radius:10px">`).join('')}</div>
      ${imgs.length ? '' : `<p class="xs muted">${h(t('איורים מקוריים של NYIKARA. צילומי ספקים יתווספו לאחר קבלת אישור זכויות.', 'Original NYIKARA illustrations. Supplier photography will be added once usage rights are granted.'))}</p>`}</section>`;
  }
  if (items.has('video')) {
    const vids = licensedMedia(p, 'video');
    if (vids.length) s += `<section class="dsec"><h2>${h(t('סרטון', 'Video'))}</h2>${vids.slice(0, 1).map((v) => `<video controls preload="none" src="${h(v.url)}" style="width:100%;border-radius:12px"></video><p class="xs muted">© ${h(v.owner)}</p>`).join('')}</section>`;
    else if (opts.mode === 'preview') s += ui.notice('warn', h(t('אין עדיין סרטון מורשה לחבילה זו — הסעיף לא יוצג ללקוח.', 'No licensed video for this journey yet — this section will not be shown to the client.')));
  }
  if (items.has('faq')) {
    const faq = db.all("SELECT * FROM knowledge WHERE status='approved' AND access IN ('public','agent') AND source_url IS NOT NULL AND category IN ('entry','health','safety','seasons','migration','practical','transport','families','lodges') ORDER BY category, id LIMIT 10");
    s += `<section class="dsec"><h2>${h(t('שאלות נפוצות', 'Frequently asked'))}</h2>${faq.map((k) => `<details><summary><b>${h(lang === 'he' ? k.q_he : k.q_en)}</b></summary><p>${h(lang === 'he' ? k.a_he : k.a_en)}</p><p class="xs muted">${h(t('מקור', 'Source'))}: ${h(k.source_label)} · ${h(t('נבדק', 'checked'))} ${h(k.verified_at)}</p></details>`).join('')}</section>`;
  }
  if (items.has('terms')) {
    s += `<section class="dsec"><h2>${h(t('תנאים', 'Terms'))}</h2><ul>
      <li>${h(t('זהו מסמך מידע ואינו הזמנה מחייבת. לא ייגבה תשלום לפני אישור זמינות וחתימה על תנאי הזמנה בכתב.', 'This is an information document, not a binding booking. No payment is taken before availability is confirmed and written booking terms are signed.'))}</li>
      <li>${h(t('תנאי התשלום והביטול יימסרו בכתב לפני כל תשלום.', 'Payment and cancellation terms are provided in writing before any payment.'))}</li>
      <li>${h(t('תצפיות בחיות בר ובנדידה אינן מובטחות — הטבע אינו לפי לוח זמנים.', 'Wildlife sightings and migration events are not guaranteed.'))}</li>
      <li>${h(t('כניסה, ויזה ובריאות: יש לבדוק מול המקורות הרשמיים לפני הנסיעה.', 'Entry, visa and health: check the official sources before travel.'))}</li></ul>
      <p class="xs"><a href="https://www.nyikara.com/${lang}/terms.html" rel="noopener">${h(t('תנאי השימוש באתר NYIKARA', 'NYIKARA website terms'))}</a></p></section>`;
  }
  if (items.has('enquiry') && opts.mode === 'share') {
    s += `<section class="dsec no-print" id="enquire"><h2>${h(t('מעוניינים? השאירו פרטים', 'Interested? Leave your details'))}</h2>
      <form method="post" action="/partners/s/${h(opts.token)}/enquiry" class="stack" style="max-width:520px">
        <div class="field"><label for="en-name">${h(t('שם מלא', 'Full name'))}</label><input id="en-name" name="name" required maxlength="120" autocomplete="name"></div>
        <div class="form-row"><div class="field"><label for="en-email">${h(t('אימייל', 'Email'))}</label><input id="en-email" type="email" name="email" maxlength="200" autocomplete="email"></div>
        <div class="field"><label for="en-phone">${h(t('טלפון', 'Phone'))}</label><input id="en-phone" type="tel" name="phone" maxlength="30" autocomplete="tel"></div></div>
        <div class="field"><label for="en-msg">${h(t('הודעה', 'Message'))}</label><textarea id="en-msg" name="message" maxlength="2000" rows="3"></textarea></div>
        <label class="check"><input type="checkbox" name="consent" value="1" required> <span>${h(t(`אני מסכים/ה ש־${a.agency_name} תיצור איתי קשר בנוגע לפנייה זו.`, `I agree that ${a.agency_name} may contact me about this enquiry.`))}</span></label>
        <input type="text" name="website" tabindex="-1" autocomplete="off" class="sr" aria-hidden="true">
        <button class="btn">${h(t('שליחה', 'Send'))}</button></form></section>`;
  }
  s += `<footer class="dsec xs muted"><p>${h(a.name)} · ${h(a.agency_name)}${a.email ? ` · ${h(a.email)}` : ''}${a.phone ? ` · <bdi class="ltr">${h(a.phone)}</bdi>` : ''}</p>
    <p>${h(t('הלודג׳ים המוזכרים הם נכסים עצמאיים ואינם שותפים עסקיים. מסמך זה אינו מהווה הזמנה.', 'Lodges named are independent properties, not business partners. This document is not a booking.'))}</p></footer>`;
  s += '</article>';
  return s;
}

module.exports = { render, ITEMS, ITEM_LABELS };
