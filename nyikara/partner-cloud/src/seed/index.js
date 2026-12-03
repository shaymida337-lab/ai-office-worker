'use strict';
// Idempotent seed: imports NYIKARA's real catalogue from the public site snapshot, the knowledge
// base and the academy. Test accounts and the clearly-labelled SAMPLE rate card are created only
// when SEED_TEST_ACCOUNTS=true (never in production).
const fs = require('node:fs');
const path = require('node:path');
const db = require('../db');
const sec = require('../security');
const { slugify } = require('../pricing');

const SITE_DIR = process.env.SITE_DIR || path.join(__dirname, '..', '..', '..', 'public-site-snapshot');

function text(html) {
  return html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/g, '')
    .replace(/<\/(p|li|h\d|tr|div|dd|dt)>/g, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|&#x27;/g, '’').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ')
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n');
}

function parseLodgePage(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const main = (/<main[\s\S]*<\/main>/.exec(raw) || [raw])[0];
  const lines = text(main).split('\n').map((l) => l.trim()).filter(Boolean);
  const after = (label) => { const i = lines.findIndex((l) => l === label); return i >= 0 ? lines[i + 1] : null; };
  const name = lines[1];
  const rack = lines.find((l) => l.startsWith('The lodge’s own published rack rate') || l.startsWith('The lodge does not publish'));
  const src = rack && /Source: (\S+)/.exec(rack);
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const closed = after('Closed in');
  const closedMonths = closed ? closed.split(',').map((m) => MONTHS.indexOf(m.trim()) + 1).filter((n) => n > 0).join(',') : null;
  return {
    slug: slugify(name), page: path.basename(file, '.html'), name,
    room: lines[2] !== 'Area' ? lines[2] : null, area: after('Area'), operator: (after('Operator') || '').replace('—', '') || null,
    meal_basis: after('Meal basis (per rate sheet)'), closed_months: closedMonths, levels: after('In levels'),
    rack_note: rack ? rack.replace(/\s*Source: \S+/, '') : null, rack_source: src ? src[1] : null,
  };
}

function seedCatalog() {
  const cat = JSON.parse(fs.readFileSync(path.join(SITE_DIR, 'assets', 'data', 'catalog-2027.json'), 'utf8'));
  db.run("INSERT OR REPLACE INTO meta (key, value) VALUES ('catalog_meta', ?)", JSON.stringify({ zones: cat.zones, lodges: cat.lodges, generated: cat.generated, note: cat.note }));
  for (const j of cat.journeys) {
    const exists = db.get('SELECT id FROM products WHERE code=?', j.id);
    const data = JSON.stringify({ ...j, site_url: `https://www.nyikara.com/en/${j.slug}.html` });
    if (exists) continue; // admin edits win over re-seeding
    db.run('INSERT INTO products (code, slug, data, commercial_status, flagship, source, verified_at) VALUES (?,?,?,?,?,?,?)',
      j.id, j.slug, data, 'awaiting_rates', j.id === 'NY05' ? 1 : 0, 'NYIKARA catalog-2027.json (site preview build)', cat.generated);
  }
  const lodgeFiles = fs.readdirSync(path.join(SITE_DIR, 'en')).filter((f) => f.startsWith('lodge-'));
  for (const f of lodgeFiles) {
    const l = parseLodgePage(path.join(SITE_DIR, 'en', f));
    if (db.get('SELECT id FROM lodges WHERE slug=?', l.slug)) continue;
    db.run(`INSERT INTO lodges (slug, name, area, room, operator, meal_basis, closed_months, levels, rack_note, rack_source, verified_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`, l.slug, l.name, l.area, l.room, l.operator, l.meal_basis, l.closed_months, l.levels, l.rack_note, l.rack_source, '2026-12-03');
  }
  // Suppliers: the operators named on the site, with NO agreement (truthful starting point).
  for (const s of [['Lemala Camps & Lodges', 'lodge group'], ['&Beyond', 'lodge group'], ['Four Seasons Safari Lodge Serengeti', 'lodge'], ['Ground handler (DMC) — to be selected', 'DMC']]) {
    if (!db.get('SELECT id FROM suppliers WHERE name=?', s[0])) db.run("INSERT INTO suppliers (name, kind, agreement_status, notes) VALUES (?,?,'requested',?)", s[0], s[1], 'Rate & media-rights request sent; awaiting reply (per project brief).');
  }
  // NYIKARA's own original scene illustrations from the public site (owned by NYIKARA, not supplier media).
  if (!db.get("SELECT id FROM media_assets WHERE owner='NYIKARA'")) {
    for (const [f, en] of [['savanna', 'Savanna'], ['migration', 'The Great Migration'], ['crater', 'Ngorongoro Crater'], ['tarangire', 'Tarangire baobabs'], ['zanzibar', 'Zanzibar coast'], ['balloon', 'Balloon over the Serengeti'], ['lodge', 'Lodge evening']]) {
      if (!fs.existsSync(path.join(SITE_DIR, 'assets', 'scenes', f + '.svg'))) continue;
      db.run("INSERT INTO media_assets (title, media_type, url, owner, license, may_edit, may_distribute, may_brand, status) VALUES (?, 'image', ?, 'NYIKARA', 'NYIKARA original illustration (public-site asset)', 0, 1, 1, 'approved')", `Illustration — ${en}`, `/assets/scenes/${f}.svg`);
    }
  }
  if (!db.get('SELECT id FROM pricing_policy WHERE id=1')) db.run('INSERT INTO pricing_policy (id, approved) VALUES (1, 0)');
}

