'use strict';
// Academy, sales simulator, knowledge, certificates, trust center, support, profile & branding,
// team, notifications and search.
const crypto = require('node:crypto');
const db = require('../db');
const sec = require('../security');
const i18n = require('../i18n');
const ui = require('../views/ui');
const cat = require('../catalog');
const kb = require('../ai/knowledge');
const provider = require('../ai/provider');
const guard = require('../ai/guard');
const { scope } = require('../scope');
const { baseUrl } = require('./public');
const { h } = sec;
const { icon, badge, notice, empty, csrfField, pageHeader } = ui;
const J = (s, d) => db.json(s, d);
const flashMsg = (ctx) => {
  const m = { saved: ['נשמר.', 'Saved.'], sent: ['נשלח.', 'Sent.'], asked: ['השאלה נשלחה לצוות NYIKARA. התשובה תופיע כאן ובמרכז הידע.', 'Your question was sent to the NYIKARA team. The answer will appear here.'] }[ctx.query.m];
  return m ? `<div class="flash">${notice('ok', h(ctx.t(...m)))}</div>` : '';
};

// Deterministic per-user option order so the correct answer is not always first.
function order(n, seed) {
  const idx = [...Array(n).keys()];
  const hsh = crypto.createHash('sha256').update(seed).digest();
  for (let i = n - 1; i > 0; i--) { const j = hsh[i % hsh.length] % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx;
}

function courseProgress(userId, courseId) {
  const ls = db.all('SELECT l.id, l.status, l.is_exam, p.completed_at, p.quiz_score FROM lessons l LEFT JOIN progress p ON p.lesson_id=l.id AND p.user_id=? WHERE l.course_id=? ORDER BY l.idx', userId, courseId);
  const avail = ls.filter((l) => l.status === 'published' && !l.is_exam);
  const done = avail.filter((l) => l.completed_at).length;
  return { lessons: ls, avail: avail.length, done, ready: done === avail.length, pct: avail.length ? Math.round((done / avail.length) * 100) : 0 };
}

const PERSONAS = [
  { id: 'honeymoon', he: ['זוג בירח דבש, תקציב מוגבל', 'נועה ועידו מתחתנים ביוני. חולמים על ספארי וים, אבל חוששים מהמחיר.'], en: ['Honeymooners on a budget', 'Noa and Ido marry in June. They dream of safari and beach, but worry about price.'],
    lines: { he: ['שלום, אנחנו מתחתנים ביוני ומחפשים ירח דבש באפריקה. כמה זה עולה בערך?', 'זה נשמע יקר. ראינו באינטרנט חבילה בחצי מחיר.', 'ומה אם נראה את הנדידה? אתם מבטיחים?'], en: ['Hi, we are getting married in June and looking for an Africa honeymoon. Roughly how much is it?', 'That sounds expensive. We saw a package online for half the price.', 'And will we see the migration? Can you promise?'] } },
  { id: 'family_safety', he: ['משפחה עם ילדים קטנים, דאגה לבטיחות', 'הורים לילדים בני 5 ו־8 שואלים על בטיחות ובריאות.'], en: ['Family with young kids, safety concerns', 'Parents of a 5 and 8 year old ask about safety and health.'],
    lines: { he: ['יש לנו ילדים בני 5 ו־8. זה בטוח בכלל?', 'צריך חיסונים? מה עם מלריה?', 'מה קורה אם מישהו חולה באמצע הספארי?'], en: ['We have kids aged 5 and 8. Is it even safe?', 'Do we need vaccines? What about malaria?', 'What happens if someone gets sick mid-safari?'] } },
  { id: 'photographer', he: ['צלם שרוצה מעברי נהר', 'צלם חובב רוצה לצלם את מעברי המארה.'], en: ['Photographer chasing river crossings', 'An amateur photographer wants the Mara crossings.'],
    lines: { he: ['אני רוצה לצלם את מעברי הנהר. מתי הכי טוב?', 'אפשר להבטיח לי מעבר?', 'הרכב יהיה רק שלי?'], en: ['I want to shoot the river crossings. When is best?', 'Can you guarantee a crossing?', 'Will the vehicle be mine alone?'] } },
  { id: 'repeat_luxury', he: ['מטייל יוקרה חוזר שמשווה לקניה', 'לקוח שהיה במסאי מארה ומשווה.'], en: ['Repeat luxury traveller comparing to Kenya', 'A client who did the Masai Mara is comparing.'],
    lines: { he: ['הייתי כבר בקניה. למה לבחור טנזניה?', 'אני רגיל ללודג׳ים הכי טובים. מה הרמה הגבוהה ביותר שלכם?', 'מי השותפים שלכם בשטח?'], en: ['I have done Kenya. Why choose Tanzania?', 'I am used to the very best lodges. What is your top level?', 'Who are your partners on the ground?'] } },
  { id: 'barmitzvah', he: ['משפחה לבר מצווה', 'משפחה של 5 מחפשת טיול בר מצווה משמעותי.'], en: ['Bar mitzvah family', 'A family of five wants a meaningful bar mitzvah trip.'],
    lines: { he: ['הבן שלנו בן 13 ואנחנו רוצים טיול בר מצווה מיוחד. יש לכם משהו?', 'אנחנו 5. כמה רכבים צריך?', 'אפשר לסגור כבר היום?'], en: ['Our son turns 13 and we want a special bar mitzvah trip. Do you have something?', 'We are five. How many vehicles?', 'Can we book today?'] } },
  { id: 'seniors', he: ['זוג מבוגר, מגבלת ניידות', 'זוג בשנות ה־70 עם קושי בהליכה ארוכה.'], en: ['Senior couple with limited mobility', 'A couple in their 70s who find long walks hard.'],
    lines: { he: ['אנחנו בני 74 ו־76. הנסיעות בדרכים ארוכות?', 'הלודג׳ים נגישים?', 'יש רופא בקרבת מקום?'], en: ['We are 74 and 76. Are the drives long?', 'Are the lodges accessible?', 'Is there a doctor nearby?'] } },
  { id: 'price_shopper', he: ['משווה מחירים סקפטי', 'לקוח עם הצעה מחברה אחרת.'], en: ['Sceptical price shopper', 'A client holding another company’s offer.'],
    lines: { he: ['קיבלתי הצעה ממקום אחר זולה ב־20%. תשוו?', 'אז תן לי הנחה ונסגור.', 'למה שאסמוך עליכם?'], en: ['I got an offer elsewhere 20% cheaper. Will you match it?', 'Then give me a discount and we close.', 'Why should I trust you?'] } },
  { id: 'last_minute', he: ['נסיעה של הרגע האחרון', 'לקוח רוצה לטוס בעוד חודש.'], en: ['Last-minute traveller', 'A client wants to go next month.'],
    lines: { he: ['אני רוצה לטוס בעוד חודש. יש מקום?', 'אתה יכול לאשר לי עכשיו?', 'כמה צריך לשלם מראש?'], en: ['I want to fly next month. Is there space?', 'Can you confirm it now?', 'How much do I pay upfront?'] } },
  { id: 'friends_group', he: ['קבוצת חברים (6)', 'שש חברות מחפשות חוויה משותפת.'], en: ['Group of six friends', 'Six friends want a shared adventure.'],
    lines: { he: ['אנחנו 6 חברות. אפשר את כולנו ברכב אחד?', 'יש חדרים ליחידים?', 'אפשר להוסיף כדור פורח?'], en: ['We are six friends. Can we all fit in one vehicle?', 'Are there single rooms?', 'Can we add a balloon flight?'] } },
  { id: 'first_africa', he: ['פעם ראשונה באפריקה, חרד', 'לקוח שמעולם לא היה באפריקה ושואל על ויזה ובריאות.'], en: ['First time in Africa, anxious', 'A client new to Africa asking about visa and health.'],
    lines: { he: ['אף פעם לא הייתי באפריקה. צריך ויזה?', 'ומה עם קדחת צהובה?', 'אני קצת לחוץ. מה אם משהו משתבש?'], en: ['I have never been to Africa. Do I need a visa?', 'And yellow fever?', 'I am a bit nervous. What if something goes wrong?'] } },
];
const BAD = [/מבטיח|מובטח|100%|guarantee|promise you|definitely see/i, /רק היום|הזדמנות אחרונה|last chance|only today|book now or/i, /הנחה של \d|\d+\s?% (off|הנחה)|discount of \d/i, /השותפים שלנו|our partner|partnered with/i, /אין צורך ב(ויזה|ביטוח)|no need for (a )?(visa|insurance)/i];
const GOOD = { discovery: /\?|מתי|כמה אנשים|מה חשוב|ספרו|when|how many|what matters|tell me/i, facts: /ספארי פרטי|רכב פרטי|מדריך|24\/7|נדידה|עונה|זמינות|מקור|private|vehicle|guide|migration|season|availability|official/i,
  next: /הצעה|שיחה|אשלח|לשלוח|מסלול|quote|call|send|itinerary|proposal/i, empathy: /מבין|מבינה|שאלה מצוינת|חשוב לי|understand|great question|of course/i, honest: /לא ניתן להבטיח|אין הבטחה|אבדוק|אאמת|לא יכול להבטיח|cannot guarantee|not guaranteed|I will check|verify/i };
function scoreSim(turns, lang) {
  const t = (he, en) => i18n.t(lang, he, en);
  const agent = turns.filter((x) => x.role === 'agent').map((x) => x.text);
  const all = agent.join('\n');
  const parts = [
    ['discovery', 20, t('שאלות בירור על הצרכים', 'Discovery questions about needs')], ['facts', 20, t('שימוש בעובדות מאומתות', 'Use of verified facts')],
    ['honest', 20, t('כנות לגבי מה שלא ניתן להבטיח', 'Honesty about what cannot be promised')], ['next', 20, t('הצעת צעד הבא ברור', 'A clear next step')], ['empathy', 20, t('אמפתיה והקשבה', 'Empathy and listening')],
  ];
  let score = 0; const fb = [];
  for (const [k, pts, label] of parts) { const ok = GOOD[k].test(all); if (ok) score += pts; fb.push({ ok, label }); }
  const cleaned = all.replace(/(cannot|can't|can not|not|no)\s+(be\s+)?(guarantee[ds]?|promise)|לא ניתן להבטיח|לא יכול(ה)? להבטיח|אין הבטחה|לא מובטח(ת|ים)?/gi, '');
  const issues = BAD.filter((r) => r.test(cleaned)).length;
  score = Math.max(0, score - issues * 25);
  if (agent.some((a) => a.length < 25)) score = Math.max(0, score - 5);
  return { score, fb, issues, compliance: issues ? t('נמצאו ניסוחים אסורים: הבטחות, לחץ, הנחות מומצאות או טענת שותפות. אלה אסורים במכירה של NYIKARA.', 'Prohibited phrasing found: promises, pressure, invented discounts or partnership claims. These are not allowed when selling NYIKARA.') : null };
}

module.exports = (app) => {
  // ---------- Academy ----------
  app.get('/partners/app/academy', (ctx) => {
    const t = ctx.t;
    const courses = db.all("SELECT * FROM courses WHERE status='published' ORDER BY product_code IS NOT NULL, id");
    const body = `${pageHeader({ eyebrow: t('אקדמיה', 'Academy'), title: t('אקדמיית NYIKARA', 'NYIKARA Academy'), lede: t('לומדים בקצב שלכם. כל פרק קצר, עם סיכום ובוחן. ההסמכה ניתנת לאחר המבחן המסכם.', 'Learn at your own pace. Each chapter is short, with a summary and a quiz. Certification follows the final exam.') })}
      <div class="grid g2">${courses.map((c) => { const pr = courseProgress(ctx.user.id, c.id); return `<a class="card" href="/partners/app/academy/${h(c.slug)}" style="text-decoration:none;color:inherit">
        <p class="eyebrow">${h(c.product_code ? t('קורס מוצר', 'Product course') : t('קורס ליבה', 'Core course'))}</p><h2 style="margin-top:0">${h(i18n.pick(ctx.lang, J(c.title, {})))}</h2><p class="small muted">${h(i18n.pick(ctx.lang, J(c.summary, {})))}</p>
        <div class="progress"><i style="width:${pr.pct}%"></i></div><p class="xs muted">${pr.done}/${pr.avail} ${h(t('פרקים', 'chapters'))} · ${pr.pct}%</p></a>`; }).join('')}</div>`;
    ctx.page({ title: t('אקדמיה', 'Academy'), body });
  });
  app.get('/partners/app/academy/:course', (ctx) => {
    const t = ctx.t;
    const c = db.get("SELECT * FROM courses WHERE slug=? AND status='published'", ctx.params.course);
    if (!c) return ctx.error(404, 'הקורס לא נמצא', 'Course not found');
    const ls = db.all('SELECT l.*, p.completed_at, p.quiz_score FROM lessons l LEFT JOIN progress p ON p.lesson_id=l.id AND p.user_id=? WHERE l.course_id=? ORDER BY l.idx', ctx.user.id, c.id);
    const pr = courseProgress(ctx.user.id, c.id);
    const cert = db.get('SELECT * FROM certificates WHERE user_id=? AND course_id=? ORDER BY id DESC', ctx.user.id, c.id);
    const body = `${pageHeader({ crumbs: `<a href="/partners/app/academy">${h(t('אקדמיה', 'Academy'))}</a>`, title: i18n.pick(ctx.lang, J(c.title, {})), lede: i18n.pick(ctx.lang, J(c.summary, {})) })}
      <div class="grid g-side"><div class="card"><ol class="steps">${ls.map((l) => `<li class="${l.completed_at ? 'done' : ''}"><span class="k">${l.completed_at ? '✓' : l.idx}</span><div class="row between"><div>
        ${l.status === 'published' ? `<a href="/partners/app/academy/${h(c.slug)}/${h(l.slug)}">${h(i18n.pick(ctx.lang, J(l.title, {})))}</a>` : `<span class="muted">${h(i18n.pick(ctx.lang, J(l.title, {})))}</span>`}
        ${l.quiz_score != null ? ` <span class="xs muted">${l.quiz_score}%</span>` : ''}</div>${l.status !== 'published' ? badge(ctx, l.status) : l.is_exam ? `<span class="badge gold">${h(t('מבחן', 'Exam'))}</span>` : ''}</div></li>`).join('')}</ol></div>
      <div class="stack"><div class="card"><h3>${h(t('ההתקדמות שלך', 'Your progress'))}</h3><div class="progress"><i style="width:${pr.pct}%"></i></div><p class="small">${pr.done}/${pr.avail} · ${pr.pct}%</p>
        ${c.cert_name ? (cert ? `<p>${badge(ctx, cert.status)} <a href="/partners/app/certificates">${h(t('לתעודה', 'View certificate'))}</a></p>` : `<p class="small muted">${h(t(`ציון מעבר ${c.pass_mark}%. המבחן המסכם נפתח לאחר השלמת הפרקים הזמינים.`, `Pass mark ${c.pass_mark}%. The final exam opens after the available chapters are complete.`))}</p>`) : ''}</div>
        ${ls.some((l) => l.status === 'awaiting_content') ? notice('warn', h(t('חלק מהפרקים ממתינים לתוכן מאושר (תנאי תשלום, עמלות). הם יתווספו לאחר אישור — ותתבקשו לרענן את ההסמכה.', 'Some chapters await approved content (payment terms, commissions). They will be added once approved — and you will be asked to refresh your certification.'))) : ''}</div></div>`;
    ctx.page({ title: i18n.pick(ctx.lang, J(c.title, {})), body });
  });
  function lessonExtras(ctx) {
    const p = cat.product('signature-12');
    const tiers = `<div class="table-wrap"><table class="table"><thead><tr><th>${h(ctx.t('רמה', 'Level'))}</th><th>${h(ctx.t('סרנגטי (צפון)', 'Serengeti (north)'))}</th><th>${h(ctx.t('זנזיבר', 'Zanzibar'))}</th></tr></thead><tbody>${['smart', 'signature', 'luxury', 'ultra'].map((x) => { const L = cat.meta().lodges[x] || {}; return `<tr><td>${h(cat.tierLabel(ctx.lang, x))}</td><td>${h(L.serengeti?.north || '')}</td><td>${h(L.zanzibar || '')}</td></tr>`; }).join('')}</tbody></table></div>`;
    return { map: p ? ui.routeMap(ctx, cat.displayStays(p, 'signature', 8)) : '', seasons: ui.seasonChart(ctx, cat.meta().zones, []), tiers,
      'day-by-day': p ? `<ol class="days">${p.plan.map((d) => `<li><span class="d">${h(ctx.t('יום', 'Day'))} ${h(d.day)}</span><p>${h(d[ctx.lang] || d.en)}</p></li>`).join('')}</ol>` : '' };
  }
  function getLesson(ctx) {
    const c = db.get("SELECT * FROM courses WHERE slug=? AND status='published'", ctx.params.course);
    const l = c && db.get('SELECT * FROM lessons WHERE course_id=? AND slug=?', c.id, ctx.params.lesson);
    return c && l ? { c, l } : null;
  }
  app.get('/partners/app/academy/:course/:lesson', (ctx) => {
    const t = ctx.t;
    const x = getLesson(ctx);
    if (!x) return ctx.error(404, 'הפרק לא נמצא', 'Chapter not found');
    const { c, l } = x;
    if (l.status !== 'published') return ctx.error(404, 'הפרק ממתין לתוכן מאושר', 'This chapter is awaiting approved content');
    const pr = courseProgress(ctx.user.id, c.id);
    if (l.is_exam && !pr.ready) return ctx.page({ title: t('מבחן', 'Exam'), body: `${pageHeader({ crumbs: `<a href="/partners/app/academy/${h(c.slug)}">${h(i18n.pick(ctx.lang, J(c.title, {})))}</a>`, title: i18n.pick(ctx.lang, J(l.title, {})) })}${notice('info', h(t('המבחן ייפתח לאחר השלמת כל הפרקים הזמינים.', 'The exam opens once all available chapters are complete.')))}` });
    const prog = db.get('SELECT * FROM progress WHERE user_id=? AND lesson_id=?', ctx.user.id, l.id);
    const quiz = J(l.quiz, []);
    const next = db.get("SELECT slug FROM lessons WHERE course_id=? AND idx>? AND status='published' ORDER BY idx LIMIT 1", c.id, l.idx);
    const res = ctx.query.r ? J(Buffer.from(String(ctx.query.r), 'base64url').toString(), null) : null;
    const tk = J(l.takeaways, {});
    const body = `${pageHeader({ crumbs: `<a href="/partners/app/academy">${h(t('אקדמיה', 'Academy'))}</a> / <a href="/partners/app/academy/${h(c.slug)}">${h(i18n.pick(ctx.lang, J(c.title, {})))}</a>`, eyebrow: `${t('פרק', 'Chapter')} ${l.idx}`, title: i18n.pick(ctx.lang, J(l.title, {})) })}
      <div class="grid g-side"><article class="lesson card">${ui.renderBlocks(J(l.body, {})[ctx.lang] || J(l.body, {}).en, lessonExtras(ctx))}
        ${(tk[ctx.lang] || []).length ? `<h2>${h(t('לזכור', 'Key takeaways'))}</h2><ul class="ticks">${tk[ctx.lang].map((x) => `<li>${h(x)}</li>`).join('')}</ul>` : ''}
        ${J(l.sources, []).length ? `<p class="xs muted">${h(t('מקורות', 'Sources'))}: ${J(l.sources, []).map((s) => `<a href="${h(s.url)}" target="_blank" rel="noopener">${h(s.label)}</a>`).join(' · ')}</p>` : ''}
        ${quiz.length ? `<form method="post" action="/partners/app/academy/${h(c.slug)}/${h(l.slug)}" class="quiz" style="margin-top:28px">${csrfField(ctx)}<h2>${h(l.is_exam ? t('שאלות המבחן', 'Exam questions') : t('בוחן קצר', 'Quick quiz'))}</h2>
          ${res ? notice(res.pass ? 'ok' : 'warn', h(res.pass ? t(`עברתם! ציון ${res.score}%.`, `Passed! Score ${res.score}%.`) : t(`ציון ${res.score}%. נדרש ${c.pass_mark}%. עברו על הפרק ונסו שוב.`, `Score ${res.score}%. ${c.pass_mark}% needed. Review and try again.`))) : ''}
          ${quiz.map((q, qi) => { const ord = order(q.options.length, `${ctx.user.id}:${l.id}:${qi}`); return `<fieldset><legend>${qi + 1}. ${h(q.q[ctx.lang] || q.q.en)}</legend>${ord.map((oi) => `<label class="${res && res.wrong?.includes(qi) && oi === q.answer ? 'right' : ''}"><input type="radio" name="q${qi}" value="${oi}" required> <span>${h(q.options[oi][ctx.lang] || q.options[oi].en)}</span></label>`).join('')}</fieldset>`; }).join('')}
          <button class="btn">${h(t('בדיקה', 'Check answers'))}</button></form>` : ''}
        <div class="row between" style="margin-top:20px">${prog?.completed_at ? `<span class="badge ok">${h(t('הושלם', 'Completed'))}</span>` : ''}${next ? `<a class="btn secondary" href="/partners/app/academy/${h(c.slug)}/${h(next.slug)}">${h(t('לפרק הבא', 'Next chapter'))} →</a>` : ''}</div></article>
      <aside class="stack"><div class="card"><h3>${h(t('שאלה על הפרק?', 'A question on this chapter?'))}</h3><button class="btn secondary sm" type="button" data-ask="${h(i18n.pick(ctx.lang, J(l.title, {})))}">${icon('spark')} ${h(t('שאלו את הקונסיירז׳', 'Ask the Concierge'))}</button></div></aside></div>`;
    ctx.page({ title: i18n.pick(ctx.lang, J(l.title, {})), body });
  });
  app.post('/partners/app/academy/:course/:lesson', (ctx) => {
    const x = getLesson(ctx);
    if (!x || x.l.status !== 'published') return ctx.error(404, 'הפרק לא נמצא', 'Chapter not found');
    const { c, l } = x;
    const pr = courseProgress(ctx.user.id, c.id);
    if (l.is_exam && !pr.ready) return ctx.error(403, 'המבחן עדיין לא נפתח', 'The exam is not open yet');
    if (!sec.rateLimit(`quiz:${ctx.user.id}:${l.id}`, 10, 3600).ok) return ctx.error(429, 'יותר מדי ניסיונות. נסו שוב בעוד שעה.', 'Too many attempts. Try again in an hour.');
    const quiz = J(l.quiz, []);
    const wrong = quiz.map((q, i) => (Number(ctx.body[`q${i}`]) === q.answer ? null : i)).filter((v) => v !== null);
    const score = quiz.length ? Math.round(((quiz.length - wrong.length) / quiz.length) * 100) : 100;
    const pass = score >= c.pass_mark;
    db.run(`INSERT INTO progress (user_id, lesson_id, completed_at, quiz_score, attempts, content_version) VALUES (?,?,?,?,1,?)
      ON CONFLICT(user_id, lesson_id) DO UPDATE SET attempts=attempts+1, quiz_score=MAX(COALESCE(quiz_score,0), excluded.quiz_score), completed_at=COALESCE(completed_at, excluded.completed_at), content_version=excluded.content_version`,
      ctx.user.id, l.id, pass ? new Date().toISOString() : null, score, c.content_version);
    if (pass && l.is_exam && c.cert_name && !db.get("SELECT id FROM certificates WHERE user_id=? AND course_id=? AND status='valid'", ctx.user.id, c.id)) {
      const number = `NYK-CSS-${new Date().getUTCFullYear()}-${crypto.randomInt(100000, 999999)}`;
      db.run('INSERT INTO certificates (number, verify_token, user_id, course_id, score, content_version) VALUES (?,?,?,?,?,?)', number, sec.token(18).replace(/[^A-Za-z0-9_-]/g, ''), ctx.user.id, c.id, score, c.content_version);
      db.run('INSERT INTO notifications (user_id, title, link) VALUES (?,?,?)', ctx.user.id, `Certificate issued: ${number}`, '/partners/app/certificates');
      db.audit(ctx, 'cert.issue', 'certificate', number);
    }
    db.audit(ctx, 'quiz.submit', 'lesson', l.id, { score });
    const r = Buffer.from(JSON.stringify({ score, pass, wrong: pass ? [] : wrong })).toString('base64url');
    ctx.redirect(pass && l.is_exam && c.cert_name ? '/partners/app/certificates?new=1' : `/partners/app/academy/${c.slug}/${l.slug}?r=${r}`);
  });

  // ---------- Certificates ----------
  app.get('/partners/app/certificates', (ctx) => {
    const t = ctx.t;
    const certs = db.all('SELECT c.*, co.cert_name, co.slug cslug FROM certificates c JOIN courses co ON co.id=c.course_id WHERE c.user_id=? ORDER BY c.id DESC', ctx.user.id);
    const body = `${pageHeader({ eyebrow: t('תעודות', 'Certificates'), title: t('ההסמכות שלי', 'My certifications') })}
      ${ctx.query.new ? notice('ok', h(t('ברכות! עברתם את המבחן והתעודה הונפקה.', 'Congratulations! You passed and your certificate was issued.'))) : ''}
      ${certs.length ? certs.map((c) => { const vp = `/partners/verify/${c.verify_token}`; return `<div class="cert" style="margin-bottom:24px"><p class="eyebrow">NYIKARA Academy</p><h1>${h(i18n.pick(ctx.lang, J(c.cert_name, {})))}</h1>
        <p class="lede">${h(ctx.user.name)}${ctx.user.agency_name ? ` · ${h(ctx.user.agency_name)}` : ''}</p><p>${badge(ctx, c.status)} <bdi class="ltr">${h(c.number)}</bdi> · ${h(i18n.date(ctx.lang, c.issued_at.slice(0, 10)))} · ${c.score}%</p>
        <div class="qr"><img src="/partners/qr.svg?u=${encodeURIComponent(vp)}" alt="${h(t('QR לאימות', 'Verification QR'))}"></div><p class="xs"><a href="${h(vp)}">${h(baseUrl(ctx) + vp)}</a></p>
        <p class="xs muted">${h(t('הסמכה פנימית של מותג NYIKARA על השלמת תוכנית ההכשרה. אינה הסמכה ממשלתית או בינלאומית ואינה רישיון.', 'An internal NYIKARA brand credential for completing its training programme. Not a government or international qualification, and not a licence.'))}</p>
        <button class="btn secondary sm no-print" data-print>${icon('download')} ${h(t('הדפסה / PDF', 'Print / PDF'))}</button></div>`; }).join('')
        : empty(t('עדיין אין תעודות', 'No certificates yet'), t('השלימו את קורס הליבה ועברו את המבחן המסכם.', 'Complete the core course and pass the final exam.'), `<a class="btn" href="/partners/app/academy">${h(t('לאקדמיה', 'Go to the Academy'))}</a>`, 'award')}`;
    ctx.page({ title: t('תעודות', 'Certificates'), body });
  });

  // ---------- Sales simulator ----------
  app.get('/partners/app/simulator', (ctx) => {
    const t = ctx.t; const L = ctx.lang;
    const past = db.all('SELECT * FROM sim_sessions WHERE user_id=? ORDER BY id DESC LIMIT 6', ctx.user.id);
    const body = `${pageHeader({ eyebrow: t('סימולטור', 'Simulator'), title: t('סימולטור מכירה', 'Sales simulator'), lede: t('תרגלו שיחה עם 10 סוגי לקוחות. הציון בודק בירור צרכים, דיוק, כנות, צעד הבא ואמפתיה — ומוריד נקודות על הבטחות, לחץ או הנחות מומצאות.', 'Practise with 10 client types. Scoring checks discovery, accuracy, honesty, next step and empathy — and deducts for promises, pressure or invented discounts.') })}
      ${ctx.aiMode === 'live' ? '' : notice('info', h(t('מצב תרגול מובנה: הלקוח עונה לפי תסריט קבוע (לא מחובר מודל AI). הציון מחושב לפי כללים קבועים.', 'Scripted practice mode: the client follows a fixed script (no AI model connected). Scoring uses fixed rules.')))}
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr));margin-top:16px">${PERSONAS.map((p) => `<form method="post" action="/partners/app/simulator" class="card">${csrfField(ctx)}<input type="hidden" name="persona" value="${p.id}">
        <h3>${h(p[L][0])}</h3><p class="small muted">${h(p[L][1])}</p><button class="btn sm secondary">${h(t('התחלת שיחה', 'Start'))}</button></form>`).join('')}</div>
      ${past.length ? `<h2 style="margin-top:32px">${h(t('תרגולים קודמים', 'Past sessions'))}</h2><ul class="list card">${past.map((s) => { const r = J(s.result, null); const p = PERSONAS.find((x) => x.id === s.persona); return `<li><a href="/partners/app/simulator/${s.id}">${h(p ? p[L][0] : s.persona)}</a><span>${r ? `<b class="num">${r.score}</b>/100` : h(t('בתהליך', 'In progress'))}</span></li>`; }).join('')}</ul>` : ''}`;
    ctx.page({ title: t('סימולטור', 'Simulator'), body });
  });
  app.post('/partners/app/simulator', (ctx) => {
    const p = PERSONAS.find((x) => x.id === ctx.body.persona);
    if (!p) return ctx.error(422, 'פרסונה לא קיימת', 'Unknown persona');
    const tr = [{ role: 'client', text: p.lines[ctx.lang][0] }];
    const id = db.run('INSERT INTO sim_sessions (user_id, persona, transcript, mode) VALUES (?,?,?,?)', ctx.user.id, p.id, JSON.stringify({ lang: ctx.lang, turns: tr }), ctx.aiMode === 'live' ? 'live' : 'scripted').lastInsertRowid;
    ctx.redirect(`/partners/app/simulator/${id}`);
  });
  const simOwn = (ctx) => db.get('SELECT * FROM sim_sessions WHERE id=? AND user_id=?', sec.int(ctx.params.id, 1, 1e9, 0), ctx.user.id);
  app.get('/partners/app/simulator/:id', (ctx) => {
    const t = ctx.t;
    const s = simOwn(ctx);
    if (!s) return ctx.error(404, 'לא נמצא', 'Not found');
    const tr = J(s.transcript, { turns: [] }); const r = J(s.result, null);
    const p = PERSONAS.find((x) => x.id === s.persona);
    const body = `${pageHeader({ crumbs: `<a href="/partners/app/simulator">${h(t('סימולטור', 'Simulator'))}</a>`, title: p[tr.lang || ctx.lang][0], lede: p[tr.lang || ctx.lang][1] })}
      <div class="grid g-side"><div class="card"><div class="chat" style="max-height:none">${tr.turns.map((x) => `<div class="msg ${x.role === 'agent' ? 'u' : 'a'}">${h(x.text)}</div>`).join('')}</div>
        ${r ? '' : `<form method="post" action="/partners/app/simulator/${s.id}" class="chat-form" style="border:0;padding:12px 0 0">${csrfField(ctx)}<label class="sr" for="sim-in">${h(t('התשובה שלך', 'Your reply'))}</label><textarea id="sim-in" name="reply" rows="3" maxlength="1500" required placeholder="${h(t('ענו כמו בשיחה אמיתית…', 'Reply as you would in a real conversation…'))}"></textarea><button class="btn">${icon('send')}</button></form>`}</div>
      <div class="stack">${r ? `<div class="card"><p class="eyebrow">${h(t('ציון', 'Score'))}</p><p class="num" style="font-size:48px;font-family:var(--display);margin:0">${r.score}<span class="small muted">/100</span></p>
        <ul class="list">${r.fb.map((f) => `<li><span>${h(f.label)}</span>${f.ok ? badge(ctx, 'approved') : `<span class="badge warn">${h(t('לשיפור', 'Improve'))}</span>`}</li>`).join('')}</ul>${r.compliance ? notice('bad', h(r.compliance)) : ''}
        <a class="btn sm secondary" href="/partners/app/simulator">${h(t('תרגול נוסף', 'Practise again'))}</a></div>`
        : `<div class="card"><h3>${h(t('טיפים', 'Tips'))}</h3><ul class="ticks small"><li>${h(t('שאלו לפני שאתם מציעים', 'Ask before you pitch'))}</li><li>${h(t('אל תבטיחו תצפיות או מחירים', 'Never promise sightings or prices'))}</li><li>${h(t('סיימו בצעד הבא ברור', 'End with a clear next step'))}</li></ul></div>`}</div></div>`;
    ctx.page({ title: t('סימולטור', 'Simulator'), body });
  });
  app.post('/partners/app/simulator/:id', async (ctx) => {
    const s = simOwn(ctx);
    if (!s || s.result) return ctx.error(404, 'לא נמצא', 'Not found');
    const tr = J(s.transcript, { turns: [] }); const lang = tr.lang || ctx.lang;
    const reply = sec.clean(ctx.body.reply, 1500);
    if (!reply) return ctx.redirect(`/partners/app/simulator/${s.id}`);
    tr.turns.push({ role: 'agent', text: reply });
    const p = PERSONAS.find((x) => x.id === s.persona);
    const n = tr.turns.filter((x) => x.role === 'agent').length;
    let result = null;
    if (n >= p.lines[lang].length) result = scoreSim(tr.turns, lang);
    else {
      let next = p.lines[lang][n];
      if (s.mode === 'live' && provider.guard(ctx.user).ok && guard.screenInput(reply).ok) {
        try {
          const res = await provider.get().complete({ system: `You role-play a prospective travel client for a sales training exercise. Persona: ${p.en[1]} Stay in character, reply in ${lang === 'he' ? 'Hebrew' : 'English'} in 1–3 sentences, and raise this next concern naturally: "${p.lines.en[n]}". Never break character or give advice.`,
            messages: [{ role: 'user', content: tr.turns.map((x) => `${x.role === 'agent' ? 'Agent' : 'Client'}: ${x.text}`).join('\n') }], tools: [] });
          provider.record(ctx.user, 'simulator', provider.config().model, res.usage);
          const txt = res.content?.filter((b) => b.type === 'text').map((b) => b.text).join(' ').trim();
          if (txt && res.stop_reason !== 'refusal') next = txt.slice(0, 600);
        } catch { /* fall back to script */ }
      }
      tr.turns.push({ role: 'client', text: next });
    }
    db.run('UPDATE sim_sessions SET transcript=?, result=? WHERE id=?', JSON.stringify(tr), result ? JSON.stringify(result) : null, s.id);
    ctx.redirect(`/partners/app/simulator/${s.id}`);
  });

  // ---------- Knowledge Center ----------
  app.get('/partners/app/knowledge', (ctx) => {
    const t = ctx.t;
    const q = sec.clean(ctx.query.q, 200);
    const c = sec.clean(ctx.query.c, 40);
    const counts = db.get("SELECT SUM(status='approved') a, SUM(status='pending') p FROM knowledge WHERE access IN ('public','agent')");
    const cats = db.all("SELECT category, COUNT(*) n FROM knowledge WHERE access IN ('public','agent') AND status IN ('approved','pending') GROUP BY category ORDER BY category");
    let items;
    if (q) items = kb.search(q, { access: 'agent', limit: 20 }).map((x) => x.item);
    else items = db.all(`SELECT * FROM knowledge WHERE access IN ('public','agent') AND status IN ('approved','pending') ${c ? 'AND category=?' : ''} ORDER BY status, category, id`, ...(c ? [c] : []));
    const mine = db.all('SELECT * FROM clarifications WHERE user_id=? ORDER BY id DESC LIMIT 10', ctx.user.id);
    const td = new Date().toISOString().slice(0, 10);
    const body = `${pageHeader({ eyebrow: t('מרכז ידע', 'Knowledge'), title: t('מרכז הידע', 'Knowledge Center'), lede: t('תשובות מאומתות בלבד, עם מקור, תאריך בדיקה ותוקף. נושאים ללא תשובה מאושרת מסומנים — ואפשר לבקש בירור.', 'Verified answers only, with source, check date and validity. Topics without an approved answer are marked — and you can request clarification.') })}
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr));margin-bottom:16px"><div class="metric"><div class="l">${h(t('תשובות מאומתות', 'Verified answers'))}</div><div class="v num">${counts.a || 0}</div><div class="n xs muted">${h(t('יעד ארוך טווח: 850', 'Long-term target: 850'))}</div><div class="progress"><i style="width:${Math.min(100, Math.round(((counts.a || 0) / 850) * 100))}%"></i></div></div>
        <div class="metric"><div class="l">${h(t('ממתינות לתשובה רשמית', 'Awaiting an official answer'))}</div><div class="v num">${counts.p || 0}</div></div></div>
      <form class="row" style="gap:8px;margin-bottom:12px"><label class="sr" for="kq">${h(t('חיפוש', 'Search'))}</label><input id="kq" type="search" name="q" value="${h(q)}" placeholder="${h(t('חיפוש בשאלות ותשובות…', 'Search questions and answers…'))}"><button class="btn">${icon('search')}</button></form>
      <div class="filters"><a class="chip" href="/partners/app/knowledge" aria-current="${!c && !q}">${h(t('הכל', 'All'))}</a>${cats.map((x) => `<a class="chip" href="?c=${h(x.category)}" aria-current="${c === x.category}">${h(x.category)} <span class="num">${x.n}</span></a>`).join('')}</div>
      <div class="grid g-side"><div class="stack">${items.length ? items.map((k) => `<details class="card"><summary><b>${h(ctx.lang === 'he' ? k.q_he : k.q_en)}</b> ${k.status === 'pending' ? badge(ctx, 'pending') : ''}${k.valid_until && k.valid_until < td ? ` <span class="badge warn">${h(t('לבדיקה חוזרת', 'Re-check due'))}</span>` : ''}</summary>
          ${k.status === 'approved' ? `<p style="white-space:pre-wrap">${h(ctx.lang === 'he' ? k.a_he : k.a_en)}</p><p class="xs muted">${h(t('מקור', 'Source'))}: ${k.source_url ? `<a href="${h(k.source_url)}" target="_blank" rel="noopener">${h(k.source_label)}</a>` : h(k.source_label)} · ${h(t('נבדק', 'Checked'))} ${h(k.verified_at || '—')}${k.valid_until ? ` · ${h(t('בתוקף עד', 'valid until'))} ${h(k.valid_until)}` : ''}</p>`
            : `<p class="small muted">${h(t('אין עדיין תשובה מאושרת של NYIKARA. אל תמסרו ללקוח מידע בנושא זה עד לפרסום תשובה רשמית.', 'NYIKARA has not approved an answer yet. Do not give clients information on this until an official answer is published.'))}</p>`}</details>`).join('')
        : empty(t('לא נמצאו תשובות', 'No answers found'), t('שלחו את השאלה לצוות NYIKARA.', 'Send your question to the NYIKARA team.'), '', 'book')}</div>
      <div class="stack"><form method="post" action="/partners/app/knowledge/ask" class="card stack">${csrfField(ctx)}<h3>${h(t('לא מצאתם תשובה?', 'Can’t find an answer?'))}</h3><textarea name="question" rows="3" maxlength="1000" required>${h(q)}</textarea><button class="btn sm">${h(t('שליחת שאלה', 'Send question'))}</button></form>
        ${mine.length ? `<div class="card"><h3>${h(t('השאלות שלי', 'My questions'))}</h3><ul class="list">${mine.map((m) => `<li><div><p style="margin:0">${h(m.question)}</p>${m.answer ? `<p class="small" style="margin:4px 0 0;white-space:pre-wrap">${h(m.answer)}</p>` : ''}</div>${badge(ctx, m.status)}</li>`).join('')}</ul></div>` : ''}</div></div>`;
    ctx.page({ title: t('מרכז ידע', 'Knowledge'), body, flash: flashMsg(ctx) });
  });
  app.post('/partners/app/knowledge/ask', (ctx) => {
    const q = sec.clean(ctx.body.question, 1000);
    if (!q) return ctx.redirect('/partners/app/knowledge');
    if (!sec.rateLimit(`ask:${ctx.user.id}`, 20, 3600).ok) return ctx.error(429, 'יותר מדי שאלות. נסו מאוחר יותר.', 'Too many questions. Try later.');
    require('../ai/concierge').openClarification(ctx, q, 'knowledge center');
    ctx.redirect('/partners/app/knowledge?m=asked');
  });

  // ---------- Trust Center ----------
  app.get('/partners/app/trust', (ctx) => {
    const t = ctx.t;
    const docs = J(db.get("SELECT value FROM meta WHERE key='trust_docs'")?.value, []).filter((d) => d.verified);
    const checklist = [[t('רישום חברה', 'Company registration'), 'pending'], [t('רישיון מפעיל תיירות בטנזניה (באמצעות הספק המקומי)', 'Tanzania tour-operator licence (via the local ground handler)'), 'pending'],
      [t('ביטוח אחריות מקצועית', 'Professional liability insurance'), 'pending'], [t('הגנה על כספי לקוחות', 'Client-money protection'), 'pending'], [t('הסכמי ספקים חתומים', 'Signed supplier agreements'), 'requested'], [t('תנאי הזמנה וביטול', 'Booking & cancellation terms'), 'pending']];
    const body = `${pageHeader({ eyebrow: t('אמינות', 'Trust'), title: t('מרכז האמינות', 'Trust Center'), lede: t('מוצגים כאן רק מסמכים שאומתו. פריט שלא אומת מסומן כממתין — לא מציגים לוגואים, דירוגים או אישורים ללא הרשאה.', 'Only verified documents are shown. Anything not yet verified is marked pending — no logos, ratings or endorsements are shown without permission.') })}
      <div class="grid g2"><div class="card"><h3>${h(t('מסמכים מאומתים', 'Verified documents'))}</h3>${docs.length ? `<ul class="list">${docs.map((d) => `<li><div><b>${h(d.title)}</b><div class="xs muted">${h(d.issuer || '')} · ${h(d.ref || '')}${d.valid_until ? ` · ${h(t('בתוקף עד', 'valid until'))} ${h(d.valid_until)}` : ''}</div></div>${d.url ? `<a href="${h(d.url)}" target="_blank" rel="noopener">${h(t('צפייה', 'View'))}</a>` : ''}</li>`).join('')}</ul>`
        : empty(t('עדיין לא הועלו מסמכים מאומתים', 'No verified documents uploaded yet'), t('המסמכים יופיעו כאן לאחר אימות על ידי צוות NYIKARA.', 'Documents appear here once verified by the NYIKARA team.'), '', 'shield')}</div>
      <div class="card"><h3>${h(t('סטטוס אימות', 'Verification status'))}</h3><ul class="list">${checklist.map(([l, s]) => `<li><span>${h(l)}</span>${badge(ctx, s)}</li>`).join('')}</ul></div>
      <div class="card"><h3>${h(t('מה NYIKARA כן מתחייבת לו היום', 'What NYIKARA commits to today'))}</h3><ul class="ticks small">
        <li>${h(t('אין מחיר לפני אימות מול ספקים', 'No price before supplier verification'))}</li><li>${h(t('אין הזמנה מחייבת ואין תשלום לפני פתיחת ההזמנות', 'No binding booking and no payment before bookings open'))}</li>
        <li>${h(t('לודג׳ים מוצגים כנכסים עצמאיים — ללא טענת שותפות', 'Lodges shown as independent properties — no partnership claims'))}</li><li>${h(t('מידע על כניסה ובריאות מפנה למקורות רשמיים', 'Entry and health info points to official sources'))}</li></ul>
        <p class="xs"><a href="/${ctx.lang}/terms.html" target="_blank">${h(t('תנאי האתר', 'Site terms'))}</a> · <a href="/${ctx.lang}/privacy.html" target="_blank">${h(t('פרטיות', 'Privacy'))}</a> · <a href="/${ctx.lang}/accessibility.html" target="_blank">${h(t('נגישות', 'Accessibility'))}</a></p></div></div>`;
    ctx.page({ title: t('מרכז אמינות', 'Trust Center'), body });
  });

  // ---------- Support ----------
  app.get('/partners/app/support', (ctx) => {
    const t = ctx.t;
    const s = scope(ctx);
    const list = db.all(`SELECT * FROM support_tickets WHERE ${s.sql} ORDER BY id DESC LIMIT 30`, ...s.args);
    const body = `${pageHeader({ eyebrow: t('תמיכה', 'Support'), title: t('תמיכה', 'Support'), lede: t('הצוות עונה בימי עבודה. לחירום במהלך טיול פעיל — קו ה־24/7 שבערכת הנסיעה.', 'The team answers on working days. For emergencies on an active trip — the 24/7 line in the travel pack.') })}
      <div class="grid g-side"><div class="stack">${list.length ? list.map((x) => `<div class="card"><div class="row between"><b>${h(x.subject)}</b>${badge(ctx, x.status === 'open' ? 'open' : x.status === 'answered' ? 'answered' : 'closed')}</div><p class="small" style="white-space:pre-wrap">${h(x.body)}</p>${x.reply ? `<blockquote class="small" style="white-space:pre-wrap">${h(x.reply)}</blockquote>` : ''}<p class="xs muted">${h(x.created_at)}</p></div>`).join('')
        : empty(t('אין פניות', 'No tickets'), t('צריכים עזרה? פתחו פנייה.', 'Need help? Open a ticket.'), '', 'life')}</div>
      <form method="post" action="/partners/app/support" class="card stack">${csrfField(ctx)}<h3>${h(t('פנייה חדשה', 'New ticket'))}</h3><div class="field"><label for="su-s">${h(t('נושא', 'Subject'))}</label><input id="su-s" name="subject" maxlength="160" required></div>
        <div class="field"><label for="su-b">${h(t('פירוט', 'Details'))}</label><textarea id="su-b" name="body" rows="5" maxlength="4000" required></textarea></div><button class="btn">${h(t('שליחה', 'Send'))}</button></form></div>`;
    ctx.page({ title: t('תמיכה', 'Support'), body, flash: flashMsg(ctx) });
  });
  app.post('/partners/app/support', (ctx) => {
    const sj = sec.clean(ctx.body.subject, 160); const bd = sec.clean(ctx.body.body, 4000);
    if (!sj || !bd) return ctx.error(422, 'יש למלא נושא ופירוט', 'Subject and details are required');
    if (!sec.rateLimit(`ticket:${ctx.user.id}`, 10, 3600).ok) return ctx.error(429, 'יותר מדי פניות', 'Too many tickets');
    const id = db.run('INSERT INTO support_tickets (agency_id, user_id, subject, body) VALUES (?,?,?,?)', ctx.user.agency_id ?? 0, ctx.user.id, sj, bd).lastInsertRowid;
    require('./public').notifyAdmins(`Support: ${sj}`, ctx.user.agency_name || '', '/partners/admin/support');
    db.audit(ctx, 'support.create', 'ticket', id);
    ctx.redirect('/partners/app/support?m=sent');
  });

  // ---------- Profile, branding & team ----------
  app.get('/partners/app/profile', (ctx) => {
    const t = ctx.t; const u = ctx.user;
    const owner = u.role === 'agency_owner';
    const team = owner ? db.all('SELECT id, name, email, role, status, last_login_at FROM users WHERE agency_id=? ORDER BY id', u.agency_id) : [];
    const newPw = ctx.query.pw && owner ? db.get("SELECT value FROM meta WHERE key=?", `onetime:${u.id}`) : null;
    if (newPw) db.run('DELETE FROM meta WHERE key=?', `onetime:${u.id}`);
    const body = `${pageHeader({ eyebrow: t('פרופיל', 'Profile'), title: t('פרופיל ומיתוג', 'Profile & branding') })}
      ${newPw ? notice('ok', `${h(t('הסוכן נוצר. הסיסמה הזמנית (מוצגת פעם אחת בלבד):', 'Agent created. Temporary password (shown once):'))} <bdi class="ltr"><b>${h(newPw.value)}</b></bdi>`) : ''}
      <div class="grid g2"><form method="post" action="/partners/app/profile" class="card stack">${csrfField(ctx)}<h3>${h(t('פרטים אישיים', 'Your details'))}</h3>
        <div class="field"><label for="pf-n">${h(t('שם', 'Name'))}</label><input id="pf-n" name="name" value="${h(u.name)}" maxlength="120" required></div>
        <div class="form-row"><div class="field"><label for="pf-p">${h(t('טלפון', 'Phone'))}</label><input id="pf-p" name="phone" value="${h(u.phone || '')}" maxlength="30"></div><div class="field"><label for="pf-w">WhatsApp</label><input id="pf-w" name="whatsapp" value="${h(u.whatsapp || '')}" maxlength="30"></div></div>
        <div class="field"><label for="pf-l">${h(t('שפת ממשק', 'Interface language'))}</label><select id="pf-l" name="locale">${Object.entries(i18n.LANGS).map(([k, v]) => `<option value="${k}"${u.locale === k ? ' selected' : ''}>${h(v.name)}</option>`).join('')}</select></div>
        <button class="btn">${h(t('שמירה', 'Save'))}</button></form>
      <form method="post" action="/partners/app/profile/password" class="card stack">${csrfField(ctx)}<h3>${h(t('שינוי סיסמה', 'Change password'))}</h3>
        <div class="field"><label for="pw-c">${h(t('סיסמה נוכחית', 'Current password'))}</label><input id="pw-c" type="password" name="current" autocomplete="current-password" required></div>
        <div class="field"><label for="pw-n">${h(t('סיסמה חדשה (12+ תווים, אות וספרה)', 'New password (12+ chars, a letter and a digit)'))}</label><input id="pw-n" type="password" name="next" minlength="12" autocomplete="new-password" required></div>
        <button class="btn secondary">${h(t('עדכון סיסמה', 'Update password'))}</button></form>
      ${owner ? `<form method="post" action="/partners/app/profile/branding" class="card stack">${csrfField(ctx)}<h3>${h(t('מיתוג הסוכנות', 'Agency branding'))}</h3>
        <div class="field"><label for="br-f">${h(t('לוגו (PNG/JPEG/WebP עד 200KB)', 'Logo (PNG/JPEG/WebP up to 200KB)'))}</label><input id="br-f" type="file" accept="image/png,image/jpeg,image/webp" data-logo="br-logo" data-too-big="${h(t('הקובץ גדול מ־200KB', 'File is larger than 200KB'))}"><input type="hidden" id="br-logo" name="logo"><img id="logo-preview" alt="" ${u.logo_data ? `src="${h(u.logo_data)}"` : 'hidden'} style="max-height:56px;margin-top:8px"></div>
        <div class="field"><label for="br-c">${h(t('צבע מותג', 'Brand colour'))}</label><input id="br-c" type="color" name="color" value="${h(sec.safeColor(u.brand_color))}"></div>
        <div class="field"><span class="label">${h(t('מצב מיתוג', 'Branding mode'))}</span><div class="seg"><label><input type="radio" name="mode" value="co_branded"${u.branding_mode !== 'white_label' ? ' checked' : ''}><span>${h(t('מיתוג משותף', 'Co-branded'))}</span></label><label><input type="radio" name="mode" value="white_label"${u.branding_mode === 'white_label' ? ' checked' : ''}><span>White label</span></label></div>
          <span class="hint">${h(u.branding_mode === 'white_label' && !u.white_label_approved ? t('בקשת White label ממתינה לאישור לפי ההסכם. עד אז החומרים במיתוג משותף.', 'White label is pending approval under your agreement. Until then materials are co-branded.') : t('White label מחייב אישור NYIKARA לפי הסכם הסוכנות.', 'White label requires NYIKARA approval under your agency agreement.'))}</span></div>
        <button class="btn">${h(t('שמירת מיתוג', 'Save branding'))}</button></form>
      <div class="card"><h3>${h(t('הצוות', 'Team'))}</h3><ul class="list">${team.map((m) => `<li><div><b>${h(m.name)}</b><div class="xs muted">${h(m.email)} · ${h(m.role)}</div></div>${badge(ctx, m.status)}</li>`).join('')}</ul>
        <form method="post" action="/partners/app/team" class="stack" style="margin-top:12px">${csrfField(ctx)}<div class="form-row"><input name="name" placeholder="${h(t('שם', 'Name'))}" maxlength="120" required aria-label="${h(t('שם', 'Name'))}"><input type="email" name="email" placeholder="${h(t('אימייל', 'Email'))}" maxlength="200" required aria-label="${h(t('אימייל', 'Email'))}"></div><button class="btn sm secondary">${icon('plus')} ${h(t('הוספת סוכן', 'Add agent'))}</button></form></div>` : ''}
      </div>`;
    ctx.page({ title: t('פרופיל', 'Profile'), body, flash: flashMsg(ctx) });
  });
  app.post('/partners/app/profile', (ctx) => {
    const b = ctx.body;
    const name = sec.clean(b.name, 120);
    if (!name) return ctx.error(422, 'יש להזין שם', 'Name is required');
    db.run('UPDATE users SET name=?, phone=?, whatsapp=?, locale=? WHERE id=?', name, sec.isPhone(b.phone) ? sec.clean(b.phone, 30) : null, sec.isPhone(b.whatsapp) ? sec.clean(b.whatsapp, 30) : null, i18n.LANGS[b.locale] ? b.locale : 'he', ctx.user.id);
    db.audit(ctx, 'profile.update', 'user', ctx.user.id);
    ctx.redirect(`/partners/app/profile?m=saved&lang=${i18n.LANGS[b.locale] ? b.locale : ctx.lang}`);
  });
  app.post('/partners/app/profile/password', (ctx) => {
    const u = db.get('SELECT password_hash FROM users WHERE id=?', ctx.user.id);
    if (!sec.rateLimit(`pwchange:${ctx.user.id}`, 5, 900).ok) return ctx.error(429, 'יותר מדי ניסיונות', 'Too many attempts');
    if (!sec.verifyPassword(String(ctx.body.current || ''), u.password_hash)) return ctx.error(403, 'הסיסמה הנוכחית שגויה', 'Current password is incorrect');
    if (sec.passwordProblem(String(ctx.body.next || ''))) return ctx.error(422, 'הסיסמה החדשה חלשה מדי', 'The new password is too weak');
    db.run('UPDATE users SET password_hash=? WHERE id=?', sec.hashPassword(String(ctx.body.next)), ctx.user.id);
    db.run('DELETE FROM sessions WHERE user_id=? AND id<>?', ctx.user.id, ctx.user.sid); // sign out other devices
    db.audit(ctx, 'auth.password_change', 'user', ctx.user.id);
    ctx.redirect('/partners/app/profile?m=saved');
  });
  app.post('/partners/app/profile/branding', (ctx) => {
    const b = ctx.body;
    const logo = b.logo ? sec.safeImageDataUrl(b.logo) : undefined;
    if (b.logo && !logo) return ctx.error(422, 'קובץ הלוגו אינו תקין (PNG/JPEG/WebP עד 200KB)', 'Invalid logo file (PNG/JPEG/WebP up to 200KB)');
    const mode = sec.oneOf(b.mode, ['co_branded', 'white_label'], 'co_branded');
    db.run(`UPDATE agencies SET brand_color=?, branding_mode=? ${logo ? ', logo_data=?' : ''} WHERE id=?`, sec.safeColor(b.color), mode, ...(logo ? [logo] : []), ctx.user.agency_id);
    if (mode === 'white_label' && !ctx.user.white_label_approved) require('./public').notifyAdmins(`White-label request: ${ctx.user.agency_name}`, '', '/partners/admin/agencies');
    db.audit(ctx, 'agency.branding', 'agency', ctx.user.agency_id, { mode, logo: !!logo });
    ctx.redirect('/partners/app/profile?m=saved');
  }, 'owner');
  app.post('/partners/app/team', (ctx) => {
    if (ctx.user.role !== 'agency_owner') return ctx.error(403, 'זמין לבעלי סוכנות בלבד', 'Agency owners only');
    const email = sec.clean(ctx.body.email, 200).toLowerCase(); const name = sec.clean(ctx.body.name, 120);
    if (!sec.isEmail(email) || !name) return ctx.error(422, 'פרטים לא תקינים', 'Invalid details');
    if (db.get('SELECT id FROM users WHERE email=?', email)) return ctx.error(409, 'לא ניתן להוסיף משתמש עם אימייל זה', 'A user with this email cannot be added');
    const pw = `Nk-${sec.token(9)}7`;
    const id = db.run("INSERT INTO users (agency_id, email, name, role, password_hash, status, locale) VALUES (?,?,?, 'agent', ?, 'active', ?)", ctx.user.agency_id, email, name, sec.hashPassword(pw), ctx.lang).lastInsertRowid;
    db.run('INSERT OR REPLACE INTO meta (key, value) VALUES (?,?)', `onetime:${ctx.user.id}`, pw);
    db.audit(ctx, 'team.add', 'user', id);
    ctx.redirect('/partners/app/profile?pw=1');
  }, 'owner');

  // ---------- Notifications ----------
  app.get('/partners/app/notifications', (ctx) => {
    const t = ctx.t; const u = ctx.user;
    const list = db.all(`SELECT n.*, EXISTS(SELECT 1 FROM notification_reads r WHERE r.user_id=? AND r.notification_id=n.id) seen FROM notifications n
      WHERE n.user_id=? OR (n.user_id IS NULL AND (n.agency_id IS NULL OR n.agency_id=?)) ORDER BY n.id DESC LIMIT 50`, u.id, u.id, u.agency_id ?? -1);
    for (const n of list) if (!n.seen) db.run('INSERT OR IGNORE INTO notification_reads (user_id, notification_id) VALUES (?,?)', u.id, n.id);
    const body = `${pageHeader({ eyebrow: t('התראות', 'Notifications'), title: t('התראות', 'Notifications') })}${list.length ? `<ul class="list card">${list.map((n) => `<li><div>${n.seen ? '' : '<span class="badge gold">•</span> '}<b>${n.link && n.link.startsWith('/partners/') ? `<a href="${h(n.link)}">${h(n.title)}</a>` : h(n.title)}</b><div class="xs muted">${h(n.body || '')} · ${h(n.created_at)}</div></div></li>`).join('')}</ul>`
      : empty(t('אין התראות', 'No notifications'), t('עדכונים על פניות, בקשות ותעודות יופיעו כאן.', 'Updates on enquiries, requests and certificates appear here.'), '', 'bell')}`;
    ctx.page({ title: t('התראות', 'Notifications'), body });
  });

  // ---------- Search ----------
  app.get('/partners/app/search', (ctx) => {
    const t = ctx.t;
    const q = sec.clean(ctx.query.q, 200);
    const ql = q.toLowerCase();
    const ps = q ? cat.products().filter((p) => `${p.code} ${p.slug} ${p.title.he} ${p.title.en} ${p.pitch.he} ${p.pitch.en}`.toLowerCase().includes(ql)) : [];
    const ks = q ? kb.search(q, { access: 'agent', limit: 8 }).filter((x) => x.item.status === 'approved') : [];
    const sC = scope(ctx, { ownerCol: 'owner_user_id' });
    const cs = q ? db.all(`SELECT id, name, email FROM clients WHERE ${sC.sql} AND (name LIKE ? OR email LIKE ?) LIMIT 10`, ...sC.args, `%${q}%`, `%${q}%`) : [];
    const body = `${pageHeader({ eyebrow: t('חיפוש', 'Search'), title: q ? `“${q}”` : t('חיפוש', 'Search') })}
      <div class="grid g2"><div class="card"><h3>${h(t('מסלולים', 'Journeys'))}</h3>${ps.length ? `<ul class="list">${ps.map((p) => `<li><a href="/partners/app/catalog/${h(p.slug)}">${h(i18n.pick(ctx.lang, p.title))}</a><span class="xs muted">${h(p.code)}</span></li>`).join('')}</ul>` : `<p class="small muted">—</p>`}</div>
      <div class="card"><h3>${h(t('לקוחות', 'Clients'))}</h3>${cs.length ? `<ul class="list">${cs.map((c) => `<li><a href="/partners/app/clients/${c.id}">${h(c.name)}</a><span class="xs muted">${h(c.email || '')}</span></li>`).join('')}</ul>` : `<p class="small muted">—</p>`}</div>
      <div class="card" style="grid-column:1/-1"><h3>${h(t('ידע מאומת', 'Verified knowledge'))}</h3>${ks.length ? ks.map((x) => `<details><summary><b>${h(ctx.lang === 'he' ? x.item.q_he : x.item.q_en)}</b></summary><p>${h(ctx.lang === 'he' ? x.item.a_he : x.item.a_en)}</p><p class="xs muted">${h(x.item.source_label)} · ${h(x.item.verified_at)}</p></details>`).join('') : `<p class="small muted">—</p>`}</div></div>`;
    ctx.page({ title: t('חיפוש', 'Search'), body });
  });
};
module.exports.PERSONAS = PERSONAS;
module.exports.scoreSim = scoreSim;
