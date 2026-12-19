// Hotel page: click-to-load map (no third-party request until clicked); active section highlight in the sub-nav.
(function () {
  'use strict';
  Array.prototype.forEach.call(document.querySelectorAll('[data-showmap]'), function (b) {
    b.addEventListener('click', function () {
      var box = b.closest('[data-map]'), f = document.createElement('iframe');
      f.src = box.getAttribute('data-map'); f.loading = 'lazy'; f.title = b.textContent; f.referrerPolicy = 'no-referrer';
      box.appendChild(f); b.hidden = true;
    });
  });
  if (window.matchMedia && window.matchMedia('(min-width: 768px)').matches) Array.prototype.forEach.call(document.querySelectorAll('details.hp-more'), function (d) { d.open = true; });
  var wide = window.matchMedia && window.matchMedia('(min-width: 768px)').matches;
  Array.prototype.forEach.call(document.querySelectorAll('details.hp-fold'), function (d) { if (wide) d.open = true; });
  function openFor(hash) { var t = hash && document.getElementById(hash.slice(1)); var d = t && t.closest && t.closest('details.hp-fold'); if (d) d.open = true; }
  openFor(location.hash); window.addEventListener('hashchange', function () { openFor(location.hash); });
  Array.prototype.forEach.call(document.querySelectorAll('.hp-nav a'), function (a) { a.addEventListener('click', function () { openFor(a.getAttribute('href')); }); });
})();

// NYIKARA's own verified-guest reviews: shown only when at least one approved review exists. No third-party ratings are displayed or merged.
(function () {
  var sec = document.getElementById('hp-rev'), box = document.querySelector('[data-avail-property]'); if (!sec || !box) return;
  var he = document.documentElement.lang === 'he', T = function (h, e) { return he ? h : e; };
  var el = function (t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; };
  fetch('/api/catalog/public/reviews?id=' + encodeURIComponent(box.getAttribute('data-avail-property'))).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    j = j && (j.result || j); if (!j || !j.count) return;
    var w = el('div', 'hp-own'); w.appendChild(el('h3', '', T('ביקורות אורחי NYIKARA', 'NYIKARA guest reviews')));
    w.appendChild(el('p', 'hp-own-score', '★ ' + j.average + ' / 5 · ' + j.count + T(' ביקורות מאומתות', ' verified reviews')));
    w.appendChild(el('p', 'small', T('ביקורות מאורחים ששהו בפועל דרך NYIKARA. כל ביקורת נבדקת לפני פרסום. הציון מחושב מהן בלבד.', 'Reviews from guests who stayed through NYIKARA. Each is checked before publishing. The score uses these reviews only.')));
    var cats = { cleanliness: T('ניקיון', 'Cleanliness'), location: T('מיקום', 'Location'), service: T('שירות', 'Service'), value: T('תמורה למחיר', 'Value') };
    var ul = el('ul', 'hp-own-cats'); Object.keys(cats).forEach(function (k) { if (j.categories && j.categories[k]) ul.appendChild(el('li', '', cats[k] + ' ' + j.categories[k])); }); if (ul.children.length) w.appendChild(ul);
    j.reviews.forEach(function (v) { var a = el('article', 'hp-own-rev'); a.appendChild(el('p', 'hp-own-meta', '★ ' + v.rating + ' · ' + v.name + ' · ' + v.stay));
      if (v.title) a.appendChild(el('strong', '', v.title)); a.appendChild(el('p', '', v.body));
      if (v.reply) { var r = el('p', 'hp-own-reply'); r.appendChild(el('strong', '', T('תגובת המלון: ', 'Hotel reply: '))); r.appendChild(document.createTextNode(v.reply)); a.appendChild(r); } w.appendChild(a); });
    var h = sec.querySelector('h2'); h.parentNode.insertBefore(w, h.nextSibling);
  }).catch(function () {});
})();

// Mobile: a persistent "check availability" bar (as on major booking sites), hidden while the request form itself is on screen.
(function () {
  var target = document.getElementById('request-availability'); if (!target || target.hasAttribute('data-closed') || !window.IntersectionObserver) return;
  var he = document.documentElement.lang === 'he';
  var a = document.createElement('a'); a.className = 'hp-cta'; a.href = '#request-availability'; a.hidden = true;
  a.textContent = he ? 'בדיקת זמינות (ללא חיוב)' : 'Check availability (no charge)'; document.body.appendChild(a);
  new IntersectionObserver(function (e) { a.hidden = e[0].isIntersecting; }, { threshold: 0.05 }).observe(target);
})();
