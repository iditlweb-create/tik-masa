/* ===========================================================
   ייבוא תיק מסע מ-PDF
   קוראים את הטקסט בדפדפן (הקובץ לא נשלח לשום שרת), מפרקים לפי
   הכותרות של תיק המסע, ומציגים למשתמש לאישור לפני ההוספה.
   =========================================================== */
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
let pdfDraft = null;   // { name, items: [] }

/* ---------- קריאת הקובץ לשורות ---------- */
async function pdfLines(file) {
  const lib = await import(PDFJS + 'pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
  const doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
  const lines = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const { items } = await (await doc.getPage(p)).getTextContent();
    const rows = [];
    items.filter(it => it.str.trim()).forEach(it => {
      const y = it.transform[5];
      let row = rows.find(r => Math.abs(r.y - y) < 4);
      if (!row) rows.push(row = { y, parts: [] });
      row.parts.push({ x: it.transform[4], w: it.width, s: it.str });
    });
    rows.sort((a, b) => b.y - a.y).forEach(r => {
      r.parts.sort((a, b) => b.x - a.x);   // ימין לשמאל
      let out = '', left = null;
      r.parts.forEach(q => {
        if (left !== null && left - (q.x + q.w) > 1) out += ' ';
        out += q.s; left = q.x;
      });
      // בטקסט עברי ה-PDF מחזיר סוגריים הפוכים
      if (/[\u0590-\u05FF]/.test(out)) out = out.replace(/[()]/g, c => c === '(' ? ')' : '(');
      lines.push(out.replace(/\s+/g, ' ').trim());
    });
  }
  return lines;
}

