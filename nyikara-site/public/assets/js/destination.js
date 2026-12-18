(() => {
  // Destination picker for the existing search form: opens a grouped list on focus, filters while typing, and works without typing.
  // Options come from the fixed region/area list below plus, automatically, areas and property names of approved catalog items.
  const input = document.querySelector('.explore-search input[name="q"]');
  if (!input) return;
  const lang = document.documentElement.lang === 'he' ? 'he' : 'en';
  const local = (he, en) => (lang === 'he' ? he : en);
  const regions = [
    {id: 'zanzibar', he: 'זנזיבר', en: 'Zanzibar', alias: ['zanzibar', 'זנזיבר'], areas: [
      {he: 'נונגווי', en: 'Nungwi', alias: ['nungwi', 'נונגווי']},
      {he: 'קנדווה', en: 'Kendwa', alias: ['kendwa', 'קנדווה']},
      {he: 'פאג׳ה', en: 'Paje', alias: ['paje', 'פאג׳ה', "פאג'ה", 'פאגה']},
      {he: 'ג׳מביאני', en: 'Jambiani', alias: ['jambiani', 'ג׳מביאני', "ג'מביאני", 'גמביאני']},
      {he: 'סטון טאון', en: 'Stone Town', alias: ['stone town', 'סטון טאון']},
      {he: 'קיוונגווה', en: 'Kiwengwa', alias: ['kiwengwa', 'קיוונגווה']},
      {he: 'מטמווה', en: 'Matemwe', alias: ['matemwe', 'מטמווה']}]},
    {id: 'tanzania', he: 'טנזניה', en: 'Tanzania', alias: ['tanzania', 'טנזניה'], areas: [
      {he: 'ארושה', en: 'Arusha', alias: ['arusha', 'ארושה']},
      {he: 'סרנגטי', en: 'Serengeti', alias: ['serengeti', 'סרנגטי']},
      {he: 'נגורונגורו', en: 'Ngorongoro', alias: ['ngorongoro', 'נגורונגורו']},
      {he: 'טרנגירי', en: 'Tarangire', alias: ['tarangire', 'טרנגירי']},
      {he: 'אגם מניארה', en: 'Lake Manyara', alias: ['lake manyara', 'manyara', 'אגם מניארה', 'מניארה']},
      {he: 'מושי', en: 'Moshi', alias: ['moshi', 'מושי']},
      {he: 'קילימנג׳רו', en: 'Kilimanjaro', alias: ['kilimanjaro', 'קילימנג׳רו', "קילימנג'רו", 'קילימנג׳ארו']}]},
  ];
  const norm = (value) => String(value).normalize('NFKD').replace(/\p{M}/gu, '').replace(/['’׳"״`]/g, '').toLowerCase().trim();
  const flat = [];
  for (const region of regions) {
    flat.push({...region, kind: 'region', members: [region, ...region.areas]});
    for (const area of region.areas) flat.push({...area, kind: 'area', region: region.id});
  }
  const find = (query) => {
    const q = norm(query);
    return q ? flat.find((o) => o.alias.some((a) => norm(a) === q) || norm(o.he) === q || norm(o.en) === q) : null;
  };
  // Shared with explore.js so a picked region also matches content written about its areas, in either language and spelling.
  window.nyikaraDestinations = {
    variants: (query) => {
      const hit = find(query);
      if (!hit) return [query];
      const members = hit.kind === 'region' ? hit.members : [hit];
      return [...new Set(members.flatMap((m) => [m.he, m.en, ...m.alias]))];
    },
    english: (query) => find(query)?.en ?? query,
  };

  // Dynamic part: approved catalog items (same-origin static index + the public catalog API when the engine is connected).
  const extra = {areas: new Map(), names: new Map()};
  const known = new Set(flat.flatMap((o) => o.alias.map(norm)));
  const remember = (area, name) => {
    if (area && !known.has(norm(area)) && !extra.areas.has(norm(area))) extra.areas.set(norm(area), area);
    if (name) extra.names.set(norm(name), name);
  };
  const phrase = (v) => (typeof v === 'string' ? v : v?.[lang] || v?.en || v?.he || '');
  const load = async () => {
    try {
      const rows = await (await fetch('/assets/data/explore.json', {headers: {Accept: 'application/json'}})).json();
      for (const row of rows) if (row.kind === 'stay' || row.kind === 'experience') remember('', phrase(row.title));
    } catch { /* the fixed list still works */ }
    if (document.querySelector('meta[name="nyikara-public-catalog"]')?.content === 'enabled') {
      try {
        const data = (await (await fetch('/api/catalog/search?limit=50', {headers: {Accept: 'application/json'}})).json()).result;
        for (const item of data.items ?? []) remember(typeof item.area === 'string' ? item.area : phrase(item.area), phrase(item.name));
      } catch { /* catalog unavailable: fixed list only */ }
    }
  };
  const ready = load();

  const label = input.closest('label');
  label.classList.add('dest-field');
  const panel = document.createElement('div');
  panel.className = 'dest-panel';
  panel.id = 'dest-list';
  panel.setAttribute('role', 'listbox');
  panel.hidden = true;
  label.append(panel);
  input.setAttribute('aria-label', label.firstChild.textContent.trim());
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-controls', panel.id);
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('autocomplete', 'off');
  input.placeholder = local('כל היעדים', 'All destinations');

  let typed = false; // filter only by what the visitor typed since the list was opened, not by an already chosen value
  let items = [];
  let active = -1;
  const option = (text, value, className, id) => {
    const node = document.createElement('div');
    node.className = 'dest-option ' + className;
    node.setAttribute('role', 'option');
    node.id = 'dest-opt-' + id;
    node.dataset.value = value;
    node.textContent = text;
    return node;
  };
  const setActive = (index) => {
    items[active]?.classList.remove('is-active');
    items[active]?.setAttribute('aria-selected', 'false');
    active = index;
    const node = items[active];
    if (node) {
      node.classList.add('is-active');
      node.setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', node.id);
      node.scrollIntoView({block: 'nearest'});
    } else input.removeAttribute('aria-activedescendant');
  };
  const render = () => {
    const q = typed ? norm(input.value) : '';
    const match = (o) => !q || [o.he, o.en, ...(o.alias ?? [])].some((s) => norm(s).includes(q));
    const nodes = [];
    let n = 0;
    if (!q) nodes.push(option(local('כל היעדים', 'All destinations'), '', 'dest-all', n++));
    for (const region of regions) {
      const shown = region.areas.filter(match);
      if (!match(region) && !shown.length) continue;
      nodes.push(option(region[lang], region[lang], 'dest-region', n++));
      for (const area of (match(region) && !q ? region.areas : shown)) nodes.push(option(area[lang], area[lang], 'dest-area', n++));
    }
    const moreAreas = [...extra.areas.values()].filter((a) => !q || norm(a).includes(q));
    if (moreAreas.length) {
      const head = document.createElement('div');
      head.className = 'dest-group';
      head.setAttribute('role', 'presentation');
      head.textContent = local('יעדים נוספים', 'More destinations');
      nodes.push(head);
      for (const a of moreAreas.slice(0, 12)) nodes.push(option(a, a, 'dest-area', n++));
    }
    if (q) {
      const names = [...extra.names.values()].filter((t) => norm(t).includes(q)).slice(0, 8);
      if (names.length) {
        const head = document.createElement('div');
        head.className = 'dest-group';
        head.setAttribute('role', 'presentation');
        head.textContent = local('מלונות וחוויות', 'Hotels and experiences');
        nodes.push(head);
        for (const t of names) nodes.push(option(t, t, 'dest-area', n++));
      }
    }
    if (!nodes.length) {
      const empty = document.createElement('div');
      empty.className = 'dest-group';
      empty.textContent = local('אין התאמה. אפשר לחפש גם את הטקסט שהקלדתם.', 'No match. You can still search the text you typed.');
      nodes.push(empty);
    }
    panel.replaceChildren(...nodes);
    items = nodes.filter((x) => x.getAttribute('role') === 'option');
    active = -1;
    input.removeAttribute('aria-activedescendant');
  };
  const open = () => { render(); panel.hidden = false; input.setAttribute('aria-expanded', 'true'); };
  const close = () => { panel.hidden = true; input.setAttribute('aria-expanded', 'false'); setActive(-1); };
  const choose = (node) => { input.value = node.dataset.value; close(); };

  input.addEventListener('focus', () => { typed = false; open(); void ready.then(() => { if (!panel.hidden) render(); }); });
  input.addEventListener('click', () => { if (panel.hidden) { typed = false; open(); } });
  input.addEventListener('input', () => { typed = true; open(); });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (panel.hidden) { typed = false; open(); }
      if (!items.length) return;
      setActive(event.key === 'ArrowDown' ? (active + 1) % items.length : (active - 1 + items.length) % items.length);
    } else if (event.key === 'Enter' && !panel.hidden && items[active]) {
      event.preventDefault();
      choose(items[active]);
    } else if (event.key === 'Escape' || event.key === 'Tab') close();
  });
  panel.addEventListener('mousedown', (event) => event.preventDefault());
  panel.addEventListener('click', (event) => {
    event.preventDefault(); // the panel sits inside the <label>: do not let the label re-activate the input
    const node = event.target.closest('[role="option"]');
    if (node) choose(node);
  });
  document.addEventListener('click', (event) => { if (!label.contains(event.target)) close(); });
})();
(() => {
  // Home search: "Hotels & lodges" goes straight to the hotels page (same choices, no detour via general results).
  const form = document.querySelector('.explore-search');
  if (!form || /\/search(\.html)?$/.test(location.pathname)) return;
  form.addEventListener('submit', (event) => {
    if (!form.elements.kind || form.elements.kind.value !== 'stay') return;
    event.preventDefault();
    const lang = document.documentElement.lang === 'he' ? 'he' : 'en';
    const p = new URLSearchParams();
    ['q', 'from', 'to', 'guests', 'rooms'].forEach((k) => { const v = form.elements[k] && form.elements[k].value.trim(); if (v) p.set(k, v.slice(0, 100)); });
    location.assign('/' + lang + '/hotels' + (p.toString() ? '?' + p : ''));
  });
})();
