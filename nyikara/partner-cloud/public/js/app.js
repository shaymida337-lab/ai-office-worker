// NYIKARA Partner Cloud — progressive enhancement only. Every action also works without JS
// except the Concierge chat, which degrades to the full-page Concierge form.
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var csrf = ($('meta[name=csrf]') || {}).content || '';
  var rtl = document.documentElement.dir === 'rtl';

  // Mobile menu
  var side = $('#side'), scrim;
  $$('[data-menu]').forEach(function (b) {
    b.addEventListener('click', function () {
      var open = !side.classList.contains('open');
      side.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open));
      if (open) { scrim = document.createElement('div'); scrim.className = 'scrim'; scrim.onclick = function () { b.click(); }; document.body.appendChild(scrim); }
      else if (scrim) { scrim.remove(); scrim = null; }
    });
  });

  // Copy buttons
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var src = document.getElementById(b.getAttribute('data-copy'));
      var text = src ? (src.value || src.textContent) : '';
      navigator.clipboard.writeText(text).then(function () { var o = b.innerHTML; b.textContent = b.getAttribute('data-done') || '✓'; setTimeout(function () { b.innerHTML = o; }, 1600); });
    });
  });
  // Confirm
  $$('form[data-confirm]').forEach(function (f) { f.addEventListener('submit', function (e) { if (!confirm(f.getAttribute('data-confirm'))) e.preventDefault(); }); });
  // Print
  $$('[data-print]').forEach(function (b) { b.addEventListener('click', function () { window.print(); }); });
  // Busy state on submit
  $$('form').forEach(function (f) { f.addEventListener('submit', function () { var b = f.querySelector('button[type=submit],button:not([type])'); if (b && !f.hasAttribute('data-nobusy')) { b.setAttribute('aria-busy', 'true'); setTimeout(function () { b.disabled = true; }, 0); } }); });

  // Logo upload -> validated data URL (server validates again)
  $$('input[type=file][data-logo]').forEach(function (inp) {
    inp.addEventListener('change', function () {
      var f = inp.files[0]; var out = document.getElementById(inp.getAttribute('data-logo'));
      if (!f) return;
      if (f.size > 200 * 1024) { alert(inp.getAttribute('data-too-big')); inp.value = ''; return; }
      var r = new FileReader(); r.onload = function () { out.value = r.result; var pv = document.getElementById('logo-preview'); if (pv) { pv.src = r.result; pv.hidden = false; } }; r.readAsDataURL(f);
    });
  });

  // Quote form: rooms builder
  var rooms = $('[data-rooms]');
  if (rooms) {
    var tpl = $('#room-tpl');
    var renum = function () { $$('.room', rooms).forEach(function (r, i) { $('.rn', r).textContent = String(i + 1); $$('[data-name]', r).forEach(function (el) { el.name = el.getAttribute('data-name').replace('#', i); }); }); };
    $('[data-add-room]').addEventListener('click', function () { if ($$('.room', rooms).length >= 6) return; rooms.appendChild(tpl.content.cloneNode(true)); renum(); });
    rooms.addEventListener('click', function (e) { var x = e.target.closest('[data-del-room]'); if (x && $$('.room', rooms).length > 1) { x.closest('.room').remove(); renum(); } });
    renum();
  }

  // Draft autosave for long forms (prevents data loss); cleared on successful submit
  $$('form[data-draft]').forEach(function (f) {
    var key = 'pc-draft:' + f.getAttribute('data-draft');
    try { var d = JSON.parse(localStorage.getItem(key) || 'null'); if (d) Object.keys(d).forEach(function (k) { var el = f.elements[k]; if (el && !el.value && el.type !== 'hidden' && el.type !== 'file') el.value = d[k]; }); } catch (e) {}
    f.addEventListener('input', function () { var o = {}; Array.prototype.forEach.call(f.elements, function (el) { if (el.name && el.type !== 'hidden' && el.type !== 'password' && el.type !== 'file' && el.type !== 'checkbox') o[el.name] = el.value; }); try { localStorage.setItem(key, JSON.stringify(o)); } catch (e) {} });
    f.addEventListener('submit', function () { try { localStorage.removeItem(key); } catch (e) {} });
  });

  // Concierge drawer
  var cc = $('#cc'), chat = $('#cc-chat'), form = $('#cc-form');
  if (!cc) return;
  var lastFocus;
  var open = function () { lastFocus = document.activeElement; cc.classList.add('open'); cc.setAttribute('aria-hidden', 'false'); setTimeout(function () { $('#cc-in').focus(); }, 50); };
  var close = function () { cc.classList.remove('open'); cc.setAttribute('aria-hidden', 'true'); if (lastFocus) lastFocus.focus(); };
  $$('[data-cc-open]').forEach(function (b) { b.addEventListener('click', open); });
  $$('[data-cc-close]').forEach(function (b) { b.addEventListener('click', close); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cc.classList.contains('open')) close(); });
  var esc = function (s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; };
  var safeHref = function (u) { return /^(https:\/\/|\/partners\/)/.test(u || '') ? u : '#'; };
  var add = function (role, data) {
    var el = document.createElement('div'); el.className = 'msg ' + role;
    var html = esc(data.text);
    if (data.sources && data.sources.length) html += '<div class="src">' + data.sources.map(function (s) { return (s.url ? '<a href="' + esc(safeHref(s.url)) + '" target="_blank" rel="noopener">' + esc(s.label) + '</a>' : esc(s.label)) + (s.verified_at ? ' · ' + esc(s.verified_at) : ''); }).join('<br>') + '</div>';
    if (data.actions && data.actions.length) html += '<div class="acts">' + data.actions.map(function (a) { return '<a class="btn sm secondary" href="' + esc(safeHref(a.href)) + '">' + esc(a.label) + '</a>'; }).join('') + '</div>';
    el.innerHTML = html; chat.appendChild(el); chat.scrollTop = chat.scrollHeight; return el;
  };
  var send = function (text) {
    if (!text.trim()) return;
    add('u', { text: text });
    var wait = add('a', { text: '…' }); wait.innerHTML = '<span class="spinner" aria-label="loading"></span>';
    fetch('/partners/api/concierge', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify({ message: text, page: location.pathname }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) { wait.remove(); add('a', res.j || { text: 'Error' }); })
      .catch(function () { wait.remove(); add('a', { text: rtl ? 'שגיאת רשת. נסו שוב.' : 'Network error. Please try again.' }); });
  };
  form.addEventListener('submit', function (e) { e.preventDefault(); var ta = $('#cc-in'); var v = ta.value; ta.value = ''; send(v); });
  $('#cc-in').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  chat.addEventListener('click', function (e) { var b = e.target.closest('[data-prompt]'); if (b) send(b.getAttribute('data-prompt')); });
  $$('[data-ask]').forEach(function (b) { b.addEventListener('click', function () { open(); send(b.getAttribute('data-ask')); }); });
})();
// Auto-submit selects (CSP-safe replacement for inline onchange handlers)
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('select[data-autosubmit]'), function (s) { s.addEventListener('change', function () { s.form.submit(); }); });
})();
