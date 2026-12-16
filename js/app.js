/* ===========================================================
   תיק מסע - אפליקציה (סקיצה ראשונית, שמירה מקומית בדפדפן)
   =========================================================== */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl2br = s => esc(s).replace(/\n/g, '<br>');
const uid = () => Math.random().toString(36).slice(2, 10);

/* ---------- אחסון ---------- */
const KEY = 'tikmasa_v1';
function defaults() {
  return { user: null, files: [], favorites: [], uploads: [], tips: [], settings: { defaultSchool: '', navCollapsed: false } };
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); return s ? { ...defaults(), ...s } : defaults(); }
  catch { return defaults(); }
}
let state = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }

const READY = buildReadyFiles();
const library = () => [...INDEX_ITEMS, ...SAMPLE_LIBRARY, ...state.uploads];
const getItem = id => library().find(i => i.id === id);
const allTips = () => [...SAMPLE_TIPS, ...state.tips];
const getFile = id => id === 'draft' ? guestFile : state.files.find(f => f.id === id);
const readyFiles = () => [...state.files.filter(f => f.shared), ...READY];

/* ---------- אורח מול משתמש מחובר ----------
   כל אחד יכול לגלוש ולבנות תיק. שמירה, ייבוא, ייצוא, שימוש בתוכן, מועדפים
   והעלאה דורשים כניסה לאזור האישי. תיק של אורח הוא טיוטה בזיכרון בלבד,
   ועובר לתיקים שלו ברגע שהוא נכנס. */
let guestFile = null;
let afterLogin = null;
function requireLogin(reason, then) {
  if (state.user) return true;
  openLoginModal(reason, then);
  return false;
}
function openLoginModal(reason, then) {
  afterLogin = then || null;
  $('.modal-bg')?.remove();
  const m = document.createElement('div');
  m.className = 'modal-bg';
  m.innerHTML = `<form class="modal" data-form="login">
    <h2>המסע שלי, התיק שלי</h2>
    <p class="muted">${esc(reason || 'כניסה לאזור האישי')}</p>
    <label>שם משתמש<input name="name" required autocomplete="username"></label>
    <label>סיסמה<input name="pass" type="password" required autocomplete="current-password"></label>
    <div class="modal-actions"><button type="button" class="btn ghost" data-action="close-modal">ביטול</button><button class="btn primary">כניסה</button></div>
    <p class="note">גרסת הדגמה: אין אימות אמיתי, כל שם וסיסמה יעבדו.</p>
  </form>`;
  document.body.appendChild(m);
  $('input', m).focus();
}

/* ---------- עזרים כלליים ---------- */
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('out'), 2600);
  setTimeout(() => t.remove(), 3000);
}
function fileTitle(f) {
  return `תיק מסע - ${f.name || 'ללא שם'}${f.school ? ' - ' + f.school : ''}`;
}
function fmtDate(ts) { return new Date(ts).toLocaleDateString('he-IL'); }
function parseHash() {
  const raw = location.hash.slice(1) || 'home';
  const [path, qs] = raw.split('?');
  const parts = path.split('/');
  const q = Object.fromEntries(new URLSearchParams(qs || ''));
  return { route: parts[0], id: parts[1] ? decodeURIComponent(parts[1]) : null, q };
}
function go(h) { location.hash = h; }

/* מחזיר את כל המעגלים בתיק, עם הקשר (יום, תווית, נתיב) */
function listCircles(file) {
  const out = [];
  file.days.forEach((d, di) => {
    d.blocks.forEach((b, bi) => {
      if (b.type === 'circle') out.push({ circle: b, di, day: d, label: b.label, path: `days.${di}.blocks.${bi}` });
      if (b.type === 'group') b.circles.forEach((c, ci) => out.push({
        circle: c, di, day: d, label: `${b.itemLabel} ${ci + 1}`, groupTitle: b.title,
        path: `days.${di}.blocks.${bi}.circles.${ci}`,
      }));
    });
  });
  return out;
}
function findCircle(file, cid) { return listCircles(file).find(x => x.circle.id === cid); }
function getPath(obj, path) { return path.split('.').reduce((o, k) => o?.[k], obj); }
function setPath(obj, path, val) {
  const ks = path.split('.'); const last = ks.pop();
  const o = ks.reduce((o, k) => o[k], obj); o[last] = val;
}

/* ממיר פריט מהספרייה לפריט בתוך מעגל בתיק (עותק עצמאי שניתן לעריכה) */
function libToFileItem(li) {
  let body = (li.sections || []).map(s => `${s.h}: ${s.t}`).join('\n');
  if (li.source) body = `מקור (${li.source.fileKind}): ${li.source.url}`;   // פריט מאונדקס: קישור לקובץ המקורי
  return { uid: uid(), ref: li.id, type: li.type, title: li.title, body, equipment: li.equipment || '' };
}
function insertIntoCircle(file, cid, li) {
  const hit = findCircle(file, cid);
  if (!hit) return false;
  const c = hit.circle;
  if (li.type === 'circle') {
    if (!c.name) c.name = li.title.replace(/^מעגל [^-]+- /, '');
    (li.parts || []).forEach(p => {
      if (p.ref) { const sub = getItem(p.ref); if (sub) c.items.push(libToFileItem(sub)); }
      else c.items.push({ uid: uid(), type: p.type, title: p.title || ITEM_TYPES[p.type].single, body: p.text || '', equipment: '' });
    });
    if (li.aniQuestion) {
      if (c.ani && !c.aniQuestion) c.aniQuestion = li.aniQuestion;
      else if (!c.ani) c.items.push({ uid: uid(), type: 'question', title: li.aniQuestion, body: '', equipment: '' });
    }
  } else if (li.type === 'question' && c.ani && !c.aniQuestion) {
    c.aniQuestion = li.title;
  } else {
    c.items.push(libToFileItem(li));
  }
  file.updatedAt = Date.now();
  save();
  return hit;
}

/* ===========================================================
   מסגרת: הדר + תפריט צד
   =========================================================== */
/* האזורים הראשיים - מופיעים תמיד בהדר, בכל מסך */
const NAV = [
  { r: 'build',   t: 'בניית תיק חדש' },
  { r: 'content', t: 'תוכן' },
  { r: 'upload',  t: 'הוספת תוכן' },
  { r: 'ready',   t: 'תיקי מסע מוכנים' },
  { r: 'tips',    t: 'טיפים' },
  { r: 'extras',  t: 'טוב שיהיה' },
];
const ROUTE_PARENT = { editor: 'build', item: 'content', readyfile: 'ready', tip: 'tips', extra: 'extras' };

function avatarHtml(u, cls = '') {
  return u.avatar ? `<span class="avatar ${cls}"><img src="${u.avatar}" alt=""></span>` : `<span class="avatar ${cls}">${esc((u.name || '?')[0])}</span>`;
}
function renderShell(route) {
  const active = ROUTE_PARENT[route] || route;
  const u = state.user;
  $('#app').innerHTML = `
    <header class="topbar">
      <a class="brand" href="#home" aria-label="קופיטבע - תיק מסע" title="תיק מסע"><span class="brand-a">קופי</span><span class="brand-b">טבע</span></a>
      <nav class="mainnav" id="mainnav" aria-label="אזורי האתר">
        ${NAV.map(n => `<a href="#${n.r}" class="${n.r === active ? 'active' : ''}" ${n.r === active ? 'aria-current="page"' : ''}>${n.t}</a>`).join('')}
      </nav>
      <div class="topbar-spacer"></div>
      ${u
        ? `<a class="user-chip ${active === 'personal' ? 'active' : ''}" href="#personal" title="אזור אישי">${avatarHtml(u)}<span class="lb-text">האזור האישי שלי</span></a>`
        : `<button class="login-btn" data-action="login" aria-label="כניסה לאזור האישי"><img src="img/icon-user.svg" alt="" width="21" height="24"><span class="lb-text">כניסה לאזור האישי</span></button>`}
      <button class="menu-btn" data-action="toggle-menu" aria-label="תפריט" aria-expanded="false" aria-controls="mainnav"><span></span><span></span><span></span></button>
    </header>
    <div class="shell" id="shell"><main id="main"></main></div>`;
}

/* ===========================================================
   מסכים
   =========================================================== */
const Views = {};

