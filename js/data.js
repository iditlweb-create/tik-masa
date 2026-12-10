/* ===========================================================
   נתוני בסיס: ימים, סוגי תוכן, שלד תיק מסע ותוכן לדוגמה
   כל התוכן כאן הוא לדוגמה בלבד - יוחלף בתוכן האמיתי מהדרייב
   =========================================================== */

const DAYS = [
  { key: 'self',      name: 'אני ועצמי' },
  { key: 'group',     name: 'אני והקבוצה' },
  { key: 'community', name: 'אני והקהילה' },
  { key: 'people',    name: 'אני והעם בארץ' },
  { key: 'state',     name: 'אני והמדינה' },
  { key: 'judaism',   name: 'אני ויהדות' },
];
const dayName = k => (DAYS.find(d => d.key === k) || {}).name || k;

/* סוגי תוכן בספרייה */
const CONTENT_TYPES = {
  circle:   { plural: 'מעגלים',   single: 'מעגל' },
  game:     { plural: 'משחקים',   single: 'משחק' },
  question: { plural: 'שאלות אני', single: 'שאלת אני' },
  method:   { plural: 'מטודות',   single: 'מטודה' },
  guidance: { plural: 'הדרכות',   single: 'הדרכה' },
  text:     { plural: 'קטעים',    single: 'טקסט' },
  song:     { plural: 'שירים',    single: 'שיר' },
};
/* סוגי פריטים שיכולים להופיע בתוך מעגל בתיק (כולל כאלה שלא מהספרייה) */
const ITEM_TYPES = {
  ...CONTENT_TYPES,
  questions: { plural: 'שאלות לדיון', single: 'שאלות' },
  summary:   { plural: 'סיכומי מדריך', single: 'סיכום מדריך' },
  note:      { plural: 'כתיבה חופשית', single: 'כתיבה חופשית' },
};

/* סוגי מעגלים */
const CIRCLE_KINDS = {
  netzkapa:   'נצקפה',
  opening:    'מעגל פתיחה',
  content:    'מעגל תוכן',
  prep:       'הכנה לחוויה',
  processing: 'עיבוד חוויה',
  central:    'מעגל מרכזי',
  station:    'תחנה בסיור',
  summary:    'סיכום יום',
  route:      'משחק דרך',
};

const GAME_TYPES = ['הוצאת אנרגיה', 'קבוצתי', 'תחרות', 'היכרות', 'גיבוש'];

/* ---------- שלד תיק מסע ---------- */
const _id = () => Math.random().toString(36).slice(2, 10);

function C(label, kind, opts = {}) {
  return {
    type: 'circle', id: _id(), label, kind,
    name: opts.name || '',
    ani: !!opts.ani,
    aniQuestion: opts.aniQuestion || '',
    items: [],
    equipment: '',
  };
}
function F(label) { return { type: 'fixed', id: _id(), label }; }
function G(itemLabel, kind, count, opts = {}) {
  const g = { type: 'group', id: _id(), itemLabel, kind, title: opts.title || '', hint: opts.hint || '', min: opts.min ?? 1, circles: [] };
  for (let i = 0; i < count; i++) g.circles.push(C('', kind));
  return g;
}

