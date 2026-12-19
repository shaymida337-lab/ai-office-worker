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
    if (s.status === 'confirmed' && String(s.to).slice(0, 10) <= new Date().toISOString().slice(0, 10)) {
      var f = el('form', '', 'rev-form'); f.appendChild(el('h3', T('איך היה השהות? כתבו ביקורת', 'How was your stay? Write a review')));
      f.appendChild(el('p', T('הביקורת תפורסם אחרי בדיקה, כביקורת של אורח מאומת של NYIKARA.', 'Your review is published after a check, as a verified NYIKARA guest review.'), 'small'));
      var sel = {}; [['rating', T('דירוג כללי', 'Overall'), true], ['cleanliness', T('ניקיון', 'Cleanliness')], ['location', T('מיקום', 'Location')], ['service', T('שירות', 'Service')], ['value', T('תמורה למחיר', 'Value for money')]].forEach(function (k) {
        var l = el('label', k[1] + ' '), d = el('select'); if (!k[2]) d.appendChild(new Option('-', '')); [5, 4, 3, 2, 1].forEach(function (n) { d.appendChild(new Option(String(n), String(n))); }); l.appendChild(d); f.appendChild(l); f.appendChild(document.createTextNode(' ')); sel[k[0]] = d; });
      var ti = el('input'); ti.maxLength = 120; ti.placeholder = T('כותרת (לא חובה)', 'Title (optional)'); ti.setAttribute('aria-label', ti.placeholder);
      var bo = el('textarea'); bo.rows = 5; bo.maxLength = 2000; bo.required = true; bo.minLength = 10; bo.placeholder = T('מה אהבתם ומה אפשר לשפר', 'What you liked and what could be better'); bo.setAttribute('aria-label', bo.placeholder);
      var sb = el('button', T('שליחת ביקורת', 'Send review'), 'btn'); sb.type = 'submit'; var rm = el('p', '', 'small'); rm.setAttribute('role', 'status');
      f.appendChild(el('br')); f.appendChild(ti); f.appendChild(el('br')); f.appendChild(bo); f.appendChild(el('br')); f.appendChild(sb); f.appendChild(rm);
      f.addEventListener('submit', function (e) { e.preventDefault(); sb.disabled = true;
        var body = { token: token, rating: +sel.rating.value, body: bo.value }; if (ti.value.trim()) body.title = ti.value.trim();
        ['cleanliness', 'location', 'service', 'value'].forEach(function (k) { if (sel[k].value) body[k] = +sel[k].value; });
        fetch('/api/catalog/public/review-submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }).then(function (j) { j = (j && j.result) || j;
          if (j.ok) { f.textContent = ''; f.appendChild(el('p', T('תודה! הביקורת התקבלה ותפורסם אחרי בדיקה.', 'Thank you! Your review was received and will be published after a check.'))); }
          else { sb.disabled = false; rm.textContent = j.reason === 'already_reviewed' ? T('כבר שלחתם ביקורת על שהות זו.', 'You have already reviewed this stay.') : T('לא ניתן לשלוח ביקורת כרגע.', 'A review cannot be sent right now.'); } }).catch(function () { sb.disabled = false; rm.textContent = T('השליחה נכשלה. נסו שוב.', 'Sending failed. Please try again.'); }); });
      nodes.push(f);
    }
    nodes.push(msg); put.apply(null, nodes);
  }
  function load() { api('/api/catalog/public/availability-status').then(render).catch(function (e) { put(el('p', e === 404 ? T('הבקשה לא נמצאה.', 'We could not find this request.') : T('הטעינה נכשלה. נסו שוב בעוד רגע.', 'Loading failed. Please try again shortly.'))); }); }
  load();
})();
