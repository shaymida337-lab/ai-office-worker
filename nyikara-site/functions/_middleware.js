// Cloudflare Pages middleware: reproduces the Netlify-only behaviours of public/_redirects.
// 1) Root language routing (cookie > country IL > English). 2) Reverse proxy of the booking engine (Railway) so the
// visitor stays on nyikara.com. 3) /search?kind=stay lands on the hotels page. Everything else is static.
const ENGINE = 'https://nyikara-booking-production.up.railway.app';
const PROXY = [/^\/api\//, /^\/stay$/, /^\/my$/, /^\/proposal$/, /^\/partner$/, /^\/design-system\.css$/];
export async function onRequest(ctx) {
  const { request, env, next } = ctx;
  const url = new URL(request.url);
  const p = url.pathname;
  if (PROXY.some((r) => r.test(p))) {
    const target = new URL(ENGINE + p + url.search);
    const h = new Headers(request.headers);
    h.delete('host'); h.set('x-forwarded-host', url.host);
    const init = { method: request.method, headers: h, redirect: 'manual' };
    if (!['GET', 'HEAD'].includes(request.method)) init.body = request.body;
    return fetch(target, init);
  }
  if (p === '/' && ['GET', 'HEAD'].includes(request.method)) {
    const cookie = request.headers.get('cookie') || '';
    const country = request.headers.get('cf-ipcountry') || '';
    const he = /(?:^|;\s*)nyikara_lang_he(?:=|;|$)/.test(cookie), en = /(?:^|;\s*)nyikara_lang_en(?:=|;|$)/.test(cookie);
    const lang = he ? 'he' : en ? 'en' : country === 'IL' ? 'he' : 'en';
    return new Response(null, { status: 302, headers: { location: `/${lang}/`, 'cache-control': 'private, no-store', vary: 'Cookie, CF-IPCountry' } });
  }
  if ((p === '/en/search' || p === '/he/search') && url.searchParams.get('kind') === 'stay') {
    const t = new URL(`/${p.slice(1, 3)}/hotels`, url); t.search = url.search;
    return env.ASSETS.fetch(new Request(t, request));
  }
  return next();
}
