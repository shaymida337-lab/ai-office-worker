// Hotels hub: lists every approved hotel on entry, filters client-side. No prices or availability are invented.
(function () {
  'use strict';
  var root = document.querySelector('[data-hotels]');
  if (!root) return;
  var he = document.documentElement.lang === 'he', lang = he ? 'he' : 'en';
  var T = function (h, e) { return he ? h : e; };
  var REG = { arusha: T('ארושה', 'Arusha'), tarangire: T('טרנגירי ומניארה', 'Tarangire & Manyara'), ngorongoro: T('נגורונגורו וקראטו', 'Ngorongoro & Karatu'), serengeti: T('סרנגטי', 'Serengeti'), zanzibar: T('זנזיבר', 'Zanzibar') };
  var form = root.querySelector('form'), status = root.querySelector('[data-status]');
  var grid = root.querySelector('[data-approved]');
  var note = root.querySelector('[data-budget-note]');
  var chk = root.querySelector('input[name="photos"]'), sortSel = root.querySelector('select[name="sort"]');
  var norm = function (s) { return String(s).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase(); };
  var el = function (t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; };
  var hotels = [], extra = {}, labels = {};
  var dir = he ? -1 : 1;
  var qs = new URLSearchParams(location.search);
  ['q', 'region', 'from', 'to', 'guests', 'type', 'trip', 'meals'].forEach(function (k) { if (qs.get(k) && form.elements[k]) form.elements[k].value = qs.get(k).slice(0, 100); });
  (qs.get('fac') || '').split(',').forEach(function (v) { Array.prototype.forEach.call(form.querySelectorAll('input[name="fac"]'), function (c) { if (c.value === v) c.checked = true; }); });
  if (['type', 'trip', 'meals', 'fac'].some(function (k) { return qs.get(k); })) { var mo = form.querySelector('.hub-more'); if (mo) mo.open = true; }
  var filt = {};
  if (qs.get('photos')) chk.checked = true;
  if (qs.get('sort') === 'name') sortSel.value = 'name';
  var otherLang = document.querySelector('.site-head .lang');

  function tripQuery() {
    var p = new URLSearchParams(), f = form.elements;
    ['from', 'to', 'guests'].forEach(function (k) { if (f[k].value) p.set(k, f[k].value); });
    return p.toString();
  }
  function media(h, x) {
    var ph = x.photos || [];
    var m = el('div', 'hotel-media'), sl = el('div', 'hotel-slides');
    ph.forEach(function (p, i) {
      var a = el('a'); a.href = h.path[lang]; a.tabIndex = i ? -1 : 0; a.setAttribute('aria-label', h.name);
      var im = el('img'); im.src = p.src; im.alt = p.alt || h.name; im.width = 640; im.height = 480; im.decoding = 'async';
      if (!(h._first)) im.loading = 'lazy'; else im.fetchPriority = 'high';
      a.appendChild(im); sl.appendChild(a);
    });
    m.appendChild(sl);
    if (ph.length > 1) {
      var dots = el('div', 'hotel-dots'); ph.forEach(function (_, i) { dots.appendChild(el('i', i ? '' : 'on')); }); m.appendChild(dots);
      var go = function (d) { sl.scrollBy({ left: d * dir * sl.clientWidth, behavior: 'smooth' }); };
      var pb = el('button', 'hotel-nav p', he ? '›' : '‹'); pb.type = 'button'; pb.setAttribute('aria-label', T('התמונה הקודמת', 'Previous photo')); pb.onclick = function () { go(-1); };
      var nb = el('button', 'hotel-nav n', he ? '‹' : '›'); nb.type = 'button'; nb.setAttribute('aria-label', T('התמונה הבאה', 'Next photo')); nb.onclick = function () { go(1); };
      m.appendChild(pb); m.appendChild(nb);
      m.appendChild(el('span', 'hotel-count', ph.length + ' ' + T('תמונות', 'photos')));
      sl.addEventListener('scroll', function () {
        var i = Math.round(Math.abs(sl.scrollLeft) / sl.clientWidth);
        Array.prototype.forEach.call(dots.children, function (d, j) { d.className = j === i ? 'on' : ''; });
      }, { passive: true });
    }
    return m;
  }
  // NYIKARA's own verified-guest average, shown only for hotels with at least one approved review. Nothing third-party is shown.
  var rated = {};
  function paint() {
    Array.prototype.forEach.call(grid.querySelectorAll('[data-hid]'), function (n) {
      var r = rated[n.getAttribute('data-hid')]; if (!r || n.querySelector('.hotel-rate')) return;
      n.querySelector('.hotel-meta').insertBefore(el('span', 'hotel-rate', '★ ' + r.average + ' (' + r.count + ') · ' + T('אורחי NYIKARA מאומתים', 'verified NYIKARA guests') + ' · '), n.querySelector('.hotel-meta').firstChild);
    });
  }
  function ratings(list) {
    var ids = list.map(function (h) { return h.id; }).filter(function (i) { return !(i in rated); }).slice(0, 60); if (!ids.length) return paint();
    fetch('/api/catalog/public/ratings?ids=' + ids.join(',')).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { j = (j && j.result) || j || {}; ids.forEach(function (i) { rated[i] = j[i] || false; }); paint(); }).catch(function () {});
  }
  function card(h) {
    var x = extra[h.id] || {}, has = !!(x.photos && x.photos.length);
    var a = el('article', 'hotel-card ' + (has ? 'has-photo' : 'no-photo')); a.setAttribute('data-hid', h.id);
    if (has) a.appendChild(media(h, x));
    var b = el('div', 'hotel-body');
    b.appendChild(el('span', 'kicker', REG[h.region] || 'Tanzania'));
    var t = el('h3'), l = el('a'); l.href = h.path[lang]; l.appendChild(el('bdi', '', h.name)); t.appendChild(l); b.appendChild(t);
    if (x.amenities && x.amenities.length) {
      var ul = el('ul', 'hotel-chips');
      x.amenities.forEach(function (k) { if (labels[k]) ul.appendChild(el('li', '', labels[k][lang])); });
      if (x.rooms) ul.appendChild(el('li', '', x.rooms + ' ' + T('סוגי חדרים', 'room types')));
      b.appendChild(ul);
    }
    var meta = el('p', 'hotel-meta');
    if (h.rating) meta.appendChild(el('span', '', T('דירוג ', 'Rating ') + h.rating + ' · '));
    meta.appendChild(el('span', h.priceFromUsd ? 'hotel-price' : '', h.priceFromUsd ? T('החל מ-', 'From ') + '$' + h.priceFromUsd + T(' ללילה', ' / night') : T('מחיר לפי בקשה', 'Price on request')));
    b.appendChild(meta);
    var act = el('div', 'hotel-actions');
    var more = el('a', 'btn ghost', T('לעמוד המלון', 'View hotel')); more.href = h.path[lang]; act.appendChild(more);
    if (h.approved) {
      var q = tripQuery(), r = el('a', 'btn', T('בדיקת זמינות', 'Check availability'));
      r.href = h.path[lang] + (q ? '?' + q : '') + '#request-availability'; act.appendChild(r);
    }
    b.appendChild(act); a.appendChild(b); return a;
  }
  function render() {
    var f = form.elements, q = norm(f.q.value.trim()), reg = f.region.value;
    var from = f.from.value, to = f.to.value, bad = from && to && from >= to;
    var list = hotels.filter(function (h) {
      if (reg && h.region !== reg) return false;
      if (q && norm(h.name + ' ' + (REG[h.region] || '') + ' ' + h.region).indexOf(q) < 0) return false;
      if (chk.checked && !(extra[h.id] && extra[h.id].photos)) return false;
      var ft = filt[h.id] || {}, facs = Array.prototype.filter.call(form.querySelectorAll('input[name="fac"]'), function (c) { return c.checked; }).map(function (c) { return c.value; });
      if (f.type.value && ft.type !== f.type.value) return false;
      if (f.trip.value && ft.trip !== f.trip.value) return false;
      if (f.meals.value && (ft.meals || []).indexOf(f.meals.value) < 0) return false;
      for (var i = 0; i < facs.length; i++) if ((ft.a || []).indexOf(facs[i]) < 0) return false;
      return true;
    });
    var tier = function (h) { return extra[h.id] ? extra[h.id].tier : 3; };
    list.sort(function (a, b) {
      if (sortSel.value === 'name') return a.name.localeCompare(b.name);
      return tier(a) - tier(b) || a.name.localeCompare(b.name);
    });
    if (list[0]) list[0]._first = true;
    grid.replaceChildren.apply(grid, list.map(card));
    ratings(list);
    status.textContent = list.length ? list.length + T(' מלונות', ' hotels') + (bad ? ' · ' + T('תאריך היציאה חייב להיות אחרי הכניסה', 'Check-out must be after check-in') : '')
      : T('לא נמצאו מלונות לסינון הזה. נסו יעד אחר או נקו את החיפוש.', 'No hotels match these filters. Try another destination or clear the search.');
    note.hidden = !(from || to || f.guests.value);
    var sp = new URLSearchParams(); ['q', 'region', 'from', 'to', 'guests'].forEach(function (k) { if (f[k].value) sp.set(k, f[k].value); });
    ['type', 'trip', 'meals'].forEach(function (k) { if (f[k].value) sp.set(k, f[k].value); });
    var fc = Array.prototype.filter.call(form.querySelectorAll('input[name="fac"]'), function (c) { return c.checked; }).map(function (c) { return c.value; }); if (fc.length) sp.set('fac', fc.join(','));
    if (chk.checked) sp.set('photos', '1'); if (sortSel.value !== 'rec') sp.set('sort', sortSel.value);
    history.replaceState(null, '', location.pathname + (sp.toString() ? '?' + sp : ''));
    if (otherLang) otherLang.search = sp.toString() ? '?' + sp : '';
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); render(); });
  form.addEventListener('change', render);
  chk.addEventListener('change', render); sortSel.addEventListener('change', render);
  form.addEventListener('input', function (e) { if (e.target.name === 'q') render(); });
  Promise.all([fetch('/assets/data/hotels.json').then(function (r) { return r.json(); }), fetch('/assets/data/hotels-extra.json').then(function (r) { return r.json(); }), fetch('/assets/data/hotel-filters.json').then(function (r) { return r.json(); }).catch(function () { return { hotels: {} }; })]).then(function (r) { hotels = r[0].hotels; extra = r[1].hotels; labels = r[1].labels; filt = r[2].hotels || {}; render(); })
    .catch(function () { status.textContent = T('טעינת המלונות נכשלה. נסו לרענן.', 'Could not load the hotels. Please refresh.'); });
})();
