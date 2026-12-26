/**
 * Arithmetic for the keypad: + - * / with normal precedence.
 * "h:mm" and "h:mm:ss" are read as hours. In clock fields a bare "1430" means 14:30.
 */
import { formatClock, formatTime, fromBase, toBase, unitFor, type Category, type UnitPrefs } from './units.ts';

const TOKEN = /\s*(\d+:[0-5]?\d(?::[0-5]?\d)?|\d+\.?\d*|\.\d+|[-+*/])/y;

export function evaluate(text: string): number | null {
  const tokens: string[] = [];
  const s = text.trim();
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < s.length) {
    const m = TOKEN.exec(s);
    if (!m) return null;
    tokens.push(m[1]);
  }
  let i = 0;
  const atom = (): number => {
    const t = tokens[i++];
    if (t === '-') return -atom();
    if (t === undefined || '+*/'.includes(t)) return NaN;
    if (!t.includes(':')) return parseFloat(t);
    const [h, m, sec = '0'] = t.split(':');
    return +h + +m / 60 + +sec / 3600;
  };
  const term = (): number => {
    let v = atom();
    while (tokens[i] === '*' || tokens[i] === '/') v = tokens[i++] === '*' ? v * atom() : v / atom();
    return v;
  };
  let v = term();
  while (tokens[i] === '+' || tokens[i] === '-') v = tokens[i++] === '+' ? v + term() : v - term();
  return i === tokens.length && Number.isFinite(v) ? v : null;
}

export function parseInput(c: Category, text: string): number | null {
  if (c === 'clock') {
    const bare = /^(\d{1,2})([0-5]\d)$/.exec(text.trim());
    const v = bare ? +bare[1] + +bare[2] / 60 : evaluate(text);
    if (v === null) return null;
    return bare || /^\d+:\d+$/.test(text.trim()) ? (v < 24 ? v : null) : ((v % 24) + 24) % 24;
  }
  const v = evaluate(text);
  return v !== null && c === 'time' && v < 0 ? null : v;
}

/** What the user typed plus the unit it was typed in, so a units change converts it. */
export type Entry = { t: string; u: string };

/** Plain text for a number, with no trailing zeros. */
export const plain = (v: number, digits = 4) => String(Number(v.toFixed(digits)));

export function entryFromBase(v: number, c: Category, p: UnitPrefs): Entry {
  const u = unitFor(c, p);
  if (c === 'time') return { t: formatTime(v), u: u.id };
  if (c === 'clock') return { t: formatClock(v), u: u.id };
  return { t: plain(fromBase(v, u), u.digits + 1), u: u.id };
}
const ALL_PREFS: Partial<Record<Category, UnitPrefs[]>> = {};
/** Finds the unit an entry was typed in, whatever the current preferences are. */
function unitOf(c: Category, id: string, p: UnitPrefs) {
  const cur = unitFor(c, p);
  if (cur.id === id) return cur;
  const list = (ALL_PREFS[c] ??= ['kt', 'mph', 'kmh'].flatMap((speed) => ['nm', 'sm', 'km'].flatMap((distance) =>
    ['gal', 'l'].flatMap((volume) => ['lb', 'kg'].flatMap((weight) => ['in', 'cm'].flatMap((arm) =>
      [0, 1].map((k) => ({ speed, distance, volume, weight, arm, altitude: ['ft', 'm'][k], temperature: ['c', 'f'][k], pressure: ['inhg', 'hpa'][k] }))))))));
  return list.map((q) => unitFor(c, q)).find((u) => u.id === id) ?? cur;
}
export function entryToBase(e: Entry | undefined, c: Category, p: UnitPrefs): number | null {
  if (!e || !e.t.trim()) return null;
  const v = parseInput(c, e.t);
  return v === null ? null : toBase(v, unitOf(c, e.u, p));
}
/** Text to show in the field under the current units. */
export function entryText(e: Entry | undefined, c: Category, p: UnitPrefs): string {
  if (!e) return '';
  if (unitFor(c, p).id === e.u) return e.t;
  const v = entryToBase(e, c, p);
  return v === null ? e.t : entryFromBase(v, c, p).t;
}
/** Replaces an expression by its result when the user leaves the field. */
export function normalize(e: Entry, c: Category): Entry {
  if (!e.t.trim()) return { ...e, t: '' };
  const v = parseInput(c, e.t);
  if (v === null) return e;
  if (c === 'time') return { ...e, t: formatTime(v) };
  if (c === 'clock') return { ...e, t: formatClock(v) };
  return { ...e, t: plain(v) };
}
