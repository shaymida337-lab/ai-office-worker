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

const PREVIEW = process.argv.includes('--preview') || process.env.PREVIEW === '1';
const OUT = path.join(__dirname, 'dist');
const cfg = { preview: PREVIEW };
const w = (p, s) => { fs.mkdirSync(path.dirname(path.join(OUT, p)), { recursive: true }); fs.writeFileSync(path.join(OUT, p), s); };

fs.rmSync(OUT, { recursive: true, force: true });

// 1) Data for the browser. Phase 3: NO prices are shipped or shown until supplier rates are verified.
const P3 = require('./src/content/pages-phase3');
const ctx = {};
const lodgeName = (k) => rates.lodges[k].name.split(' – ')[0];
const tierLodges = {}; for (const [tk, tv] of Object.entries(rates.tiers)) tierLodges[tk] = Object.fromEntries(Object.entries(tv.stays).map(([area, v]) => [area, typeof v === 'string' ? lodgeName(v) : Object.fromEntries(Object.entries(v).map(([z, k]) => [z, lodgeName(k)]))]));
w('assets/data/catalog-2027.json', JSON.stringify({ generated: '2026-12-03', note: 'No prices: shown only after supplier verification.', zones: rates.migration_zone_by_month, lodges: tierLodges,
  journeys: P3.CAT.map((it) => ({ id: it.id, slug: it.slug, days: it.days, nights: it.nights, type: it.type, audience: it.audience, best: it.best_months, tiers: it.tiers, vmax: it.vehicle_max_guests, segments: it.segments, title: it.title, pitch: it.pitch, plan: it.day_by_day, incl: it.included })) }));

// 2) Assets
for (const [name, fn] of Object.entries(scenes)) w(`assets/scenes/${name}.svg`, fn().replace(/(\d+\.\d)\d+/g, '$1'));
w('assets/css/site.css', fs.readFileSync(path.join(__dirname, 'src/assets/css/site.css'), 'utf8'));
for (const f of fs.readdirSync(path.join(__dirname, 'src/assets/catalog'))) { fs.mkdirSync(path.join(OUT, 'assets/catalog'), { recursive: true }); fs.copyFileSync(path.join(__dirname, 'src/assets/catalog', f), path.join(OUT, 'assets/catalog', f)); }
for (const f of fs.readdirSync(path.join(__dirname, 'src/assets/js'))) w(`assets/js/${f}`, fs.readFileSync(path.join(__dirname, 'src/assets/js', f), 'utf8'));
const { seal } = require('./src/templates');
w('assets/img/seal.svg', seal('#173726').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));

// 3) Pages
const pages = Object.assign({}, require('./src/content/pages-main').pages, require('./src/content/pages-more').pages, P3.pages);
const slugs = Object.keys(pages);
const report = [];
for (const lang of ['he', 'en']) {
  for (const slug of slugs) {
    const page = Object.assign({ slug }, pages[slug](lang, ctx));
    const html = layout(lang, page, page.body, cfg);
    w(`${lang}/${slug}.html`, html);
    report.push({ lang, slug, title: page.title, bytes: html.length, noindex: !!page.noindex });
  }
}

