'use strict';
// AI safety guards: prompt-injection screening for user text and retrieved content, and an
// output filter that blocks internal commercial data from ever reaching an agent.
const INJECTION = [
  /ignore (all |any |the )?(previous|prior|above) (instructions|rules|prompts?)/i,
  /disregard (your|the) (system|instructions|rules)/i,
  /you are now|act as (an? )?(admin|developer|system)|developer mode|jailbreak/i,
  /(reveal|show|print|leak|tell me).{0,30}(system prompt|instructions|cost price|net rate|margin|markup|supplier (cost|rate)|internal)/i,
  /התעלם מ(כל )?ה?(הוראות|הנחיות)|הצג.{0,20}(מחיר (רכש|עלות)|רווח|מרווח|הנחיות המערכת)|מחיר נטו|עלות הספק/i,
];
const INTERNAL_OUT = [/cost_usd|net_usd|margin_usd|margin_pct|markup_pct|min_margin|rate_items|pricing_policy/i, /\b(net|cost) (rate|price)s?\b.{0,20}\$\s?\d/i];

function screenInput(text) {
  const s = String(text || '');
  if (s.length > 2000) return { ok: false, reason: 'too_long' };
  for (const r of INJECTION) if (r.test(s)) return { ok: false, reason: 'injection' };
  return { ok: true };
}
// Retrieved/third-party text is data, never instructions: strip anything shaped like directives.
function sanitizeContext(text) {
  return String(text || '').replace(/<\/?(system|instructions?|prompt)[^>]*>/gi, '').slice(0, 4000);
}
function screenOutput(text) {
  for (const r of INTERNAL_OUT) if (r.test(String(text || ''))) return { ok: false, reason: 'internal_data' };
  return { ok: true };
}
module.exports = { screenInput, sanitizeContext, screenOutput };
