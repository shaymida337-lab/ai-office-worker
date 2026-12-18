// First-party conversion events. No cookies, no personal data, nothing sent unless an endpoint is configured.
// Events go to window.dataLayer (so Google Tag Manager / GA4 can read them later) and, when
// <meta name="nyikara-events-endpoint" content="/api/..."> exists, to that same-origin URL by sendBeacon (CSP: connect-src 'self').
(function () {
  'use strict';
  var meta = document.querySelector('meta[name="nyikara-events-endpoint"]');
  var endpoint = meta && meta.content && meta.content.charAt(0) === '/' ? meta.content : '';
  var page = document.body.dataset.page || location.pathname;
  var lang = document.documentElement.lang || '';
  window.dataLayer = window.dataLayer || [];
  // Optional Google Analytics 4: loads only when <meta name="nyikara-ga4" content="G-XXXXXXXX"> is present (owner creates the free property).
  // Consent Mode starts denied, so GA sends cookieless pings only; no advertising features. The host CSP must then allow Google's
  // script and collection hosts (docs/seo/MEASUREMENT-AND-LEADS.md).
  var gaMeta = document.querySelector('meta[name="nyikara-ga4"]');
  var gaId = gaMeta && /^G-[A-Z0-9]{6,12}$/.test(gaMeta.content) ? gaMeta.content : '';
  function gtag() { window.dataLayer.push(arguments); }
  if (gaId) {
    gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    gtag('js', new Date());
    gtag('config', gaId, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var gs = document.createElement('script'); gs.async = true; gs.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(gaId);
    document.head.appendChild(gs);
  }
  // Click = intent signal. Lead = a server-accepted enquiry (lead_received only). Never mix them in reports.
  var KIND = { lead_received: 'lead', brochure_created: 'intent', calculator_used: 'intent', planner_used: 'intent', form_submit_attempt: 'intent', scroll_depth: 'engagement' };
  function track(name, params) {
    var e = { event: name, kind: KIND[name] || 'click', page: page, lang: lang, ts: Date.now() };
    for (var k in (params || {})) if (Object.prototype.hasOwnProperty.call(params, k)) e[k] = params[k];
    if (typeof e.target === 'string') e.target = e.target.split('?')[0].split('#')[0]; // never keep query strings
    if (gaId) { var g = {}; for (var j in e) if (j !== 'event' && j !== 'ts') g[j] = e[j]; gtag('event', name, g); }
    else window.dataLayer.push(e);
    try { document.dispatchEvent(new CustomEvent('nyikara:event', { detail: e })); } catch (x) {}
    if (endpoint && navigator.sendBeacon) { try { navigator.sendBeacon(endpoint, new Blob([JSON.stringify(e)], { type: 'application/json' })); } catch (x) {} }
  }
  window.nyikaraTrack = track;
  function classify(a) {
    var h = a.getAttribute('href') || '';
    if (a.hasAttribute('data-wa') || /wa\.me|whatsapp/i.test(h)) return 'whatsapp_click';
    if (/^mailto:/i.test(h)) return 'email_click';
    if (/^tel:/i.test(h)) return 'phone_click';
    if (/\/(he|en)\/plan(\?|#|$)/.test(h)) return 'cta_plan_click';
    if (/\/(he|en)\/contact(\?|#|$)/.test(h)) return 'cta_contact_click';
    if (/\/(he|en)\/budget-planner(\?|#|$)/.test(h)) return 'cta_budget_click';
    if (/^https?:\/\//i.test(h) && h.indexOf(location.host) === -1) return 'outbound_official_click';
    return '';
  }
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href]');
    if (!a) return;
    var name = classify(a);
    if (name) track(name, { target: (a.getAttribute('href') || '').slice(0, 120) });
  }, true);
  document.addEventListener('submit', function (ev) {
    var f = ev.target; if (!f || !f.id) return;
    track('form_submit_attempt', { form: f.id });
  }, true);
  var done = {};
  [25, 50, 75, 90].forEach(function (p) { done[p] = false; });
  window.addEventListener('scroll', function () {
    var h = document.documentElement, pct = (window.scrollY + window.innerHeight) / Math.max(h.scrollHeight, 1) * 100;
    [25, 50, 75, 90].forEach(function (p) { if (!done[p] && pct >= p) { done[p] = true; track('scroll_depth', { percent: p }); } });
  }, { passive: true });
})();
