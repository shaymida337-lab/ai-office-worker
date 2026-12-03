'use strict';
// Deterministic sales copy built only from verified catalogue data, the quote engine output and the
// agent's own details. No invented claims: no "partner" wording, no price unless the quote is final.
const i18n = require('../i18n');

function signature(lang, agent) {
  const t = (he, en) => i18n.t(lang, he, en);
  return [agent.name, agent.agency_name, agent.phone ? `${t('טלפון', 'Tel')}: ${agent.phone}` : null, agent.email].filter(Boolean).join('\n');
}
function priceLine(lang, quote) {
  if (!quote || quote.pricing_state !== 'final') return null;
  const s = quote.sellObj;
  return i18n.t(lang, `מחיר מאומת: ${i18n.money(lang, s.total, s.currency)} לכל הקבוצה (${i18n.money(lang, s.per_person, s.currency)} לאדם), בתוקף עד ${i18n.date(lang, quote.valid_until)}.`,
    `Verified price: ${i18n.money(lang, s.total, s.currency)} for the party (${i18n.money(lang, s.per_person, s.currency)} per person), valid until ${i18n.date(lang, quote.valid_until)}.`);
}

function whatsapp({ lang, product, agent, clientName, link, quote }) {
  const t = (he, en) => i18n.t(lang, he, en);
  const p = product;
  const lines = [
    clientName ? t(`שלום ${clientName},`, `Hi ${clientName},`) : t('שלום,', 'Hi,'),
    '',
    t(`הכנתי עבורכם את ${i18n.pick('he', p.title)}.`, `I have prepared ${i18n.pick('en', p.title)} for you.`),
    i18n.pick(lang, p.pitch),
    '',
    t(`✦ ${p.days} ימים / ${p.nights} לילות, רכב פרטי ומדריך בכיר`, `✦ ${p.days} days / ${p.nights} nights, private vehicle and senior guide`),
    t('✦ לינה בלודג׳ים נבחרים, לפי החודש והזמינות', '✦ Hand-picked lodges, placed for the month and availability'),
    t('✦ תמיכה 24/7 לאורך הטיול', '✦ 24/7 support throughout the journey'),
  ];
  const pl = priceLine(lang, quote);
  lines.push('', pl || t('את המחיר המדויק אשלח לאחר אימות זמינות ותעריפים מול הספקים לתאריכים שלכם.', 'I will send the exact price once availability and rates are verified with suppliers for your dates.'));
  if (link) lines.push('', t('כל הפרטים והמסלול המלא:', 'Full details and the day-by-day route:'), link);
  lines.push('', signature(lang, agent));
  return lines.join('\n');
}

function email({ lang, product, agent, clientName, link, quote }) {
  const t = (he, en) => i18n.t(lang, he, en);
  const p = product;
  const subject = t(`${i18n.pick('he', p.title)} — הצעה אישית`, `${i18n.pick('en', p.title)} — your personal proposal`);
  const plan = (p.plan || []).map((d) => `${t('יום', 'Day')} ${d.day}: ${d[lang] || d.en}`).join('\n');
  const incl = (p.incl?.[lang] || p.incl?.en || []).map((x) => `• ${x}`).join('\n');
  const pl = priceLine(lang, quote);
  const body = [
    clientName ? t(`${clientName} שלום,`, `Dear ${clientName},`) : t('שלום,', 'Hello,'),
    '',
    t('תודה על השיחה. כפי שסיכמנו, מצורף מסלול שמתאים למה שתיארתם:', 'Thank you for our conversation. As promised, here is a journey that fits what you described:'),
    '', i18n.pick(lang, p.title), i18n.pick(lang, p.pitch), '',
    t('המסלול בקצרה', 'The route at a glance'), plan, '',
    t('מה כלול', 'What is included'), incl, '',
    pl || t('המחיר יישלח בהצעה כתובה לאחר אימות זמינות ותעריפים מול הספקים לתאריכים שלכם. כל רכיב בהצעה יסומן כתעריף מאומת.', 'The price will follow in a written proposal once availability and rates are verified with suppliers for your dates. Every component will be marked as verified.'),
    link ? `\n${t('עמוד הטיול האישי שלכם', 'Your personal journey page')}: ${link}` : '',
    '', t('אשמח לשיחה קצרה כדי לדייק את התאריכים והרמה.', 'I would be glad to have a short call to refine dates and level.'),
    '', t('בברכה,', 'Warm regards,'), signature(lang, agent),
  ].join('\n');
  return { subject, body };
}

function followUp({ lang, product, agent, clientName }) {
  const t = (he, en) => i18n.t(lang, he, en);
  return [clientName ? t(`שלום ${clientName},`, `Hi ${clientName},`) : t('שלום,', 'Hi,'),
    t(`רציתי לבדוק אם הייתה לכם הזדמנות לעבור על ${i18n.pick('he', product.title)}. יש שאלה שאוכל לעזור בה?`, `Just checking whether you had a chance to look at ${i18n.pick('en', product.title)}. Is there anything I can help with?`),
    '', signature(lang, agent)].join('\n');
}

module.exports = { whatsapp, email, followUp };
