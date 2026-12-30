// כללי הארוחה: מאכל מותר לשני ילדים לכל היותר, וכל פריט ציוד לילד אחד.
export const MAX_DISH = 2;
export const GEAR = ['סכום', 'צלחות', 'כוסות'];

// צורות רבים נחשבות ציוד גם בתוך משפט ("צלחות חד פעמיות").
const WORDS = {
  סכום: 'סכום', מזלגות: 'סכום', סכינים: 'סכום', כפות: 'סכום', כפיות: 'סכום',
  צלחות: 'צלחות', כוסות: 'כוסות',
};
// צורות יחיד נחשבות ציוד רק כשהן לבד ("צלחת גבינות" היא מאכל).
const ALONE = { מזלג: 'סכום', סכין: 'סכום', כף: 'סכום', כפית: 'סכום', צלחת: 'צלחות', כוס: 'כוסות' };

export const clean = s => s.normalize('NFC').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim();

const normal = s => clean(s.normalize('NFD').replace(/[\u0591-\u05bd\u05bf-\u05c7]/g, ''))
  .replace(/["'`׳״“”‘’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLowerCase();

/** המפתחות שהטקסט תופס: פריטי ציוד, או המאכל עצמו. */
export function keys(text) {
  const t = normal(text);
  if (!t) return [];
  if (Object.hasOwn(ALONE, t)) return [ALONE[t]];
  const gear = new Set();
  for (const w of t.split(' ')) {
    const k = [w, w.replace(/^ו/, '')].find(x => Object.hasOwn(WORDS, x));
    if (k) gear.add(WORDS[k]);
  }
  return gear.size ? [...gear] : [t];
}

/** מחזיר את המפתח התפוס, או null אם אפשר להירשם. others: הטקסטים של שאר הילדים. */
export function taken(text, others) {
  const used = others.flatMap(keys);
  return keys(text).find(k => used.filter(u => u === k).length >= (GEAR.includes(k) ? 1 : MAX_DISH)) ?? null;
}
