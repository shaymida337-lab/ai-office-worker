(() => {
  const root = document.querySelector('[data-explore]');
  if (!root) return;
  const lang = document.documentElement.lang;
  const local = (he, en) => lang === 'he' ? he : en;
  const phrase = (value) => typeof value === 'string' ? value : value?.[lang] || value?.en || value?.he || '';
  const status = root.querySelector('[data-status]');
  const results = root.querySelector('[data-results]');
  const params = new URLSearchParams(location.search);
  const kinds = {
    stay: local('מלונות ולודג׳ים', 'Hotels & lodges'),
    experience: local('אטרקציות וחוויות', 'Experiences'),
    journey: local('ספארי ומסלולים', 'Safari journeys'),
    transfer: local('תחבורה', 'Transport'),
    guide: local('מדריכי יעד', 'Destination guides'),
  };
  const apiKinds = {
    lodge: 'stay', hotel: 'stay', resort: 'stay', camp: 'stay', villa: 'stay',
    attraction: 'experience', safari_package: 'journey', transfer: 'transfer', car_rental: 'transfer',
  };
  const create = (tag, className, content) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  };
  const link = (href, text, className) => {
    const node = create('a', className, text);
    node.href = href;
    return node;
  };
  const get = async (path) => {
    const response = await fetch(path, {headers: {Accept: 'application/json'}});
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  };
  const index = get('/assets/data/explore.json');
  const photos = get('/assets/photos/sizes.json');
  const detailPath = (id) => '/' + lang + '/experience?id=' + encodeURIComponent(id);
  const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  const remoteEnabled = document.querySelector('meta[name="nyikara-public-catalog"]')?.content === 'enabled';
  const sandboxOffers = document.querySelector('meta[name="nyikara-sandbox-offers"]')?.content === 'enabled';
  const offerKinds = {stay: 'lodging', experience: 'attraction', journey: 'package'};
  const offerLink = (kind, property) => {
    const query = new URLSearchParams({lang});
    if (property) query.set('property', property);
    else if (offerKinds[kind]) query.set('kind', offerKinds[kind]);
    return link('/proposal?' + query, property
      ? local('להצעות עבור שירות זה בסביבת הבדיקות', 'View test offers for this service')
      : local('להצעות בסביבת הבדיקות', 'Browse test offers'));
  };
  const normalize = (value) => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const photo = (row, manifest, hero = false) => {
    const entries = Object.values(manifest[row.image] || {});
    if (!entries.length) return null;
    const largest = entries.at(-1);
    const image = create('img');
    image.src = '/assets/photos/' + largest.file;
    image.srcset = entries.map((entry) => '/assets/photos/' + entry.file + ' ' + entry.width + 'w').join(', ');
    image.sizes = hero ? '100vw' : '(max-width: 700px) 92vw, (max-width: 1000px) 46vw, 380px';
    image.width = largest.width;
    image.height = largest.height;
    image.alt = phrase(row.alt);
    image.loading = hero ? 'eager' : 'lazy';
    if (hero) image.fetchPriority = 'high';
    image.decoding = 'async';
    return image;
  };
  const renderCard = (row, manifest) => {
    const article = create('article', 'explore-card');
    const image = photo(row, manifest);
    if (image) article.append(image);
    const body = create('div', 'explore-card-body');
    const title = create('h3');
    const anchor = link(row.paths?.[lang] || detailPath(row.id));
    anchor.append(create('bdi', '', phrase(row.title)));
    title.append(anchor);
    body.append(create('span', 'kicker', kinds[row.kind] || ''), title);
    if (phrase(row.description)) body.append(create('p', '', phrase(row.description)));
    article.append(body);
    return article;
  };
  const localMatches = (rows, query, kind) => {
    const variants = (window.nyikaraDestinations?.variants(query) ?? [query]).map((v) => normalize(v).split(/\s+/).filter(Boolean));
    return rows.filter((row) => {
      if (kind && row.kind !== kind) return false;
      const terms = [
        ...Object.values(row.title), ...Object.values(row.description),
        ...(row.body ? Object.values(row.body) : []), kinds[row.kind], row.id,
      ];
      const text = normalize(terms.join(' ') + ' ' + (row.places || []).join(' '));
      return variants.some((tokens) => tokens.every((token) => text.includes(token)));
    });
  };
  const remoteRow = (source) => ({
    id: source.id,
    title: source.name,
    description: source.description || source.area,
    body: source.description,
    bookable: source.bookable === true,
    kind: apiKinds[source.kind] || source.kind,
  });
  const search = async (rows, manifest) => {
    const form = root.querySelector('form');
    const query = (params.get('q') || '').slice(0, 100).trim();
    const requestedKind = params.get('kind');
    const kind = Object.hasOwn(kinds, requestedKind) ? requestedKind : '';
    form.elements.q.value = query;
    form.elements.kind.value = kind;
    document.querySelector('.site-head .lang').search = location.search;
    const adv = document.querySelector('[data-hotels-link]');
    if (adv) { // same choices carried to the hotels hub (it reads q, from, to, guests)
      const hp = new URLSearchParams();
      ['q', 'from', 'to', 'guests'].forEach((k) => { if (params.get(k)) hp.set(k, params.get(k).slice(0, 100)); });
      adv.search = hp.toString() ? '?' + hp : '';
    }
    const matches = localMatches(rows, query, kind);
    results.replaceChildren(...matches.map((row) => renderCard(row, manifest)));
    const updateCount = () => {
      status.textContent = results.childElementCount
        ? local('תוצאות שמוצגות: ', 'Results shown: ') + results.childElementCount
        : local('אין כרגע מוצרים מאושרים ביעד הזה. אפשר לשלוח בקשה לתכנון מותאם ללא חיוב, או לנסות יעד או סוג שירות אחר.', 'No approved listings for this destination yet. You can send a no-charge planning request, or try another destination or service type.');
    };
    updateCount();
    if (remoteEnabled && kind !== 'guide') {
      const offsetLimit = 100000;
      const limit = 50;
      let offset = 0;
      const seen = new Set();
      const more = create('button', '', local('עוד תוצאות', 'Load more results'));
      more.type = 'button';
      more.hidden = true;
      results.after(more);
      const load = async () => {
        more.disabled = true;
        try {
          let total;
          let added;
          do {
            const apiQuery = new URLSearchParams({limit, offset});
            if (query) apiQuery.set('q', window.nyikaraDestinations?.english(query) ?? query);
            const data = (await get('/api/catalog/search?' + apiQuery)).result;
            const batch = data.items.map(remoteRow).filter((row) => !seen.has(row.id) && (!kind || row.kind === kind));
            for (const row of batch) {
              seen.add(row.id);
              results.append(renderCard(row, manifest));
            }
            added = batch.length;
            total = data.total;
            offset += limit;
            if (!data.items.length) break;
          } while (!added && offset < total && offset <= offsetLimit);
          more.hidden = offset >= total || offset > offsetLimit;
          updateCount();
        } catch {
          updateCount();
          status.append(' ' + local('קטלוג הספקים אינו זמין כרגע.', 'The supplier catalog is temporarily unavailable.'));
          more.hidden = false;
        } finally {
          more.disabled = false;
        }
      };
      more.addEventListener('click', load);
      await load();
    }
    if (sandboxOffers) {
      const links = create('p');
      links.append(offerLink(kind), document.createTextNode(' · '),
        link('/agent/quotes', local('פורטל הסוכנים', 'Agent portal')));
      results.before(links);
    }
  };
  const detail = async (rows, manifest) => {
    const id = params.get('id') || '';
    document.querySelector('.site-head .lang').search = location.search;
    let row = rows.find((item) => item.id === id);
    if (!row && remoteEnabled && uuid.test(id)) {
      row = remoteRow((await get('/api/catalog/property?id=' + encodeURIComponent(id))).result);
    }
    if (!row) {
      status.textContent = local('לא נמצאו פרטים לחוויה שביקשתם.', 'This experience could not be found.');
      results.append(link('/' + lang + '/attractions', local('לכל האטרקציות', 'Browse experiences'), 'wrap'));
      return;
    }
    if (row.paths?.[lang]) {
      location.replace(row.paths[lang]);
      return;
    }
    const image = photo(row, manifest, true);
    const hero = create('section', 'hero explore-hero compact');
    if (image) {
      const scene = create('div', 'scene');
      scene.append(image);
      hero.append(scene);
    }
    const intro = create('div', 'wrap');
    intro.append(
      create('p', 'kicker', kinds[row.kind] || ''),
      create('h1', '', phrase(row.title)),
      create('p', 'lede', phrase(row.description)),
    );
    hero.append(intro);
    const content = create('section', 'wrap band tight explore-detail');
    if (phrase(row.body) && phrase(row.body) !== phrase(row.description)) {
      content.append(create('p', 'lede', phrase(row.body)));
    }
    const actions = create('div', 'actions');
    actions.append(
      link('/' + lang + '/plan', local('לתכנון הטיול', 'Plan a journey'), 'btn'),
      document.createTextNode(' '),
      link('/' + lang + '/attractions', local('לכל האטרקציות', 'Browse experiences')),
    );
    if (sandboxOffers && row.bookable && offerKinds[row.kind]) {
      const offers = create('p');
      offers.append(offerLink(row.kind, row.id));
      content.append(offers);
    }
    content.append(actions, link('/' + lang + '/photo-credits', local('קרדיטים לצילומים', 'Photo credits'), 'explore-credit'));
    document.title = phrase(row.title) + ' · NYIKARA';
    status.hidden = true;
    status.textContent = '';
    results.replaceChildren(hero, content);
  };
  Promise.all([index, photos]).then(([rows, manifest]) =>
    root.dataset.explore === 'search' ? search(rows, manifest) : detail(rows, manifest)
  ).catch(() => {
    status.hidden = false;
    status.textContent = local('טעינת התוכן נכשלה. אפשר לנסות שוב.', 'This content could not be loaded. Please try again.');
  });
})();