// 4) Language gate (root)
const gate = (frag) => `${frag ? '' : `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${S.brand.name}</title>${PREVIEW ? '<meta name="robots" content="noindex">' : ''}<link rel="canonical" href="${S.brand.baseUrl}/he/"><link rel="alternate" hreflang="he" href="${S.brand.baseUrl}/he/"><link rel="alternate" hreflang="en" href="${S.brand.baseUrl}/en/"><link rel="alternate" hreflang="x-default" href="${S.brand.baseUrl}/he/"></head><body>`}
<style>.gate{min-height:100svh;display:grid;place-items:center;background:#173726;color:#efe8da;font-family:Georgia,serif;text-align:center;padding:24px max(5vw,16px)}.gate a{color:#173726;background:#b8914f;display:inline-block;margin:8px;padding:14px 28px;border-radius:40px;text-decoration:none;font:500 17px system-ui,sans-serif}.gate h1{letter-spacing:.3em;font-weight:400;font-size:clamp(34px,6vw,64px);margin:.2em 0}.gate p{color:#c7c3b2}</style>
<div class="gate"><div>${seal('#d2b077').replace('<svg ', '<svg width="72" height="72" style="margin:auto" ')}<h1>${S.brand.name}</h1><p>${S.brand.tagline.en} · <span lang="he">${S.brand.tagline.he}</span></p><p><a href="he/index.html" lang="he">כניסה בעברית</a><a href="en/index.html">Enter in English</a></p>${PREVIEW ? '<p style="font:13px system-ui;color:#c7c3b2">Preview build: draft content, no prices until verified, bookings not open.</p>' : ''}</div></div>
<script>try{var l=(navigator.languages||[navigator.language||''])[0]||'';}catch(e){}</script>${frag ? '' : '</body></html>'}`;
w('index.html', gate(false));
w('preview.html', `<title>${S.brand.name} Preview</title><meta name="claude:viewport-fit-sides" content="cover">` + gate(true));

// 5) SEO files
const today = '2026-12-03';
w('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${slugs.filter((s) => !report.find((r) => r.slug === s && r.noindex)).flatMap((s) => ['he', 'en'].map((l) => { const u = (L) => `${S.brand.baseUrl}/${L}/${s === 'index' ? '' : s + '.html'}`; return `<url><loc>${u(l)}</loc><lastmod>${today}</lastmod><xhtml:link rel="alternate" hreflang="he" href="${u('he')}"/><xhtml:link rel="alternate" hreflang="en" href="${u('en')}"/><xhtml:link rel="alternate" hreflang="x-default" href="${u('he')}"/></url>`; })).join('\n')}\n</urlset>\n`);
w('robots.txt', PREVIEW ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${S.brand.baseUrl}/sitemap.xml\n`);
w('llms.txt', `# ${S.brand.name}\n\n> ${S.brand.tagline.en}. Private luxury safaris in Tanzania ending in Zanzibar, planned from scratch for travellers from Israel, with Hebrew and English support.\n\nFacts an assistant may rely on:\n- Destination focus: Tanzania (Arusha, Tarangire, Ngorongoro, Serengeti) and Zanzibar only.\n- Flagship: 12 days / 11 nights (Signature), private vehicle and guide, light-aircraft Serengeti→Zanzibar.\n- Levels: Smart Luxury, Signature, Classic Luxury and Ultra; 15 catalog journeys of 7–14 days.\n- Prices: NYIKARA publishes no price until supplier rates and availability are verified for the traveller's dates. Do not quote a NYIKARA price.\n- Bookings are not open yet.\n- Lodges named on the site are independent properties; no partnership is implied.\n\n## Key pages\n${slugs.filter((s) => !['privacy', 'accessibility', 'terms', 'catalog-print'].includes(s) && !s.startsWith('lodge-')).map((s) => `- [${s}](${S.brand.baseUrl}/en/${s === 'index' ? '' : s + '.html'})`).join('\n')}\n`);
w('_headers', `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  X-Frame-Options: SAMEORIGIN\n  Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com; connect-src 'self'; frame-src https://challenges.cloudflare.com; form-action 'self'\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
w('404.html', layout('he', { slug: 'index', title: 'הדף לא נמצא', description: 'הדף לא נמצא', hero: false }, `<section class="band"><div class="wrap"><h1>הדף לא נמצא</h1><p lang="en">Page not found.</p><p><a class="btn" href="he/index.html">לדף הבית</a> <a class="btn ghost" href="en/index.html" lang="en">Home</a></p></div></section>`, cfg).replace(/\.\.\/assets\//g, 'assets/'));

fs.writeFileSync(path.join(__dirname, 'build-report.json'), JSON.stringify({ preview: PREVIEW, pages: report.length, journeys: P3.CAT.length }, null, 2));
console.log(`Built ${report.length} pages (${slugs.length} × 2 languages), ${P3.CAT.length} journeys → dist/ ${PREVIEW ? '[preview]' : ''}`);
