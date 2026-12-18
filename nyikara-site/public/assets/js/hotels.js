// Hotels hub: lists every approved hotel on entry, filters client-side. No prices or availability are invented.
(function () {
  'use strict';
  var root = document.querySelector('[data-hotels]');
  if (!root) return;
  var he = document.documentElement.lang === 'he', lang = he ? 'he' : 'en';
  var T = function (h, e) { return he ? h : e; };
  var REG = { arusha: T('ארושה', 'Arusha'), tarangire: T('טרנגירי ומניארה', 'Tarangire & Manyara'), ngorongoro: T('נגורונגורו וקראטו', 'Ngorongoro & Karatu'), serengeti: T('סרנגטי', 'Serengeti'), zanzibar: T('זנזיבר', 'Zanzibar') };
  var form = root.querySelector('form'), status = root.querySelector('[data-status]');
  var gridA = root.querySelector('[data-approved]'), gridB = root.querySelector('[data-more]');
  var headA = root.querySelector('[data-approved-head]'), headB = root.querySelector('[data-more-head]');
  var note = root.querySelector('[data-budget-note]');
  var norm = function (s) { return String(s).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase(); };
  var el = function (t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; };
  var hotels = [];
  var qs = new URLSearchParams(location.search);
  ['q', 'region', 'from', 'to', 'guests', 'budget'].forEach(function (k) { if (qs.get(k) && form.elements[k]) form.elements[k].value = qs.get(k).slice(0, 100); });
  var mf = root.querySelector('[data-more-filters]');
  if (mf && (matchMedia('(min-width: 701px)').matches || qs.get('from') || qs.get('to') || qs.get('guests') || qs.get('budget'))) mf.open = true;
  var otherLang = document.querySelector('.site-head .lang');

  function tripQuery() {
    var p = new URLSearchParams(), f = form.elements;
    ['from', 'to', 'guests'].forEach(function (k) { if (f[k].value) p.set(k, f[k].value); });
    return p.toString();
  }
  function card(h) {
    var a = el('article', 'hotel-card' + (h.approved ? ' is-approved' : ''));
    var m = el('div', 'hotel-media');
    if (h.photo) { var i = el('img'); i.src = h.photo; i.alt = h.name; i.loading = 'lazy'; i.decoding = 'async'; i.width = 640; i.height = 400; m.appendChild(i); }
    else m.appendChild(el('span', 'hotel-ph', REG[h.region] || 'Tanzania'));
    a.appendChild(m);
    var b = el('div', 'hotel-body');
    b.appendChild(el('span', 'kicker', (REG[h.region] || 'Tanzania')));
    var t = el('h3'), l = el('a'); l.href = h.path[lang]; l.appendChild(el('bdi', '', h.name)); t.appendChild(l); b.appendChild(t);
    var facts = el('ul', 'hotel-facts');
    facts.appendChild(el('li', '', h.rating ? T('דירוג: ', 'Rating: ') + h.rating : T('דירוג: טרם אומת', 'Rating: not yet verified')));
    facts.appendChild(el('li', '', h.priceFromUsd ? T('החל מ-', 'From ') + '$' + h.priceFromUsd + T(' ללילה', ' per night') : T('מחיר: לפי בקשה, ללא חיוב', 'Price: on request, no charge')));
    facts.appendChild(el('li', '', h.approved ? T('זמינות: בקשה ללא חיוב, אישור מהמלון', 'Availability: no-charge request, confirmed by the hotel') : T('פרטי המקום בבדיקה', 'Property details under review')));
    b.appendChild(facts);
    var act = el('div', 'hotel-actions');
    var more = el('a', 'btn ghost', T('לעמוד המלון', 'Hotel page')); more.href = h.path[lang]; act.appendChild(more);
    if (h.approved) {
      var q = tripQuery(), r = el('a', 'btn', T('בקשת זמינות', 'Request availability'));
      r.href = h.path[lang] + (q ? '?' + q : '') + '#request-availability'; act.appendChild(r);
    }
    b.appendChild(act); a.appendChild(b); return a;
  }
  function render() {
    var f = form.elements, q = norm(f.q.value.trim()), reg = f.region.value, budget = parseInt(f.budget.value, 10);
    var from = f.from.value, to = f.to.value, bad = from && to && from >= to;
    var list = hotels.filter(function (h) {
      if (reg && h.region !== reg) return false;
      if (q && norm(h.name + ' ' + (REG[h.region] || '') + ' ' + h.region).indexOf(q) < 0) return false;
      if (budget > 0 && h.priceFromUsd && h.priceFromUsd > budget) return false; // only verified prices can be filtered
      return true;
    });
    var A = list.filter(function (h) { return h.approved; }), B = list.filter(function (h) { return !h.approved; });
    gridA.replaceChildren.apply(gridA, A.map(card)); gridB.replaceChildren.apply(gridB, B.map(card));
    headA.hidden = !A.length; headB.hidden = !B.length;
    headA.textContent = T('מלונות מאושרים (', 'Approved hotels (') + A.length + ')';
    headB.textContent = T('מלונות ולודג׳ים נוספים, הפרטים בבדיקה (', 'More hotels and lodges, details under review (') + B.length + ')';
    status.textContent = list.length ? T('מוצגים ', 'Showing ') + list.length + T(' מתוך ', ' of ') + hotels.length + T(' מלונות', ' hotels') + (bad ? ' · ' + T('תאריך היציאה חייב להיות אחרי הכניסה', 'Check-out must be after check-in') : '')
      : T('לא נמצאו מלונות לסינון הזה. נסו אזור אחר או נקו את החיפוש.', 'No hotels match these filters. Try another region or clear the search.');
    note.hidden = !(budget > 0 || from || to || f.guests.value);
    var sp = new URLSearchParams(); ['q', 'region', 'from', 'to', 'guests', 'budget'].forEach(function (k) { if (f[k].value) sp.set(k, f[k].value); });
    history.replaceState(null, '', location.pathname + (sp.toString() ? '?' + sp : ''));
    if (otherLang) otherLang.search = sp.toString() ? '?' + sp : '';
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); render();
    var t = root.querySelector('[data-results-top]'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  form.addEventListener('change', render);
  form.addEventListener('input', function (e) { if (e.target.name === 'q' || e.target.name === 'budget') render(); });
  fetch('/assets/data/hotels.json').then(function (r) { return r.json(); }).then(function (d) { hotels = d.hotels; render(); })
    .catch(function () { status.textContent = T('טעינת המלונות נכשלה. נסו לרענן.', 'Could not load the hotels. Please refresh.'); });
})();
