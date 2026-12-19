// Planner: quiz → suggested journey and lodges from the catalog (no prices), lead forms and the personal brochure.
(function () {
  'use strict';
  var root = document.querySelector('[data-lang]');
  var lang = (root && root.getAttribute('data-lang')) || document.documentElement.lang || 'he';
  var he = lang === 'he';
  var T = function (h, e) { return he ? h : e; };
  // Lead intake is OFF until a deployment adds <meta name="nyikara-leads" content="netlify"> (owner approval). Without it forms stay disabled.
  var leadsMeta = document.querySelector('meta[name="nyikara-leads"]'), leadsMode = leadsMeta ? leadsMeta.content : '';
  var preview = document.body.hasAttribute('data-preview') && !leadsMode;
  var track = function (n, o) { if (window.nyikaraTrack) window.nyikaraTrack(n, o); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };

  // Lead submission shared by the planner and contact forms
  function wireForm(form, extra) {
    if (!form) return;
    var msg = form.querySelector('[data-form-msg]');
    var started = Date.now();
    function say(text, ok) { msg.hidden = false; msg.textContent = text; msg.style.borderColor = ok ? '' : '#b5482f'; }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      if (fd.get('website')) return; // honeypot
      var name = (fd.get('name') || '').toString().trim(), email = (fd.get('email') || '').toString().trim();
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { say(T('נא למלא שם ואימייל תקין.', 'Please enter your name and a valid email.'), false); (name ? form.email : form.name).focus(); return; }
      if (!fd.get('consent')) { say(T('נא לאשר את יצירת הקשר.', 'Please confirm we may contact you.'), false); return; }
      var payload = { lang: lang, page: document.body.dataset.page, name: name, email: email, phone: fd.get('phone') || '', contactPref: fd.get('contactPref') || '', slots: fd.getAll('slots'), message: (function () { var jq = new URLSearchParams(location.search).get('journey'); return ((jq && /^[a-z0-9-]{1,40}$/.test(jq) ? 'Journey of interest: ' + jq + '\n' : '') + (fd.get('message') || '').toString()).slice(0, 2000); })(), consent: true, elapsedMs: Date.now() - started };
      if (extra) Object.assign(payload, extra());
      if (preview) { say(T('זו גרסת תצוגה מקדימה: הטופס תקין, אבל לא נשלח לשום מקום ולא נשמר. השליחה תופעל עם השקת האתר.', 'This is a preview build: the form is valid, but nothing was sent or stored. Sending will be switched on at launch.'), true); return; }
      var b = form.querySelector('[type=submit]'); b.disabled = true;
      var req;
      if (leadsMode === 'netlify') {
        var qs = new URLSearchParams(); qs.set('form-name', 'nyikara-leads'); qs.set('bot-field', '');
        Object.keys(payload).forEach(function (k) { var v = payload[k]; qs.set(k, Array.isArray(v) ? v.join(', ') : (v == null ? '' : String(v))); });
        qs.set('consent', 'yes');
        req = fetch('/', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: qs.toString() }).then(function (r) { return r.ok ? {} : Promise.reject(r.status); });
      } else {
        req = fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); });
      }
      req
        .then(function () { track('lead_received', { form: form.id || 'planner', channel: leadsMode || 'api' }); say(T('תודה! קיבלנו את הפרטים ונחזור אליכם תוך יום עסקים אחד.', 'Thank you. We have your details and will reply within one business day.'), true); form.reset(); })
        .catch(function () { say(T('השליחה לא הצליחה. נסו שוב בעוד רגע.', 'Sending failed. Please try again in a moment.'), false); })
        .then(function () { b.disabled = false; });
    });
  }

  wireForm(document.getElementById('contact-form'));

  var planner = document.getElementById('planner');
  if (!planner) return;
  var I = JSON.parse(document.getElementById('planner-i18n').textContent);
  var box = document.querySelector('[data-estimate]');
  var data = null, last = null;
  var TN = { smart: 'Smart Luxury', signature: 'Signature', luxury: 'Classic Luxury', ultra: 'Ultra' };
  var AREA = { arusha: T('ארושה', 'Arusha'), tarangire: T('טרנגירה', 'Tarangire'), ngorongoro: T('נגורונגורו', 'Ngorongoro'), serengeti: T('סרנגטי', 'Serengeti'), zanzibar: T('זנזיבר', 'Zanzibar') };
  var qsJ = (location.search.match(/[?&]j=(NY\d\d)/) || [])[1];

  function val() {
    var f = planner;
    var clamp = function (v, a, b) { v = parseInt(v, 10); return isNaN(v) ? a : Math.min(b, Math.max(a, v)); };
    var a = clamp(f.adults.value, 1, 8), t = clamp(f.teens.value, 0, 4), k = clamp(f.kids.value, 0, 4);
    var interests = new FormData(f).getAll('interests');
    return { month: Number(f.month.value), tier: (f.querySelector('[name=tier]:checked') || {}).value || 'signature', a: a, t: t, k: k, over: a + t + k > 8, occasion: (f.querySelector('[name=occasion]:checked') || {}).value, interests: interests };
  }
  // Rule-based suggestion from the catalog. i0 migration, i1 predators & photo, i2 privacy, i3 beach, i4 children, i5 culture
  function pick(v) {
    var has = function (i) { return v.interests.indexOf('i' + i) > -1; };
    var id = 'NY05';
    if (qsJ) id = qsJ;
    else if (v.tier === 'ultra') id = 'NY12';
    else if (v.occasion === 'honeymoon') id = 'NY04';
    else if (v.occasion === 'mitzvah') id = 'NY07';
    else if (v.occasion === 'family') id = has(3) ? 'NY15' : 'NY06';
    else if (v.occasion === 'group') id = 'NY11';
    else if (has(0) && v.month >= 7 && v.month <= 10) id = 'NY08';
    else if (has(0) && v.month >= 1 && v.month <= 3) id = 'NY09';
    else if (has(1)) id = 'NY10';
    else if (has(2)) id = 'NY14';
    else if (has(3)) id = 'NY03';
    var j = data.journeys.filter(function (x) { return x.id === id; })[0] || data.journeys[0];
    var tier = j.tiers.indexOf(v.tier) > -1 ? v.tier : j.tiers[0];
    return { j: j, tier: tier };
  }
  function lodgesFor(j, tier, month) {
    var L = data.lodges[tier], zone = data.zones[String(month)];
    return j.segments.map(function (s) { var x = L[s.area]; var nm = typeof x === 'string' ? x : x[s.zone || zone] || x[zone]; return { area: s.area, nights: s.nights, name: nm }; });
  }
  // Lodge photos: only those whose usage rights are documented (assets/data/lodge-media.json is written by the media build).
  var media = {};
  function thumb(name) { var m = media[name]; return m ? '<img src="../assets/media/' + esc(m.src) + '" alt="' + esc(m[lang === 'he' ? 'alt_he' : 'alt_en']) + '" width="56" height="40" loading="lazy">' : ''; }
  fetch('../assets/data/lodge-media.json').then(function (r) { return r.ok ? r.json() : {}; }).then(function (m) { media = m || {}; render(); }).catch(function () {});
  function render() {
    var v = val(); last = v;
    if (!data) return;
    var warn = box.querySelector('[data-e-warn]'); warn.hidden = true; warn.textContent = '';
    var r = pick(v), j = r.j;
    box.querySelector('[data-e-title]').textContent = j.title[lang === 'he' ? 'he' : 'en'];
    box.querySelector('[data-e-why]').textContent = j.pitch[lang === 'he' ? 'he' : 'en'];
    box.querySelector('[data-e-len]').textContent = j.days + T(' ימים · ', ' days · ') + TN[r.tier];
    box.querySelector('[data-e-zone]').textContent = I.zones[data.zones[String(v.month)]];
    box.querySelector('[data-e-veh]').textContent = v.over ? T('הצעה ידנית', 'Manual proposal') : Math.ceil((v.a + v.t + v.k) / j.vmax);
    box.querySelector('[data-e-lodges]').innerHTML = lodgesFor(j, r.tier, v.month).map(function (x) { var t = esc(AREA[x.area]) + ': <bdi>' + esc(x.name) + '</bdi>'; return thumb(x.name) ? '<span class="e-lodge">' + thumb(x.name) + '<span>' + t + '</span></span>' : t; }).join('<br>');
    box.querySelector('[data-e-link]').setAttribute('href', j.slug + '.html');
    var notes = [];
    if (j.best.indexOf(v.month) === -1) notes.push(T('החודש שבחרתם פחות מומלץ למסלול הזה. נציע התאמות.', 'Your month is less ideal for this route. We will suggest adjustments.'));
    if (v.k > 0) notes.push(T('בכדור פורח יש לרוב גיל מינימום 7, ויש לודג׳ים עם מגבלות גיל.', 'Balloon flights usually have a minimum age of 7, and some lodges have age limits.'));
    if (v.tier !== r.tier) notes.push(T('המסלול הזה זמין רק ברמת ', 'This route is offered only at ') + TN[r.tier] + '.');
    if (notes.length) { warn.hidden = false; warn.textContent = notes.join(' '); }
  }
  var usedOnce = false; planner.addEventListener('input', function () { if (!usedOnce) { usedOnce = true; track('planner_used', { tool: 'journey_quiz' }); } });
  planner.addEventListener('input', function () { qsJ = null; render(); }); planner.addEventListener('change', function () { qsJ = null; render(); });
  var brochureButton = document.querySelector('[data-brochure]');
  var brochureLabel = brochureButton.textContent;
  var loading;
  function loadCatalog() {
    if (!loading) {
      loading = fetch('../assets/data/catalog-2027.json')
        .then(function (response) {
          if (!response.ok) throw new Error('Catalog unavailable');
          return response.json();
        })
        .then(function (catalog) {
          data = catalog;
          render();
          return true;
        })
        .catch(function () {
          loading = null;
          data = null;
          box.querySelector('[data-e-title]').textContent = T('ההמלצה לא נטענה', 'Suggestion unavailable');
          return false;
        });
    }
    return loading;
  }
  loadCatalog();

  wireForm(planner, function () { var v = val(); var r = data ? pick(v) : null; return { month: v.month, tier: v.tier, adults: v.a, teens: v.t, kids: v.k, occasion: v.occasion, interests: v.interests, suggestedJourney: r ? r.j.id : null }; });

  // Personal brochure, built on the page for the visitor to read, save or print. No price.
  var out = document.querySelector('[data-brochure-out]');
  // Keep the first click even when the visitor arrives before the catalog.
  brochureButton.addEventListener('click', async function () {
    if (!data) {
      brochureButton.disabled = true;
      brochureButton.setAttribute('aria-busy', 'true');
      brochureButton.textContent = T('מכינים את החוברת…', 'Preparing your brochure…');
      var ready = await loadCatalog();
      brochureButton.disabled = false;
      brochureButton.removeAttribute('aria-busy');
      brochureButton.textContent = ready ? brochureLabel : T('ניסיון נוסף להפקת החוברת', 'Retry brochure');
      if (!ready) return;
    }
    var v = val();
    var r = pick(v), j = r.j, lk = lang === 'he' ? 'he' : 'en';
    var name = (planner.name.value || '').trim();
    out.querySelector('.wrap').innerHTML =
      '<article class="panel" style="max-width:900px;margin-inline:auto">' +
      '<p class="kicker">' + T('חוברת מסע אישית', 'Personal journey brochure') + '</p>' +
      '<h2>' + (name ? esc(name) + ', ' : '') + esc(j.title[lk]) + '</h2>' +
      '<p class="lede">' + esc(I.months[v.month - 1]) + ' 2027 · ' + TN[r.tier] + ' · ' + (v.a + v.t + v.k) + T(' מטיילים', ' travellers') + ' · ' + esc(I.zones[data.zones[String(v.month)]]) + '</p>' +
      '<div class="scroll"><table><tbody>' + lodgesFor(j, r.tier, v.month).map(function (x) { return '<tr><th scope="row">' + esc(AREA[x.area]) + '</th><td><bdi>' + esc(x.name) + '</bdi></td><td class="num">' + x.nights + (x.nights === 1 ? T(' לילה', ' night') : T(' לילות', ' nights')) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<h3 style="margin-top:28px">' + T('יום אחר יום', 'Day by day') + '</h3><ol class="days list-clean">' +
      j.plan.map(function (d) { return '<li class="day"><div class="when">' + d.day + '</div><div><p>' + esc(d[lk]) + '</p></div></li>'; }).join('') + '</ol>' +
      '<h3>' + T('כלול', 'Included') + '</h3><ul class="list-clean ticks">' + j.incl[lk].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<p class="callout small">' + T('מחיר יוצג רק אחרי אימות עלויות ספקים וזמינות לתאריכים שלכם. הלודג׳ים הם הצעה ראשונית ותלויים בזמינות. נוצר ב־', 'A price is shown only after supplier costs and availability are verified for your dates. Lodges are a first suggestion, subject to availability. Generated on ') + new Date().toLocaleDateString(he ? 'he-IL' : 'en-GB') + '.</p>' +
      '<button class="btn ghost no-print" type="button" data-print>' + T('הדפסה או שמירה כ־PDF', 'Print or save as PDF') + '</button>' +
      '</article>';
    var pb = out.querySelector('[data-print]'); if (pb) pb.addEventListener('click', function () { try { window.print(); } catch (e) {} });
    track('brochure_created', { journey: j.slug || '', tier: r.tier, month: v.month });
    out.hidden = false;
    out.focus({preventScroll: true});
    out.scrollIntoView({behavior: 'instant', block: 'start'});
  });
  brochureButton.disabled = false;
})();
