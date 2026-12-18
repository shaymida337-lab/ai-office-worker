// Catalog filter: show journeys by audience.
(function () {
  'use strict';
  var bar = document.querySelector('[data-filter]'); if (!bar) return;
  var cards = document.querySelectorAll('[data-cards] .card');
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('[data-f]'); if (!b) return;
    bar.querySelectorAll('[data-f]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    var f = b.getAttribute('data-f');
    cards.forEach(function (c) { c.hidden = f !== 'all' && (' ' + c.getAttribute('data-aud') + ' ').indexOf(' ' + f + ' ') === -1; });
  });
})();
