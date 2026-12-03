// QA: serve dist/, visit every page in both languages at desktop and phone widths,
// collect console errors, broken internal links, a11y basics and SEO tags, and save screenshots.
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist'); const SHOTS = path.join(__dirname, 'screenshots'); fs.mkdirSync(SHOTS, { recursive: true });
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain' };
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(DIST, p); if (!f.startsWith(DIST) || !fs.existsSync(f)) { res.writeHead(404); return res.end('nf'); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
const only = process.argv[2];
(async () => {
  await new Promise((r) => server.listen(4173, r));
  const browser = await chromium.launch();
  const results = []; const shots = (process.env.SHOTS || 'index,plan,journeys,best-time-to-visit,lodges,pricing-guide').split(',');
  for (const lang of ['he', 'en']) for (const f of fs.readdirSync(path.join(DIST, lang))) {
    const slug = f.replace('.html', ''); if (only && slug !== only) continue;
    for (const vp of [{ n: 'desktop', width: 1440, height: 900 }, { n: 'mobile', width: 390, height: 844 }]) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
      const page = await ctx.newPage(); const errors = [];
      page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errors.push(m.text()); });
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('requestfailed', (r) => { if (!/fonts\.g/.test(r.url())) errors.push('requestfailed ' + r.url()); });
      page.on('response', (r) => { if (r.status() >= 400 && !/fonts\.g/.test(r.url())) errors.push(r.status() + ' ' + r.url()); });
      await page.goto(`http://localhost:4173/${lang}/${f}`, { waitUntil: 'networkidle' }).catch((e) => errors.push(String(e)));
      const audit = await page.evaluate(() => {
        const out = {};
        out.overflowX = document.documentElement.scrollWidth > window.innerWidth + 1;
        out.h1 = document.querySelectorAll('h1').length;
        out.title = document.title; out.desc = (document.querySelector('meta[name=description]') || {}).content || '';
        out.canonical = !!document.querySelector('link[rel=canonical]'); out.hreflang = document.querySelectorAll('link[hreflang]').length;
        out.ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { return JSON.parse(s.textContent)['@graph'].map((g) => g['@type']).join('+'); } catch (e) { return 'INVALID'; } }).join(',');
        out.imgsNoAlt = [...document.images].filter((i) => !i.hasAttribute('alt')).length;
        out.unlabelled = [...document.querySelectorAll('input,select,textarea')].filter((el) => el.type !== 'hidden' && !el.closest('.hp') && !(el.id && document.querySelector(`label[for="${el.id}"]`)) && !el.closest('label') && !el.getAttribute('aria-label')).length;
        out.links = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => !/^(https?:|mailto:|tel:|#)/.test(h));
        out.smallTargets = [...document.querySelectorAll('a.btn,button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && r.height < 40; }).length;
        return out;
      });
      const broken = audit.links.filter((h) => { const t = path.normalize(path.join(DIST, lang, h.split('#')[0])); return !fs.existsSync(t); });
      if (shots.includes(slug)) {
        await page.screenshot({ path: path.join(SHOTS, `${lang}-${slug}-${vp.n}.png`) });
        if (vp.n === 'desktop' && slug === 'index') { await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); }); await page.waitForTimeout(500); } if (vp.n === 'desktop' && slug === 'index') await page.screenshot({ path: path.join(SHOTS, `${lang}-${slug}-full.png`), fullPage: true });
      }
      if (slug === 'plan' && vp.n === 'desktop') {
        await page.selectOption('#p-month', '2'); await page.fill('#p-adults', '2'); await page.fill('#p-kids', '2'); await page.check('input[name=tier][value=ultra]', { force: true });
        await page.waitForTimeout(200);
        audit.estimate = await page.textContent('[data-e-range]');
        await page.screenshot({ path: path.join(SHOTS, `${lang}-plan-estimate.png`) });
        await page.click('[data-brochure]'); await page.waitForTimeout(400);
        audit.brochure = (await page.textContent('[data-brochure-out]')).length;
        await page.screenshot({ path: path.join(SHOTS, `${lang}-plan-brochure.png`) });
        await page.click('#planner [type=submit]'); audit.emptySubmit = await page.textContent('[data-form-msg]');
        await page.fill('#f-name', 'Test'); await page.fill('#f-email', 'test@example.com'); await page.check('#planner input[name=consent]');
        await page.click('#planner [type=submit]'); audit.validSubmit = await page.textContent('[data-form-msg]');
      }
      delete audit.links;
      results.push({ lang, slug, vp: vp.n, errors, broken, ...audit });
      await ctx.close();
    }
  }
  await browser.close(); server.close();
  fs.writeFileSync(path.join(__dirname, 'qa-results.json'), JSON.stringify(results, null, 1));
  const bad = results.filter((r) => r.errors.length || r.broken.length || r.overflowX || r.h1 !== 1 || r.imgsNoAlt || r.unlabelled || !r.canonical || r.hreflang < 3 || /INVALID/.test(r.ld));
  console.log(`checked ${results.length} page-views; issues on ${bad.length}`);
  for (const b of bad.slice(0, 30)) console.log(JSON.stringify({ p: `${b.lang}/${b.slug}/${b.vp}`, e: b.errors.slice(0, 3), br: b.broken, ox: b.overflowX, h1: b.h1, alt: b.imgsNoAlt, ul: b.unlabelled }));
  const plan = results.filter((r) => r.estimate); plan.forEach((p) => console.log(p.lang, 'estimate', p.estimate, 'brochureChars', p.brochure, '| empty:', p.emptySubmit, '| valid:', p.validSubmit));
})();
