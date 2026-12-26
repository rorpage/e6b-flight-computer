/** Every category has a canonical unit (toBase = 1). Calculations use canonical units only. */
export type Unit = { id: string; label: string; toBase: number; offset?: number; digits: number };

const NM_PER_SM = 1609.344 / 1852;
const NM_PER_KM = 1000 / 1852;
const GAL_PER_L = 1 / 3.785411784;
const LB_PER_KG = 1 / 0.45359237;

/** Units the user can choose in Settings. */
export const CHOICES = {
  speed: [
    { id: 'kt', label: 'kt', toBase: 1, digits: 1 },
    { id: 'mph', label: 'mph', toBase: NM_PER_SM, digits: 1 },
    { id: 'kmh', label: 'km/h', toBase: NM_PER_KM, digits: 1 },
  ],
  distance: [
    { id: 'nm', label: 'NM', toBase: 1, digits: 1 },
    { id: 'sm', label: 'SM', toBase: NM_PER_SM, digits: 1 },
    { id: 'km', label: 'km', toBase: NM_PER_KM, digits: 1 },
  ],
  altitude: [
    { id: 'ft', label: 'ft', toBase: 1, digits: 0 },
    { id: 'm', label: 'm', toBase: 1 / 0.3048, digits: 0 },
  ],
  temperature: [
    { id: 'c', label: '°C', toBase: 1, digits: 1 },
    { id: 'f', label: '°F', toBase: 5 / 9, offset: -32, digits: 1 },
  ],
  pressure: [
    { id: 'inhg', label: 'inHg', toBase: 1, digits: 2 },
    { id: 'hpa', label: 'hPa', toBase: 1 / 33.8638866667, digits: 1 },
  ],
  volume: [
    { id: 'gal', label: 'gal', toBase: 1, digits: 1 },
    { id: 'l', label: 'L', toBase: GAL_PER_L, digits: 1 },
  ],
  weight: [
    { id: 'lb', label: 'lb', toBase: 1, digits: 1 },
    { id: 'kg', label: 'kg', toBase: LB_PER_KG, digits: 1 },
  ],
  arm: [
    { id: 'in', label: 'in', toBase: 1, digits: 2 },
    { id: 'cm', label: 'cm', toBase: 1 / 2.54, digits: 1 },
  ],
} satisfies Record<string, Unit[]>;

export type ChoiceKey = keyof typeof CHOICES;
export type UnitPrefs = Record<ChoiceKey, string>;
export const DEFAULT_UNITS: UnitPrefs = {
  speed: 'kt', distance: 'nm', altitude: 'ft', temperature: 'c',
  pressure: 'inhg', volume: 'gal', weight: 'lb', arm: 'in',
};

const FIXED = {
  /** Canonical: hours. */
  time: { id: 'hr', label: 'h:mm:ss', toBase: 1, digits: 2 },
  /** Canonical: hours after midnight. */
  clock: { id: 'clock', label: 'hh:mm', toBase: 1, digits: 2 },
  angle: { id: 'deg', label: '°', toBase: 1, digits: 0 },
  slope: { id: 'slope', label: '°', toBase: 1, digits: 1 },
  mach: { id: 'mach', label: 'Mach', toBase: 1, digits: 3 },
  ratio: { id: 'ratio', label: ': 1', toBase: 1, digits: 1 },
  percent: { id: 'pct', label: '%', toBase: 1, digits: 1 },
  gradient: { id: 'ftnm', label: 'ft/NM', toBase: 1, digits: 0 },
  verticalSpeed: { id: 'fpm', label: 'ft/min', toBase: 1, digits: 0 },
  plain: { id: 'plain', label: '', toBase: 1, digits: 3 },
  tire: { id: 'psi', label: 'psi', toBase: 1, digits: 0 },
} satisfies Record<string, Unit>;

export type Category = ChoiceKey | keyof typeof FIXED | 'fuelFlow' | 'specificRange' | 'fuelDensity' | 'moment';

const pick = (k: ChoiceKey, p: UnitPrefs): Unit => {
  const list: Unit[] = CHOICES[k];
  return list.find((u) => u.id === p[k]) ?? list[0];
};
/** The unit in effect for a category under the user's preferences. */
export function unitFor(c: Category, p: UnitPrefs): Unit {
  if (c === 'fuelFlow') {
    const v = pick('volume', p);
    return { id: `${v.id}/hr`, label: `${v.label}/hr`, toBase: v.toBase, digits: 1 };
  }
  if (c === 'specificRange' || c === 'fuelDensity' || c === 'moment') {
    const [a, b, op] = (
      { specificRange: ['distance', 'volume', '/'], fuelDensity: ['weight', 'volume', '/'], moment: ['weight', 'arm', '-'] } as const
    )[c];
    const x = pick(a, p);
    const y = pick(b, p);
    const label = `${x.label}${op}${y.label}`;
    return { id: label, label, toBase: op === '/' ? x.toBase / y.toBase : x.toBase * y.toBase, digits: c === 'moment' ? 0 : 2 };
  }
  return c in FIXED ? FIXED[c as keyof typeof FIXED] : pick(c as ChoiceKey, p);
}
export const toBase = (v: number, u: Unit) => (v + (u.offset ?? 0)) * u.toBase;
export const fromBase = (v: number, u: Unit) => v / u.toBase - (u.offset ?? 0);
export const convert = (v: number, from: Unit, to: Unit) => fromBase(toBase(v, from), to);

const pad = (n: number) => String(n).padStart(2, '0');

export function formatTime(h: number): string {
  const s = Math.round(Math.abs(h) * 3600);
  return `${h < 0 && s ? '-' : ''}${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}
export function formatClock(h: number): string {
  const min = Math.round(h * 60);
  const day = Math.floor(min / 1440);
  const m = min - day * 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}${day ? ` (${day > 0 ? '+' : ''}${day} day)` : ''}`;
}
export function formatNumber(v: number, digits: number, group = true): string {
  const s = Math.abs(v).toFixed(digits);
  const [i, f] = s.split('.');
  const grouped = group ? i.replace(/\B(?=(\d{3})+$)/g, ',') : i;
  return `${v < 0 && Number(s) !== 0 ? '-' : ''}${grouped}${f ? `.${f}` : ''}`;
}
/** Value in canonical units to display text, without the unit label. */
export function formatValue(v: number, c: Category, p: UnitPrefs, group = true): string {
  if (c === 'time') return formatTime(v);
  if (c === 'clock') return formatClock(v);
  const u = unitFor(c, p);
  const s = formatNumber(fromBase(v, u), u.digits, group);
  return c === 'angle' ? (v >= 0 ? s.padStart(3, '0') : s) : s;
}
export function withUnit(v: number, c: Category, p: UnitPrefs): string {
  const s = formatValue(v, c, p);
  const l = unitFor(c, p).label;
  if (c === 'time' || c === 'clock') return s;
  return l === '°' || l === '%' ? s + l : `${s} ${l}`;
}