/* ---------- בית (פתוח לכולם) ---------- */
Views.home = () => {
  const u = state.user;
  const recent = u ? [...state.files].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3) : [];
  const tiles = [
    ['build', 'בניית תיק חדש', 'פתיחת תיק על בסיס השלד הקבוע, ועריכה בכתבן'],
    ['content', 'תוכן', 'מעגלים, משחקים, שאלות אני, מטודות, הדרכות, קטעים ושירים'],
    ['upload', 'הוספת תוכן', 'משתפים משחק, מטודה או קטע עם כל המדריכים'],
    ['ready', 'תיקי מסע מוכנים', 'תיקים שמדריכים בנו ובחרו לפרסם'],
    ['tips', 'טיפים', 'מדריכי מסע משתפים'],
    ['extras', 'טוב שיהיה', 'רשימות ציוד, עזרי הדרכה ונהלים'],
  ];
  /* מיקום הסימונים על השביל, באחוזים מתוך התמונה (לפי הפיגמה). הסדר לפי ימי המסע, מלמטה למעלה */
  const PINS = [
    ['self', 25.885, 56.52], ['group', 30.208, 49.40], ['community', 24.115, 45.42, 'l'],
    ['people', 25.521, 39.04], ['state', 21.979, 33.30, 'l'], ['judaism', 17.656, 26.92, 'l'],
  ];   // 'l' = במובייל התווית נפתחת שמאלה, כדי שסימונים קרובים לא יכסו זה את זה
  $('#main').innerHTML = `
    <section class="hero" aria-label="פתיחה">
      <div class="hero-media">
        <div class="hero-stage">
          <img class="hero-bg" src="img/hero-bg.jpg" alt="" width="1672" height="941" fetchpriority="high">
          <nav class="pins" aria-label="ימי המסע">
            ${PINS.map(([k, x, y, side]) => `<a class="pin${side ? ' ' + side : ''}" style="--x:${x};--y:${y}" href="#content?day=${k}" title="תוכן ליום: ${esc(dayName(k))}"><img src="img/pin.svg" alt="" width="41" height="51"><span>${esc(dayName(k))}</span></a>`).join('')}
          </nav>
        </div>
        <form class="hero-search" data-form="hero-search" role="search">
          <input type="search" name="q" placeholder="מחפשים משחק, מטודה או שיר?" aria-label="חיפוש בתוכן" autocomplete="off">
          <button type="submit" aria-label="חיפוש"><img src="img/icon-search.svg" alt="" width="25" height="25"></button>
        </form>
      </div>
      <div class="hero-card">
        <div class="hero-card-body">
          <h1 class="hero-title"><span>בונים תיק מסע</span><span>יום אחרי יום</span></h1>
          <p class="hero-sub">כל הרעיונות, המשחקים והמעגלים במקום אחד</p>
          <div class="hero-actions">
            <a class="hbtn hbtn-primary" href="#build">בניית תיק חדש</a>
            <a class="hbtn hbtn-ghost" href="#content">לגלות תוכן</a>
          </div>
          <p class="hero-note">${u ? `ברוך הבא, ${esc(u.name)}` : 'אפשר להתחיל בלי להירשם'}</p>
        </div>
      </div>
    </section>
    <div class="page home-areas">
      <h2 class="section-title">כל האזורים</h2>
      <div class="tiles">
        ${tiles.map(([r, t, d]) => `<a class="tile ${r === 'build' ? 'tile-main' : ''}" href="#${r}"><strong>${t}</strong><span>${d}</span></a>`).join('')}
      </div>
      ${recent.length ? `
        <h2 class="section-title">להמשיך לעבוד על</h2>
        <div class="cards">${recent.map(f => fileCard(f)).join('')}</div>` : ''}
    </div>`;
};

function fileCard(f, personal = false) {
  return `<div class="card">
    <a class="card-title" href="#editor/${f.id}">${esc(fileTitle(f))}</a>
    <div class="meta">עודכן ${fmtDate(f.updatedAt)}${f.shared ? ' · <strong class="shared-tag">מפורסם בתיקים מוכנים</strong>' : ''}</div>
    <div class="card-actions">
      <a class="btn small" href="#editor/${f.id}">פתיחה בכתבן</a>
      <button class="btn small ghost" data-action="export-word" data-id="${f.id}">ייצוא ל-Word</button>
      ${personal ? `
        <button class="btn small ${f.shared ? 'ghost' : ''}" data-action="share" data-id="${f.id}">${f.shared ? 'הסרה מתיקים מוכנים' : 'פרסום בתיקים מוכנים'}</button>
        <button class="btn small ghost danger" data-action="del-file" data-id="${f.id}">מחיקה</button>` : ''}
    </div>
  </div>`;
}

/* ---------- בניית תיק חדש ---------- */
Views.build = () => {
  const u = state.user;
  $('#main').innerHTML = `
    <div class="page fill">
      <h1 class="page-title">בניית תיק חדש</h1>
      <form class="panel new-file" data-form="new-file">
        <p class="muted">התיק נפתח עם השלד הקבוע של 6 ימי המסע. את החלקים המסומנים אפשר לערוך ולהוסיף אליהם תוכן.</p>
        <div class="row">
          <label>שם התיק / קבוצה<input name="name" required placeholder="לדוגמה: שכבת י׳ קבוצה 3"></label>
          <label>בית ספר<input name="school" value="${esc(state.settings.defaultSchool)}" placeholder="שם בית הספר"></label>
          <button class="btn primary">פתיחת תיק</button>
        </div>
        ${u ? '' : `<p class="note">אפשר לבנות בלי להתחבר. התיק יישמר רק אחרי כניסה לאזור האישי.</p>`}
      </form>
      ${guestFile && !u ? `<p>יש לך טיוטה פתוחה: <a href="#editor/draft">${esc(fileTitle(guestFile))}</a></p>` : ''}
      ${u ? `<p class="muted">התיקים השמורים שלך נמצאים ב<a href="#personal">אזור האישי</a>. אפשר גם <a href="#ready">להתחיל מתיק מוכן</a>.</p>`
          : `<p class="muted">אפשר גם <a href="#ready">לעיין בתיקים מוכנים</a> לקבלת השראה.</p>`}
    </div>`;
};

/* ---------- הכתבן ---------- */
let editorTarget = null;          // מזהה המעגל שאליו מוסיפים תוכן
let libFilter = { type: 'circle', q: '', day: '', kind: '' };

Views.editor = (id) => {
  const file = getFile(id);
  if (!file) { $('#main').innerHTML = `<div class="page"><p class="empty">התיק לא נמצא. <a href="#build">לבניית תיק חדש</a></p></div>`; return; }
  if (editorTarget && !findCircle(file, editorTarget)) editorTarget = null;
  const draft = file === guestFile;
  $('#main').innerHTML = `
    <div class="editor" data-file="${file.id}">
      ${draft ? `<div class="guest-banner">זו טיוטה שלא נשמרת. כדי לשמור את התיק, להוסיף תוכן מהספרייה ולייצא, צריך להיכנס לאזור האישי.
        <button class="btn small primary" data-action="login">כניסה ושמירה</button></div>` : ''}
      <div class="editor-bar">
        <strong class="editor-name">${esc(fileTitle(file))}</strong>
        <span class="save-state" id="save-state">${draft ? 'טיוטה, לא נשמרת' : 'נשמר'}</span>
        <div class="day-jumps">${file.days.map((d, i) => `<button class="chip" data-jump="d-${i}">${esc(dayName(d.key))}</button>`).join('')}
          <button class="chip" data-jump="summary-table">טבלה</button><button class="chip" data-jump="appendix">נספחים</button></div>
        <div class="topbar-spacer"></div>
        <button class="btn small" data-action="export-word" data-id="${file.id}">ייצוא ל-Word</button>
        <button class="btn small ghost" data-action="toggle-lib">ספריית תוכן</button>
      </div>
      <div class="editor-body" id="editor-body">
        <div class="doc-scroll" id="doc-scroll"><article class="doc" id="doc">${renderDoc(file, {})}</article></div>
        <aside class="lib-panel" id="lib-panel">${renderLibPanel(file)}</aside>
      </div>
    </div>`;
};

function rerenderDoc(file) {
  const sc = $('#doc-scroll'); const top = sc ? sc.scrollTop : 0;
  $('#doc').innerHTML = renderDoc(file, {});
  if (sc) sc.scrollTop = top;
  $('.editor-name').textContent = fileTitle(file);
}
function rerenderLib(file) { $('#lib-panel').innerHTML = renderLibPanel(file); }

/* --- ציור המסמך (משמש גם לתצוגת תיק מוכן) --- */
function ed(path, value, ph, multi = false, ro = false) {
  if (ro) return value ? `<span class="${multi ? 'ro-block' : ''}">${nl2br(value)}</span>` : `<span class="muted">-</span>`;
  const tag = multi ? 'div' : 'span';
  return `<${tag} class="ed ${multi ? 'multi' : ''}" contenteditable="plaintext-only" spellcheck="true" data-path="${path}" data-ph="${esc(ph)}">${esc(value)}</${tag}>`;
}
const L = (t) => `<span class="locked" title="חלק קבוע בשלד">${esc(t)}</span>`;

function renderDoc(file, { ro = false }) {
  const days = file.days.map((d, di) => renderDay(file, d, di, ro)).join('');
  return `
    <header class="doc-head">
      <div class="doc-title">${L('תיק מסע')} ${ed('name', file.name, 'שם', false, ro)} ${L('-')} ${ed('school', file.school, 'שם בית הספר', false, ro)}</div>
    </header>
    ${renderToc(file)}
    <div class="doc-part">${L('1. ימי המסע מפורט')}</div>
    ${days}
    ${renderSummaryTable(file)}
    ${renderAppendix(file, ro)}`;
}

