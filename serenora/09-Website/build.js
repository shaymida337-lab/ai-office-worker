#!/usr/bin/env node
// Static site build: node build.js [--preview]
// Writes dist/ with he/ (RTL) and en/ (LTR) pages, the assets, sitemap, robots, llms.txt and the estimator grid.
'use strict';
const fs = require('fs');
const path = require('path');
const { layout } = require('./src/templates');
const { scenes } = require('./src/art');
const S = require('./src/content/shared');
const rates = require('../05-Pricing/engine/rates-2027.json');
const E = require('../05-Pricing/engine/engine.js');

const PREVIEW = process.argv.includes('--preview') || process.env.PREVIEW === '1';
const OUT = path.join(__dirname, 'dist');
const cfg = { preview: PREVIEW };
const w = (p, s) => { fs.mkdirSync(path.dirname(path.join(OUT, p)), { recursive: true }); fs.writeFileSync(path.join(OUT, p), s); };

fs.rmSync(OUT, { recursive: true, force: true });

// 1) Pricing context for pages, from the shared engine. No lodge-level rates are shipped to the browser.
const people = (a, tn, k) => [...Array(a).fill({ age: 40 }), ...Array(tn).fill({ age: 14 }), ...Array(k).fill({ age: 8 })];
const q = (tier, m, trav, net) => E.quote(rates, { tier, month: m, travellers: trav, options: { netScenario: net } });
const couple = people(2, 0, 0);
const monthly = [];
for (let m = 1; m <= 12; m++) {
  const L = q('luxury', m, couple, false), U = q('ultra', m, couple, false);
  monthly.push({ m, zone: L.zone, luxury: L.totals.sell_ils, ultra: U.totals.sell_ils, luxuryNet: q('luxury', m, couple, true).totals.sell_ils, ultraNet: q('ultra', m, couple, true).totals.sell_ils });
}
const pubShare = (tier) => { const c = q(tier, 8, couple, false).confidence; return Math.round(100 * (c.rack_published || 0)); };
const ctx = {
  monthly, fx: rates._meta.fx.USD_ILS,
  from: { luxury: Math.min(...monthly.map((r) => r.luxuryNet)), ultra: Math.min(...monthly.map((r) => r.ultraNet)) },
  conf: { luxury: pubShare('luxury'), ultra: pubShare('ultra') },
};

// Estimator grid: tier × month × adults × teens × kids gives [low ILS, high ILS, published share %, vehicles, closed flag].
const grid = {};
for (const tier of ['luxury', 'ultra']) for (let m = 1; m <= 12; m++)
  for (let a = 1; a <= 8; a++) for (let tn = 0; tn <= 4; tn++) for (let k = 0; k <= 4; k++) {
    if (a + tn + k > 8) continue;
    const tr = people(a, tn, k);
    const hi = q(tier, m, tr, false), lo = q(tier, m, tr, true);
    const closed = hi.lines.some((l) => l.note === 'closed') ? 1 : 0;
    grid[`${tier[0]}${m}-${a}${tn}${k}`] = [Math.round(lo.totals.sell_ils / 1000), Math.round(hi.totals.sell_ils / 1000), Math.round(100 * (hi.confidence.rack_published || 0)), hi.vehicles, closed];
  }
const zones = Object.fromEntries(Object.entries(rates.migration_zone_by_month).map(([k, v]) => [k, v]));
const names = {}; for (const [tk, tv] of Object.entries(rates.tiers)) names[tk] = Object.fromEntries(Object.entries(tv.stays).map(([area, v]) => [area, typeof v === 'string' ? rates.lodges[v].name.split(' – ')[0] : Object.fromEntries(Object.entries(v).map(([z, key]) => [z, rates.lodges[key].name.split(' – ')[0]]))]));
w('assets/data/estimator-2027.json', JSON.stringify({ generated: new Date().toISOString().slice(0, 10), fx: ctx.fx, basis: 'rack_published 2027 and estimates; low = assumed contract-rate hypothesis', zones, lodges: names, cabins: { luxury: 'economy', ultra: 'business' }, grid }));

// 2) Assets
for (const [name, fn] of Object.entries(scenes)) w(`assets/scenes/${name}.svg`, fn().replace(/(\d+\.\d)\d+/g, '$1'));
w('assets/css/site.css', fs.readFileSync(path.join(__dirname, 'src/assets/css/site.css'), 'utf8'));
for (const f of fs.readdirSync(path.join(__dirname, 'src/assets/js'))) w(`assets/js/${f}`, fs.readFileSync(path.join(__dirname, 'src/assets/js', f), 'utf8'));
const { seal } = require('./src/templates');
w('assets/img/seal.svg', seal('#173726').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));

// 3) Pages
const pages = Object.assign({}, require('./src/content/pages-main').pages, require('./src/content/pages-more').pages);
const slugs = Object.keys(pages);
const report = [];
for (const lang of ['he', 'en']) {
  for (const slug of slugs) {
    const page = Object.assign({ slug }, pages[slug](lang, ctx));
    const html = layout(lang, page, page.body, cfg);
    w(`${lang}/${slug}.html`, html);
    report.push({ lang, slug, title: page.title, bytes: html.length });
  }
}

