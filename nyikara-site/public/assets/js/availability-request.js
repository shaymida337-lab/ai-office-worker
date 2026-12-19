// No-charge availability request. Sends no price and makes no booking. Posts to the engine and, as a team notification, to the existing Netlify lead form.
(function () {
  'use strict';
  var box = document.querySelector('[data-avail-property]');
  if (!box) return;
  var he = document.documentElement.lang === 'he';
  var T = function (h, e) { return he ? h : e; };
  var pid = box.getAttribute('data-avail-property'), pname = box.getAttribute('data-avail-name') || '';
  var today = new Date().toISOString().slice(0, 10);
  box.innerHTML =
    '<h2>' + T('בקשת זמינות, ללא חיוב', 'Availability request, no charge') + '</h2>' +
    '<p class="small muted">' + T('זו בקשה בלבד: אין הזמנה, אין תשלום ואין מחיר מוצג. נחזור אליכם לאחר שהמקום יאשר.', 'This is a request only: no booking, no payment and no price shown. We reply after the property confirms.') + '</p>' +
    '<form id="avail-form" novalidate style="display:grid;gap:10px;max-width:520px">' +
    '<label>' + T('צ׳ק-אין', 'Check-in') + ' <input type="date" name="from" min="' + today + '" required></label>' +
    '<label>' + T('צ׳ק-אאוט', 'Check-out') + ' <input type="date" name="to" min="' + today + '" required></label>' +
    '<label>' + T('מבוגרים', 'Adults') + ' <input type="number" name="adults" min="1" max="20" value="2" required></label>' +
    '<label>' + T('ילדים', 'Children') + ' <input type="number" name="children" min="0" max="20" value="0"></label>' +
    '<div data-ages class="ages" style="grid-column:1/-1;display:none;gap:8px"></div>' +
    '<label>' + T('שם', 'Name') + ' <input name="name" autocomplete="name" maxlength="120" required></label>' +
    '<label>Email <input type="email" name="email" autocomplete="email" maxlength="254" required></label>' +
    '<label>' + T('טלפון (לא חובה)', 'Phone (optional)') + ' <input name="phone" autocomplete="tel" maxlength="40"></label>' +
    '<label>' + T('הערות (לא חובה)', 'Notes (optional)') + ' <textarea name="message" maxlength="1500" rows="3"></textarea></label>' +
    '<input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);opacity:0">' +
    '<label><input type="checkbox" name="consent"> ' + T('אני מאשר/ת שתיצרו איתי קשר בנוגע לבקשה זו.', 'I agree you may contact me about this request.') + '</label>' +
    '<button class="btn" type="submit">' + T('שלחו בקשת זמינות', 'Send availability request') + '</button>' +
    '<p role="status" aria-live="polite" data-avail-msg class="small"></p></form>';
  var form = box.querySelector('form'), msg = box.querySelector('[data-avail-msg]');
  var agesBox = box.querySelector('[data-ages]');
  var syncAges = function () {
    var n = Math.min(parseInt(form.elements.children.value, 10) || 0, 20);
    while (agesBox.children.length > n) agesBox.lastChild.remove();
    while (agesBox.children.length < n) {
      var l = document.createElement('label'), sel = document.createElement('select'), k = agesBox.children.length + 1;
      l.textContent = T('גיל ילד ', 'Age of child ') + k + ' '; sel.name = 'age' + k;
      for (var a = 0; a <= 17; a++) sel.add(new Option(a === 0 ? T('מתחת לשנה', 'Under 1') : String(a), String(a)));
      sel.value = '6'; l.appendChild(sel); agesBox.appendChild(l);
    }
    agesBox.style.display = n ? 'grid' : 'none';
  };
  form.elements.children.addEventListener('input', syncAges);
  // On manifest-backed hotel pages, let visitors select a specific room without
  // changing the existing request API or implying inventory availability.
  var roomLinks = Array.prototype.slice.call(document.querySelectorAll('[data-room-request]'));
  var roomSelect = null;
  if (roomLinks.length) {
    var label = document.createElement('label');
    label.textContent = T('סוג חדר מועדף (לא חובה)', 'Preferred room type (optional)');
    roomSelect = document.createElement('select');
    roomSelect.name = 'preferredRoom';
    roomSelect.add(new Option(T('כל חדר מתאים', 'Any suitable room'), ''));
    roomLinks.forEach(function (link) {
      roomSelect.add(new Option(link.getAttribute('data-room-label'), link.getAttribute('data-room-request')));
      link.addEventListener('click', function () { roomSelect.value = link.getAttribute('data-room-request'); });
    });
    label.appendChild(roomSelect);
    form.insertBefore(label, form.elements.message.closest('label'));
  }
  try { // prefill from the hotels hub query string (dates and guests only)
    var q = new URLSearchParams(location.search), dv = /^\d{4}-\d{2}-\d{2}$/;
    if (dv.test(q.get('from') || '')) form.elements.from.value = q.get('from');
    if (dv.test(q.get('to') || '')) form.elements.to.value = q.get('to');
    var gn = parseInt(q.get('guests') || '', 10);
    if (gn >= 1 && gn <= 20) form.elements.adults.value = gn;
  } catch (e) {}
  var statusLink = '';
  var say = function (t, ok) {
    msg.textContent = t; msg.style.color = ok ? '' : '#a33';
    if (ok && statusLink) { var a = document.createElement('a'); a.href = statusLink; a.textContent = T('מעקב אחר הבקשה', 'Track your request'); msg.appendChild(document.createTextNode(' ')); msg.appendChild(a); }
  };
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = new FormData(form), g = function (k) { return (f.get(k) || '').toString().trim(); };
    var adults = parseInt(g('adults'), 10), children = parseInt(g('children') || '0', 10);
    if (!g('from') || !g('to') || g('from') >= g('to') || g('from') < today) { say(T('נא לבחור תאריכים תקינים.', 'Please choose valid dates.'), false); return; }
    if (!(adults >= 1) || isNaN(children) || children < 0) { say(T('נא לבדוק את מספר האורחים.', 'Please check the number of guests.'), false); return; }
    if (!g('name') || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(g('email'))) { say(T('נא למלא שם ואימייל תקין.', 'Please enter your name and a valid email.'), false); return; }
    if (!f.get('consent')) { say(T('נא לאשר את יצירת הקשר.', 'Please confirm we may contact you.'), false); return; }
    var lang = he ? 'he' : (document.documentElement.lang === 'de' ? 'de' : (document.documentElement.lang === 'nl' ? 'nl' : 'en'));
    var b = form.querySelector('[type=submit]'); b.disabled = true;
    var body = { propertyId: pid, from: g('from'), to: g('to'), adults: adults, children: children, name: g('name'), email: g('email'),
      phone: g('phone'), message: (roomSelect && roomSelect.value ? 'Preferred room: ' + roomSelect.value + '\n' : '') + (children > 0 ? 'Children ages: ' + Array.prototype.map.call(agesBox.querySelectorAll('select'), function (x) { return x.value; }).join(', ') + '\n' : '') + g('message'), lang: lang, consent: true, website: g('website') };
    var ageVals = children > 0 ? Array.prototype.map.call(agesBox.querySelectorAll('select'), function (x) { return parseInt(x.value, 10); }) : [];
    if (children > 0) body.childrenAges = ageVals;
    if (roomSelect && roomSelect.value) { body.roomCode = roomSelect.value.toLowerCase().replace(/&amp;/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'room'; body.roomLabel = roomSelect.options[roomSelect.selectedIndex].text; }
    if (body.message.length > 1500) { b.disabled = false; say(T('נא לקצר את ההערות.', 'Please shorten your notes.'), false); return; }
    fetch('/api/catalog/public/availability-request', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (res) {
        if (res && /^[A-Za-z0-9_-]{43}$/.test(res.statusToken || '')) { statusLink = '/' + (he ? 'he' : 'en') + '/reservation?token=' + res.statusToken; try { localStorage.setItem('nyikara_last_request', statusLink); } catch (e) {} }
        // Team notification: the engine stores the enquiry in the CRM queue (replaces the former Netlify form). Best effort; the availability request itself is the source of truth.
        var lead = { name: body.name, email: body.email, phone: body.phone, consent: true, lang: lang === 'he' ? 'he' : 'en', page: 'availability',
          message: 'AVAILABILITY REQUEST ' + (res && res.requestId || '') + ' | ' + pname + ' | ' + body.from + ' to ' + body.to + ' | adults ' + adults + ', children ' + children + ' | ' + body.message,
          quote: { propertyId: pid, from: body.from, to: body.to, adults: adults, children: children }, website: '' };
        if (children > 0) lead.quote.childrenAges = body.childrenAges;
        if (body.roomCode) { lead.quote.roomCode = body.roomCode; lead.quote.roomLabel = body.roomLabel; }
        if (res && res.requestId) lead.quote.requestId = res.requestId;
        return fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(lead) }).catch(function () {});
      })
      .then(function () { form.reset(); syncAges(); say(T('תודה! הבקשה התקבלה. זו לא הזמנה ולא חויבתם. נחזור אליכם לאחר אישור המקום.', 'Thank you. Your request was received. It is not a booking and you were not charged. We will reply after the property confirms.'), true); })
      .catch(function (code) { if (code === 409) { say(T('המלון סגור לשיפוץ בתאריכים אלה. אפשר לבחור תאריכים מ-1 בדצמבר 2027 ואילך.', 'This hotel is closed for rebuilding on these dates. You can choose dates from 1 December 2027.'), false); return; } say(T('השליחה לא הצליחה. נסו שוב בעוד רגע.', 'Sending failed. Please try again in a moment.'), false); })
      .then(function () { b.disabled = false; });
  });
})();

