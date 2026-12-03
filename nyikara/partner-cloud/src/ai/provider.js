'use strict';
// Provider abstraction. Callers use complete({system, messages, tools}) and never touch a vendor SDK.
// Add a provider by implementing the same interface (see ANTHROPIC below). Spend guards are
// enforced before every call: monthly USD budget and per-user daily message cap.
const db = require('../db');

// USD per 1M tokens (input, output) — keep in sync with the vendor's price list.
const PRICES = { 'claude-opus-5-5': [4, 20], 'claude-sonnet-5-5': [2, 10], 'claude-haiku-5-5': [0.1, 0.5] };

function config() {
  const name = (process.env.AI_PROVIDER || 'none').toLowerCase();
  const key = process.env.ANTHROPIC_API_KEY;
  const budget = Number(process.env.AI_MONTHLY_BUDGET_USD || 0);
  const live = name === 'anthropic' && !!key && budget > 0;
  return { name, live, model: process.env.AI_MODEL || 'claude-opus-5-5', budget, perUserDaily: Number(process.env.AI_PER_USER_DAILY_MESSAGES || 60),
    reason: name !== 'anthropic' ? 'no_provider' : !key ? 'no_key' : budget <= 0 ? 'no_budget' : null };
}

function spendThisMonth() {
  return db.get("SELECT COALESCE(SUM(cost_usd),0) s FROM ai_usage WHERE at >= date('now','start of month')").s;
}
function guard(user) {
  const c = config();
  if (!c.live) return { ok: false, reason: c.reason };
  if (spendThisMonth() >= c.budget) return { ok: false, reason: 'budget_exhausted' };
  const n = db.get("SELECT COUNT(*) n FROM ai_usage WHERE user_id=? AND at >= date('now') AND blocked_reason IS NULL", user.id).n;
  if (n >= c.perUserDaily) return { ok: false, reason: 'user_daily_cap' };
  return { ok: true };
}
function record(user, feature, model, usage, blocked) {
  const p = PRICES[model] || [5, 25];
  const cost = usage ? (usage.input_tokens * p[0] + usage.output_tokens * p[1]) / 1e6 : 0;
  db.run('INSERT INTO ai_usage (user_id, agency_id, provider, model, feature, input_tokens, output_tokens, cost_usd, blocked_reason) VALUES (?,?,?,?,?,?,?,?,?)',
    user?.id ?? null, user?.agency_id ?? null, config().name, model, feature, usage?.input_tokens || 0, usage?.output_tokens || 0, cost, blocked || null);
}

let client;
const ANTHROPIC = {
  async complete({ system, messages, tools }) {
    if (!client) { const A = require('@anthropic-ai/sdk'); const C = A.default || A; client = new C({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 2, timeout: 60_000 }); }
    const c = config();
    const res = await client.beta.messages.create({
      model: c.model, max_tokens: 4000, system, messages, tools,
      output_config: { effort: 'low' }, // chat-style answers; raise per route if evals show headroom
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    });
    return res;
  },
};

module.exports = { config, guard, record, get: () => ANTHROPIC, PRICES };
