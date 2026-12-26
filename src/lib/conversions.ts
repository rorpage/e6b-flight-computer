import { formatNumber, formatTime } from './units.ts';
import { evaluate, plain } from './expr.ts';

export type ConvUnit = {
  id: string; label: string; digits: number;
  /** Canonical value = (shown + offset) * k, unless to/from are given. */
  k?: number; offset?: number; to?: (v: number) => number; from?: (v: number) => number; hms?: boolean;
};
export type Conversion = { id: string; title: string; units: ConvUnit[]; note: string };

const L = 3.785411784;
const KG = 0.45359237;
const FT_NM = 1852 / 0.3048;
const deg = 180 / Math.PI;
const fuel = (id: string, title: string, density: number, note: string): Conversion => ({
  id, title, note,
  units: [
    { id: 'gal', label: 'US gallons', digits: 2, k: 1 },
    { id: 'l', label: 'Liters', digits: 2, k: 1 / L },
    { id: 'lb', label: 'Pounds', digits: 1, k: 1 / density },
    { id: 'kg', label: 'Kilograms', digits: 1, k: 1 / (density * KG) },
  ],
});

export const CONVERSIONS: Conversion[] = [
  { id: 'temperature', title: 'Temperature', note: '°F = °C × 9/5 + 32', units: [
    { id: 'c', label: 'Celsius (°C)', digits: 1, k: 1 },
    { id: 'f', label: 'Fahrenheit (°F)', digits: 1, k: 5 / 9, offset: -32 },
    { id: 'k', label: 'Kelvin (K)', digits: 1, k: 1, offset: -273.15 } ] },
  { id: 'distance', title: 'Distance', note: '1 NM = 1.852 km = 1.1508 SM', units: [
    { id: 'nm', label: 'Nautical miles', digits: 2, k: 1852 },
    { id: 'sm', label: 'Statute miles', digits: 2, k: 1609.344 },
    { id: 'km', label: 'Kilometers', digits: 2, k: 1000 } ] },
  { id: 'altitude', title: 'Feet and Meters', note: '1 ft = 0.3048 m', units: [
    { id: 'ft', label: 'Feet', digits: 1, k: 0.3048 },
    { id: 'm', label: 'Meters', digits: 1, k: 1 } ] },
  { id: 'length', title: 'Inches and Centimeters', note: '1 in = 2.54 cm', units: [
    { id: 'in', label: 'Inches', digits: 2, k: 2.54 },
    { id: 'cm', label: 'Centimeters', digits: 2, k: 1 } ] },
  { id: 'speed', title: 'Speed', note: '1 kt = 1.1508 mph = 1.852 km/h', units: [
    { id: 'kt', label: 'Knots', digits: 1, k: 1.852 },
    { id: 'mph', label: 'Miles per hour', digits: 1, k: 1.609344 },
    { id: 'kmh', label: 'Kilometers per hour', digits: 1, k: 1 },
    { id: 'mps', label: 'Meters per second', digits: 1, k: 3.6 } ] },
  { id: 'vertical-speed', title: 'Vertical Speed', note: '1 m/s = 196.85 ft/min', units: [
    { id: 'fpm', label: 'Feet per minute', digits: 0, k: 0.00508 },
    { id: 'mps', label: 'Meters per second', digits: 2, k: 1 } ] },
  { id: 'weight', title: 'Weight', note: '1 kg = 2.2046 lb', units: [
    { id: 'lb', label: 'Pounds', digits: 1, k: KG },
    { id: 'kg', label: 'Kilograms', digits: 1, k: 1 } ] },
  { id: 'volume', title: 'Volume', note: '1 US gallon = 3.7854 L = 0.8327 imperial gallon', units: [
    { id: 'gal', label: 'US gallons', digits: 2, k: L },
    { id: 'l', label: 'Liters', digits: 2, k: 1 },
    { id: 'imp', label: 'Imperial gallons', digits: 2, k: 4.54609 },
    { id: 'qt', label: 'US quarts', digits: 2, k: L / 4 } ] },
  { id: 'fuel-flow', title: 'Fuel Flow', note: '1 gal/hr = 3.7854 L/hr. Pounds per hour uses Jet A at 6.7 lb/gal.', units: [
    { id: 'gph', label: 'Gallons per hour', digits: 1, k: 1 },
    { id: 'lph', label: 'Liters per hour', digits: 1, k: 1 / L },
    { id: 'pph', label: 'Jet A pounds per hour', digits: 1, k: 1 / 6.7 } ] },
  { id: 'pressure', title: 'Pressure', note: '1 inHg = 33.864 mb. One millibar equals one hectopascal.', units: [
    { id: 'inhg', label: 'Inches of mercury (inHg)', digits: 2, k: 33.8638866667 },
    { id: 'mb', label: 'Millibars (mb, hPa)', digits: 1, k: 1 },
    { id: 'psi', label: 'Pounds per square inch', digits: 3, k: 68.9475729 } ] },
  { id: 'time', title: 'Time Formats', note: '1 hour = 60 minutes = 3,600 seconds', units: [
    { id: 'hms', label: 'Hours, minutes, seconds', digits: 0, k: 1, hms: true },
    { id: 'h', label: 'Decimal hours', digits: 3, k: 1 },
    { id: 'min', label: 'Minutes', digits: 1, k: 1 / 60 },
    { id: 's', label: 'Seconds', digits: 0, k: 1 / 3600 } ] },
  fuel('avgas', 'Avgas Weight', 6, 'Uses 6.0 lb per US gallon, the standard planning value for 100LL.'),
  fuel('jet-a', 'Jet A Weight', 6.7, 'Uses 6.7 lb per US gallon. Actual density changes with temperature.'),
  { ...fuel('oil', 'Oil Weight', 7.5, 'Uses 7.5 lb per US gallon. One gallon is 4 quarts.'), units: [
    { id: 'qt', label: 'US quarts', digits: 2, k: 0.25 },
    ...fuel('', '', 7.5, '').units ] },
  { id: 'climb-gradient', title: 'Climb Gradient', note: 'Percent = ft/NM ÷ 6,076 × 100', units: [
    { id: 'ftnm', label: 'Feet per nautical mile', digits: 0, k: 1 },
    { id: 'pct', label: 'Percent', digits: 2, k: FT_NM / 100 },
    { id: 'deg', label: 'Degrees', digits: 2, to: (d) => Math.tan(d / deg) * FT_NM, from: (g) => Math.atan(g / FT_NM) * deg } ] },
];

const to = (u: ConvUnit, v: number) => (u.to ? u.to(v) : (v + (u.offset ?? 0)) * (u.k ?? 1));
const from = (u: ConvUnit, v: number) => (u.from ? u.from(v) : v / (u.k ?? 1) - (u.offset ?? 0));

/** Text for `target` when the user typed `text` in `source`. */
export function convertText(c: Conversion, source: string, text: string, target: string, group = true): string {
  const v = evaluate(text);
  const a = c.units.find((u) => u.id === source);
  const b = c.units.find((u) => u.id === target);
  if (v === null || !a || !b) return '';
  const r = from(b, to(a, v));
  return b.hms ? formatTime(r) : group ? formatNumber(r, b.digits) : plain(r, b.digits);
}
