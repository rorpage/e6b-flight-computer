import { View } from 'react-native';
import { entryFromBase, entryToBase } from '../lib/expr';
import { run, type Fn } from '../lib/functions';
import { formatValue, unitFor, withUnit } from '../lib/units';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { Graphic } from './graphic';
import { Button, Card, Heading, NumField, T } from './ui';

export function FunctionDetail({ fn }: { fn: Fn }) {
  const c = useTheme();
  const { state, update } = useStore();
  const { units, values } = state;
  const key = (id: string) => `${fn.id}.${id}`;
  const outcome = run(fn, Object.fromEntries(fn.inputs.map((i) => [i.id, entryToBase(values[key(i.id)], i.cat, units)])));
  const ok = outcome.status === 'ok' ? outcome.result : null;
  const example = run(fn, fn.example);
  const exResult = example.status === 'ok' ? example.result : {};
  const shown = ok ? Object.fromEntries(fn.inputs.map((i) => [i.id, entryToBase(values[key(i.id)], i.cat, units) ?? 0])) : fn.example;
  const spec = fn.graphic(shown, ok ?? exResult);
  const note = ok && fn.note ? fn.note(shown, ok) : '';
  const hasValues = fn.inputs.some((i) => values[key(i.id)]?.t);
  const setAll = (get: ((id: string) => number) | null) =>
    update((s) => {
      const next = { ...s.values };
      for (const i of fn.inputs) {
        if (get) next[key(i.id)] = entryFromBase(get(i.id), i.cat, s.units);
        else delete next[key(i.id)];
      }
      return { values: next };
    });

  return (
    <>
      <Card>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1, gap: 10 }}>
            <T bold color={c.primary}>Enter</T>
            {fn.inputs.map((i) => (
              <NumField key={i.id} id={key(i.id)} group={fn.id} label={i.label} cat={i.cat} entry={values[key(i.id)]}
                onChange={(e) => update((s) => ({ values: { ...s.values, [key(i.id)]: e } }))} />
            ))}
          </View>
          <View style={{ flex: 1, gap: 10 }} accessibilityLiveRegion="polite">
            <T bold color={c.tertiary}>Result</T>
            {fn.outputs.map((o) => {
              const u = unitFor(o.cat, units).label;
              const plainUnit = o.cat === 'time' || o.cat === 'clock';
              return (
                <View key={o.id} style={{ minHeight: 56, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: c.tertiaryContainer }}>
                  <T size={12} color={c.onTertiaryContainer}>{o.label}</T>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <T size={22} bold color={c.onTertiaryContainer} adjustsFontSizeToFit numberOfLines={1} style={{ flex: 1, fontVariant: ['tabular-nums'] }} accessibilityLabel={ok ? withUnit(ok[o.id], o.cat, units) : 'No result yet'}>
                      {ok ? formatValue(ok[o.id], o.cat, units) : '--'}
                    </T>
                    {!plainUnit && <T size={12} color={c.onTertiaryContainer}>{u}</T>}
                  </View>
                </View>
              );
            })}
          </View>
        </View>
        {outcome.status === 'error' && <T color={c.error} style={{ marginTop: 12 }}>{outcome.message}</T>}
        {note ? <T style={{ marginTop: 12 }}>{note}</T> : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          {hasValues && <Button title="Clear all" onPress={() => setAll(null)} style={{ flex: 1 }} />}
          <Button title="Load example" kind="tonal" onPress={() => setAll((id) => fn.example[id])} style={{ flex: 1 }} />
        </View>
      </Card>
      <Card>
        <Graphic spec={spec} dimmed={!ok} label={`Diagram for ${fn.title}`} />
        {!ok && <T size={12} dim style={{ textAlign: 'center', marginTop: 4 }}>Showing example values until all entries are complete</T>}
      </Card>
      <Card style={{ gap: 10 }}>
        <Heading>Guide</Heading>
        {fn.guide.map((g) => <T key={g}>{g}</T>)}
        <T bold>Formula</T>
        <T>{fn.formula}</T>
        <T bold>Worked example</T>
        <T>
          {fn.inputs.map((i) => `${i.label} ${withUnit(fn.example[i.id], i.cat, units)}`).join('; ')}
          {'. '}
          <T color={c.tertiary} bold>{fn.outputs.map((o) => `${o.label} ${withUnit(exResult[o.id], o.cat, units)}`).join('; ')}.</T>
        </T>
      </Card>
    </>
  );
}
