// Lead intake switch. Does NOTHING unless the page carries <meta name="nyikara-leads" content="netlify"> (added only after owner approval
// and a verified inbox). Then it enables the enquiry forms and shows the customer address. Bookings and payments are not involved.
(function () {
  'use strict';
  var m = document.querySelector('meta[name="nyikara-leads"]');
  if (!m || !m.content) return;
  document.querySelectorAll('form#contact-form, form#planner').forEach(function (f) {
    f.querySelectorAll('[disabled]').forEach(function (el) { el.removeAttribute('disabled'); });
  });
  document.querySelectorAll('[data-lead-closed]').forEach(function (el) { el.hidden = true; });
  document.querySelectorAll('[data-lead-email]').forEach(function (el) { el.hidden = false; });
})();
