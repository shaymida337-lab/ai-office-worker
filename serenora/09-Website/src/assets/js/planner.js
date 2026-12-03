// Planner: indicative estimate from the prebuilt grid, lead forms and the personal brochure.
(function () {
  'use strict';
  var root = document.querySelector('[data-lang]');
  var lang = (root && root.getAttribute('data-lang')) || document.documentElement.lang || 'he';
  var he = lang === 'he';
  var T = function (h, e) { return he ? h : e; };
  var preview = document.body.hasAttribute('data-preview');
  var rng = function (a, b) { return '\u2066₪' + Number(a).toLocaleString(he ? 'he-IL' : 'en-GB') + '–' + Number(b).toLocaleString(he ? 'he-IL' : 'en-GB') + '\u2069' + T(' אלף', 'k'); };
  var fmt = function (k) { return '₪' + Number(k).toLocaleString(he ? 'he-IL' : 'en-GB') + T(' אלף', 'k'); };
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
      var payload = { lang: lang, page: document.body.dataset.page, name: name, email: email, phone: fd.get('phone') || '', contactPref: fd.get('contactPref') || '', slots: fd.getAll('slots'), message: (fd.get('message') || '').toString().slice(0, 2000), elapsedMs: Date.now() - started };
      if (extra) Object.assign(payload, extra());
      if (preview) { say(T('זו גרסת תצוגה מקדימה: הטופס תקין, אבל לא נשלח לשום מקום ולא נשמר. השליחה תופעל עם השקת האתר.', 'This is a preview build: the form is valid, but nothing was sent or stored. Sending will be switched on at launch.'), true); return; }
      var b = form.querySelector('[type=submit]'); b.disabled = true;
      fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
        .then(function () { say(T('תודה! קיבלנו את הפרטים ונחזור אליכם תוך יום עסקים אחד.', 'Thank you. We have your details and will reply within one business day.'), true); form.reset(); })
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

  function val() {
    var f = planner;
    var clamp = function (v, a, b) { v = parseInt(v, 10); return isNaN(v) ? a : Math.min(b, Math.max(a, v)); };
    var a = clamp(f.adults.value, 1, 8), t = clamp(f.teens.value, 0, 4), k = clamp(f.kids.value, 0, 4);
    var over = a + t + k > 8;
    return { month: Number(f.month.value), tier: (f.querySelector('[name=tier]:checked') || {}).value || 'luxury', a: a, t: t, k: k, over: over, occasion: (f.querySelector('[name=occasion]:checked') || {}).value };
  }
  function render() {
    var v = val(); last = v;
    var steps = document.querySelectorAll('.steps-nav span'); steps.forEach(function (s, i) { s.classList.toggle('on', i <= 3); });
    if (!data) return;
    var warn = box.querySelector('[data-e-warn]'); warn.hidden = true; warn.textContent = '';
    if (v.over) { box.querySelector('[data-e-range]').textContent = T('הצעה ידנית', 'Manual quote'); box.querySelector('[data-e-pp]').textContent = T('יותר מ־8 מטיילים', 'More than 8 travellers'); return; }
    var cell = data.grid[v.tier[0] + v.month + '-' + v.a + v.t + v.k];
    if (!cell) return;
    var pax = v.a + v.t + v.k;
    box.querySelector('[data-e-range]').textContent = rng(cell[0], cell[1]);
    box.querySelector('[data-e-pp]').textContent = T('כ־', 'about ') + rng(Math.round(cell[0] / pax), Math.round(cell[1] / pax)) + T(' לאדם · ', ' per person · ') + pax + T(' מטיילים', ' travellers');
    box.querySelector('[data-e-zone]').textContent = I.zones[data.zones[v.month]];
    box.querySelector('[data-e-veh]').textContent = cell[3];
    box.querySelector('[data-e-cabin]').textContent = v.tier === 'ultra' ? T('עסקים', 'Business') : T('תיירים', 'Economy');
    box.querySelector('[data-e-conf]').textContent = cell[2] + '%';
    if (cell[4]) { warn.hidden = false; warn.textContent = T('אחד הלודג׳ים בתמחור סגור בחודש הזה. נציע חלופה ברמה דומה, והמחיר עשוי להשתנות.', 'One of the priced lodges is closed this month. We will propose a comparable alternative, and the price may change.'); }
    if (v.k > 0) { warn.hidden = false; warn.textContent = (warn.textContent ? warn.textContent + ' ' : '') + T('בכדור הפורח יש בדרך כלל גיל מינימום 7. ההערכה מניחה ילדים מעל גיל זה.', 'Balloon flights usually have a minimum age of 7. The estimate assumes children above it.'); }
  }
  planner.addEventListener('input', render); planner.addEventListener('change', render);
  fetch('../assets/data/estimator-2027.json').then(function (r) { return r.json(); }).then(function (d) { data = d; render(); })
    .catch(function () { box.querySelector('[data-e-range]').textContent = T('המחשבון לא נטען', 'Estimator unavailable'); });
  render();

  wireForm(planner, function () { var v = val(); return { month: v.month, tier: v.tier, adults: v.a, teens: v.t, kids: v.k, occasion: v.occasion, interests: new FormData(planner).getAll('interests'), estimate: data && !v.over ? data.grid[v.tier[0] + v.month + '-' + v.a + v.t + v.k].slice(0, 2) : null }; });

  // Personal brochure, built on the page for the visitor to read, save or print
  var out = document.querySelector('[data-brochure-out]');
  document.querySelector('[data-brochure]').addEventListener('click', function () {
    var v = val(); if (!data || v.over) { render(); return; }
    var cell = data.grid[v.tier[0] + v.month + '-' + v.a + v.t + v.k];
    var zone = data.zones[v.month], L = data.lodges[v.tier];
    var stay = function (area) { var x = L[area]; return '<bdi>' + esc(typeof x === 'string' ? x : x[zone]) + '</bdi>'; };
    var name = (planner.name.value || '').trim();
    var tierName = v.tier === 'ultra' ? 'Ultra Luxury' : 'Luxury';
    out.querySelector('.wrap').innerHTML =
      '<article class="panel" style="max-width:900px;margin-inline:auto">' +
      '<p class="kicker">' + T('חוברת מסע אישית', 'Personal journey brochure') + '</p>' +
      '<h2>' + (name ? esc(name) + ', ' : '') + T('המסע שלכם לטנזניה', 'your journey to Tanzania') + '</h2>' +
      '<p class="lede">' + esc(I.months[v.month - 1]) + ' 2027 · ' + tierName + ' · ' + (v.a + v.t + v.k) + T(' מטיילים', ' travellers') + ' · ' + esc(I.zones[zone]) + '</p>' +
      '<div class="scroll"><table><tbody>' +
      [[T('ארושה', 'Arusha'), stay('arusha'), 1], [T('טרנגירי', 'Tarangire'), stay('tarangire'), 2], [T('נגורונגורו', 'Ngorongoro'), stay('ngorongoro'), 2], [T('סרנגטי', 'Serengeti'), stay('serengeti'), 3], [T('זנזיבר', 'Zanzibar'), stay('zanzibar'), 3]]
        .map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td><td class="num">' + r[2] + (r[2] === 1 ? T(' לילה', ' night') : T(' לילות', ' nights')) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' +
      '<h3 style="margin-top:28px">' + T('יום אחר יום', 'Day by day') + '</h3><ol class="days list-clean">' +
      I.itinerary.map(function (d) { return '<li class="day"><div class="when">' + esc(d[0].replace(/\D+/, '')) + '</div><div><h3>' + esc(d[1]) + '</h3><p>' + esc(d[2]) + '</p></div></li>'; }).join('') + '</ol>' +
      '<h3>' + T('כלול', 'Included') + '</h3><ul class="list-clean ticks">' + I.inclusions.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<p class="statement" style="font-size:clamp(26px,3vw,38px);margin-top:24px">' + rng(cell[0], cell[1]) + '</p>' +
      '<p class="small muted">' + T('הערכה אינדיקטיבית לכל ההרכב, כולל טיסות מישראל. אינה הצעת מחיר. הלודג׳ים הם הצעה ראשונית ותלויים בזמינות. נוצר ב־', 'Indicative estimate for the whole party, including flights from Israel. Not a quote. Lodges are a first suggestion, subject to availability. Generated on ') + new Date().toLocaleDateString(he ? 'he-IL' : 'en-GB') + '.</p>' +
      (preview ? '' : '<button class="btn ghost no-print" type="button" onclick="window.print()">' + T('הדפסה או שמירה כ־PDF', 'Print or save as PDF') + '</button>') +
      '</article>';
    out.hidden = false; out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
})();