function buildSkeleton() {
  return [
    { key: 'self', title: 'יום אני ועצמי', question: '', goals: '', hasGoals: true, blocks: [
      C('מעגל פתיחה', 'opening'),
      F('תחילת מסלול'),
      G('מעגל תוכן', 'content', 2, { hint: 'בחר כמות מעגלים, שניים בברירת מחדל' }),
      C('הכנה לבדד', 'prep'),
      F('בדד'),
      C('עיבוד בדד', 'processing'),
      C('מעגל מרכזי', 'central', { ani: true }),
      C('סיכום יום', 'summary'),
    ]},
    { key: 'group', title: 'יום אני והקבוצה', question: '', goals: '', hasGoals: true, blocks: [
      C('נצקפה', 'netzkapa'),
      C('מעגל פתיחה', 'opening'),
      F('תחילת מסלול'),
      G('מעגל תוכן', 'content', 1, { hint: 'בחר כמות מעגלים, אחד בברירת מחדל' }),
      C('הכנה ל-ODT', 'prep'),
      F('משחקי ODT'),
      C('עיבוד ODT', 'processing'),
      C('מעגל מרכזי', 'central', { ani: true, name: 'מה המקום שלי כיחיד בתוך קבוצה?', aniQuestion: 'מה המקום שלי כיחיד בתוך קבוצה?' }),
      C('סיכום יום', 'summary'),
    ]},
    { key: 'community', title: 'יום אני והקהילה', question: '', goals: '', hasGoals: true, blocks: [
      C('נצקפה', 'netzkapa'),
      C('הכנה למפגש קהילתי (התנדבות)', 'prep'),
      F('מפגש קהילתי (התנדבות)'),
      C('עיבוד מפגש קהילתי (התנדבות)', 'processing'),
      C('הכנה למירוץ למפגש', 'prep'),
      C('עיבוד מירוץ למפגש', 'processing'),
      C('מעגל מרכזי', 'central', { ani: true, name: 'הצופה מהצד' }),
      C('סיכום יום', 'summary'),
    ]},
    { key: 'people', title: 'יום אני והעם בארץ', question: '', goals: '', hasGoals: true, blocks: [
      C('נצקפה', 'netzkapa'),
      C('מעגל פתיחה', 'opening'),
      F('יציאה למסלול'),
      G('מעגל תוכן', 'content', 2, { hint: 'בחר כמות מעגלים, שניים בברירת מחדל' }),
      C('מעגל מרכזי', 'central', { ani: true }),
      C('סיכום יום', 'summary'),
    ]},
    { key: 'state', title: 'יום אני והמדינה', question: '', goals: '', hasGoals: true, blocks: [
      C('נצקפה', 'netzkapa', { name: 'חלומות' }),
      C('הכנה להר הרצל', 'prep'),
      G('תחנה', 'station', 4, { title: 'סיור בהר הרצל', hint: 'בחר כמות תחנות, ארבע בברירת מחדל' }),
      C('עיבוד לסיור', 'processing'),
      F('טקס שכבתי'),
      C('מעגל מרכזי', 'central', { ani: true }),
      C('סיכום יום', 'summary'),
    ]},
    { key: 'judaism', title: 'יום אני והיהדות', question: '', goals: '', hasGoals: false, blocks: [
      C('נצקפה', 'netzkapa'),
      C('מעגל מרכזי', 'central'),
      C('מעגל סיכום', 'summary'),
    ]},
  ];
}

function newFile(name, school, owner) {
  const now = Date.now();
  return {
    id: _id(), name: name || '', school: school || '', owner: owner || '',
    createdAt: now, updatedAt: now, shared: false,
    days: buildSkeleton(),
    appendixNotes: { texts: '', aids: '', songs: '', equipment: '' },
  };
}

/* ---------- ספריית תוכן לדוגמה ---------- */
const DEMO = 'צוות מסע (דוגמה)';

