// Budget planner: compares the visitor's budget with published MARKET ranges. Never shows a NYIKARA price.
(function () {
  'use strict';
  var root = document.querySelector('[data-budget]'); if (!root) return;
  var he = root.getAttribute('data-lang') === 'he';
  var T = function (h, e) { return he ? h : e; };
  var D = JSON.parse(document.getElementById('budget-data').textContent);
  var $ = function (id) { return document.getElementById(id); };
  var usd = function (n) { return '⁦$' + Math.round(n).toLocaleString('en') + '⁩'; };
  function render() {
    var total = Math.max(0, Number($('b-total').value) || 0), pax = Math.max(1, Number($('b-pax').value) || 1), days = Math.max(1, Number($('b-days').value) || 1);
    var flights = $('b-flights').value === '1';
    var pp = total / D.fx / pax;
    root.querySelector('[data-b-pp]').textContent = usd(pp) + T(' לאדם', ' per person');
    root.querySelector('[data-b-ppd]').textContent = T('כ־', 'about ') + usd(pp / days) + T(' לאדם ליום', ' per person per day') + (flights ? T(' (כולל טיסות)', ' (incl. flights)') : '');
    var rows = D.market.map(function (m) {
      var comparable = (m.id === 'il_group') === flights;
      var pos = pp < m.lo ? T('מתחת לטווח', 'below the range') : pp > m.hi ? T('מעל הטווח', 'above the range') : T('בתוך הטווח', 'within the range');
      return '<li><b>' + (he ? m.he : m.en) + '</b><br>' + usd(m.lo) + '–' + usd(m.hi) + T(' לאדם · ', ' pp · ') + pos + (comparable ? '' : T(' (בסיס שונה: טיסות)', ' (different basis: flights)')) + '</li>';
    }).join('');
    var tip = pp / days < 250 ? T('תקציב כזה מתאים בשוק בעיקר לטיולים מאורגנים או לספארי בסיסי. נשמח לומר בכנות אם ספארי פרטי יוקרתי מתאים.', 'In the market this budget mostly fits group tours or a basic safari. We will tell you honestly whether a private luxury safari fits.')
      : T('נבדוק מול הספקים איזו רמת לינה ואורך מסלול מתאימים לתקציב, ונחזור עם הצעה מאומתת.', 'We will check with suppliers which lodge level and route length fit this budget, and come back with a verified proposal.');
    root.querySelector('[data-b-out]').innerHTML = '<ul class="list-clean" style="margin:14px 0">' + rows + '</ul><p class="small">' + tip + '</p>';
  }
  var used = false; root.addEventListener('input', function () { if (!used && window.nyikaraTrack) { used = true; window.nyikaraTrack('calculator_used', { tool: 'budget' }); } });
  root.addEventListener('input', render); root.addEventListener('change', render); render();
})();
