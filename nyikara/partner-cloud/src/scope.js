'use strict';
// Tenant scoping. Every agency-owned query composes this WHERE fragment, built only from the
// authenticated session (never from request input):
//   admin         -> everything
//   agency_owner  -> rows of their own agency
//   agent         -> rows of their own agency that they own
function scope(ctx, { alias = '', ownerCol = 'user_id' } = {}) {
  const p = alias ? alias + '.' : '';
  const u = ctx.user;
  if (!u) return { sql: '1=0', args: [] };
  if (u.role === 'admin') return { sql: '1=1', args: [] };
  if (u.role === 'agency_owner') return { sql: `${p}agency_id = ?`, args: [u.agency_id] };
  return { sql: `${p}agency_id = ? AND ${p}${ownerCol} = ?`, args: [u.agency_id, u.id] };
}
module.exports = { scope };
