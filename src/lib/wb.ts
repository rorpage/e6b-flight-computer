import { entryToBase, type Entry } from './expr.ts';
import type { UnitPrefs } from './units.ts';

export type Station = { id: string; name: string; fuel: boolean; arm?: Entry; max?: Entry };
/** One corner row of the CG envelope: forward and aft limits at a weight. */
export type LimitRow = { id: string; weight?: Entry; fwd?: Entry; aft?: Entry };
export type Aircraft = {
  id: string; name: string; entry: 'arm' | 'moment';
  emptyWeight?: Entry; emptyArm?: Entry; density?: Entry;
  maxTakeoff?: Entry; maxLanding?: Entry; maxZeroFuel?: Entry;
  stations: Station[]; limits: LimitRow[];
  /** Per-station load: weight, or volume for fuel. */
  loads: Record<string, Entry>;
  /** Per-station moment, used when entry is "moment". */
  moments: Record<string, Entry>;
  burn?: Entry;
};
export type Point = { weight: number; fwd: number; aft: number };
export type Condition = { label: string; weight: number; moment: number; cg: number; max: number | null; problems: string[] };
export type WbResult = { conditions: Condition[]; stationProblems: string[]; envelope: Point[]; missing: string[] };

const lb = (v: number, u: string): Entry => ({ t: String(v), u });