const SAMPLE_LIBRARY = [
  // משחקים
  { id: 'g1', type: 'game', title: 'חתול ועכבר', uploader: DEMO,
    days: ['group'], circleKinds: ['opening', 'central', 'content'], gameTypes: ['הוצאת אנרגיה', 'קבוצתי'],
    sections: [
      { h: 'מטרה', t: 'על הקבוצה למנוע מהחתול לתפוס את העכבר.' },
      { h: 'אופן', t: 'כל הקבוצה עומדת במעגל, מישהו אחד עומד במרכז (עכבר) ומישהו אחר עומד מחוץ למעגל (חתול). על החתול לתפוס את העכבר.' },
      { h: 'חוקים', t: 'אסור לחברי הקבוצה לעזוב ידיים.' },
    ], equipment: '' },
  { id: 'g2', type: 'game', title: 'הגביע הקדוש', uploader: DEMO,
    days: ['group', 'self'], circleKinds: ['opening', 'central', 'content', 'route'], gameTypes: ['הוצאת אנרגיה', 'תחרות'],
    sections: [
      { h: 'מטרה', t: '[יש להשלים - תוכן לדוגמה]' },
      { h: 'אופן', t: '[יש להשלים - תוכן לדוגמה]' },
    ], equipment: 'כוס פלסטיק' },
  { id: 'g3', type: 'game', title: 'הקשר האנושי', uploader: DEMO,
    days: ['group'], circleKinds: ['opening', 'content'], gameTypes: ['קבוצתי', 'גיבוש'],
    sections: [
      { h: 'מטרה', t: 'לפתור קשר אנושי בלי לעזוב ידיים.' },
      { h: 'אופן', t: 'כולם עומדים במעגל צפוף, עוצמים עיניים ותופסים שתי ידיים אקראיות. פותחים עיניים ומנסים לחזור למעגל אחד בלי לעזוב.' },
    ], equipment: '' },
  { id: 'g4', type: 'game', title: 'סיפור בשרשרת', uploader: DEMO,
    days: ['self', 'group'], circleKinds: ['netzkapa', 'opening', 'route'], gameTypes: ['היכרות'],
    sections: [
      { h: 'אופן', t: 'כל משתתף מוסיף משפט אחד לסיפור משותף. בסוף - מה הסיפור אומר עלינו?' },
    ], equipment: '' },

  // קטעים
  { id: 't1', type: 'text', title: 'הקודח בספינה', uploader: DEMO,
    days: ['group', 'community'], circleKinds: ['central', 'content'], gameTypes: [],
    sections: [
      { h: 'מקור', t: 'ויקרא רבה ד, ו' },
      { h: 'תקציר', t: 'משל על אנשים בספינה, שאחד מהם קודח חור תחתיו וטוען שזה עניינו בלבד. חבריו עונים לו שהמים יציפו את כולם.' },
    ], equipment: '' },
  { id: 't2', type: 'text', title: 'קטע לדוגמה - על בדידות', uploader: DEMO,
    days: ['self'], circleKinds: ['prep', 'processing'], gameTypes: [],
    sections: [{ h: 'טקסט', t: '[יש להשלים - תוכן לדוגמה]' }], equipment: '' },

  // שירים
  { id: 's1', type: 'song', title: 'שיר לדוגמה - הר הרצל', uploader: DEMO,
    days: ['state'], circleKinds: ['station', 'processing'], gameTypes: [],
    sections: [{ h: 'קישור / מילים', t: '[יש להשלים]' }], equipment: 'רמקול' },

  // מטודות
  { id: 'm1', type: 'method', title: 'מפת חיים', uploader: DEMO,
    days: ['self'], circleKinds: ['content', 'central'], gameTypes: [],
    sections: [
      { h: 'אופן', t: 'כל חניך משרטט את מסלול חייו כקו עם עליות וירידות, ומסמן 3 רגעים שעיצבו אותו. שיתוף בזוגות.' },
    ], equipment: 'דפי A4, טושים' },
  { id: 'm2', type: 'method', title: 'קיר שתיקה', uploader: DEMO,
    days: ['community', 'state'], circleKinds: ['processing', 'central'], gameTypes: [],
    sections: [
      { h: 'אופן', t: 'על בריסטול גדול כתובה שאלה. החניכים כותבים תשובות ומגיבים זה לזה בכתב, בלי לדבר.' },
    ], equipment: 'בריסטול, טושים' },

  // הדרכות
  { id: 'h1', type: 'guidance', title: 'הדרכת בטיחות לפני מסלול', uploader: DEMO,
    days: ['self', 'group', 'people'], circleKinds: ['opening'], gameTypes: [],
    sections: [{ h: 'נקודות', t: 'שתייה, כובע, הליכה בטור, נקודות עצירה, מספרי חירום.' }], equipment: '' },
  { id: 'h2', type: 'guidance', title: 'הדרכה על הר הרצל', uploader: DEMO,
    days: ['state'], circleKinds: ['prep', 'station'], gameTypes: [],
    sections: [{ h: 'תוכן', t: '[יש להשלים - תוכן לדוגמה]' }], equipment: 'מפת האתר' },

  // שאלות אני
  { id: 'q1', type: 'question', title: 'מי אני כשאף אחד לא מסתכל?', uploader: DEMO, days: ['self'], circleKinds: ['central'], gameTypes: [], sections: [], equipment: '' },
  { id: 'q2', type: 'question', title: 'מה המקום שלי כיחיד בתוך קבוצה?', uploader: DEMO, days: ['group'], circleKinds: ['central'], gameTypes: [], sections: [], equipment: '' },
  { id: 'q3', type: 'question', title: 'מה אני נותן לקהילה שלי?', uploader: DEMO, days: ['community'], circleKinds: ['central'], gameTypes: [], sections: [], equipment: '' },
  { id: 'q4', type: 'question', title: 'מה מחבר אותי לעם שלי?', uploader: DEMO, days: ['people'], circleKinds: ['central'], gameTypes: [], sections: [], equipment: '' },
  { id: 'q5', type: 'question', title: 'מה המדינה בשבילי?', uploader: DEMO, days: ['state'], circleKinds: ['central'], gameTypes: [], sections: [], equipment: '' },
  { id: 'q6', type: 'question', title: 'מה היהדות שלי?', uploader: DEMO, days: ['judaism'], circleKinds: ['central'], gameTypes: [], sections: [], equipment: '' },

  // מעגלים מלאים
  { id: 'c1', type: 'circle', title: 'מעגל מרכזי - הקודח בספינה', uploader: DEMO,
    days: ['group'], circleKinds: ['central'], gameTypes: [],
    parts: [
      { type: 'game', ref: 'g1' },
      { type: 'text', ref: 't1' },
      { type: 'questions', title: 'שאלות על הקטע', text: 'מה המשל?\nאיך זה נראה בחיים שלך?' },
      { type: 'summary', title: 'סיכום מדריך', text: '' },
    ],
    aniQuestion: 'מה המקום שלי כיחיד בתוך קבוצה?', sections: [], equipment: '' },
  { id: 'c2', type: 'circle', title: 'מעגל מרכזי - הגביע הקדוש', uploader: DEMO,
    days: ['group'], circleKinds: ['central'], gameTypes: [],
    parts: [
      { type: 'game', ref: 'g2' },
      { type: 'questions', title: 'שאלות', text: 'למה?\nכמה ואיך?' },
      { type: 'summary', title: 'סיכום מדריך', text: '' },
    ],
    aniQuestion: '', sections: [], equipment: '' },
  { id: 'c3', type: 'circle', title: 'מעגל פתיחה - מי אני בבוקר הזה', uploader: DEMO,
    days: ['self'], circleKinds: ['opening'], gameTypes: [],
    parts: [
      { type: 'game', ref: 'g4' },
      { type: 'questions', title: 'שאלות', text: 'עם איזו תחושה התעוררתי?\nמה אני מצפה מהיום?' },
    ],
    aniQuestion: '', sections: [], equipment: '' },
];

