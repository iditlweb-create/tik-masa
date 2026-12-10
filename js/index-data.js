/* ===========================================================
   אינדקס תוכן מתיקיית הדרייב "מסע ישראלי"
   כל פריט מקשר לקובץ המקורי. התוכן עצמו עדיין לא חולץ לטקסט.
   הסיווג (סוג, יום, סוג מעגל) נעשה לפי שם הקובץ ומיקומו בתיקייה,
   והוא הערכה ראשונית שיש לעבור עליה.
   =========================================================== */

const DRIVE_ROOT = 'https://drive.google.com/drive/folders/1GpWwMHerikiOkuJ8_-yrVTJ-5zt_Kk9l';
const driveUrl = (kind, id) =>
  kind === 'gd' ? `https://docs.google.com/document/d/${id}/edit`
  : kind === 'gp' ? `https://docs.google.com/presentation/d/${id}/edit`
  : `https://drive.google.com/file/d/${id}/view`;
const FILE_KINDS = { gd: 'Google Doc', gp: 'מצגת Google', w: 'Word', pdf: 'PDF', ppt: 'מצגת', img: 'תמונה' };

/* [סוג, כותרת, ימים, סוגי מעגל, סוג קובץ, מזהה דרייב, תיקייה, סוגי משחק] */
const _IDX = [
  /* ---- אני והקבוצה › בניית מעגלים › מוכנים לדוגמא ---- */
  ['circle', 'מעגל מרכזי (דוגמה)', ['group'], ['central'], 'gd', '1_fUd419kppLuMrvFU6SkF-aIhM1uFyuKZc6jqmT8pdM', 'אני והקבוצה › מעגלים מוכנים לדוגמה'],
  ['circle', 'נצקפה (דוגמה)', ['group'], ['netzkapa'], 'gd', '1WvGH2vFR0EZVJNESTeFug2W383y90u19GWhMPFscbEw', 'אני והקבוצה › מעגלים מוכנים לדוגמה'],
  ['circle', 'הרותם: חלומות של אחרים', ['group'], ['content'], 'w', '1oLAMY9QtEXhrAg1rDmwoarr2lfvEdrA', 'אני והקבוצה › מעגלים מוכנים לדוגמה'],
  ['circle', 'סיכום יום אני והקבוצה: הדוור', ['group'], ['summary'], 'w', '1rv9ZgcakGoY9Li6X5oUfn0WoL6cSid8', 'אני והקבוצה › מעגלים מוכנים לדוגמה'],
  ['circle', 'מעגל מרכזי אני והקבוצה: הינדיק', ['group'], ['central'], 'w', '1QZuv-xOh-CWHXTHn3NB1oxgOFNyqkoc', 'אני והקבוצה › מעגלים מוכנים לדוגמה'],
  ['game', 'חזיר קפיטליסטי', ['group'], ['content', 'central'], 'w', '0B4FoCdkrBtPVRG1ldmdyTE1jLTg', 'אני והקבוצה › מעגלים מוכנים לדוגמה', []],

  /* ---- אני והקבוצה › להדפסה › טקסטים ---- */
  ['text', 'החוזה מלובלין', ['group'], ['central', 'content'], 'w', '0B8TOSsNRe3QhdS1zMWtxMkRkWDg', 'אני והקבוצה › להדפסה › טקסטים'],
  ['text', 'גולדה מאיר: חיי', ['group'], ['central', 'content'], 'pdf', '0B9cHWFpRTjo5ZnFsYzJGLWV5Zms', 'אני והקבוצה › להדפסה › טקסטים'],
  ['text', 'משל לבני אדם על ספינה (הקודח בספינה)', ['group'], ['central', 'content'], 'pdf', '0B9cHWFpRTjo5UkVuSXhYN0FtWTg', 'אני והקבוצה › להדפסה › טקסטים'],
  ['text', 'משל האוניה', ['group'], ['central', 'content'], 'w', '13X7MkK4T6wJtORntcwB44Af4dz2Oec__', 'אני והקבוצה › להדפסה › טקסטים'],
  ['text', 'כוכבי ים', ['group'], ['central', 'content'], 'ppt', '1xAJ0JbHyx1HjeGumZy1Hm5nRHpgxKW8', 'אני והקבוצה › להדפסה › טקסטים'],
  ['text', 'שלושה שמות נקראו לו לאדם', ['group'], ['central', 'content'], 'w', '1DqFxjRLY_YS4raunRTbzcABC_r_RlvY', 'אני והקבוצה › להדפסה › טקסטים'],
  ['text', 'ארבעה אנשים', ['group'], ['central', 'content'], 'w', '1QZ9OVVd8THKgI4cWH9SP0ny3RUicAsA', 'אני והקבוצה › להדפסה › טקסטים'],
  ['text', 'מידי בוקר בסוואנה', ['group'], ['central', 'content'], 'w', '0B4FoCdkrBtPVMkUxZzQyLThWc28', 'אני והקבוצה › להדפסה › טקסטים'],
  ['text', 'המקום שבו אנו צודקים', ['group'], ['central', 'content'], 'w', '0B4FoCdkrBtPVWmxkczdvcjhCVVU', 'אני והקבוצה › להדפסה › טקסטים'],
  ['guidance', 'עזרים אני והקבוצה', ['group'], [], 'w', '1l2nvjB196lCXRY8Ns-fcI8P5GNu6Y0Xr', 'אני והקבוצה › להדפסה › טקסטים'],
  ['guidance', 'עזרים אני והקבוצה (יפעת)', ['group'], [], 'w', '1QyZzbaUtvgPJgUjjKnMyJ6Ml0nLbR_l6', 'אני והקבוצה › להדפסה › טקסטים'],
  ['guidance', 'חוברת אני והקבוצה', ['group'], [], 'w', '16KcOCD65hL7X_slhSs0SnKBv0TrVQ3Jv', 'אני והקבוצה › להדפסה › טקסטים'],
  ['guidance', 'נספחים ב', ['group'], [], 'pdf', '1Koap_6sHfSpTP0oEkFhyfUXF8zJSE30', 'אני והקבוצה › להדפסה › טקסטים'],

  /* ---- אני והקבוצה › להדפסה › ODT ---- */
  ['method', 'עיבוד ODT: יום אני והקבוצה', ['group'], ['processing'], 'w', '0B9cHWFpRTjo5dHJnNkswa3ZNLXM', 'אני והקבוצה › להדפסה › ODT'],
  ['text', 'גדר, כבשה ואיש עם בעיה', ['group'], ['processing', 'central'], 'w', '1NmMvgIHkRuXaeDIT1ndg2Haq8Ag41b0a', 'אני והקבוצה › להדפסה › ODT'],
  ['method', 'טיפוס על הר (יום אני והקבוצה)', ['group'], ['content'], 'img', '0B9cHWFpRTjo5Q3pSeGVCd3I4RGs', 'אני והקבוצה › להדפסה › ODT'],
  ['method', 'עץ קופים', ['group'], ['content'], 'w', '0B9cHWFpRTjo5RWFpLU1zU1A3Yms', 'אני והקבוצה › להדפסה › ODT'],
  ['method', 'עץ אנשים', ['group'], ['content'], 'img', '0B-CJ_eLH0F8ldkYxRmMyeFVQZTM0ZGNsZHRKdGZLYWxEY0VR', 'אני והקבוצה › להדפסה › ODT'],
  ['method', 'שעון פגישות', ['group'], ['content'], 'img', '0B-CJ_eLH0F8lNmhMM05oMGhqOW5XZFpJNWhxQjk0VVFVNkNZ', 'אני והקבוצה › להדפסה › ODT'],
  ['method', 'שאלון אישיות', ['group'], ['content'], 'w', '0B-CJ_eLH0F8ldGhmcktjcXA2SGFfVVNYcGJEcXFiSVoxeVY0', 'אני והקבוצה › להדפסה › ODT'],
  ['method', 'מתודות ומשחקים על פי הנושא', ['group'], ['content'], 'w', '0B-CJ_eLH0F8lc0NoUEZSZXd0eXV2R0FfZFc5TEVZLVhpSlpF', 'אני והקבוצה › להדפסה › ODT'],
  ['game', 'בינגו היכרות (סגלה)', ['group'], ['opening', 'content'], 'pdf', '0B-CJ_eLH0F8lNWh0YjdrWTJMZDhvRDhWajV6NEFtYzJuZjlv', 'אני והקבוצה › להדפסה › ODT', ['היכרות']],
  ['game', 'חקירה סמויה', ['group'], ['content'], 'pdf', '0B-CJ_eLH0F8lRWhxWXBiQWlxaG1KN1B6d21PT2VXMnVpZ3JJ', 'אני והקבוצה › להדפסה › ODT', []],
  ['game', 'משחק לעולם לא (Never)', ['group'], ['opening', 'content'], 'pdf', '0B-CJ_eLH0F8lY2FKcDdvMFFPN19DMzREaUQ3NjM0blZOOTUw', 'אני והקבוצה › להדפסה › ODT', ['היכרות']],
  ['game', 'משפטי לעולם לא (סגלה)', ['group'], ['opening', 'content'], 'pdf', '0B-CJ_eLH0F8lYlZKdVpwZ1VrMnFTVmFnb3Nfd1l2eWdlRFZj', 'אני והקבוצה › להדפסה › ODT', ['היכרות']],
  ['game', 'הרוח נושבת', ['group'], ['opening', 'content'], 'pdf', '0B-CJ_eLH0F8lWjZTcC16eFZWUUczSEJmZ3BvdWJEM1RTRURV', 'אני והקבוצה › להדפסה › ODT', ['הוצאת אנרגיה']],
  ['guidance', 'דגשים ל-ODT', ['group'], ['prep'], 'w', '0B-CJ_eLH0F8lRHp3ZkgtTXZ3OWVKMENvTDM3YmpCMmphY05r', 'אני והקבוצה › להדפסה › ODT'],
  ['guidance', 'ODT נשלף: השתלמות לרכזי איגוד המדרשות', ['group'], ['prep'], 'pdf', '0B-CJ_eLH0F8laFV3ZUJiVUdwNDRWSzRoVndZWDlBTG9uaVJZ', 'אני והקבוצה › להדפסה › ODT'],
  ['guidance', 'אימרות פארק חבלים', ['group'], ['prep'], 'ppt', '0B-CJ_eLH0F8lQnFpakRJSjlVYkl5cndwTzdfV0VFZGw1a0hN', 'אני והקבוצה › להדפסה › ODT'],

  /* ---- מתווים: מצגות מסלול (ללא שיוך ליום, ממתין לאישור) ---- */
  ['guidance', 'מתווה: אגם, נשר', [], [], 'ppt', '1bsDsj58MUrDtiJLEzITWRnm9rYVZXw8', 'מתווים'],
  ['guidance', 'מתווה: עתרי, שכה', [], [], 'ppt', '1jfgC2wjM5iDtwPnrSqaNiWzCn4vzlp8', 'מתווים'],
  ['guidance', 'מתווה: משואה, עזקה', [], [], 'ppt', '11LnJ2pQP8nTpu3evMZACA4VwPXrUndw', 'מתווים'],
  ['guidance', 'מתווה: שכה, עתרי', [], [], 'ppt', '1YEdZ3xrYXBnoC0A7kPEX5IbYdcKY29I', 'מתווים'],
  ['guidance', 'מתווה: גבס, שן רמון, נקרות', [], [], 'gp', '1E5HDJ2TzMQsdfFpe-hYSBC_SD3NfE03kFoWbWO3k3DI', 'מתווים'],
  ['guidance', 'מתווה: מעיינות, עקד, תצפית', [], [], 'ppt', '1OBSm34FZA01CHHJ4_L9GybhSela1R9IM', 'מתווים'],
  ['guidance', 'מתווה: בורגין, עתרי', [], [], 'ppt', '0B3YhpS1i-WgJbFRacEJBWHpfSnc', 'מתווים'],
  ['guidance', 'מתווה: אנדרטה, אגם', [], [], 'ppt', '1gzivC3NcPNsNpSuL-9lCth1kFvbwdl6n', 'מתווים'],
  ['guidance', 'מתווה: חווארים, ירידה', [], [], 'ppt', '1d8PJWWlxrezYD916DSf1hl-TjOcWO_Yj', 'מתווים'],
  ['guidance', 'מתווה: חווארים, עלייה', [], [], 'ppt', '1g4OB6R6ROB4AmvtEFZkdNP_84PXC60Q2', 'מתווים'],
  ['guidance', 'מתווה: חולות צבעוניים, סנפיר, חולות', [], [], 'ppt', '1H_3DTOB1YBDG69tTrZ-QqJRKQeUTmKAv', 'מתווים'],
  ['guidance', 'מתווה: גוונים, בארות', [], [], 'ppt', '1teJy_ChWEdrHu4hm3jcwg2zjEYTTnjBX', 'מתווים'],
  ['guidance', 'מתווה: עתרי (מעגלי)', [], [], 'ppt', '1pdX2BdrPW25ISzfCAGE0E8799r6gnxhk', 'מתווים'],
  ['guidance', 'מתווה: בורגין (מעגלי)', [], [], 'ppt', '1NNMguZOFlH0OBb5_trl_5f_KjP_SpCKS', 'מתווים'],
  ['guidance', 'מתווה: סנפיר (מעגלי)', [], [], 'ppt', '1NDRv_ChOKRcebXi_97murRPH1XH3Obmn', 'מתווים'],
  ['guidance', 'מתווה: דרך האבות', [], [], 'ppt', '1wby-YuI0ftiLYZT4iKj4HLDxdzpISx4x', 'מתווים'],
  ['guidance', 'מתווה: כותל, קרית מוריה', [], [], 'ppt', '0B3YhpS1i-WgJQkFUQjBrWEppUnc', 'מתווים'],
  ['guidance', 'מתווה: כותל, אנה רבין', [], [], 'ppt', '0B3YhpS1i-WgJejRyd1NCV2xiR0k', 'מתווים'],
  ['guidance', 'מתווה: פארק איילון', [], [], 'ppt', '0B3YhpS1i-WgJU2tVa0pHZE5QOWc', 'מתווים'],
  ['guidance', 'מתווה: גלים, כלח, נשר', [], [], 'ppt', '0B3YhpS1i-WgJQXk4S25aYm9EZTg', 'מתווים'],
  ['guidance', 'מתווה: משואות, ביאר', [], [], 'ppt', '0B3YhpS1i-WgJUHBmby1FM3g1a0k', 'מתווים'],
];

