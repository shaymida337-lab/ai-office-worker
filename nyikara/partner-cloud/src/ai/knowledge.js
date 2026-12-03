'use strict';
// Retrieval over the verified knowledge base (the "R" in RAG). Lexical scoring with a small
// bilingual synonym map — no external embedding service needed (free), swappable later for
// pgvector embeddings without changing callers. Only APPROVED items at the caller's access
// level are retrievable; INTERNAL items are never returned to agents.
const db = require('../db');

const STOP = new Set(('a an the of to in on for and or is are be do does what when where how which who can i we you it this that with about my our ' +
  'מה מתי איפה איך האם של על עם את זה זו יש אין אני אנחנו הם לי לנו כל גם או אם רק כמה').split(' '));
const SYN = {
  'מארה': 'mara', 'מעבר': 'crossing', 'מעברים': 'crossing', 'נדידה': 'migration', 'הנדידה': 'migration', 'המלטות': 'calving', 'עונה': 'season', 'עונות': 'season',
  'ויזה': 'visa', 'ביטוח': 'insurance', 'חיסון': 'vaccine', 'חיסונים': 'vaccine', 'מלריה': 'malaria', 'בטוח': 'safe', 'בטיחות': 'safety', 'טיסה': 'flight', 'טיסות': 'flight', 'ישירה': 'direct',
  'ילדים': 'children', 'משפחה': 'family', 'מחיר': 'price', 'מחירים': 'price', 'עולה': 'cost', 'עלות': 'cost', 'תשלום': 'payments', 'תשלומים': 'payments', 'מקדמה': 'deposit', 'ביטול': 'cancellation', 'החזר': 'refund',
  'עמלה': 'commission', 'עמלות': 'commission', 'לודג': 'lodges', 'לודג׳': 'lodges', 'לודג׳ים': 'lodges', 'שותף': 'partner', 'שותפים': 'partner', 'זנזיבר': 'zanzibar', 'סרנגטי': 'serengeti', 'נגורונגורו': 'ngorongoro',
  'טרנגירה': 'tarangire', 'כלול': 'included', 'כולל': 'included', 'רמות': 'levels', 'רמה': 'levels', 'מזוודה': 'luggage', 'מטען': 'luggage', 'לארוז': 'pack', 'כסף': 'money', 'הזמנה': 'booking', 'הזמנות': 'bookings',
  'פרטי': 'private', 'מאורגן': 'group', 'רכב': 'vehicle', 'חירום': 'emergency', 'קדחת': 'yellow', 'צהובה': 'fever', 'תמונות': 'photos', 'איורים': 'illustrations', 'הגנה': 'protection', 'נאמנות': 'trust',
  'signature': 'signature', 'דגל': 'flagship', 'יבשה': 'dry', 'גשמים': 'rains', 'ירח': 'honeymoon', 'דבש': 'honeymoon',
};
function norm(s) {
  return String(s || '').toLowerCase().replace(/[׳'"’]/g, '').replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).filter(Boolean).flatMap((w) => {
    let x = w;
    if (/^[֐-׿]/.test(x) && x.length > 4 && 'הובלמשכ'.includes(x[0])) x = [x, x.slice(1)];
    return [].concat(x);
  }).flatMap((w) => (SYN[w] ? [w, SYN[w]] : [w])).map((w) => w.replace(/(ing|es|s)$/, (m) => (w.length > 5 ? '' : m))).filter((w) => w.length > 1 && !STOP.has(w));
}

function search(query, { access = 'agent', limit = 4, includePending = true } = {}) {
  const allowed = access === 'internal' ? ['public', 'agent', 'internal'] : access === 'agent' ? ['public', 'agent'] : ['public'];
  const rows = db.all(`SELECT * FROM knowledge WHERE status IN ('approved'${includePending ? ",'pending'" : ''}) AND access IN (${allowed.map(() => '?').join(',')})`, ...allowed);
  const q = [...new Set(norm(query))];
  if (!q.length) return [];
  const df = new Map();
  const docs = rows.map((r) => {
    const qt = new Set(norm(`${r.q_en} ${r.q_he}`));
    const bt = new Set(norm(`${r.a_en || ''} ${r.a_he || ''} ${r.tags || ''} ${r.category}`));
    for (const w of new Set([...qt, ...bt])) df.set(w, (df.get(w) || 0) + 1);
    return { r, qt, bt };
  });
  const N = docs.length || 1;
  const today = new Date().toISOString().slice(0, 10);
  return docs.map(({ r, qt, bt }) => {
    let score = 0;
    for (const w of q) {
      const idf = Math.log(1 + N / (df.get(w) || N));
      if (qt.has(w)) score += 2 * idf; else if (bt.has(w)) score += idf;
    }
    return { item: r, score: score / Math.sqrt(q.length), stale: !!(r.valid_until && r.valid_until < today) };
  }).filter((x) => x.score > 0.35).sort((a, b) => b.score - a.score).slice(0, limit);
}

function cite(item) {
  return { id: item.id, label: item.source_label, url: item.source_url, verified_at: item.verified_at, valid_until: item.valid_until };
}

module.exports = { search, cite, norm };
