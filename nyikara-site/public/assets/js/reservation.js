// Customer reservation page: status by token, confirm (no charge) and cancel. The token is the only credential; it is never logged or sent elsewhere.
(function () {
  var root = document.querySelector('[data-reservation]'); if (!root) return;
  var he = document.documentElement.lang === 'he', T = function (h, e) { return he ? h : e; };
  var token = new URLSearchParams(location.search).get('token') || '';
  if (!token) { try { var last = localStorage.getItem('nyikara_last_request'); if (last) { location.replace(last); return; } } catch (e) {} }
  var el = function (tag, text, cls) { var n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
  var put = function () { root.textContent = ''; for (var i = 0; i < arguments.length; i++) root.appendChild(typeof arguments[i] === 'string' ? document.createTextNode(arguments[i]) : arguments[i]); };
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) { put(el('p', T('הקישור אינו תקין. פתחו אותו מחדש מהמייל שקיבלתם.', 'This link is not valid. Please open it again from your email.'))); return; }
  var STATUS = {
    new: [T('ממתין לתשובת המלון', 'Waiting for the hotel to reply'), T('הבקשה נשלחה למלון. נעדכן אותך ברגע שיגיע מענה. לא בוצע חיוב.', 'Your request has been sent to the hotel. We will update you as soon as it replies. Nothing has been charged.')],
    approved: [T('המלון השיב שיש זמינות', 'The hotel says it is available'), T('לאישור השריון לחצו על הכפתור. זה עדיין לא חיוב: המלון ישלח אישור בכתב, תנאים והוראות תשלום משלו, ורק אחריהם ההזמנה סופית.', 'Press the button to confirm your reservation. This is still not a charge: the hotel will send its written confirmation, terms and its own payment instructions, and only then is the booking final.')],
    confirmed: [T('השריון אושר על ידך', 'You confirmed the reservation'), T('ביקשנו מהמלון אישור בכתב, תנאים והוראות תשלום, ונעביר אליך אותם ברגע שיגיעו. לא בוצע חיוב דרך האתר.', 'We asked the hotel for its written confirmation, terms and payment instructions and will pass them to you as soon as they arrive. Nothing was charged through this site.')],
    declined: [T('אין זמינות בתאריכים שביקשת', 'Not available for your dates'), T('נשמח להציע חלופות: כתבו לנו בכתובת hello@nyikara.com.', 'We would be glad to suggest alternatives: write to hello@nyikara.com.')],
    cancelled: [T('הבקשה בוטלה', 'Request cancelled'), T('הבקשה בוטלה ולא בוצע חיוב.', 'The request was cancelled and nothing was charged.')],
    expired: [T('הבקשה פגה', 'Request expired'), T('אפשר להגיש בקשה חדשה בכל עת.', 'You can submit a new request at any time.')]
  };
  function api(path, body) {
    var o = body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: token }) } : {};
    return fetch(path + (body ? '' : '?token=' + encodeURIComponent(token)), o).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }).then(function (j) { return (j && j.result) || j; });
  }
  function render(s) {
    var st = STATUS[s.status] || [s.status, ''];
    var nodes = [el('h2', s.property), el('p', s.from + ' → ' + s.to + ' · ' + s.adults + T(' מבוגרים', ' adults') + (s.children ? ', ' + s.children + T(' ילדים', ' children') : '')),
      el('p', st[0], 'kicker'), el('p', st[1])];
    var msg = el('p', '', 'small'); msg.setAttribute('role', 'status');
    if (s.canConfirm) {
      var c = el('button', T('אישור השריון (ללא חיוב)', 'Confirm reservation (no charge)'), 'btn'); c.type = 'button';
      c.addEventListener('click', function () { c.disabled = true; api('/api/catalog/public/availability-confirm', true).then(function (r) { if (!r.changed && r.status !== 'confirmed') { msg.textContent = T('לא ניתן לאשר כרגע: נדרש אימות מחדש מול המלון. נחזור אליך.', 'This cannot be confirmed right now: the hotel needs to re-verify. We will come back to you.'); } load(); }).catch(function () { c.disabled = false; msg.textContent = T('הפעולה נכשלה. נסו שוב.', 'That did not work. Please try again.'); }); });
      nodes.push(c);
    }
    if (s.canCancel) {
      var x = el('button', T('ביטול הבקשה', 'Cancel request'), 'btn ghost'); x.type = 'button';
      x.addEventListener('click', function () { if (!confirm(T('לבטל את הבקשה?', 'Cancel this request?'))) return; x.disabled = true; api('/api/catalog/public/availability-cancel', true).then(load).catch(function () { x.disabled = false; msg.textContent = T('הפעולה נכשלה. נסו שוב.', 'That did not work. Please try again.'); }); });
      nodes.push(' ', x);
    }
    nodes.push(msg); put.apply(null, nodes);
  }
  function load() { api('/api/catalog/public/availability-status').then(render).catch(function (e) { put(el('p', e === 404 ? T('הבקשה לא נמצאה.', 'We could not find this request.') : T('הטעינה נכשלה. נסו שוב בעוד רגע.', 'Loading failed. Please try again shortly.'))); }); }
  load();
})();
