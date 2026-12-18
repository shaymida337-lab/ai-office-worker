(() => {
  'use strict';
  const lang = document.documentElement.lang === 'he' ? 'he' : 'en';
  const T = (he, en) => (lang === 'en' ? en : he);
  const path = location.pathname.replace(/\/+$/, '') || '/';
  const KEY = 'nyikara-results';
  const norm = (u) => { const a = document.createElement('a'); a.href = u; return a.pathname.replace(/\/+$/, '') || '/'; };
  // Mark the current page in the header and bottom bar.
  document.querySelectorAll('.nav a:not(.btn):not(.lang), .mbar a').forEach((a) => {
    const url = new URL(a.href, location.href);
    const isSearch = norm(a.href).endsWith('/search');
    const same = isSearch
      ? path.endsWith('/search') && (url.searchParams.get('kind') || '') === (new URLSearchParams(location.search).get('kind') || '') && !url.searchParams.get('q')
      : norm(a.href) === path;
    if (same) a.setAttribute('aria-current', 'page');
  });
  // Trip fields per service type.
  const form = document.querySelector('.explore-search');
  const trip = form && form.querySelector('[data-trip]');
  if (form && trip) {
    const rules = { stay: ['from', 'to', 'guests', 'rooms'], journey: ['from', 'guests'], experience: ['from', 'guests'], transfer: ['from', 'guests'], guide: [], '': ['from', 'to', 'guests', 'rooms'] };
    const labels = {
      stay: [T('צ׳ק-אין', 'Check-in')],
      journey: [T('תאריך יציאה', 'Departure date')], experience: [T('תאריך', 'Date')], transfer: [T('תאריך איסוף', 'Pick-up date')],
    };
    const apply = () => {
      const kind = form.elements.kind.value;
      const show = rules[kind] || rules[''];
      trip.querySelectorAll('[data-for]').forEach((l) => { l.hidden = !show.includes(l.dataset.for); });
      trip.hidden = show.length === 0;
      const first = trip.querySelector('[data-for=from]');
      if (first && labels[kind]) first.firstChild.textContent = labels[kind][0];
    };
    form.elements.kind.addEventListener('change', apply);
    const params = new URLSearchParams(location.search);
    for (const k of ['from', 'to', 'guests', 'rooms']) if (params.get(k) && form.elements[k]) form.elements[k].value = params.get(k);
    form.addEventListener('submit', () => { form.querySelectorAll('[hidden] input').forEach((i) => { i.value = ''; }); });
    apply();
  }
  // Remember the last search so product and content pages can return to it with dates and filters intact.
  if (path.endsWith('/search') && location.search) {
    try { sessionStorage.setItem(KEY, location.pathname + location.search); } catch (e) { /* storage unavailable */ }
  }
  let saved = '';
  try { saved = sessionStorage.getItem(KEY) || ''; } catch (e) { /* ignore */ }
  document.querySelectorAll('[data-back-results]').forEach((a) => {
    if (saved && saved.startsWith('/' + lang + '/search')) { a.href = saved; a.hidden = false; }
  });
  // Pass the saved trip details on to the availability request.
  const trips = new URLSearchParams(saved.split('?')[1] || '');
  document.querySelectorAll('[data-avail]').forEach((a) => {
    if ((a.getAttribute('href') || '').startsWith('#')) return;
    const u = new URL(a.href, location.href);
    for (const k of ['from', 'to', 'guests', 'rooms']) if (trips.get(k)) u.searchParams.set(k, trips.get(k));
    a.href = u.pathname + u.search;
  });
  // Plan page: prefill the request with the chosen product and trip details (no charge, request only).
  const planner = document.getElementById('planner');
  if (planner && path.endsWith('/plan')) {
    const p = new URLSearchParams(location.search);
    const item = (p.get('item') || '').replace(/[^a-z0-9-]/gi, '').slice(0, 80);
    const msg = planner.querySelector('textarea[name=message]');
    if (item && msg && !msg.value) {
      const nice = (r) => (r && r.title && (r.title[lang] || r.title.en)) || item;
      fetch('/assets/data/explore.json').then((r) => r.json()).then((rows) => {
        const row = rows.find((x) => (x.paths && Object.values(x.paths).some((v) => v.endsWith('/' + item))) || x.id === item);
        const bits = [T('בקשת בדיקת זמינות ללא חיוב עבור: ', 'No-charge availability request for: ') + nice(row)];
        const d = [p.get('from'), p.get('to')].filter(Boolean).join(' → ');
        if (d) bits.push(T('תאריכים: ', 'Dates: ') + d);
        if (p.get('guests')) bits.push(T('אורחים: ', 'Guests: ') + p.get('guests'));
        if (p.get('rooms')) bits.push(T('חדרים: ', 'Rooms: ') + p.get('rooms'));
        msg.value = bits.join('\n');
      }).catch(() => {});
    }
  }
})();