function renderToc(file) {
  return `<section class="toc">
    <h2>${L('תוכן עניינים')}</h2>
    <ol>
      <li><a data-jump="d-0">ימי המסע מפורט</a>
        <ol class="toc-days">${file.days.map((d, i) => `<li><a data-jump="d-${i}">${esc(d.title)}</a>
          <span class="toc-circles">${listCircles(file).filter(c => c.di === i).map(c =>
            `<a data-jump="c-${c.circle.id}">${esc(c.label)}${c.circle.name ? ': ' + esc(c.circle.name) : ''}</a>`).join(' · ')}</span></li>`).join('')}</ol>
      </li>
      <li><a data-jump="summary-table">טבלת סיכום הימים</a></li>
      <li><a data-jump="appendix">נספחים</a>
        <ol class="toc-sub" type="א"><li>קטעים</li><li>עזרים למטודות ומשחקים</li><li>שירים וקטעי שמע</li><li>ציוד נדרש</li></ol>
      </li>
    </ol>
  </section>`;
}

function renderDay(file, d, di, ro) {
  return `<section class="day" id="d-${di}">
    <h2 class="day-title">${L(d.title)}</h2>
    <div class="field">${L('שאלה מרכזית -')} ${ed(`days.${di}.question`, d.question, 'כתבו את השאלה המרכזית של היום', false, ro)}</div>
    ${d.hasGoals ? `<div class="field">${L('מטרות היום:')} ${ed(`days.${di}.goals`, d.goals, 'מטרה בכל שורה', true, ro)}</div>` : ''}
    <div class="blocks">${d.blocks.map((b, bi) => renderBlock(b, `days.${di}.blocks.${bi}`, ro)).join('')}</div>
  </section>`;
}

function renderBlock(b, path, ro) {
  if (b.type === 'fixed') return `<div class="fixed-act">${L('● ' + b.label)}</div>`;
  if (b.type === 'circle') return renderCircle(b, path, b.label, ro);
  if (b.type === 'group') {
    return `<div class="group">
      <div class="group-head">
        ${b.title ? L(b.title) : ''}
        ${ro ? '' : `<span class="stepper" title="${esc(b.hint)}">
          <span class="muted">${esc(b.hint)}:</span>
          <button class="step" data-action="group-minus" data-path="${path}" ${b.circles.length <= b.min ? 'disabled' : ''}>−</button>
          <strong>${b.circles.length}</strong>
          <button class="step" data-action="group-plus" data-path="${path}">+</button></span>`}
      </div>
      ${b.circles.map((c, ci) => renderCircle(c, `${path}.circles.${ci}`, `${b.itemLabel} ${ci + 1}`, ro)).join('')}
    </div>`;
  }
  return '';
}

const ADD_TYPES = [['game', 'משחק'], ['method', 'מטודה'], ['text', 'טקסט'], ['song', 'שיר'], ['questions', 'שאלות'], ['guidance', 'הדרכה']];

function renderCircle(c, path, label, ro) {
  const sel = !ro && editorTarget === c.id;
  return `<div class="circle ${sel ? 'selected' : ''}" id="c-${c.id}" data-cid="${c.id}">
    <div class="circle-head">${L(label)} ${L('-')} ${ed(`${path}.name`, c.name, 'שם המעגל', false, ro)}
      ${sel ? '<span class="target-tag">יעד להוספה</span>' : ''}
      ${ro && (c.items.length || c.name) ? `<button class="btn tiny primary pull-btn" data-action="import-circle" data-cid="${c.id}">יבא לתיק שלי</button>` : ''}</div>
    <div class="circle-items">${c.items.map((it, ii) => renderFileItem(it, `${path}.items.${ii}`, ii, c.items.length, ro)).join('')}</div>
    ${ro ? '' : `<div class="add-row"><span class="muted">${L('הוסף:')}</span>
      ${ADD_TYPES.map(([t, n]) => `<button class="add-btn" data-action="add" data-type="${t}" data-cid="${c.id}">${n}</button>`).join('')}
      <button class="add-btn" data-action="add" data-type="circle" data-cid="${c.id}">מעגל מוכן</button>
      <button class="add-btn" data-action="add" data-type="note" data-cid="${c.id}">כתיבה חופשית</button>
    </div>`}
    ${c.ani ? `<div class="field">${L('שאלת אני -')} ${ed(`${path}.aniQuestion`, c.aniQuestion, 'שאלת אני של המעגל', false, ro)}</div>` : ''}
    <div class="field small-field">${L('נספחים + ציוד נדרש:')} ${ed(`${path}.equipment`, c.equipment, 'ציוד, דפים להדפסה, עזרים...', false, ro)}</div>
  </div>`;
}

function renderFileItem(it, path, idx, total, ro) {
  const tn = (ITEM_TYPES[it.type] || {}).single || it.type;
  return `<div class="fitem t-${it.type}">
    <div class="fitem-head">
      <span class="badge">${esc(tn)}</span>
      ${ed(`${path}.title`, it.title, 'כותרת', false, ro)}
      ${ro ? '' : `<span class="fitem-ctrl">
        <button data-action="item-up" data-path="${path}" ${idx === 0 ? 'disabled' : ''} title="הזזה למעלה">↑</button>
        <button data-action="item-down" data-path="${path}" ${idx === total - 1 ? 'disabled' : ''} title="הזזה למטה">↓</button>
        <button data-action="item-del" data-path="${path}" title="הסרה">✕</button></span>`}
    </div>
    ${ed(`${path}.body`, it.body, 'תוכן / הנחיות / שאלות...', true, ro)}
    ${(it.equipment || !ro) && ['game', 'method', 'song', 'guidance'].includes(it.type)
      ? `<div class="fitem-eq">${L('ציוד:')} ${ed(`${path}.equipment`, it.equipment, 'ציוד לפריט', false, ro)}</div>` : ''}
  </div>`;
}

/* --- טבלת סיכום ונספחים (נבנים אוטומטית) --- */
function summaryRows(file) {
  const rows = [];
  file.days.forEach((d, di) => {
    d.blocks.forEach(b => {
      if (b.type === 'fixed') rows.push({ di, unit: b.label, topic: '', content: '', eq: '' , fixed: true });
      const cs = b.type === 'circle' ? [[b, b.label]] : b.type === 'group' ? b.circles.map((c, i) => [c, `${b.itemLabel} ${i + 1}`]) : [];
      cs.forEach(([c, label]) => rows.push({
        di, unit: label, topic: c.name,
        content: c.items.map(i => i.title).filter(Boolean).join(', '),
        eq: [c.equipment, ...c.items.map(i => i.equipment)].filter(Boolean).join(', '),
      }));
    });
  });
  return rows;
}
function renderSummaryTable(file) {
  const rows = summaryRows(file);
  return `<section class="summary" id="summary-table">
    <h2>${L('2. טבלת סיכום הימים')}</h2>
    <p class="auto-note">נבנית אוטומטית מתוך ימי המסע. כדי לשנות - ערכו את המעגל עצמו.</p>
    <table class="sum-table">
      <thead><tr><th>יום</th><th>יחידה</th><th>נושא</th><th>תוכן</th><th>ציוד/הדרכות</th></tr></thead>
      <tbody>${file.days.map((d, di) => {
        const dr = rows.filter(r => r.di === di);
        return dr.map((r, i) => `<tr class="${r.fixed ? 'fixed-row' : ''}">
          ${i === 0 ? `<th rowspan="${dr.length}" class="day-cell">${esc(d.title)}</th>` : ''}
          <td>${esc(r.unit)}</td><td>${esc(r.topic)}</td><td>${esc(r.content)}</td><td>${esc(r.eq)}</td></tr>`).join('');
      }).join('')}</tbody>
    </table>
  </section>`;
}
function collectAppendix(file) {
  const all = listCircles(file).flatMap(c => c.circle.items.map(it => ({ it, c })));
  const where = c => `${dayName(c.day.key)} › ${c.label}`;
  return {
    texts: all.filter(x => x.it.type === 'text').map(x => ({ title: x.it.title, body: x.it.body, where: where(x.c) })),
    aids: all.filter(x => ['game', 'method'].includes(x.it.type) && x.it.equipment).map(x => ({ title: x.it.title, body: x.it.equipment, where: where(x.c) })),
    songs: all.filter(x => x.it.type === 'song').map(x => ({ title: x.it.title, body: x.it.body, where: where(x.c) })),
    equipment: listCircles(file).flatMap(c => [c.circle.equipment, ...c.circle.items.map(i => i.equipment)]
      .filter(Boolean).map(e => ({ title: e, where: where(c) }))),
  };
}
const APPX = [['texts', 'א. קטעים'], ['aids', 'ב. עזרים למטודות ומשחקים'], ['songs', 'ג. שירים וקטעי שמע'], ['equipment', 'ד. ציוד נדרש']];
function renderAppendix(file, ro) {
  const a = collectAppendix(file);
  return `<section class="appendix" id="appendix">
    <h2>${L('3. נספחים')}</h2>
    <p class="auto-note">מתמלאים אוטומטית מכל מה שהוספתם למעגלים. אפשר להוסיף הערות ידניות בכל נספח.</p>
    ${APPX.map(([k, t]) => `<div class="appx">
      <h3>${L(t)}</h3>
      ${a[k].length ? `<ul>${a[k].map(x => `<li><strong>${esc(x.title)}</strong>${x.body ? `<div class="appx-body">${nl2br(x.body)}</div>` : ''}<span class="where">${esc(x.where)}</span></li>`).join('')}</ul>`
        : `<p class="muted">עדיין אין פריטים.</p>`}
      <div class="field small-field">${L('הערות / תוספות:')} ${ed(`appendixNotes.${k}`, file.appendixNotes[k], 'הוספה ידנית', true, ro)}</div>
    </div>`).join('')}
  </section>`;
}

