import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONVERSIONS, convertText } from './conversions.ts';
import { entryFromBase, entryText, entryToBase, evaluate, normalize, parseInput } from './expr.ts';
import { findFn, FUNCTIONS, run } from './functions.ts';
import { DEFAULT_UNITS, formatValue, unitFor, withUnit } from './units.ts';
import { blankAircraft, computeWb, limitsAt, sampleAircraft } from './wb.ts';

const near = (x: number, y: number, tol: number, m = '') => assert.ok(Math.abs(x - y) <= tol, `${m} ${x} is not within ${tol} of ${y}`);
const SI = { speed: 'kmh', distance: 'km', altitude: 'm', temperature: 'f', pressure: 'hpa', volume: 'l', weight: 'kg', arm: 'cm' };

// Expected values calculated by hand or taken from standard references, not copied from program output.
const EXPECTED: Record<string, [string, number, number][]> = {
  'pressure-altitude': [['pa', 1970, 10]],
  'density-altitude': [['da', 7800, 100], ['isa', 5.1, 0.1]],
  crosswind: [['cross', 10, 0.01], ['head', 17.32, 0.01]],
  'cloud-base': [['agl', 4091, 1], ['msl', 5091, 1]],
  'freezing-level': [['msl', 7867, 5]],
  'hydroplane-speed': [['spin', 54, 0.01], ['lock', 46.2, 0.01]],
  'standard-atmosphere': [['temp', -4.8, 0.05], ['press', 20.58, 0.01], ['sound', 638.3, 0.5], ['dens', 73.85, 0.05]],
  'planned-tas': [['tas', 137, 1.5]],
  'heading-groundspeed': [['heading', 82, 0.1], ['gs', 96.1, 0.1], ['wca', -8.0, 0.1]],
  'compass-heading': [['mag', 88, 1e-6], ['compass', 86, 1e-6]],
  'leg-time': [['time', 50 / 60, 1e-6]],
  eta: [['arr', 16, 1e-6]],
  'fuel-required': [['trip', 20.7, 1e-6], ['res', 6.9, 1e-6], ['total', 27.6, 1e-6]],
  endurance: [['time', 5, 1e-6], ['range', 525, 1e-6]],
  'pivotal-altitude': [['agl', 885, 0.1], ['msl', 1785, 0.1]],
  'specific-range': [['sr', 15, 1e-6]],
  'climb-rate': [['fpm', 450, 1e-6], ['angle', 2.83, 0.01]],
  'actual-tas': [['mach', 0.488, 0.004], ['oat', -31.5, 0.5], ['tas', 297, 3]],
  'mach-number': [['mach', 0.773, 0.001], ['sound', 582.1, 0.5]],
  'winds-aloft': [['speed', 20.7, 0.2], ['dir', 42, 1]],
  groundspeed: [['gs', 120, 1e-6]],
  'distance-flown': [['dist', 48, 1e-6]],
  'fuel-burn-rate': [['flow', 8.4, 1e-6]],
  'top-of-descent': [['time', 0.25, 1e-6], ['dist', 37.5, 1e-6], ['grad', 200, 1e-6]],
  'descent-rate': [['fpm', 500, 1e-6], ['angle', 2.36, 0.01]],
  'glide-distance': [['dist', 7.62, 0.01], ['time', 0.127, 0.001]],
  'true-altitude': [['ta', 9490, 5]],
};
test('there are 27 functions and 15 conversions with unique ids', () => {
  assert.equal(new Set(FUNCTIONS.map((f) => f.id)).size, 27);
  assert.equal(new Set(CONVERSIONS.map((c) => c.id)).size, 15);
});
for (const fn of FUNCTIONS) test(`worked example: ${fn.title}`, () => {
  assert.ok(EXPECTED[fn.id], 'no expected values');
  const o = run(fn, fn.example);
  assert.ok(o.status === 'ok', JSON.stringify(o));
  assert.deepEqual(Object.keys(fn.example).sort(), fn.inputs.map((i) => i.id).sort());
  for (const out of fn.outputs) assert.ok(out.id in o.result, out.id);
  for (const [k, v, tol] of EXPECTED[fn.id]) near(o.result[k], v, tol, k);
  assert.equal(run(fn, {}).status, 'missing');
  // Entering the example in other units gives the same answer.
  const si = Object.fromEntries(fn.inputs.map((i) => [i.id, entryToBase(entryFromBase(fn.example[i.id], i.cat, SI), i.cat, DEFAULT_UNITS)]));
  const o2 = run(fn, si);
  assert.ok(o2.status === 'ok');
  for (const [k, v, tol] of EXPECTED[fn.id]) near(o2.result[k], v, tol + Math.abs(v) * 0.005 + 0.2, `${k} in other units`);
  // Zeros must give an answer or a message, never NaN.
  assert.ok(['ok', 'error'].includes(run(fn, Object.fromEntries(fn.inputs.map((i) => [i.id, 0]))).status));
});
test('impossible input gives a message', () => {
  const e = (id: string, v: Record<string, number>) => assert.equal(run(findFn(id)!, { ...findFn(id)!.example, ...v }).status, 'error', id);
  e('heading-groundspeed', { windSpeed: 200 }); e('cloud-base', { dew: 30 }); e('freezing-level', { temp: -3 });
  e('top-of-descent', { target: 9500 }); e('glide-distance', { hw: 70 }); e('leg-time', { gs: 0 }); e('crosswind', { windDir: 400 });
  e('pressure-altitude', { altimeter: 2992 });
});
test('keypad arithmetic', () => {
  assert.equal(evaluate('2+3*4'), 14); assert.equal(evaluate('-5+2'), -3); assert.equal(evaluate('10/4-1'), 1.5);
  assert.equal(evaluate('8--2'), 10); assert.equal(evaluate('1:30+0:45'), 2.25);
  for (const bad of ['', '5+', '*3', '1/0', '1.2.3', '1:75', 'abc', '5 5']) assert.equal(evaluate(bad), null, bad);
  assert.equal(parseInput('clock', '1430'), 14.5); assert.equal(parseInput('clock', '25:00'), null); assert.equal(parseInput('clock', '23:00+2'), 1);
  assert.equal(parseInput('time', '-1'), null);
  assert.deepEqual(normalize({ t: '45*2', u: 'gal' }, 'volume'), { t: '90', u: 'gal' });
  assert.equal(normalize({ t: '1.5', u: 'hr' }, 'time').t, '1:30:00');
  assert.equal(normalize({ t: '5+', u: 'kt' }, 'speed').t, '5+');
});
test('a units change converts what was typed', () => {
  assert.equal(entryText({ t: '100', u: 'kt' }, 'speed', { ...DEFAULT_UNITS, speed: 'mph' }), '115.08');
  near(entryToBase({ t: '100', u: 'kt' }, 'speed', { ...DEFAULT_UNITS, speed: 'mph' })!, 100, 1e-9);
  near(entryToBase({ t: '10', u: 'l/hr' }, 'fuelFlow', DEFAULT_UNITS)!, 2.6417, 1e-4);
  near(unitFor('fuelDensity', SI).toBase * 0.72, 6.009, 0.01);
  assert.equal(formatValue(5, 'angle', DEFAULT_UNITS), '005');
  assert.equal(withUnit(12345.6, 'altitude', DEFAULT_UNITS), '12,346 ft');
});
test('conversions', () => {
  const c = (id: string, a: string, t: string, b: string) => convertText(CONVERSIONS.find((x) => x.id === id)!, a, t, b);
  assert.equal(c('temperature', 'c', '100', 'f'), '212.0'); assert.equal(c('temperature', 'f', '-40', 'c'), '-40.0');
  assert.equal(c('distance', 'nm', '10', 'km'), '18.52'); assert.equal(c('altitude', 'ft', '1000', 'm'), '304.8');
  assert.equal(c('length', 'in', '10', 'cm'), '25.40'); assert.equal(c('speed', 'kt', '100', 'mph'), '115.1');
  assert.equal(c('speed', 'mps', '10', 'kt'), '19.4'); assert.equal(c('vertical-speed', 'mps', '1', 'fpm'), '197');
  assert.equal(c('weight', 'kg', '100', 'lb'), '220.5'); assert.equal(c('volume', 'imp', '1', 'l'), '4.55'); assert.equal(c('volume', 'gal', '2', 'qt'), '8.00');
  assert.equal(c('fuel-flow', 'gph', '10', 'pph'), '67.0'); assert.equal(c('pressure', 'inhg', '29.92', 'mb'), '1,013.2'); assert.equal(c('pressure', 'mb', '1013.25', 'psi'), '14.696');
  assert.equal(c('time', 'h', '1.5', 'hms'), '1:30:00'); assert.equal(c('time', 'hms', '1:30', 'min'), '90.0');
  assert.equal(c('avgas', 'gal', '40', 'lb'), '240.0'); assert.equal(c('jet-a', 'lb', '670', 'gal'), '100.00'); assert.equal(c('oil', 'qt', '8', 'lb'), '15.0');
  assert.equal(c('climb-gradient', 'deg', '3', 'ftnm'), '318'); assert.equal(c('climb-gradient', 'pct', '3.3', 'ftnm'), '201');
  for (const x of CONVERSIONS) for (const s of x.units) for (const t of x.units) near(evaluate(convertText(x, s.id, '50', s.id, false)) ?? NaN, 50, 1e-6, `${x.id} ${s.id} ${t.id}`);
});
test('weight and balance', () => {
  const s = sampleAircraft('x');
  const r = computeWb(s, DEFAULT_UNITS);
  assert.deepEqual(r.missing, []);
  // 1430*39.3 + 340*37 + 20*95 = 70679 at 1790 lb; fuel 240 lb at 48 in = 11520
  near(r.conditions[2].weight, 1790, 1e-6); near(r.conditions[2].cg, 70679 / 1790, 1e-6);
  near(r.conditions[0].weight, 2030, 1e-6); near(r.conditions[0].cg, 82199 / 2030, 1e-6);
  near(r.conditions[1].weight, 1934, 1e-6); near(r.conditions[1].cg, 77591 / 1934, 1e-6);
  assert.ok(r.conditions.every((c) => !c.problems.length));
  near(computeWb(s, SI).conditions[0].cg, 82199 / 2030, 1e-6);
  const heavy = computeWb({ ...s, loads: { ...s.loads, rear: { t: '400', u: 'lb' }, bag: { t: '130', u: 'lb' } }, burn: { t: '50', u: 'gal' } }, DEFAULT_UNITS);
  assert.ok(heavy.conditions[0].problems.includes('Over maximum weight')); assert.equal(heavy.stationProblems.length, 2);
  assert.ok(computeWb({ ...s, emptyArm: { t: '30', u: 'in' } }, DEFAULT_UNITS).conditions[0].problems.includes('CG is forward of the limit'));
  assert.ok(computeWb(blankAircraft('b'), DEFAULT_UNITS).missing.length >= 4);
  assert.ok(computeWb({ ...s, loads: { ...s.loads, rear: { t: '5+', u: 'lb' } } }, DEFAULT_UNITS).missing.length === 1);
  const m = computeWb({ ...s, entry: 'moment', moments: { front: { t: '12580', u: 'lb-in' }, bag: { t: '1900', u: 'lb-in' }, fuel: { t: '11520', u: 'lb-in' } } }, DEFAULT_UNITS);
  near(m.conditions[0].cg, 82199 / 2030, 1e-6);
  near(limitsAt(r.envelope, 2125)!.fwd, 36.75, 1e-9); assert.equal(limitsAt(r.envelope, 2301), null);
});
