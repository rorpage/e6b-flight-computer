import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import type { Entry } from './lib/expr';
import type { Metar } from './lib/metar';
import type { TimerState } from './lib/timer';
import { DEFAULT_UNITS, type UnitPrefs } from './lib/units';
import { sampleAircraft, type Aircraft } from './lib/wb';

export type State = {
  units: UnitPrefs; theme: 'system' | 'light' | 'dark';
  homeZone: string; airport: string; metar: Metar | null;
  /** "fn:density-altitude" or "cv:temperature" */
  favorites: string[];
  values: Record<string, Entry>;
  conversions: Record<string, { source: string; text: string }>;
  aircraft: Aircraft[]; timer: TimerState;
};
const INITIAL: State = {
  units: DEFAULT_UNITS, theme: 'system', homeZone: '', airport: '', metar: null,
  favorites: ['fn:density-altitude', 'fn:crosswind', 'fn:heading-groundspeed', 'fn:top-of-descent', 'cv:temperature', 'cv:avgas'],
  values: {}, conversions: {}, aircraft: [sampleAircraft('sample')],
  timer: { mode: 'down', durationMs: 30 * 60000, elapsed: 0, startedAt: null },
};
const KEY = 'e6b.state.v1';
type Update = (fn: (s: State) => Partial<State>) => void;
const Ctx = createContext<{ state: State; update: Update } | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State | null>(null);
  const latest = useRef<State | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((s) => {
        const saved = s ? (JSON.parse(s) as Partial<State>) : {};
        setState({ ...INITIAL, ...saved, units: { ...DEFAULT_UNITS, ...saved.units } });
      })
      .catch(() => setState(INITIAL));
  }, []);

  const save = useCallback(() => {
    if (latest.current) AsyncStorage.setItem(KEY, JSON.stringify(latest.current)).catch(() => {});
  }, []);
  useEffect(() => {
    latest.current = state;
    if (!state) return;
    const t = setTimeout(save, 300);
    return () => clearTimeout(t);
  }, [state, save]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s !== 'active') save(); });
    return () => sub.remove();
  }, [save]);

  const update = useCallback<Update>((fn) => setState((s) => (s ? { ...s, ...fn(s) } : s)), []);
  const value = useMemo(() => (state ? { state, update } : null), [state, update]);
  return value ? <Ctx.Provider value={value}>{children}</Ctx.Provider> : null;
}
export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStore must be used inside StoreProvider');
  return c;
}
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