// 4) Language gate (root)
const gate = (frag) => `${frag ? '' : `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${S.brand.name}</title>${PREVIEW ? '<meta name="robots" content="noindex">' : ''}<link rel="canonical" href="${S.brand.baseUrl}/he/"><link rel="alternate" hreflang="he" href="${S.brand.baseUrl}/he/"><link rel="alternate" hreflang="en" href="${S.brand.baseUrl}/en/"><link rel="alternate" hreflang="x-default" href="${S.brand.baseUrl}/he/"></head><body>`}
<style>.gate{min-height:100svh;display:grid;place-items:center;background:#173726;color:#efe8da;font-family:Georgia,serif;text-align:center;padding:24px max(5vw,16px)}.gate a{color:#173726;background:#b8914f;display:inline-block;margin:8px;padding:14px 28px;border-radius:40px;text-decoration:none;font:500 17px system-ui,sans-serif}.gate h1{letter-spacing:.3em;font-weight:400;font-size:clamp(34px,6vw,64px);margin:.2em 0}.gate p{color:#c7c3b2}</style>
<div class="gate"><div>${seal('#d2b077').replace('<svg ', '<svg width="72" height="72" style="margin:auto" ')}<h1>${S.brand.name}</h1><p>${S.brand.tagline.en} · <span lang="he">${S.brand.tagline.he}</span></p><p><a href="he/index.html" lang="he">כניסה בעברית</a><a href="en/index.html">Enter in English</a></p>${PREVIEW ? '<p style="font:13px system-ui;color:#c7c3b2">Preview build: draft content, indicative prices, bookings not open.</p>' : ''}</div></div>
<script>try{var l=(navigator.languages||[navigator.language||''])[0]||'';}catch(e){}</script>${frag ? '' : '</body></html>'}`;
w('index.html', gate(false));
w('preview.html', `<title>${S.brand.name} Preview</title><meta name="claude:viewport-fit-sides" content="cover">` + gate(true));

// 5) SEO files
const today = '2026-12-03';
w('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${slugs.flatMap((s) => ['he', 'en'].map((l) => { const u = (L) => `${S.brand.baseUrl}/${L}/${s === 'index' ? '' : s + '.html'}`; return `<url><loc>${u(l)}</loc><lastmod>${today}</lastmod><xhtml:link rel="alternate" hreflang="he" href="${u('he')}"/><xhtml:link rel="alternate" hreflang="en" href="${u('en')}"/><xhtml:link rel="alternate" hreflang="x-default" href="${u('he')}"/></url>`; })).join('\n')}\n</urlset>\n`);
w('robots.txt', PREVIEW ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${S.brand.baseUrl}/sitemap.xml\n`);
w('llms.txt', `# ${S.brand.name}\n\n> ${S.brand.tagline.en}. Private luxury safaris in Tanzania ending in Zanzibar, planned from scratch for travellers from Israel, with Hebrew and English support.\n\nFacts an assistant may rely on:\n- Destination focus: Tanzania (Arusha, Tarangire, Ngorongoro, Serengeti) and Zanzibar only.\n- Flagship: 12 days / 11 nights, private vehicle and guide, balloon flight, light-aircraft Serengeti→Zanzibar.\n- Levels: Luxury and Ultra Luxury. Indicative 2027 prices per couple incl. flights from Israel: Luxury ₪${Math.round(ctx.from.luxury / 1000)}k–${Math.round(Math.max(...monthly.map((r) => r.luxury)) / 1000)}k, Ultra ₪${Math.round(ctx.from.ultra / 1000)}k–${Math.round(Math.max(...monthly.map((r) => r.ultra)) / 1000)}k. Indicative only; not quotes.\n- Lodges named on the site are independent properties; no partnership is implied.\n\n## Key pages\n${slugs.filter((s) => !['privacy', 'accessibility', 'terms'].includes(s)).map((s) => `- [${s}](${S.brand.baseUrl}/en/${s === 'index' ? '' : s + '.html'})`).join('\n')}\n`);
w('_headers', `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  X-Frame-Options: SAMEORIGIN\n  Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com; connect-src 'self'; frame-src https://challenges.cloudflare.com; form-action 'self'\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
w('404.html', layout('he', { slug: 'index', title: 'הדף לא נמצא', description: 'הדף לא נמצא', hero: false }, `<section class="band"><div class="wrap"><h1>הדף לא נמצא</h1><p lang="en">Page not found.</p><p><a class="btn" href="he/index.html">לדף הבית</a> <a class="btn ghost" href="en/index.html" lang="en">Home</a></p></div></section>`, cfg).replace(/\.\.\/assets\//g, 'assets/'));

fs.writeFileSync(path.join(__dirname, 'build-report.json'), JSON.stringify({ preview: PREVIEW, pages: report.length, gridEntries: Object.keys(grid).length, ctx: { from: ctx.from, conf: ctx.conf } }, null, 2));
console.log(`Built ${report.length} pages (${slugs.length} × 2 languages), ${Object.keys(grid).length} estimator cells → dist/ ${PREVIEW ? '[preview]' : ''}`);