function seedKnowledge() {
  if (db.get('SELECT COUNT(*) n FROM knowledge').n) return;
  for (const k of require('./knowledge')) {
    db.run(`INSERT INTO knowledge (category,q_he,q_en,a_he,a_en,source_label,source_url,verified_at,valid_until,status,access,tags)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, k.category, k.q_he, k.q_en, k.a_he, k.a_en, k.source_label, k.source_url, k.verified_at, k.valid_until, k.status, k.access, k.tags);
  }
}

function seedAcademy() {
  const { course, lessons, signatureCourse } = require('./academy');
  const put = (c, ls) => {
    if (db.get('SELECT id FROM courses WHERE slug=?', c.slug)) return;
    const { lastInsertRowid: cid } = db.run('INSERT INTO courses (slug,title,summary,product_code,pass_mark,cert_name) VALUES (?,?,?,?,?,?)',
      c.slug, JSON.stringify(c.title), JSON.stringify(c.summary), c.product_code, c.pass_mark, c.cert_name ? JSON.stringify(c.cert_name) : null);
    ls.forEach((l, i) => db.run('INSERT INTO lessons (course_id,idx,slug,title,body,takeaways,quiz,sources,status,is_exam) VALUES (?,?,?,?,?,?,?,?,?,?)',
      cid, i + 1, l.slug, JSON.stringify(l.title), JSON.stringify(l.body), JSON.stringify(l.takeaways || {}), JSON.stringify(l.quiz || []),
      JSON.stringify(l.sources || []), l.status || 'published', l.is_exam || 0));
  };
  put(course, lessons);
  put(signatureCourse, signatureCourse.lessons);
}

// ---- Test-only data ----
function seedTestAccounts() {
  if (db.get("SELECT id FROM users WHERE email='admin@test.nyikara.invalid'")) return null;
  const creds = [];
  const mk = (email, name, role, agencyId, status = 'active', slug = null) => {
    const pw = `Nk-${sec.token(9)}7`;
    db.run('INSERT INTO users (agency_id,email,name,role,password_hash,status,page_slug,phone,whatsapp,locale) VALUES (?,?,?,?,?,?,?,?,?,?)',
      agencyId, email, name, role, sec.hashPassword(pw), status, slug, '+972 50 000 0000', '+972500000000', 'he');
    creds.push({ email, password: pw, role, status });
  };
  const a1 = db.run("INSERT INTO agencies (name,country,status,brand_color) VALUES ('Test Agency Alpha (TEST DATA)','IL','active','#173726')").lastInsertRowid;
  const a2 = db.run("INSERT INTO agencies (name,country,status,brand_color) VALUES ('Test Agency Beta (TEST DATA)','GB','active','#3b2f5c')").lastInsertRowid;
  const a3 = db.run("INSERT INTO agencies (name,country,status) VALUES ('Applicant Agency Gamma (TEST DATA)','IL','pending')").lastInsertRowid;
  mk('admin@test.nyikara.invalid', 'NYIKARA Admin (test)', 'admin', null);
  mk('owner.alpha@test.nyikara.invalid', 'Dana Alpha (test)', 'agency_owner', a1, 'active', 'dana-alpha');
  mk('agent.alpha@test.nyikara.invalid', 'Noa Alpha (test)', 'agent', a1, 'active', 'noa-alpha');
  mk('agent.beta@test.nyikara.invalid', 'Sam Beta (test)', 'agent', a2, 'active', 'sam-beta');
  mk('applicant.gamma@test.nyikara.invalid', 'Lior Gamma (test)', 'agency_owner', a3, 'pending');

  // SAMPLE rate card: fictional round numbers for training and UI testing ONLY.
  const card = db.run(`INSERT INTO rate_cards (name,version,currency,source,valid_from,valid_to,status)
    VALUES ('SAMPLE — fictional training rates (not supplier data)','sample-1','USD','Fictional values created for testing. Not from any supplier.','2027-01-01','2027-12-31','sample')`).lastInsertRowid;
  const add = (kind, key, amount, months = '1-12') => db.run('INSERT INTO rate_items (rate_card_id,kind,key,months,amount) VALUES (?,?,?,?,?)', card, kind, key, months, amount);
  for (const l of db.all('SELECT slug FROM lodges')) { add('lodge_ppn', l.slug, 500, '1-5,11-12'); add('lodge_ppn', l.slug, 700, '6-10'); }
  add('single_supp_pct', '*', 50); add('child_pct', '*:0-5', 0); add('child_pct', '*:6-15', 50); add('child_pct', 'park:0-4', 0); add('child_pct', 'park:5-15', 30);
  for (const a of ['tarangire', 'ngorongoro', 'serengeti']) add('park_fee_ppd', a, 100);
  add('vehicle_day', 'private_vehicle', 400); add('vehicle_fixed', 'ngorongoro_crater', 300);
  for (const r of ['serengeti-zanzibar', 'serengeti-arusha', 'manyara-kogatende']) add('flight_pp', r, 400);
  add('fixed_pp', 'entry_insurance_and_evac_cover', 100); add('addon_pp', 'balloon', 600);
  return creds;
}

function run({ test = process.env.SEED_TEST_ACCOUNTS === 'true' } = {}) {
  db.open();
  seedCatalog(); seedKnowledge(); seedAcademy();
  let creds = null;
  if (test && process.env.NODE_ENV !== 'production') creds = seedTestAccounts();
  return creds;
}

module.exports = { run, parseLodgePage };

if (require.main === module) {
  const creds = run({ test: true });
  if (creds) {
    const out = path.join(path.dirname(process.env.DATABASE_PATH || path.join(__dirname, '..', '..', 'data', 'x')), 'test-accounts.json');
    fs.writeFileSync(out, JSON.stringify(creds, null, 2), { mode: 0o600 });
    console.log(`Seeded. Test credentials written to ${out} (not committed).`);
  } else console.log('Seed up to date.');
}
