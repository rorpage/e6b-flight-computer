import { usePathname } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { entryText, normalize, parseInput, type Entry } from '../lib/expr';
import { formatClock, formatNumber, formatTime, unitFor, type Category } from '../lib/units';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { Icon } from './icons';
import { Button, T, Touch } from './ui';

export type KeyField = { label: string; group: string; cat: Category; entry?: Entry; onChange: (e: Entry) => void };
type Api = { active: string | null; text: string; open: (id: string) => void; close: () => void; press: (key: string) => void; fields: Map<string, KeyField> };
const Ctx = createContext<Api | null>(null);
export const useKeypad = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useKeypad must be used inside KeypadProvider');
  return c;
};

function applyKey(text: string, key: string, fresh: boolean): string {
  if (key === 'clear') return '';
  if (key === 'back') return text.slice(0, -1);
  if (key === 'sign') {
    const m = /^(.*[\d.:][-+*/])?(-?)([\d.:]*)$/.exec(text);
    return m ? `${m[1] ?? ''}${m[2] ? '' : '-'}${m[3]}` : text;
  }
  if ('+*/-'.includes(key)) return text || key === '-' ? text + key : text;
  return fresh ? key : text + key;
}

export function KeypadProvider({ children }: { children: ReactNode }) {
  const { state } = useStore();
  const [active, setActive] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [fields] = useState(() => new Map<string, KeyField>());
  // Refs hold the live values so that fast key presses do not read an old render.
  const cur = useRef({ id: null as string | null, text: '', fresh: true });
  const units = useRef(state.units);
  useEffect(() => { units.current = state.units; }, [state.units]);

  const finish = useCallback(() => {
    const f = cur.current.id ? fields.get(cur.current.id) : undefined;
    if (!f || cur.current.fresh) return;
    const e = { t: cur.current.text, u: unitFor(f.cat, units.current).id };
    const n = normalize(e, f.cat);
    if (n.t !== e.t) f.onChange(n);
  }, [fields]);
  const open = useCallback((id: string) => {
    if (cur.current.id === id) return;
    finish();
    const f = fields.get(id);
    if (!f) return;
    cur.current = { id, text: entryText(f.entry, f.cat, units.current), fresh: true };
    setText(cur.current.text);
    setActive(id);
  }, [fields, finish]);
  const close = useCallback(() => {
    finish();
    cur.current = { id: null, text: '', fresh: true };
    setActive(null);
  }, [finish]);
  const press = useCallback((key: string) => {
    const { id, text: old, fresh } = cur.current;
    const f = id ? fields.get(id) : undefined;
    if (!id || !f) return;
    if (key === 'done') return close();
    if (key === 'next' || key === 'prev') {
      const ids = [...fields.keys()].filter((k) => fields.get(k)?.group === f.group);
      const to = ids[ids.indexOf(id) + (key === 'next' ? 1 : -1)];
      return to ? open(to) : close();
    }
    const t = applyKey(old, key, fresh);
    if (t.length > 40) return;
    cur.current = { id, text: t, fresh: false };
    setText(t);
    f.onChange({ t, u: unitFor(f.cat, units.current).id });
  }, [fields, open, close]);

  const path = usePathname();
  // Navigation happens outside this component, so the keypad has to react to it.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => close(), [path, close]);
  useEffect(() => {
    if (Platform.OS !== 'web' || !active) return;
    const map: Record<string, string> = { Backspace: 'back', Delete: 'clear', Enter: 'next', Escape: 'done' };
    const on = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key === 'Tab' ? (e.shiftKey ? 'prev' : 'next') : /^[\d.:+*/-]$/.test(e.key) ? e.key : map[e.key];
      if (k) { e.preventDefault(); press(k); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [active, press]);

  const api = useMemo(() => ({ active, text, open, close, press, fields }), [active, text, open, close, press, fields]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

const ROWS: [string, string, string?][][] = [
  [['7', '7'], ['8', '8'], ['9', '9'], ['/', '÷', 'divide'], ['back', '⌫', 'delete']],
  [['4', '4'], ['5', '5'], ['6', '6'], ['*', '×', 'multiply'], ['clear', 'Clear']],
  [['1', '1'], ['2', '2'], ['3', '3'], ['-', '−', 'minus'], [':', ':', 'colon']],
  [['sign', '+/−', 'change sign'], ['0', '0'], ['.', '.', 'decimal point'], ['+', '+', 'plus'], ['next', 'Next']],
];
export function show(text: string) {
  return text.replace(/([\d.:])([-+*/])/g, '$1 $2 ').replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−');
}
export function Keypad() {
  const { active, text, press, fields } = useKeypad();
  const { state } = useStore();
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const f = active ? fields.get(active) : undefined;
  if (!f) return null;
  const unit = unitFor(f.cat, state.units);
  const value = parseInput(f.cat, text);
  const isExpr = /[\d.:][-+*/]/.test(text);
  const hint =
    text && value === null && !/[-+*/]$/.test(text) ? 'Not a valid entry'
    : isExpr && value !== null ? `= ${f.cat === 'time' ? formatTime(value) : f.cat === 'clock' ? formatClock(value) : formatNumber(value, unit.digits + 1)} ${unit.label}`
    : f.cat === 'time' ? (value !== null && text ? `= ${formatTime(value)}` : 'h:mm:ss, or decimal hours')
    : f.cat === 'clock' ? '14:30 or 1430' : unit.label;
  return (
    <View style={{ backgroundColor: c.surfaceContainerHigh, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12) }}>
      <View style={{ width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingLeft: 12 }}>
          <View style={{ flex: 1 }}>
            <T size={12} dim numberOfLines={1}>{f.label}</T>
            <T bold color={c.primary} numberOfLines={1}>{hint}</T>
          </View>
          <Button title="Done" kind="text" onPress={() => press('done')} />
        </View>
        {ROWS.map((row, i) => (
          <View key={i} style={{ flexDirection: 'row' }}>
            {row.map(([k, label, a11y]) => {
              const [bg, ink] = k === 'next' ? [c.primary, c.onPrimary] : /^[\d.]$/.test(k) ? [c.surfaceContainerLowest, c.onSurface] : [c.secondaryContainer, c.onSecondaryContainer];
              return (
                <Touch key={k} ink={ink} accessibilityLabel={a11y ?? label} onPress={() => press(k)} style={[styles.key, { backgroundColor: bg }]}>
                  {k === 'back' ? <Icon name="backspace" color={ink} /> : <T size={label.length > 2 ? 14 : 24} bold={label.length > 2} color={ink} maxFontSizeMultiplier={1.1}>{label}</T>}
                </Touch>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({ key: { flex: 1, height: 48, margin: 4, borderRadius: 24, alignItems: 'center', justifyContent: 'center' } });