/* --- פאנל הספרייה בכתבן --- */
function filterLibrary({ type, q, day, kind, gtype }) {
  const qq = (q || '').trim();
  return library().filter(i =>
    (!type || i.type === type) &&
    (!day || i.days.includes(day)) &&
    (!kind || i.circleKinds.includes(kind)) &&
    (!gtype || (i.gameTypes || []).includes(gtype)) &&
    (!qq || (i.title + ' ' + (i.sections || []).map(s => s.t).join(' ')).includes(qq)));
}
const DAY_ICON = { self: '🧍', group: '👥', community: '🏘️', people: '🇮🇱', state: '🏛️', judaism: '✡️' };
const KIND_ICON = { netzkapa: '🚩', opening: '🌅', content: '💬', prep: '🎒', processing: '🔄', central: '🎯', station: '📍', summary: '📝', route: '🥾' };
const GTYPE_ICON = { 'הוצאת אנרגיה': '⚡', 'קבוצתי': '🤝', 'תחרות': '🏆', 'היכרות': '👋', 'גיבוש': '🧩' };
const TYPE_ICON = { circle: '⭕', game: '🎲', question: '❓', method: '🧭', guidance: '📋', text: '📖', song: '🎵' };
const tagPill = (cls, icon, label, href) => {
  const inner = `<span class="ti" aria-hidden="true">${icon}</span>${esc(label)}`;
  return href ? `<a class="tag ${cls}" href="${href}">${inner}</a>` : `<span class="tag ${cls}">${inner}</span>`;
};
function tagsHtml(i) {
  return `<div class="tags">
    ${i.days.map(d => tagPill('day', DAY_ICON[d] || '📅', dayName(d))).join('')}
    ${i.circleKinds.map(k => tagPill('kind', KIND_ICON[k] || '⭕', CIRCLE_KINDS[k])).join('')}
    ${(i.gameTypes || []).map(g => tagPill('gtype', GTYPE_ICON[g] || '🎲', g)).join('')}
  </div>`;
}
function renderLibPanel(file) {
  const t = editorTarget && findCircle(file, editorTarget);
  const items = filterLibrary(libFilter);
  return `
    <div class="lib-head">
      <h3>ספריית תוכן</h3>
      <div class="lib-target ${t ? '' : 'none'}">${t
        ? `מוסיף אל: <strong>${esc(dayName(t.day.key))} › ${esc(t.label)}${t.circle.name ? ' - ' + esc(t.circle.name) : ''}</strong>`
        : 'לחצו על מעגל בתיק כדי לבחור לאן להוסיף'}</div>
      <div class="lib-tabs">${Object.entries(CONTENT_TYPES).map(([k, v]) =>
        `<button class="${libFilter.type === k ? 'on' : ''}" data-action="lib-type" data-type="${k}">${v.plural}</button>`).join('')}</div>
      <div class="lib-filters">
        <input type="search" placeholder="חיפוש..." value="${esc(libFilter.q)}" data-lib="q">
        <select data-lib="day"><option value="">כל הימים</option>${DAYS.map(d => `<option value="${d.key}" ${libFilter.day === d.key ? 'selected' : ''}>${d.name}</option>`).join('')}</select>
        <select data-lib="kind"><option value="">כל סוגי המעגלים</option>${Object.entries(CIRCLE_KINDS).map(([k, v]) => `<option value="${k}" ${libFilter.kind === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      </div>
    </div>
    <div class="lib-list">
      ${items.length ? items.map(i => `<details class="lib-item">
        <summary><span class="lib-title">${esc(i.title)}</span>
          <button class="btn tiny primary" data-action="lib-insert" data-id="${i.id}">הוסף</button></summary>
        <div class="lib-preview">
          <div class="meta">הועלה ע״י ${esc(i.uploader)}</div>
          ${tagsHtml(i)}
          ${itemBodyHtml(i)}
        </div>
      </details>`).join('') : '<p class="empty">לא נמצאו פריטים בסינון הזה.</p>'}
    </div>`;
}
function itemBodyHtml(i) {
  let h = (i.sections || []).map(s => `<p><strong>${esc(s.h)}:</strong> ${nl2br(s.t)}</p>`).join('');
  if (i.type === 'circle') {
    h += (i.parts || []).map(p => {
      if (p.ref) { const s = getItem(p.ref); return s ? `<div class="part"><span class="badge">${esc(CONTENT_TYPES[s.type].single)}</span> <a href="#item/${s.id}">${esc(s.title)}</a></div>` : ''; }
      return `<div class="part"><span class="badge">${esc(ITEM_TYPES[p.type].single)}</span> ${esc(p.title || '')}${p.text ? `<div class="part-text">${nl2br(p.text)}</div>` : ''}</div>`;
    }).join('');
    if (i.aniQuestion) h += `<div class="part"><span class="badge">שאלת אני</span> ${esc(i.aniQuestion)}</div>`;
  }
  if (i.equipment) h += `<p><strong>ציוד:</strong> ${esc(i.equipment)}</p>`;
  if (i.source) h += `<p class="src-note"><span class="badge">מאונדקס</span> התוכן המלא נמצא בקובץ המקורי (${esc(i.source.fileKind)}), תיקייה: ${esc(i.source.folder)}.<br><a href="${esc(i.source.url)}" target="_blank" rel="noopener">פתיחת הקובץ בדרייב ↗</a></p>`;
  return h;
}

/* ---------- תוכן (ספרייה עם סנן) ---------- */
Views.content = (_, q) => {
  const f = { type: q.type || '', day: q.day || '', kind: q.kind || '', gtype: q.gtype || '', q: q.q || '' };
  const items = filterLibrary(f);
  const sel = (name, opts, val, all) => `<select data-filter="${name}"><option value="">${all}</option>${opts.map(([k, v]) => `<option value="${k}" ${val === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
  $('#main').innerHTML = `
    <div class="page">
      <h1 class="page-title">תוכן</h1>
      <div class="type-chips">
        <a class="chip ${!f.type ? 'on' : ''}" href="#content${qs({ ...f, type: '' })}">הכל</a>
        ${Object.entries(CONTENT_TYPES).map(([k, v]) => `<a class="chip ${f.type === k ? 'on' : ''}" href="#content${qs({ ...f, type: k, gtype: k === 'game' ? f.gtype : '' })}">${v.plural}</a>`).join('')}
      </div>
      <div class="filter-bar">
        <span class="filter-label">סנן:</span>
        <input type="search" data-filter="q" placeholder="חיפוש חופשי" value="${esc(f.q)}">
        ${sel('day', DAYS.map(d => [d.key, d.name]), f.day, 'כל הימים')}
        ${sel('kind', Object.entries(CIRCLE_KINDS), f.kind, 'כל סוגי המעגלים')}
        ${f.type === 'game' ? sel('gtype', GAME_TYPES.map(g => [g, g]), f.gtype, 'כל סוגי המשחקים') : ''}
        ${(f.day || f.kind || f.gtype || f.q) ? `<a class="link-btn" href="#content${qs({ type: f.type })}">ניקוי סינון</a>` : ''}
        <span class="count">${items.length} פריטים</span>
      </div>
      <div class="cards">${items.map(contentCard).join('') || '<p class="empty">לא נמצאו פריטים.</p>'}</div>
      <details class="drive-map">
        <summary>מה כבר נסרק מהדרייב (${DRIVE_MAP.filter(d => d.done).length} מתוך ${DRIVE_MAP.length} תיקיות, ${INDEX_ITEMS.length} פריטים)</summary>
        <ul>${DRIVE_MAP.map(d => `<li class="${d.done ? 'done' : ''}">${d.done ? '✓' : '○'} <a href="https://drive.google.com/drive/folders/${d.id}" target="_blank" rel="noopener">${esc(d.name)}</a></li>`).join('')}</ul>
        <p class="note">פריטים מאונדקסים מסווגים לפי שם הקובץ והתיקייה, והסיווג הוא הערכה ראשונית.</p>
      </details>
    </div>`;
};
function qs(o) { const p = new URLSearchParams(Object.entries(o).filter(([, v]) => v)); const s = p.toString(); return s ? '?' + s : ''; }
function contentCard(i) {
  const fav = state.favorites.includes(i.id);
  return `<div class="card type-${i.type}">
    <div class="card-top"><span class="card-icon" aria-hidden="true">${TYPE_ICON[i.type] || '📄'}</span><span class="badge">${esc(CONTENT_TYPES[i.type].single)}</span></div>
    <a class="card-title" href="#item/${i.id}">${esc(i.title)}</a>
    <div class="meta">${i.source ? `${esc(i.source.folder)} · ${esc(i.source.fileKind)}` : `הועלה ע״י ${esc(i.uploader)}`}</div>
    ${tagsHtml(i)}
    <div class="card-actions">
      ${i.source ? `<a class="btn small ghost" href="#item/${i.id}">צפייה במשחק</a>` : ''}
      <button class="btn small primary" data-action="import" data-id="${i.id}">יבא לתיק שלי</button>
      <button class="btn small ghost" data-action="fav" data-id="${i.id}">${fav ? '★ במועדפים' : '☆ הוסף למועדפים'}</button>
    </div>
  </div>`;
}

const previewUrl = u => u.replace(/\/edit$|\/view$/, '/preview');
Views.item = (id) => {
  const i = getItem(id);
  if (!i) { $('#main').innerHTML = '<div class="page"><p class="empty">הפריט לא נמצא.</p></div>'; return; }
  const fav = state.favorites.includes(i.id);
  $('#main').innerHTML = `
    <div class="page narrow">
      <a class="back" href="#content?type=${i.type}">→ חזרה ל${CONTENT_TYPES[i.type].plural}</a>
      <span class="badge">${esc(CONTENT_TYPES[i.type].single)}</span>
      <h1 class="page-title">${esc(i.title)}</h1>
      <div class="meta">הועלה ע״י ${esc(i.uploader)}</div>
      <div class="detail-tags">
        <div><span class="tlabel">ימים:</span>${i.days.map(d => tagPill('day', DAY_ICON[d] || '📅', dayName(d), `#content?day=${d}`)).join('')}</div>
        <div><span class="tlabel">מעגלים:</span>${i.circleKinds.map(k => tagPill('kind', KIND_ICON[k] || '⭕', CIRCLE_KINDS[k], `#content?kind=${k}`)).join('')}</div>
        ${(i.gameTypes || []).length ? `<div><span class="tlabel">סוג משחק:</span>${i.gameTypes.map(g => tagPill('gtype', GTYPE_ICON[g] || '🎲', g, `#content?type=game&gtype=${encodeURIComponent(g)}`)).join('')}</div>` : ''}
      </div>
      ${i.source ? `<section class="embed">
        <div class="embed-head"><h2>${TYPE_ICON[i.type] || '📄'} תוכן ה${esc(CONTENT_TYPES[i.type].single)}</h2>
          <a class="btn small ghost" href="${esc(i.source.url)}" target="_blank" rel="noopener">פתיחה בדרייב ↗</a></div>
        <iframe class="embed-frame" src="${esc(previewUrl(i.source.url))}" title="${esc(i.title)}" loading="lazy" allow="autoplay"></iframe>
        <p class="embed-note">אם התוכן לא נטען, צריך להיות מחובר לחשבון גוגל עם גישה לתיקייה, או לפתוח בדרייב.</p>
      </section>` : `<div class="detail-body">${itemBodyHtml(i) || '<p class="muted">אין פירוט נוסף.</p>'}</div>`}
      <div class="card-actions">
        <button class="btn primary" data-action="import" data-id="${i.id}">יבא לתיק שלי</button>
        <button class="btn ghost" data-action="fav" data-id="${i.id}">${fav ? '★ במועדפים' : '☆ הוסף למועדפים'}</button>
      </div>
    </div>`;
};

/* ---------- חלון "יבא לתיק שלי" ---------- */
/* src: פריט מהספרייה ({ itemId }) או מעגל מתוך תיק מוכן ({ fileId, cid }) */
function importSource(src) {
  if (src.itemId) return getItem(src.itemId);
  const f = readyFiles().find(x => x.id === src.fileId);
  const hit = f && findCircle(f, src.cid);
  if (!hit) return null;
  return { _circle: hit.circle, type: 'circle', title: `${hit.label}${hit.circle.name ? ' - ' + hit.circle.name : ''}`,
    days: [hit.day.key], circleKinds: [hit.circle.kind], from: fileTitle(f) };
}
function insertCircleCopy(file, cid, srcCircle) {
  const hit = findCircle(file, cid); if (!hit) return null;
  const c = hit.circle;
  if (!c.name && srcCircle.name) c.name = srcCircle.name;
  srcCircle.items.forEach(it => c.items.push({ ...it, uid: uid() }));
  if (srcCircle.aniQuestion) {
    if (c.ani && !c.aniQuestion) c.aniQuestion = srcCircle.aniQuestion;
    else c.items.push({ uid: uid(), type: 'question', title: srcCircle.aniQuestion, body: '', equipment: '' });
  }
  if (srcCircle.equipment) c.equipment = [c.equipment, srcCircle.equipment].filter(Boolean).join(', ');
  file.updatedAt = Date.now(); save();
  return hit;
}
function openImportModal(src) {
  const li = importSource(src);
  if (!li) return;
  if (!state.files.length) {
    if (!confirm('עוד אין לך תיק מסע. לפתוח תיק חדש עכשיו?')) return;
    const f = newFile('תיק חדש', state.settings.defaultSchool, state.user.name);
    state.files.push(f); save();
  }
  const m = document.createElement('div');
  m.className = 'modal-bg';
  m.innerHTML = `<form class="modal" data-form="import" data-src='${esc(JSON.stringify(src))}'>
    <h2>יבא לתיק שלי</h2>
    <p class="muted">${esc(li.from ? 'מעגל' : CONTENT_TYPES[li.type].single)}: <strong>${esc(li.title)}</strong>${li.from ? `<br>מתוך: ${esc(li.from)}` : ''}</p>
    <label>תיק<select name="file">${[...state.files].sort((a, b) => b.updatedAt - a.updatedAt).map(f => `<option value="${f.id}">${esc(fileTitle(f))}</option>`).join('')}</select></label>
    <label>יום<select name="day"></select></label>
    <label>מעגל<select name="circle"></select></label>
    <div class="modal-actions"><button type="button" class="btn ghost" data-action="close-modal">ביטול</button><button class="btn primary">הוספה לתיק</button></div>
  </form>`;
  document.body.appendChild(m);
  const form = $('form', m);
  const fillDays = () => {
    const f = getFile(form.file.value);
    form.day.innerHTML = f.days.map((d, i) => `<option value="${i}" ${li.days.includes(d.key) && !form.day.dataset.set ? 'selected' : ''}>${esc(d.title)}</option>`).join('');
    const pre = f.days.findIndex(d => li.days.includes(d.key));
    if (pre >= 0) form.day.value = pre;
    fillCircles();
  };
  const fillCircles = () => {
    const f = getFile(form.file.value);
    const cs = listCircles(f).filter(c => c.di === +form.day.value);
    form.circle.innerHTML = cs.map(c => `<option value="${c.circle.id}">${esc((c.groupTitle ? c.groupTitle + ' › ' : '') + c.label)}${c.circle.name ? ' - ' + esc(c.circle.name) : ''}</option>`).join('');
    const match = cs.find(c => li.circleKinds.includes(c.circle.kind));
    if (match) form.circle.value = match.circle.id;
  };
  form.file.onchange = fillDays;
  form.day.onchange = fillCircles;
  fillDays();
}

/* ---------- תיקי מסע מוכנים ---------- */
Views.ready = (_, q) => {
  const fq = q.q || '', fs = q.school || '';
  const list = readyFiles().filter(f => (!fq || f.name.includes(fq)) && (!fs || f.school.includes(fs)));
  $('#main').innerHTML = `
    <div class="page">
      <h1 class="page-title">תיקי מסע מוכנים</h1>
      <p class="lead">תיקים שמדריכים בנו ובחרו לפרסם מהאזור האישי שלהם. אפשר לשכפל תיק שלם, או לפתוח אותו ולייבא לתיק שלך מעגלים בודדים.</p>
      <div class="filter-bar">
        <span class="filter-label">סנן:</span>
        <input type="search" data-rfilter="q" placeholder="שם התיק" value="${esc(fq)}">
        <input type="search" data-rfilter="school" placeholder="בית ספר" value="${esc(fs)}">
        <span class="count">${list.length} תיקים</span>
      </div>
      <div class="cards">${list.map(f => `<div class="card">
        <a class="card-title" href="#readyfile/${f.id}">${esc(fileTitle(f))}</a>
        <div class="meta">נבנה ע״י ${esc(f.owner || '')}</div>
        <div class="card-actions">
          <a class="btn small" href="#readyfile/${f.id}">צפייה</a>
          <button class="btn small primary" data-action="clone" data-id="${f.id}">שכפול לתיקים שלי</button>
        </div></div>`).join('') || '<p class="empty">לא נמצאו תיקים.</p>'}</div>
    </div>`;
};
Views.readyfile = (id) => {
  const f = readyFiles().find(x => x.id === id);
  if (!f) { $('#main').innerHTML = '<div class="page"><p class="empty">התיק לא נמצא.</p></div>'; return; }
  $('#main').innerHTML = `
    <div class="page">
      <div class="ro-bar"><a class="back" href="#ready">→ חזרה לתיקים מוכנים</a>
        <span class="muted">תצוגה בלבד · נבנה ע״י ${esc(f.owner || '')}</span>
        <button class="btn primary small" data-action="clone" data-id="${f.id}">שכפול התיק כולו לתיקים שלי</button></div>
      <article class="doc ro" data-ro-file="${f.id}">${renderDoc(f, { ro: true })}</article>
    </div>`;
};

/* ---------- טיפים ---------- */
Views.tips = (_, q) => {
  const tag = q.tag || '', s = q.q || '';
  const tags = [...new Set(allTips().flatMap(t => t.tags))];
  const list = allTips().filter(t => (!tag || t.tags.includes(tag)) && (!s || (t.title + t.body).includes(s)));
  $('#main').innerHTML = `
    <div class="page">
      <h1 class="page-title">טיפים ממדריכי מסע</h1>
      <div class="filter-bar">
        <span class="filter-label">סנן:</span>
        <input type="search" data-tfilter="q" placeholder="חיפוש" value="${esc(s)}">
        <select data-tfilter="tag"><option value="">כל התגיות</option>${tags.map(t => `<option ${t === tag ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
        <span class="count">${list.length} טיפים</span>
      </div>
      <div class="cards">${list.map(t => `<div class="card">
        <a class="card-title" href="#tip/${t.id}">${esc(t.title)}</a>
        <div class="meta">מאת ${esc(t.author)}</div>
        <div class="tags">${t.tags.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div>
      </div>`).join('')}</div>
      <form class="panel" data-form="new-tip">
        <h2>שיתוף טיפ</h2>
        <div class="row">
          <label>כותרת<input name="title" required></label>
          <label>תגיות (מופרדות בפסיק)<input name="tags" placeholder="משחקים, אני והקבוצה"></label>
        </div>
        <label>הטיפ<textarea name="body" rows="3" required></textarea></label>
        <button class="btn primary">שיתוף</button>
      </form>
    </div>`;
};
Views.tip = (id) => {
  const t = allTips().find(x => x.id === id);
  if (!t) { $('#main').innerHTML = '<div class="page"><p class="empty">הטיפ לא נמצא.</p></div>'; return; }
  $('#main').innerHTML = `<div class="page narrow">
    <a class="back" href="#tips">→ חזרה לטיפים</a>
    <h1 class="page-title">${esc(t.title)}</h1>
    <div class="meta">מאת ${esc(t.author)}</div>
    <div class="detail-body"><p><strong>הטיפ:</strong> ${nl2br(t.body)}</p></div>
    <div class="tags">${t.tags.map(x => `<a class="tag" href="#tips?tag=${encodeURIComponent(x)}">${esc(x)}</a>`).join('')}</div>
  </div>`;
};

/* ---------- טוב שיהיה ---------- */
Views.extras = () => {
  $('#main').innerHTML = `<div class="page">
    <h1 class="page-title">טוב שיהיה</h1>
    <div class="tiles">${EXTRAS.map(e => `<a class="tile" href="#extra/${e.key}"><strong>${esc(e.title)}</strong><span>${e.list.length} פריטים</span></a>`).join('')}</div>
  </div>`;
};
Views.extra = (key) => {
  const e = EXTRAS.find(x => x.key === key);
  if (!e) return Views.extras();
  $('#main').innerHTML = `<div class="page narrow">
    <a class="back" href="#extras">→ חזרה לטוב שיהיה</a>
    <h1 class="page-title">${esc(e.title)}</h1>
    <ul class="checklist">${e.list.map(x => `<li><label><input type="checkbox"> ${esc(x)}</label></li>`).join('')}</ul>
  </div>`;
};

/* ---------- אזור אישי (דורש כניסה) ---------- */
Views.personal = (_, q) => {
  if (!state.user) {
    $('#main').innerHTML = `<div class="page narrow">
      <h1 class="page-title">האזור האישי</h1>
      <div class="panel"><p>באזור האישי נשמרים התיקים שלך, התוכן ששמרת והתוכן שהעלית. משם גם מפרסמים תיק בתיקי מסע מוכנים.</p>
      <button class="btn primary" data-action="login">כניסה לאזור האישי</button></div></div>`;
    return;
  }
  const tab = q.tab || 'files';
  const favs = state.favorites.map(getItem).filter(Boolean);
  const files = [...state.files].sort((a, b) => b.updatedAt - a.updatedAt);
  const tabs = [['files', `התיקים שלי (${files.length})`], ['favs', `שמורים (${favs.length})`], ['uploads', `תוכן שהעליתי (${state.uploads.length})`], ['import', 'העלאת תיק PDF'], ['settings', 'הגדרות']];
  let body = '';
  if (tab === 'files') body = `
    <div class="tab-head"><p class="muted">תיק שתפרסם יופיע לכל המדריכים בעמוד תיקי מסע מוכנים.</p><a class="btn small primary" href="#build">+ תיק חדש</a></div>
    ${files.length ? `<div class="cards">${files.map(f => fileCard(f, true)).join('')}</div>` : '<p class="empty">אין עדיין תיקים. <a href="#build">לבניית תיק חדש</a></p>'}`;
  if (tab === 'favs') body = favs.length ? `<div class="cards">${favs.map(contentCard).join('')}</div>` : '<p class="empty">אין פריטים שמורים. אפשר לשמור כל פריט בעמוד <a href="#content">התוכן</a>.</p>';
  if (tab === 'uploads') body = `
    <div class="tab-head"><span></span><a class="btn small primary" href="#upload">+ הוספת תוכן</a></div>
    ${state.uploads.length ? `<div class="cards">${state.uploads.map(contentCard).join('')}</div>` : '<p class="empty">עוד לא העלית תוכן.</p>'}`;
  if (tab === 'import') body = renderPdfImport();
  if (tab === 'settings') body = `
    <form class="panel" data-form="settings">
      <div class="avatar-edit">
        ${avatarHtml(state.user, 'big')}
        <div class="avatar-actions">
          <strong>תמונה אישית</strong>
          <div class="card-actions"><label class="btn small ghost file-btn">${state.user.avatar ? 'החלפת תמונה' : 'הוספת תמונה'}<input type="file" accept="image/*" data-avatar hidden></label>
          ${state.user.avatar ? '<button type="button" class="btn small ghost" data-action="avatar-remove">הסרת תמונה</button>' : ''}</div>
        </div>
      </div>
      <label>שם תצוגה<input name="name" value="${esc(state.user.name)}" required></label>
      <label>בית ספר ברירת מחדל לתיקים חדשים<input name="school" value="${esc(state.settings.defaultSchool)}"></label>
      <button class="btn primary">שמירה</button>
    </form>
    <div class="panel">
      <h2>חשבון ונתונים</h2>
      <p class="muted">בגרסת ההדגמה הכל נשמר בדפדפן הזה בלבד.</p>
      <div class="card-actions"><button class="btn ghost" data-action="logout">התנתקות</button>
      <button class="btn ghost danger" data-action="reset">איפוס כל הנתונים</button></div>
    </div>`;
  $('#main').innerHTML = `<div class="page">
    <h1 class="page-title">האזור האישי של ${esc(state.user.name)}</h1>
    <div class="tabs">${tabs.map(([k, t]) => `<a class="${k === tab ? 'on' : ''}" href="#personal?tab=${k}">${t}</a>`).join('')}</div>
    ${body}
  </div>`;
};
Views.settings = () => go('personal?tab=settings');

/* ---------- הוספת תוכן (פתוח לצפייה, העלאה דורשת כניסה) ---------- */
Views.upload = () => {
  $('#main').innerHTML = `<div class="page narrow">
    <h1 class="page-title">הוספת תוכן</h1>
    <p class="lead">משתפים משחק, מטודה, קטע, שיר, הדרכה או שאלת אני. התוכן יופיע בספרייה עם השם שלך, ומדריכים אחרים יוכלו לייבא אותו לתיקים שלהם.</p>
    <form class="panel" data-form="upload">
      <div class="row two">
        <label>סוג<select name="type">${Object.entries(CONTENT_TYPES).filter(([k]) => k !== 'circle').map(([k, v]) => `<option value="${k}">${v.single}</option>`).join('')}</select></label>
        <label>כותרת<input name="title" required></label>
      </div>
      <fieldset><legend>ימים</legend>${DAYS.map(d => `<label class="cb"><input type="checkbox" name="days" value="${d.key}"> ${d.name}</label>`).join('')}</fieldset>
      <fieldset><legend>מתאים למעגלים</legend>${Object.entries(CIRCLE_KINDS).map(([k, v]) => `<label class="cb"><input type="checkbox" name="kinds" value="${k}"> ${v}</label>`).join('')}</fieldset>
      <fieldset><legend>סוג משחק (למשחקים)</legend>${GAME_TYPES.map(g => `<label class="cb"><input type="checkbox" name="gtypes" value="${g}"> ${g}</label>`).join('')}</fieldset>
      <label>תוכן / אופן<textarea name="body" rows="5"></textarea></label>
      <label>ציוד<input name="equipment"></label>
      <div><button class="btn primary">העלאה לספרייה</button>${state.user ? '' : ' <span class="note">ההעלאה דורשת כניסה לאזור האישי.</span>'}</div>
    </form>
  </div>`;
};

/* ===========================================================
   ייצוא ל-Word
   =========================================================== */
function exportWord(file) {
  const e = esc, br = nl2br;
  const circleHtml = (c, label) => `
    <h3>${e(label)}${c.name ? ' - ' + e(c.name) : ''}</h3>
    ${c.items.map(it => `<p><b>${e((ITEM_TYPES[it.type] || {}).single || '')} - ${e(it.title)}</b><br>${br(it.body)}${it.equipment ? `<br><i>ציוד: ${e(it.equipment)}</i>` : ''}</p>`).join('')}
    ${c.ani ? `<p><b>שאלת אני -</b> ${e(c.aniQuestion)}</p>` : ''}
    ${c.equipment ? `<p><b>נספחים + ציוד נדרש:</b> ${e(c.equipment)}</p>` : ''}`;
  const days = file.days.map(d => `
    <h2>${e(d.title)}</h2>
    <p><b>שאלה מרכזית -</b> ${e(d.question)}</p>
    ${d.hasGoals ? `<p><b>מטרות היום:</b><br>${br(d.goals)}</p>` : ''}
    ${d.blocks.map(b => b.type === 'fixed' ? `<p>● <b>${e(b.label)}</b></p>`
      : b.type === 'circle' ? circleHtml(b, b.label)
      : `${b.title ? `<h3>${e(b.title)}</h3>` : ''}${b.circles.map((c, i) => circleHtml(c, `${b.itemLabel} ${i + 1}`)).join('')}`).join('')}
    <br style="page-break-before:always">`).join('');
  const rows = summaryRows(file);
  const table = `<table border="1" cellpadding="4" style="border-collapse:collapse;width:100%">
    <tr><th>יום</th><th>יחידה</th><th>נושא</th><th>תוכן</th><th>ציוד/הדרכות</th></tr>
    ${rows.map(r => `<tr><td>${e(dayName(file.days[r.di].key))}</td><td>${e(r.unit)}</td><td>${e(r.topic)}</td><td>${e(r.content)}</td><td>${e(r.eq)}</td></tr>`).join('')}</table>`;
  const a = collectAppendix(file);
  const appx = APPX.map(([k, t]) => `<h3>${e(t)}</h3>
    ${a[k].map(x => `<p><b>${e(x.title)}</b>${x.body ? '<br>' + br(x.body) : ''}</p>`).join('') || '<p>-</p>'}
    ${file.appendixNotes[k] ? `<p>${br(file.appendixNotes[k])}</p>` : ''}`).join('');
  const toc = `<h2>תוכן עניינים</h2><ol><li>ימי המסע מפורט<ul>${file.days.map(d => `<li>${e(d.title)}</li>`).join('')}</ul></li><li>טבלת סיכום הימים</li><li>נספחים: קטעים, עזרים למטודות ומשחקים, שירים וקטעי שמע, ציוד נדרש</li></ol>`;
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>${e(fileTitle(file))}</title>
<style>body{direction:rtl;font-family:Arial,sans-serif;font-size:12pt} h1{font-size:22pt} h2{font-size:16pt;color:#1f4e5a} h3{font-size:13pt} table{direction:rtl} th{background:#eee}</style></head>
<body dir="rtl" lang="he">
<h1>${e(fileTitle(file))}</h1>${toc}<br style="page-break-before:always">
<h1>1. ימי המסע מפורט</h1>${days}
<h1>2. טבלת סיכום הימים</h1>${table}<br style="page-break-before:always">
<h1>3. נספחים</h1>${appx}
</body></html>`;
  const blob = new Blob(['﻿', html], { type: 'application/msword' });
  const a2 = document.createElement('a');
  a2.href = URL.createObjectURL(blob);
  a2.download = `${fileTitle(file)}.doc`;
  document.body.appendChild(a2); a2.click(); a2.remove();
  setTimeout(() => URL.revokeObjectURL(a2.href), 2000);
}

/* ===========================================================
   ראוטר ואירועים
   =========================================================== */
function render() {
  const { route, id, q } = parseHash();
  const view = Views[route] ? route : 'home';
  document.body.classList.toggle('is-home', view === 'home');
  renderShell(view);
  Views[view](id, q);
  $('#main').scrollTop = 0;
  if (route === 'login' && !state.user) openLoginModal();
}
window.addEventListener('hashchange', render);

function currentEditorFile() {
  const el = $('.editor'); return el ? getFile(el.dataset.file) : null;
}

/* פעולות שדורשות כניסה */
function toggleFav(id) {
  const i = state.favorites.indexOf(id);
  if (i >= 0) state.favorites.splice(i, 1); else state.favorites.push(id);
  save(); render();
}
function cloneReady(id) {
  const src = readyFiles().find(f => f.id === id);
  const copy = JSON.parse(JSON.stringify(src));
  copy.id = uid(); copy.owner = state.user.name; copy.shared = false; copy.createdAt = copy.updatedAt = Date.now();
  copy.name = src.name + ' (עותק)';
  listCircles(copy).forEach(c => { c.circle.id = uid(); });
  state.files.push(copy); save(); go(`editor/${copy.id}`);
}
function libInsert(file, cid, itemId) {
  const hit = insertIntoCircle(file, cid, getItem(itemId));
  if (hit && currentEditorFile() === file) { rerenderDoc(file); rerenderLib(file); }
  if (hit) toast(`נוסף אל ${esc(hit.label)}`);
}
function doUpload(fd) {
  const type = fd.get('type');
  state.uploads.push({ id: 'u' + uid(), type, title: fd.get('title'), uploader: state.user.name,
    days: fd.getAll('days'), circleKinds: fd.getAll('kinds'), gameTypes: type === 'game' ? fd.getAll('gtypes') : [],
    sections: fd.get('body') ? [{ h: 'תוכן', t: fd.get('body') }] : [], equipment: fd.get('equipment') });
  save(); go('personal?tab=uploads'); toast('התוכן נוסף לספרייה');
}
function doTip(fd) {
  state.tips.push({ id: uid(), title: fd.get('title'), body: fd.get('body'), author: state.user.name,
    tags: (fd.get('tags') || '').split(',').map(s => s.trim()).filter(Boolean) });
  save(); render(); toast('הטיפ שותף');
}

/* קליקים */
document.addEventListener('click', (ev) => {
  const t = ev.target;

  // לחיצה על חלק קבוע בשלד
  if (t.closest('.doc:not(.ro) .locked')) { toast('זה חלק קבוע בשלד ולא ניתן לשינוי'); }

  // קפיצה בתוך המסמך
  const jump = t.closest('[data-jump]');
  if (jump) { ev.preventDefault(); document.getElementById(jump.dataset.jump)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }

  const a = t.closest('[data-action]');
  const file = currentEditorFile();

  // בחירת מעגל כיעד (לחיצה בתוך מעגל בכתבן)
  const circ = t.closest('.doc:not(.ro) .circle');
  if (file && circ && (!a || a.dataset.action === 'add') && editorTarget !== circ.dataset.cid) {
    editorTarget = circ.dataset.cid;
    $$('.circle.selected').forEach(c => { c.classList.remove('selected'); c.querySelector('.target-tag')?.remove(); });
    circ.classList.add('selected');
    circ.querySelector('.circle-head').insertAdjacentHTML('beforeend', '<span class="target-tag">יעד להוספה</span>');
    if (!a) rerenderLib(file);
  }
  if (!a) return;
  const act = a.dataset.action;
  const id = a.dataset.id;

  switch (act) {
    case 'login': openLoginModal(); break;
    case 'toggle-menu': {
      const bar = $('.topbar'); const open = bar.classList.toggle('open');
      a.setAttribute('aria-expanded', String(open)); break;
    }
    case 'logout': state.user = null; guestFile = null; save(); go('home'); render(); break;
    case 'toggle-lib': $('#editor-body').classList.toggle('lib-hidden'); break;

    case 'add': {
      const type = a.dataset.type;
      if (['questions', 'note'].includes(type)) {
        const hit = findCircle(file, a.dataset.cid);
        hit.circle.items.push({ uid: uid(), type, title: ITEM_TYPES[type].single, body: '', equipment: '' });
        file.updatedAt = Date.now(); save(); rerenderDoc(file);
        const last = $(`#c-${a.dataset.cid} .fitem:last-child .ed.multi`); last?.focus();
      } else {
        libFilter = { ...libFilter, type, day: findCircle(file, a.dataset.cid).day.key, kind: '' };
        $('#editor-body').classList.remove('lib-hidden');
        rerenderLib(file);
        $('#lib-panel input[type=search]')?.focus();
      }
      break;
    }
    case 'lib-type': libFilter.type = a.dataset.type; rerenderLib(file); break;
    case 'lib-insert': {
      ev.preventDefault();
      if (!editorTarget) { toast('קודם לחצו על מעגל בתיק כדי לבחור לאן להוסיף'); break; }
      const cid = editorTarget;
      if (requireLogin('כדי להוסיף תוכן מהספרייה לתיק צריך להיכנס לאזור האישי. הטיוטה שלך תישמר.', () => libInsert(file, cid, id)))
        libInsert(file, cid, id);
      break;
    }
    case 'group-plus': case 'group-minus': {
      const g = getPath(file, a.dataset.path);
      if (act === 'group-plus') g.circles.push(C('', g.kind));
      else {
        const last = g.circles[g.circles.length - 1];
        if (last.items.length || last.name) { if (!confirm(`ב${g.itemLabel} ${g.circles.length} יש תוכן. להסיר אותו?`)) break; }
        g.circles.pop();
      }
      file.updatedAt = Date.now(); save(); rerenderDoc(file); break;
    }
    case 'item-up': case 'item-down': case 'item-del': {
      const parts = a.dataset.path.split('.'); const idx = +parts.pop(); parts.pop();
      const circle = getPath(file, parts.join('.'));
      if (act === 'item-del') { if (!confirm('להסיר את הפריט מהמעגל?')) break; circle.items.splice(idx, 1); }
      else { const j = act === 'item-up' ? idx - 1 : idx + 1; [circle.items[idx], circle.items[j]] = [circle.items[j], circle.items[idx]]; }
      file.updatedAt = Date.now(); save(); rerenderDoc(file); break;
    }

    case 'export-word': {
      const f = getFile(id);
      if (requireLogin('כדי לייצא ל-Word צריך להיכנס לאזור האישי.', () => exportWord(f))) exportWord(f);
      break;
    }
    case 'import':
      if (requireLogin('כדי לייבא תוכן לתיק צריך להיכנס לאזור האישי.', () => openImportModal({ itemId: id }))) openImportModal({ itemId: id });
      break;
    case 'import-circle': {
      const src = { fileId: a.closest('[data-ro-file]').dataset.roFile, cid: a.dataset.cid };
      if (requireLogin('כדי לייבא מעגל לתיק שלך צריך להיכנס לאזור האישי.', () => openImportModal(src))) openImportModal(src);
      break;
    }
    case 'close-modal': a.closest('.modal-bg').remove(); afterLogin = null; break;
    case 'fav':
      if (requireLogin('כדי לשמור תוכן צריך להיכנס לאזור האישי.', () => toggleFav(id))) toggleFav(id);
      break;
    case 'clone':
      if (requireLogin('כדי לשכפל תיק צריך להיכנס לאזור האישי.', () => cloneReady(id))) cloneReady(id);
      break;
    case 'share': {
      const f = getFile(id); f.shared = !f.shared; save(); render();
      toast(f.shared ? 'התיק פורסם בתיקי מסע מוכנים' : 'התיק הוסר מתיקי מסע מוכנים');
      break;
    }
    case 'del-file':
      if (confirm('למחוק את התיק לצמיתות? אי אפשר לשחזר.')) { state.files = state.files.filter(f => f.id !== id); save(); render(); }
      break;
    case 'reset':
      if (confirm('לאפס את כל הנתונים (תיקים, שמורים, העלאות)? אי אפשר לשחזר.')) { localStorage.removeItem(KEY); state = defaults(); guestFile = null; go('home'); render(); }
      break;
  }
});

/* הקלדה בשדות עריכה בכתבן */
let saveTimer;
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (t.matches('.ed[data-path]')) {
    const file = currentEditorFile(); if (!file) return;
    setPath(file, t.dataset.path, t.innerText.replace(/\n$/, ''));
    file.updatedAt = Date.now();
    const draft = file === guestFile;
    $('#save-state').textContent = draft ? 'טיוטה, לא נשמרת' : 'שומר...';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (!draft) { save(); $('#save-state').textContent = 'נשמר'; }
      if (/^(name|school)$/.test(t.dataset.path)) $('.editor-name').textContent = fileTitle(file);
    }, 500);
    return;
  }
  if (t.matches('[data-lib]')) {
    libFilter[t.dataset.lib] = t.value;
    const file = currentEditorFile();
    if (t.tagName === 'INPUT') { const pos = t.selectionStart; rerenderLib(file); const n = $('#lib-panel input[type=search]'); n.focus(); n.setSelectionRange(pos, pos); }
  }
});
document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (t.matches('select[data-lib]')) { libFilter[t.dataset.lib] = t.value; rerenderLib(currentEditorFile()); }
  const applyQ = (attr, base) => {
    const cur = parseHash().q; cur[t.dataset[attr]] = t.value; go(base + qs(cur));
  };
  if (t.matches('[data-filter]')) applyQ('filter', 'content');
  if (t.matches('[data-rfilter]')) applyQ('rfilter', 'ready');
  if (t.matches('[data-tfilter]')) applyQ('tfilter', 'tips');
});
/* חיפוש חופשי: Enter מפעיל */
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' && ev.target.matches('input[type=search][data-filter], input[data-rfilter], input[data-tfilter]')) ev.target.dispatchEvent(new Event('change', { bubbles: true }));
  if (ev.key === 'Escape') { $('.modal-bg')?.remove(); afterLogin = null; }
});

