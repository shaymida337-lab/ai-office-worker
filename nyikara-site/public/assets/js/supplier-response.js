// Hotel answer page: approve or decline an availability request through a signed link. The link is the only credential.
(function () {
  var root = document.querySelector('[data-supplier-response]'); if (!root) return;
  var q = new URLSearchParams(location.search), id = q.get('r') || '', tok = q.get('t') || '';
  var el = function (tag, text, cls) { var n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
  var put = function () { root.textContent = ''; for (var i = 0; i < arguments.length; i++) root.appendChild(typeof arguments[i] === 'string' ? document.createTextNode(arguments[i]) : arguments[i]); };
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[A-Za-z0-9_-]{43}$/.test(tok)) { put(el('p', 'This link is not valid. Please open it again from the email.')); return; }
  function api(body) {
    var o = body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ r: id, t: tok }, body)) } : {};
    return fetch('/api/catalog/public/supplier-link' + (body ? '' : '?r=' + encodeURIComponent(id) + '&t=' + encodeURIComponent(tok)), o)
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }).then(function (j) { return (j && j.result) || j; });
  }
  function field(label, type) { var l = el('label', label); l.style.display = 'block'; l.style.margin = '.6rem 0'; var i = el(type === 'area' ? 'textarea' : 'input'); if (type !== 'area') i.type = type || 'text'; i.style.display = 'block'; i.style.width = '100%'; l.appendChild(i); return [l, i]; }
  function render(s) {
    var nodes = [el('h2', s.property), el('p', s.from + ' → ' + s.to + ' · ' + s.adults + ' adults' + (s.children ? ', ' + s.children + ' children' : ''))];
    if (s.status !== 'new') { nodes.push(el('p', s.status === 'approved' ? 'Thank you: you approved this request.' : s.status === 'declined' ? 'Thank you: you declined this request.' : 'This request is closed.')); put.apply(null, nodes); return; }
    var note = field('Note for NYIKARA (optional)', 'area'), until = field('Hold the room until (optional, max 14 days)', 'datetime-local'), ref = field('Your hold or booking reference (needed with a hold)', 'text');
    var msg = el('p', '', 'small'); msg.setAttribute('role', 'status');
    function send(decision) {
      msg.textContent = '';
      var body = { decision: decision }; if (note[1].value.trim()) body.note = note[1].value.trim();
      if (decision === 'approve' && until[1].value) { body.hold = { until: new Date(until[1].value).toISOString(), reference: ref[1].value.trim() }; }
      a.disabled = d.disabled = true;
      api(body).then(function () { api().then(render); }).catch(function (e) { a.disabled = d.disabled = false; msg.textContent = e === 409 ? 'This request was already answered or the hold details are not valid.' : 'Could not save. Please try again.'; });
    }
    var a = el('button', 'Available: approve', 'btn'); a.type = 'button'; a.addEventListener('click', function () { send('approve'); });
    var d = el('button', 'Not available: decline', 'btn ghost'); d.type = 'button'; d.addEventListener('click', function () { send('decline'); });
    nodes.push(note[0], until[0], ref[0], a, ' ', d, msg, el('p', 'No payment is requested and nothing is booked by this answer.', 'small'));
    put.apply(null, nodes);
  }
  api().then(render).catch(function (e) { put(el('p', e === 404 ? 'We could not find this request.' : 'Loading failed. Please try again.')); });
})();
