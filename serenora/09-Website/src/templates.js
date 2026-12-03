// Page layout: head (SEO), header, footer, draft banner and the floating contact button.
'use strict';
const { brand, nav, ui, footLinks } = require('./content/shared');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pageUrl = (lang, slug) => `${brand.baseUrl}/${lang}/${slug === 'index' ? '' : slug + '.html'}`;
const href = (slug) => (slug === 'index' ? 'index.html' : slug + '.html');

// The brand symbol is a horizon seal: a sun on a low horizon under an acacia canopy, set in a ring.
const seal = (stroke = 'currentColor') => `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="${stroke}" stroke-width="1.6"><circle cx="32" cy="32" r="29"/><circle cx="32" cy="32" r="25.5" stroke-width=".8" opacity=".6"/><path d="M9 40h46" /><path d="M14 44.5h36" stroke-width=".8" opacity=".7"/><path d="M22 40a10 10 0 0 1 20 0" stroke-width="1.2" opacity=".8"/><path d="M36 40c0-6-1-10-4-13M32 27c-3-3-8-4-12-4M32 27c3-3 8-5 13-5" stroke-width="1.3"/><path d="M17 22.5c5-3 25-4 31-.5" stroke-width="2.4" stroke-linecap="round"/></svg>`;

function jsonLd(lang, page) {
  const graph = [
    { '@type': 'TravelAgency', '@id': brand.baseUrl + '/#org', name: brand.name, url: brand.baseUrl + '/', slogan: brand.tagline[lang], areaServed: ['IL'], knowsLanguage: ['he', 'en'], description: ui[lang].footAbout },
    { '@type': 'WebSite', '@id': brand.baseUrl + '/#site', url: brand.baseUrl + '/', name: brand.name, inLanguage: lang, publisher: { '@id': brand.baseUrl + '/#org' } },
  ];
  if (page.slug !== 'index') {
    graph.push({ '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: ui[lang].home, item: pageUrl(lang, 'index') },
      { '@type': 'ListItem', position: 2, name: page.crumb || page.title, item: pageUrl(lang, page.slug) },
    ] });
  }
  if (page.faqLd) graph.push({ '@type': 'FAQPage', mainEntity: page.faqLd.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  if (page.tripLd) graph.push(Object.assign({ '@type': 'TouristTrip', provider: { '@id': brand.baseUrl + '/#org' } }, page.tripLd));
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
}

function head(lang, page, cfg) {
  const other = lang === 'he' ? 'en' : 'he';
  const title = page.slug === 'index' ? `${brand.name} · ${page.title}` : `${page.title} · ${brand.name}`;
  return `<!doctype html>
<html lang="${lang}" dir="${lang === 'he' ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(page.description)}">
${cfg.preview || page.noindex ? '<meta name="robots" content="noindex, nofollow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<link rel="canonical" href="${pageUrl(lang, page.slug)}">
<link rel="alternate" hreflang="${lang}" href="${pageUrl(lang, page.slug)}">
<link rel="alternate" hreflang="${other}" href="${pageUrl(other, page.slug)}">
<link rel="alternate" hreflang="x-default" href="${pageUrl('he', page.slug)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${brand.name}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${pageUrl(lang, page.slug)}">
<meta property="og:locale" content="${lang === 'he' ? 'he_IL' : 'en_GB'}">
<meta property="og:image" content="${brand.baseUrl}/assets/og/${page.scene || 'savanna'}.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#173726">
<link rel="icon" href="../assets/img/seal.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Frank+Ruhl+Libre:wght@400;500&family=Heebo:wght@400;500&display=swap"><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Frank+Ruhl+Libre:wght@400;500&family=Heebo:wght@400;500&display=swap" rel="stylesheet" media="print" onload="this.media='all'"><noscript><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Frank+Ruhl+Libre:wght@400;500&family=Heebo:wght@400;500&display=swap" rel="stylesheet"></noscript>
<link rel="stylesheet" href="../assets/css/site.css">
<link rel="alternate" type="text/plain" href="../llms.txt" title="llms.txt">
${jsonLd(lang, page)}
</head>`;
}

function header(lang, page, banner = '') {
  const u = ui[lang];
  const other = lang === 'he' ? 'en' : 'he';
  const links = nav[lang].map(([s, l]) => `<a href="${href(s)}"${s === page.slug ? ' aria-current="page"' : ''}>${l}</a>`).join('');
  return `<a class="skip" href="#main">${u.skip}</a>
<header class="site-head ${page.hero === false ? 'solid' : 'on-scene'}" data-head>${banner}
 <div class="bar">
  <a class="brand" href="index.html" aria-label="${brand.name}, ${u.home}">${seal()}<span>${brand.name}</span></a>
  <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav">${u.menu}</button>
  <nav class="nav" id="nav" aria-label="${lang === 'he' ? 'ניווט ראשי' : 'Main'}">${links}
   <a class="lang" href="../${other}/${href(page.slug)}" hreflang="${other}" lang="${other}">${u.langName}</a>
   <a class="btn" href="plan.html">${u.plan}</a>
  </nav>
 </div>
</header>`;
}

function hero(lang, page) {
  if (page.hero === false) return `<div class="head-space" aria-hidden="true"></div>`;
  const h = page.hero;
  const crumbs = page.slug === 'index' ? '' : `<nav class="crumbs" aria-label="${lang === 'he' ? 'פירורי לחם' : 'Breadcrumb'}"><ol><li><a href="index.html">${ui[lang].home}</a></li><li aria-current="page">${esc(page.crumb || page.title)}</li></ol></nav>`;
  return `<section class="hero${h.short ? ' short' : ''}${h.lightSky ? ' light-sky' : ''}">
 <div class="scene"><img src="../assets/scenes/${page.scene}.svg" alt="" width="1600" height="900" fetchpriority="high"></div>
 <div class="wrap">${crumbs}
  ${h.kicker ? `<p class="kicker">${h.kicker}</p>` : ''}
  <h1>${h.title}</h1>
  ${h.lede ? `<p class="lede">${h.lede}</p>` : ''}
  ${h.actions ? `<div class="actions">${h.actions}</div>` : ''}
  ${h.meta ? `<div class="meta">${h.meta}</div>` : ''}
 </div>
</section>`;
}

function footer(lang) {
  const u = ui[lang];
  const cols = footLinks[lang].map((col, i) => `<div><h2 class="fh">${u.footCols[i]}</h2><ul>${col.map(([s, l]) => `<li><a href="${href(s)}">${l}</a></li>`).join('')}</ul></div>`).join('');
  return `<footer class="site-foot">
 <div class="wrap">
  <div class="grid">
   <div><a class="brand" href="index.html" style="color:#efe8da">${seal('#d2b077')}<span>${brand.name}</span></a><p class="small" style="margin-top:18px;color:#b9b5a6">${u.footAbout}</p><p class="small" style="color:#b9b5a6">${brand.tagline[lang]}</p></div>
   ${cols}
  </div>
  <div class="legal"><span>© 2027 ${brand.name}. ${u.rights}.</span><span>${lang === 'he' ? 'כל האיורים באתר מקוריים. הלודג׳ים המוזכרים הם נכסים עצמאיים, ואזכורם אינו מעיד על שותפות.' : 'All illustrations on this site are original. The lodges named are independent properties; naming them implies no partnership.'}</span></div>
 </div>
</footer>`;
}

function waButton(lang) {
  const u = ui[lang];
  const icon = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.5-.3Z"/></svg>`;
  const target = brand.whatsapp ? `https://wa.me/${brand.whatsapp}` : 'contact.html#whatsapp';
  return `<a class="wa no-print" href="${target}" data-wa>${icon}<span>${u.wa}</span></a>`;
}

function layout(lang, page, body, cfg) {
  return `${head(lang, page, cfg)}
<body data-page="${page.slug}"${cfg.preview ? ' data-preview="1"' : ''}>
${header(lang, page, cfg.preview ? `<div class="draft-banner" role="note">${ui[lang].draft}</div>` : '')}
<main id="main">
${hero(lang, page)}
${body}
</main>
${footer(lang)}
${waButton(lang)}
<script src="../assets/js/site.js" defer></script>
${page.scripts ? page.scripts.map((s) => `<script src="../assets/js/${s}" defer></script>`).join('\n') : ''}
</body>
</html>`;
}

module.exports = { layout, seal, esc, href, pageUrl };