/* טפסים */
document.addEventListener('submit', (ev) => {
  const f = ev.target; const kind = f.dataset.form; if (!kind) return;
  ev.preventDefault();
  const fd = new FormData(f);

  if (kind === 'hero-search') {
    const text = (fd.get('q') || '').trim();
    go(text ? `content?q=${encodeURIComponent(text)}` : 'content');
    return;
  }

  if (kind === 'login') {
    state.user = { name: fd.get('name').trim() };
    const wasDraft = currentEditorFile() === guestFile && !!guestFile;
    let movedId = null;
    if (guestFile) {               // הטיוטה עוברת לתיקים השמורים
      guestFile.id = uid(); guestFile.owner = state.user.name;
      state.files.push(guestFile); movedId = guestFile.id; guestFile = null;
    }
    save();
    f.closest('.modal-bg').remove();
    const then = afterLogin; afterLogin = null;
    if (wasDraft) { history.replaceState(null, '', `#editor/${movedId}`); }
    render();
    toast(movedId ? 'נכנסת לאזור האישי. הטיוטה נשמרה בתיקים שלך' : `שלום ${esc(state.user.name)}`);
    if (then) then();
    return;
  }
  if (kind === 'new-file') {
    const name = fd.get('name').trim(), school = fd.get('school').trim();
    if (state.user) { const nf = newFile(name, school, state.user.name); state.files.push(nf); save(); go(`editor/${nf.id}`); }
    else {
      if (guestFile && !confirm('יש לך טיוטה שלא נשמרה. לפתוח תיק חדש במקומה?')) return;
      guestFile = newFile(name, school, ''); guestFile.id = 'draft'; go('editor/draft');
    }
    return;
  }
  if (kind === 'import') {
    const src = JSON.parse(f.dataset.src);
    const file = getFile(fd.get('file'));
    const hit = src.itemId
      ? insertIntoCircle(file, fd.get('circle'), getItem(src.itemId))
      : insertCircleCopy(file, fd.get('circle'), importSource(src)._circle);
    f.closest('.modal-bg').remove();
    toast(`נוסף אל ${esc(dayName(hit.day.key))} › ${esc(hit.label)} · <a href="#editor/${file.id}">פתיחה בכתבן</a>`);
    return;
  }
  if (kind === 'new-tip') {
    if (requireLogin('כדי לשתף טיפ צריך להיכנס לאזור האישי.', () => doTip(fd))) doTip(fd);
    return;
  }
  if (kind === 'upload') {
    if (requireLogin('כדי להעלות תוכן צריך להיכנס לאזור האישי.', () => doUpload(fd))) doUpload(fd);
    return;
  }
  if (kind === 'settings') {
    state.user.name = fd.get('name').trim(); state.settings.defaultSchool = fd.get('school').trim();
    save(); render(); toast('ההגדרות נשמרו');
  }
});

document.addEventListener('change', (ev) => {
  const inp = ev.target.closest?.('input[data-avatar]');
  if (!inp || !inp.files[0] || !state.user) return;
  const img = new Image(), url = URL.createObjectURL(inp.files[0]);
  img.onload = () => {
    const n = 160, c = document.createElement('canvas'); c.width = c.height = n;
    const m = Math.min(img.width, img.height);
    c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, n, n);
    URL.revokeObjectURL(url);
    state.user.avatar = c.toDataURL('image/jpeg', 0.85);
    save(); render(); toast('התמונה עודכנה');
  };
  img.onerror = () => toast('לא ניתן לקרוא את הקובץ');
  img.src = url;
});
document.addEventListener('click', (ev) => {
  if (ev.target.closest?.('[data-action="avatar-remove"]')) { delete state.user.avatar; save(); render(); toast('התמונה הוסרה'); }
});

/* הדבקה בשדות עריכה: טקסט נקי בלבד (לדפדפנים בלי plaintext-only) */
document.addEventListener('paste', (ev) => {
  if (!ev.target.closest?.('.ed')) return;
  ev.preventDefault();
  document.execCommand('insertText', false, ev.clipboardData.getData('text/plain'));
});

render();