/* ---------- פירוק ---------- */
const PDF_DAYS = [['self', 'ועצמי'], ['group', 'והקבוצה'], ['community', 'והקהילה'], ['people', 'והעם'], ['state', 'והמדינה'], ['judaism', 'והיהדות|ויהדות']];
const HEADING = /^\*?\s*(נצקפה|מעגל פתיחה|מעגל \d|מעגל מרכזי|מעגל סיכום|סיכום יום|הכנה ל|עיבוד |בדד$|משחק לדרך|פעילויות |סיור )/;
const NUMBERED = /^(?:\.\s?(\d{1,2})(?!\d)|(\d{1,2})\s?\.(?!\d))\s*(.*)$/;
const GAME_RE = /משחק(?! דרך -)|חתול ועכבר|מלך התנועות|קפיטליסטי|הרוח נושבת|סלט פירות|שליפה מהמותן|רגליים רגליים/;
const METHOD_RE = /מסכימ?ומטר|דיבייט|ספי?ד ?דייט|הבית הבוער|דירוג|מטודת|חילופי זהויות|כתיבת רצף/;
const TIP_RE = /^(נהלי|נהלים|לפני שנתחיל)/;
/* משפטי הנחיה למדריך, לא שם של פעילות */
const TALK_RE = /^["']?(אנחנו|איך|מי |שאלה|עיבוד|להסביר|סיכום)/;

const headingKind = h =>
  /^נצקפה/.test(h) ? 'netzkapa' : /^מעגל פתיחה/.test(h) ? 'opening' : /^מעגל מרכזי/.test(h) ? 'central'
  : /^מעגל \d/.test(h) ? 'content' : /סיכום/.test(h) ? 'summary' : /^הכנה/.test(h) ? 'prep'
  : /^עיבוד|^בדד/.test(h) ? 'processing' : /^משחק/.test(h) ? 'route' : 'station';

const cleanTitle = t => t.replace(/^[\s\-*.:]+/, '').split(/ - | – |:|\/\/|\(| \/ /)[0].trim().slice(0, 60);

function parseTrip(lines) {
  const items = [];
  const add = (type, title, body, days = [], kinds = []) => {
    title = (title || '').trim();
    if (!title) return;
    items.push({ type, title, body: body.join('\n').trim(), days, kinds, on: true });
  };
  const dayOf = l => {
    const m = l.match(/^(?:יום )?אני (.+?)\s*:\s*$/);
    return m && (PDF_DAYS.find(([, re]) => new RegExp('^(' + re + ')').test(m[1])) || [])[0];
  };
  const start = lines.findIndex(dayOf);
  const appx = lines.findIndex((l, i) => i > start && /^:?\s*נספחים\s*:?$/.test(l));
  const body = start < 0 ? [] : lines.slice(start, appx < 0 ? lines.length : appx);

  let day = null, block = null, num = null;
  const flushNum = () => {
    if (num) {
      const head = num.lines[0];
      const type = TALK_RE.test(head) ? null : TIP_RE.test(head) ? 'tip' : GAME_RE.test(head) ? 'game' : METHOD_RE.test(head) ? 'method' : /^הדרכ/.test(head) ? 'guidance' : null;
      if (type) add(type, cleanTitle(head.replace(/^\([^)]*\)\s*/, '')), num.lines, day ? [day] : [], block ? [block.kind] : []);
    }
    num = null;
  };
  const flushBlock = () => {
    flushNum();
    if (block && block.lines.length) add('circle', `${block.title} (${dayName(block.day)})`, block.lines, [block.day], [block.kind]);
    block = null;
  };
  body.forEach(l => {
    const d = dayOf(l);
    if (d) { flushBlock(); day = d; return; }
    const q = l.match(/^שאלה מרכזית\s*[-–:]\s*(.+)$/);
    if (q) { add('question', q[1], [], [day], ['central']); return; }
    const n = l.match(NUMBERED);
    if (!n && l.length < 70 && HEADING.test(l)) {
      flushBlock();
      block = { title: l.replace(/^\*\s*/, '').replace(/[:!]$/, ''), kind: headingKind(l.replace(/^\*\s*/, '')), day, lines: [] };
      return;
    }
    if (n) { flushNum(); num = { lines: [n[3]] }; if (block) block.lines.push(`${n[1] || n[2]}. ${n[3]}`); return; }
    if (num) num.lines.push(l);
    if (block) block.lines.push(l);
  });
  flushBlock();

  /* נספחים: קטעים, עזרים, ציוד, שירים */
  if (appx >= 0) {
    const SECTIONS = [['texts', /^:?\s*קטעים\s*:?$/], ['aids', /^:?\s*עזרים למטודות/], ['gear', /^:?\s*ציוד נדרש/], ['songs', /^:?\s*שירים\s*:?$/]];
    let sec = null, next = 1, cur = null;
    const aids = [], gear = [];
    const flush = () => { if (cur) add('text', cur.title, cur.lines); cur = null; };
    lines.slice(appx + 1).forEach(l => {
      const s = SECTIONS.find(([, re]) => re.test(l));
      if (s) { flush(); sec = s[0]; next = 1; return; }
      const n = l.match(NUMBERED);
      if (sec === 'texts') {
        // כותרת קטע היא רק המספר הבא ברצף, כדי לא לפצל רשימות שבתוך קטע
        if (n && +(n[1] || n[2]) === next) { flush(); next++; cur = { title: n[3].replace(/:$/, ''), lines: [] }; }
        else if (cur) cur.lines.push(l);
      } else if (sec === 'songs') { if (n) add('song', n[3], []); }
      else if (sec === 'aids') aids.push(l);
      else if (sec === 'gear') gear.push(n ? '• ' + n[3] : l);
    });
    flush();
    if (aids.length) add('guidance', 'עזרים למטודות ומשחקים', aids);
    if (gear.length) add('tip', 'ציוד נדרש למסע', gear);
  }
  return items;
}

/* ---------- ממשק ---------- */
const PDF_TYPES = () => [...Object.entries(CONTENT_TYPES).map(([k, v]) => [k, v.single]), ['tip', 'טיפ']];

function renderPdfImport() {
  return `<div id="pdf-import">${pdfImportInner()}</div>`;
}
function pdfImportInner() {
  if (!pdfDraft) return `
    <div class="panel pdf-drop">
      <h2>📄 העלאת תיק מסע מוכן (PDF)</h2>
      <p class="muted">המערכת מפרקת את התיק למעגלים, משחקים, מטודות, שאלות אני, קטעים, שירים וטיפים. לפני שמשהו נוסף תוכלו לבדוק ולתקן.</p>
      <label class="btn primary file-btn">בחירת קובץ PDF<input type="file" accept="application/pdf,.pdf" data-pdf hidden></label>
      <p class="note" id="pdf-status" role="status">הקובץ נקרא בדפדפן שלך ולא נשלח לשרת.</p>
    </div>`;
  const items = pdfDraft.items;
  const counts = PDF_TYPES().map(([k, v]) => [v, items.filter(i => i.on && i.type === k).length]).filter(x => x[1]);
  return `
    <div class="panel">
      <h2>נמצאו ${items.length} פריטים ב־${esc(pdfDraft.name)}</h2>
      <p class="muted">הפירוק אוטומטי ועלול לטעות. בטלו סימון לפריטים מיותרים, ותקנו כותרת או סוג לפי הצורך.</p>
      <div class="tags">${counts.map(([v, n]) => `<span class="tag">${esc(v)}: ${n}</span>`).join('')}</div>
      <div class="card-actions">
        <button class="btn primary" data-action="pdf-save">הוספת ${items.filter(i => i.on).length} פריטים למערכת</button>
        <button class="btn ghost" data-action="pdf-cancel">ביטול</button>
      </div>
    </div>
    <div class="pdf-items">${items.map((i, n) => `
      <div class="pdf-item ${i.on ? '' : 'off'}">
        <input type="checkbox" data-pdf-on="${n}" ${i.on ? 'checked' : ''} aria-label="להוסיף">
        <select data-pdf-type="${n}" aria-label="סוג">${PDF_TYPES().map(([k, v]) => `<option value="${k}" ${k === i.type ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <input type="text" data-pdf-title="${n}" value="${esc(i.title)}" aria-label="כותרת">
        <span class="meta">${i.days.map(d => esc(dayName(d))).join(', ')}</span>
        ${i.body ? `<details><summary>תוכן</summary><div class="part-text">${nl2br(i.body)}</div></details>` : ''}
      </div>`).join('')}
    </div>`;
}
const redrawPdf = () => { const el = document.getElementById('pdf-import'); if (el) el.innerHTML = pdfImportInner(); };

function savePdfDraft() {
  let added = 0, skipped = 0;
  pdfDraft.items.filter(i => i.on).forEach(i => {
    if (i.type === 'tip') {
      if (state.tips.some(t => t.title === i.title && t.body === i.body)) return skipped++;
      state.tips.push({ id: uid(), title: i.title, body: i.body || i.title, author: state.user.name, tags: ['מתיק PDF', ...i.days.map(dayName)] });
    } else {
      const sections = i.body ? [{ h: 'תוכן', t: i.body }] : [];
      if (state.uploads.some(u => u.type === i.type && u.title === i.title && (u.sections[0]?.t || '') === i.body)) return skipped++;
      state.uploads.push({ id: 'u' + uid(), type: i.type, title: i.title, uploader: state.user.name,
        days: i.days, circleKinds: i.kinds, gameTypes: [], sections, equipment: '', fromPdf: pdfDraft.name });
    }
    added++;
  });
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { toast('אין מספיק מקום בדפדפן לשמירה'); return; }
  pdfDraft = null;
  go('personal?tab=uploads'); render();
  toast(`נוספו ${added} פריטים` + (skipped ? `, ${skipped} כבר היו קיימים` : ''));
}

document.addEventListener('change', async ev => {
  const t = ev.target;
  if (t.matches('[data-pdf]') && t.files[0]) {
    const file = t.files[0], status = document.getElementById('pdf-status');
    status.textContent = 'קורא את הקובץ...';
    try {
      const items = parseTrip(await pdfLines(file));
      if (!items.length) { status.textContent = 'לא זוהו חלקים בקובץ. הפירוק עובד על תיק עם כותרות כמו "יום אני ועצמי:" ו"נספחים:", ועם טקסט שאפשר לסמן (לא סריקה).'; t.value = ''; return; }
      pdfDraft = { name: file.name, items };
      redrawPdf();
    } catch (e) {
      console.error(e);
      status.textContent = 'לא הצלחתי לקרוא את הקובץ. בדקו שזה PDF תקין ושיש חיבור לאינטרנט.';
      t.value = '';
    }
  } else if (pdfDraft && t.dataset.pdfOn) { pdfDraft.items[t.dataset.pdfOn].on = t.checked; redrawPdf(); }
  else if (pdfDraft && t.dataset.pdfType) { pdfDraft.items[t.dataset.pdfType].type = t.value; redrawPdf(); }
  else if (pdfDraft && t.dataset.pdfTitle) { pdfDraft.items[t.dataset.pdfTitle].title = t.value.trim(); }
});
document.addEventListener('click', ev => {
  const a = ev.target.closest?.('[data-action]')?.dataset.action;
  if (a === 'pdf-save' && pdfDraft && state.user) savePdfDraft();
  if (a === 'pdf-cancel') { pdfDraft = null; redrawPdf(); }
});
