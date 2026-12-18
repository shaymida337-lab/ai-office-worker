// Shared behaviour: header state, mobile menu, route map, season guide and gallery.
(function () {
  'use strict';
  var head = document.querySelector('[data-head]');
  if (head && head.classList.contains('on-scene')) {
    var onScroll = function () { head.classList.toggle('scrolled', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open'); btn.setAttribute('aria-expanded', String(open));
      if (head) head.classList.toggle('scrolled', open || window.scrollY > 40);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); } });
  }

  // Route map: tie the pins to the list
  document.querySelectorAll('[data-map]').forEach(function (map) {
    var items = map.querySelectorAll('.stops li'), pins = map.querySelectorAll('.pin');
    function pick(i) {
      items.forEach(function (li, j) { li.classList.toggle('on', j === i); });
      pins.forEach(function (p, j) { var c = p.querySelector('circle'); c.setAttribute('fill', j === i ? '#b8914f' : '#173726'); c.setAttribute('r', j === i ? '22' : '17'); });
    }
    items.forEach(function (li, i) {
      li.addEventListener('click', function () { pick(i); });
      li.addEventListener('focus', function () { pick(i); });
      li.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' && items[i + 1]) { e.preventDefault(); items[i + 1].focus(); } if (e.key === 'ArrowUp' && items[i - 1]) { e.preventDefault(); items[i - 1].focus(); } });
    });
    pins.forEach(function (p, i) { p.style.cursor = 'pointer'; p.addEventListener('click', function () { pick(i); items[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }); });
    pick(0);
  });

  // Season guide
  document.querySelectorAll('[data-season]').forEach(function (box) {
    var data = JSON.parse(box.querySelector('[data-season-data]').textContent);
    var btns = box.querySelectorAll('[data-m]');
    function show(m) {
      var s = data.seasons[m - 1], tx = data.text;
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.dataset.m) === m)); });
      box.querySelector('[data-s-zone]').textContent = tx.zones[s.zone];
      box.querySelector('[data-s-month]').textContent = tx.months[m - 1];
      box.querySelector('[data-s-note]').textContent = tx.notes[m];
      [s.herd, s.weather, s.crowds, s.price].forEach(function (v, i) { box.querySelector('[data-s-meter="' + i + '"]').style.width = (v * 20) + '%'; });
    }
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { show(Number(b.dataset.m)); });
      b.addEventListener('keydown', function (e) {
        var dir = document.dir === 'rtl' ? -1 : 1, n = null;
        if (e.key === 'ArrowRight') n = i + dir; if (e.key === 'ArrowLeft') n = i - dir;
        if (n !== null && btns[n]) { e.preventDefault(); btns[n].focus(); show(n + 1); }
      });
    });
    show(new Date().getMonth() + 1 > 0 ? 8 : 8);
  });

  // Gallery scroller with buttons and arrow keys
  document.querySelectorAll('[data-gallery]').forEach(function (g) {
    var ctrl = g.previousElementSibling && g.previousElementSibling.querySelector('.gal-ctrl');
    var rtl = getComputedStyle(g).direction === 'rtl';
    function step(d) { var card = g.firstElementChild; var w = card ? card.getBoundingClientRect().width + 20 : 300; g.scrollBy({ left: (rtl ? -1 : 1) * d * w, behavior: 'smooth' }); }
    if (ctrl) ctrl.querySelectorAll('[data-gal]').forEach(function (b) { b.addEventListener('click', function () { step(Number(b.dataset.gal)); }); });
    g.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); step(rtl ? -1 : 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); step(rtl ? 1 : -1); } });
  });
})();

// Remember a manual language choice (cookie read by the root redirect rule; never blocks explicit /he/ or /en/ links).
(function () {
  var a = document.querySelectorAll('a.lang[hreflang]');
  Array.prototype.forEach.call(a, function (l) {
    l.addEventListener('click', function () {
      var t = l.getAttribute('hreflang'), o = t === 'he' ? 'en' : 'he', base = '; path=/; SameSite=Lax; Secure';
      document.cookie = 'nyikara_lang_' + t + '=1; max-age=31536000' + base;
      document.cookie = 'nyikara_lang_' + o + '=; max-age=0' + base;
      try { localStorage.setItem('nyikara_lang', t); } catch (e) { }
    });
  });
})();
(function () { // load the shared photo viewer on pages with supplier-media photos that do not already include it
  if (document.querySelector('script[src*="lightbox.js"]') || !document.querySelector('figure.plate img[src*="/assets/media/"]')) return;
  var s = document.createElement('script'); s.src = '/assets/js/lightbox.js'; s.defer = true; document.head.appendChild(s);
})();
