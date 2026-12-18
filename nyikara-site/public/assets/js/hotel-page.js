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
