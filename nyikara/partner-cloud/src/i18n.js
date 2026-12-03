'use strict';
// i18n: Hebrew (RTL) and English (LTR) are built in. Further languages are added by dropping
// locales/<code>.json — a map from the English UI string to its translation — and adding the code
// to LANGS. Untranslated strings fall back to English. Content (products, lessons, knowledge)
// stores per-language fields and falls back the same way.
const fs = require('node:fs');
const path = require('node:path');

const LANGS = {
  he: { name: 'עברית', dir: 'rtl', locale: 'he-IL' },
  en: { name: 'English', dir: 'ltr', locale: 'en-GB' },
};
const extra = {};
const locDir = path.join(__dirname, '..', 'locales');
if (fs.existsSync(locDir)) {
  for (const f of fs.readdirSync(locDir)) {
    const m = /^([a-z]{2})\.json$/.exec(f);
    if (!m || LANGS[m[1]]) continue;
    try {
      const d = JSON.parse(fs.readFileSync(path.join(locDir, f), 'utf8'));
      LANGS[m[1]] = { name: d._name || m[1], dir: d._dir || 'ltr', locale: d._locale || m[1] };
      extra[m[1]] = d;
    } catch { /* ignore malformed locale file */ }
  }
}

const CURRENCIES = ['USD', 'EUR', 'GBP', 'ILS'];
const TIMEZONE_DEFAULT = 'Asia/Jerusalem';

function t(lang, he, en) {
  if (lang === 'he') return he;
  if (lang === 'en' || !extra[lang]) return en;
  return extra[lang][en] || en;
}
// Pick from a {he,en,...} object with fallback.
function pick(lang, obj) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] ?? obj.en ?? obj.he ?? '';
}
function money(lang, amount, currency) {
  if (amount == null || Number.isNaN(amount)) return '—';
  return new Intl.NumberFormat(LANGS[lang]?.locale || 'en-GB', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
}
function date(lang, iso, opts = { dateStyle: 'medium' }, tz = TIMEZONE_DEFAULT) {
  if (!iso) return '—';
  const d = new Date(/T|Z/.test(iso) ? iso : iso.replace(' ', 'T') + (iso.length > 10 ? 'Z' : ''));
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(LANGS[lang]?.locale || 'en-GB', { ...opts, timeZone: tz }).format(d);
}
function monthName(lang, m) {
  return new Intl.DateTimeFormat(LANGS[lang]?.locale || 'en-GB', { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2027, m - 1, 15)));
}
const dir = (lang) => LANGS[lang]?.dir || 'ltr';
const resolveLang = (v) => (LANGS[v] ? v : null);

module.exports = { LANGS, CURRENCIES, t, pick, money, date, monthName, dir, resolveLang, TIMEZONE_DEFAULT };