/* ---------- טיפים לדוגמה ---------- */
const SAMPLE_TIPS = [
  { id: 'tp1', title: 'לפתוח כל מעגל בשאלה פשוטה', author: DEMO, tags: ['הנחיית מעגלים', 'כללי'],
    body: 'שאלה קלה בפתיחה (במילה אחת, בתנועה) מכניסה את כולם למעגל לפני שמגיעים לשאלות העמוקות.' },
  { id: 'tp2', title: 'להכין חלופה לכל משחק', author: DEMO, tags: ['משחקים', 'לוגיסטיקה'],
    body: 'מזג אוויר, עייפות או זמן משתנים. כדאי שתהיה לכל משחק גרסה קצרה או גרסה בישיבה.' },
  { id: 'tp3', title: 'עיבוד בדד: לתת שקט לפני דיבור', author: DEMO, tags: ['אני ועצמי', 'עיבוד חוויה'],
    body: 'אחרי הבדד כדאי לתת כמה דקות כתיבה אישית לפני שמשתפים במעגל.' },
];

/* ---------- טוב שיהיה ---------- */
const EXTRAS = [
  { key: 'kids-gear', title: 'רשימת ציוד לתלמידים', list: ['3 ליטר מים', 'כובע', 'נעלי הליכה סגורות', 'קרם הגנה', 'פנס', 'שק שינה', '[יש להשלים]'] },
  { key: 'guide-gear', title: 'רשימת ציוד למדריך', list: ['תיק מסע מודפס', 'ערכת עזרה ראשונה', 'משרוקית', 'רשימת חניכים וטלפונים', '[יש להשלים]'] },
  { key: 'aids', title: 'עזרי הדרכה', list: ['הדרכות בסיס', 'עזרים מודפסים', '[יש להשלים]'] },
  { key: 'facilitation', title: 'עזרי הנחיה', list: ['דברים שטוב שיהיו בתיק ההנחיה', '[יש להשלים]'] },
  { key: 'safety', title: 'נהלי בטיחות', list: ['[יש להשלים]'] },
  { key: 'expectations', title: 'נקודות לתיאום ציפיות', list: ['[יש להשלים]'] },
  { key: 'prep', title: 'נקודות להכנה לחוויה', list: ['[יש להשלים]'] },
];

/* ---------- תיקי מסע מוכנים לדוגמה ---------- */
function buildReadyFiles() {
  const f1 = newFile('שכבת י׳ - מחזור לדוגמה', 'תיכון לדוגמה', DEMO);
  f1.id = 'ready1';
  f1.days[1].question = 'איך אני משפיע על הקבוצה, ואיך היא משפיעה עליי?';
  f1.days[1].goals = 'היכרות עמוקה בין חברי הקבוצה\nחוויית הצלחה משותפת';
  const central = f1.days[1].blocks.find(b => b.kind === 'central');
  central.items.push(
    { uid: _id(), ref: 'g1', type: 'game', title: 'חתול ועכבר', body: 'על הקבוצה למנוע מהחתול לתפוס את העכבר.', equipment: '' },
    { uid: _id(), ref: 't1', type: 'text', title: 'הקודח בספינה', body: 'משל על אנשים בספינה...', equipment: '' },
  );
  const f2 = newFile('שכבת י״א - דוגמה', 'בית ספר לדוגמה', DEMO);
  f2.id = 'ready2';
  f2.days[0].question = 'מי אני כשאני לבד?';
  return [f1, f2];
}