export function sampleAircraft(id: string): Aircraft {
  return {
    id, name: 'Sample 172N', entry: 'arm',
    emptyWeight: lb(1430, 'lb'), emptyArm: lb(39.3, 'in'), density: lb(6, 'lb/gal'),
    maxTakeoff: lb(2300, 'lb'), maxLanding: lb(2300, 'lb'),
    stations: [
      { id: 'front', name: 'Front seats', fuel: false, arm: lb(37, 'in') },
      { id: 'rear', name: 'Rear seats', fuel: false, arm: lb(73, 'in') },
      { id: 'bag', name: 'Baggage area 1', fuel: false, arm: lb(95, 'in'), max: lb(120, 'lb') },
      { id: 'fuel', name: 'Fuel', fuel: true, arm: lb(48, 'in'), max: lb(40, 'gal') },
    ],
    limits: [
      { id: 'a', weight: lb(1950, 'lb'), fwd: lb(35, 'in'), aft: lb(47.3, 'in') },
      { id: 'b', weight: lb(2300, 'lb'), fwd: lb(38.5, 'in'), aft: lb(47.3, 'in') },
    ],
    loads: { front: lb(340, 'lb'), rear: lb(0, 'lb'), bag: lb(20, 'lb'), fuel: lb(40, 'gal') },
    moments: {}, burn: lb(16, 'gal'),
  };
}
export function blankAircraft(id: string): Aircraft {
  const s = sampleAircraft(id);
  return {
    id, name: 'New aircraft', entry: 'arm', density: s.density, loads: {}, moments: {},
    stations: s.stations.map(({ arm: _a, max: _m, ...r }) => r),
    limits: s.limits.map((r) => ({ id: r.id })),
  };
}
/** Limits at a weight: linear between rows, and the lowest row applies below it. */
export function limitsAt(env: Point[], w: number): { fwd: number; aft: number } | null {
  if (!env.length) return null;
  if (w <= env[0].weight) return env[0];
  for (let i = 1; i < env.length; i++) {
    const a = env[i - 1];
    const b = env[i];
    if (w <= b.weight) {
      const f = b.weight === a.weight ? 1 : (w - a.weight) / (b.weight - a.weight);
      return { fwd: a.fwd + f * (b.fwd - a.fwd), aft: a.aft + f * (b.aft - a.aft) };
    }
  }
  return null;
}
export function computeWb(ac: Aircraft, p: UnitPrefs): WbResult {
  const missing: string[] = [];
  const stationProblems: string[] = [];
  const need = (e: Entry | undefined, c: Parameters<typeof entryToBase>[1], label: string) => {
    const v = entryToBase(e, c, p);
    if (v === null) missing.push(label);
    return v ?? 0;
  };
  /** Optional value. Text that cannot be read is reported, not ignored. */
  const opt = (e: Entry | undefined, c: Parameters<typeof entryToBase>[1], label: string) => {
    const v = entryToBase(e, c, p);
    if (v === null && e?.t.trim()) missing.push(`${label} (cannot be read)`);
    return v;
  };
  const ew = need(ac.emptyWeight, 'weight', 'Empty weight');
  const ea = need(ac.emptyArm, 'arm', 'Empty CG');
  const hasFuel = ac.stations.some((s) => s.fuel);
  const density = hasFuel ? need(ac.density, 'fuelDensity', 'Fuel weight per volume') : 0;

  let zfW = ew;
  let zfM = ew * ea;
  let fuelVol = 0;
  let fuelM = 0;
  for (const s of ac.stations) {
    const load = opt(ac.loads[s.id], s.fuel ? 'volume' : 'weight', `${s.name} load`) ?? 0;
    const max = opt(s.max, s.fuel ? 'volume' : 'weight', `${s.name} maximum`);
    if (load < 0) stationProblems.push(`${s.name}: the load is negative`);
    if (max !== null && load > max + 1e-6) stationProblems.push(`${s.name}: the load is above the station maximum`);
    const w = s.fuel ? load * density : load;
    const m = w === 0 ? 0
      : ac.entry === 'moment' ? need(ac.moments[s.id], 'moment', `${s.name} moment`)
      : w * need(s.arm, 'arm', `${s.name} arm`);
    if (s.fuel) { fuelVol += load; fuelM += m; } else { zfW += w; zfM += m; }
  }
  const env: Point[] = [];
  ac.limits.forEach((r, i) => {
    const name = `CG limit row ${i + 1}`;
    const w = opt(r.weight, 'weight', name);
    const f = opt(r.fwd, 'arm', name);
    const a = opt(r.aft, 'arm', name);
    if (w !== null && f !== null && a !== null) env.push({ weight: w, fwd: f, aft: a });
    else if ([r.weight, r.fwd, r.aft].some((e) => e?.t.trim())) missing.push(name);
  });
  env.sort((x, y) => x.weight - y.weight);
  if (!env.length) missing.push('CG limits');
  const maxTo = need(ac.maxTakeoff, 'weight', 'Maximum takeoff weight');
  const maxLdg = opt(ac.maxLanding, 'weight', 'Maximum landing weight') ?? maxTo;
  const maxZf = opt(ac.maxZeroFuel, 'weight', 'Maximum zero-fuel weight');
  const burn = opt(ac.burn, 'volume', 'Fuel burn') ?? 0;
  if (burn < 0) stationProblems.push('The fuel burn is negative');
  if (burn > fuelVol + 1e-6) stationProblems.push('The fuel burn is more than the fuel loaded');

  const cond = (label: string, share: number, max: number | null): Condition => {
    const weight = zfW + fuelVol * density * share;
    const moment = zfM + fuelM * share;
    const cg = weight > 0 ? moment / weight : 0;
    const problems: string[] = [];
    if (max !== null && weight > max + 1e-6) problems.push('Over maximum weight');
    const lim = limitsAt(env, weight);
    if (env.length && !lim) problems.push('Weight is above the highest CG limit row');
    if (lim && cg < lim.fwd - 1e-6) problems.push('CG is forward of the limit');
    if (lim && cg > lim.aft + 1e-6) problems.push('CG is aft of the limit');
    return { label, weight, moment, cg, max, problems };
  };
  const left = fuelVol > 0 ? Math.min(1, Math.max(0, 1 - burn / fuelVol)) : 0;
  return {
    conditions: [cond('Takeoff', 1, maxTo), cond('Landing', left, maxLdg), cond('Zero fuel', 0, maxZf)],
    stationProblems, envelope: env, missing: [...new Set(missing)],
  };
}