const INDEX_ITEMS = _IDX.map(([type, title, days, kinds, fk, id, folder, gtypes], n) => ({
  id: 'ix' + n, type, title, uploader: 'ארכיון הדרייב',
  days, circleKinds: kinds, gameTypes: gtypes || [],
  sections: [], equipment: '',
  source: { url: driveUrl(fk, id), fileKind: FILE_KINDS[fk], folder },
}));

/* מפת התיקיות בדרייב ומה כבר נסרק */
const DRIVE_MAP = [
  { name: 'הימים במסע › אני והקבוצה', id: '1_AHQrqD0EZPyfdBiZDvuI8bJVH0sRpEM', done: true },
  { name: 'מתווים', id: '1acOez_6g2FKO2nT_AurE__60ydDSmZxb', done: true },
  { name: 'הימים במסע › אני ועצמי', id: '14Cd-Cki99EPN8viFIZC254YThC-LjYWo', done: false },
  { name: 'הימים במסע › אני והקהילה', id: '1CP1sWt1nlt7cYvIxPAAzeuKoKqGs4I7y', done: false },
  { name: 'הימים במסע › אני והעם בארץ', id: '1lJ_pr5spZh2tDZP4W9yvjyr0maWm0g8C', done: false },
  { name: 'הימים במסע › אני והמדינה', id: '1AWEu2bnmpzf1k10CH5jzEknSMUPvrlKS', done: false },
  { name: 'הימים במסע › אני והיהדות', id: '1YRqlGqxKpzWn1C4_xiHORDGlt5YK8hiH', done: false },
  { name: 'הימים במסע › אני והאחר', id: '1qK_lButFNEIgzy4E96M7KMvDUD-fbDKc', done: false },
  { name: 'הימים במסע › ימי הכנה וסיכום', id: '1Sm2_ipr_A2nZEwvRkhn_-K_TYgsLtyWf', done: false },
  { name: 'הפעלות', id: '0B4FoCdkrBtPVdGNKQVFzUWIyZU0', done: false },
  { name: 'עזרים', id: '1nBkMWIUhIsAsdHMOl38_dWGh7-OwyzNo', done: false },
  { name: 'עזרים תהנו', id: '0B5kFhmSSm8uBdVdDallMajEyZjQ', done: false },
  { name: 'פרשות שבוע', id: '1yCi1U0LbOzs_sh3K3YKQhNc6MpIVfxFj', done: false },
  { name: 'אודיו', id: '16rtghHiWmsFGLv1ESpkuLx_l_v2YEbbp', done: false },
  { name: 'ריכוז מסעות', id: '1eFTaL0Fq0KJsyMZsp_Qv2VUPe93xpt0v', done: false },
  { name: 'בניית תיק', id: '0BxndCOQm1_spTWJUSXhCcWdPN0k', done: false },
  { name: 'הדפסה', id: '16beN2AvmA7Am8eUzfKb-Wt0QWhVXX-5T', done: false },
  { name: 'מסע צבא (לא ברור אם לכלול)', id: '0B4FoCdkrBtPVdm11X3hFb1FaX0k', done: false, optional: true },
  { name: 'הדרכת טיולים (לא ברור אם לכלול)', id: '0B9cHWFpRTjo5NlpRUkhCdFpuQjg', done: false, optional: true },
  { name: 'אופציית גשם (לא ברור אם לכלול)', id: '0B4FoCdkrBtPVSC1oU2dEV0RSczg', done: false, optional: true },
];
