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
  const results = []; const shots = (process.env.SHOTS || 'index,plan,journeys,catalog,signature-12,compare,budget-planner,guide-visa-entry,lodge-four-seasons-serengeti,pricing-guide').split(',');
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
      const broken = audit.links.filter((h) => { const t = path.normalize(path.join(DIST, lang, h.split(/[#?]/)[0])); return !fs.existsSync(t); });
      if (shots.includes(slug)) {
        await page.screenshot({ path: path.join(SHOTS, `${lang}-${slug}-${vp.n}.png`) });
        if (vp.n === 'desktop' && slug === 'index') { await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); }); await page.waitForTimeout(500); } if (vp.n === 'desktop' && slug === 'index') await page.screenshot({ path: path.join(SHOTS, `${lang}-${slug}-full.png`), fullPage: true });
      }
      if (slug === 'plan' && vp.n === 'desktop') {
        const safe = async (fn, label) => { try { return await fn(); } catch (e) { errors.push('flow ' + label + ': ' + String(e).slice(0, 120)); } };
        await safe(() => page.selectOption('#p-month', '8'), 'month');
        await safe(() => page.fill('#p-adults', '2'), 'adults'); await safe(() => page.fill('#p-kids', '2'), 'kids');
        await safe(() => page.check('input[name=occasion][value=mitzvah]', { force: true }), 'occasion');
        await safe(() => page.check('input[name=tier][value=luxury]', { force: true }), 'tier');
        await page.waitForTimeout(250);
        audit.recommendation = await safe(() => page.textContent('[data-e-title]'), 'rec');
        audit.planHasPrice = /₪\s?\d|\$\s?\d/.test(await page.textContent('[data-estimate]').catch(() => ''));
        await page.screenshot({ path: path.join(SHOTS, `${lang}-plan-recommendation.png`) });
        await safe(() => page.click('[data-brochure]', { force: true }), 'brochure'); await page.waitForTimeout(400);
        audit.brochure = ((await page.textContent('[data-brochure-out]').catch(() => '')) || '').length;
        await safe(() => page.click('#planner [type=submit]', { force: true }), 'empty submit'); audit.emptySubmit = await page.textContent('[data-form-msg]').catch(() => '');
        await safe(() => page.fill('#f-name', 'Test'), 'name'); await safe(() => page.fill('#f-email', 'test@example.com'), 'email'); await safe(() => page.check('#planner input[name=consent]', { force: true }), 'consent');
        await safe(() => page.click('#planner [type=submit]', { force: true }), 'valid submit'); audit.validSubmit = await page.textContent('[data-form-msg]').catch(() => '');
      }
      if (slug === 'catalog' && vp.n === 'mobile') {
        const vis = () => page.$$eval('[data-cards] > *', (els) => els.filter((e) => e.offsetParent !== null).length);
        audit.catalogAll = await vis(); await page.click('[data-f=honeymoon]'); await page.waitForTimeout(150); audit.catalogHoneymoon = await vis();
        await page.screenshot({ path: path.join(SHOTS, `${lang}-catalog-filter-mobile.png`) });
      }
      if (slug === 'budget-planner' && vp.n === 'desktop') {
        const before = await page.textContent('[data-b-out]'); const opts = await page.$$eval('#b-flights option', (o) => o.map((x) => x.value));
        await page.selectOption('#b-flights', opts[opts.length - 1]); await page.waitForTimeout(150);
        audit.budgetChanges = before !== await page.textContent('[data-b-out]');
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
  results.filter((r) => r.slug === 'plan' && r.vp === 'desktop').forEach((p) => console.log(p.lang, 'rec:', (p.recommendation || '').trim(), '| price shown:', p.planHasPrice, '| brochureChars', p.brochure, '| empty:', p.emptySubmit, '| valid:', p.validSubmit));
  results.filter((r) => r.catalogAll).forEach((p) => console.log(p.lang, 'catalog all', p.catalogAll, 'honeymoon', p.catalogHoneymoon));
  results.filter((r) => r.budgetChanges !== undefined).forEach((p) => console.log(p.lang, 'budget planner updates:', p.budgetChanges));
})();
