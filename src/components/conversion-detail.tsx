import { View } from 'react-native';
import { convertText, type Conversion } from '../lib/conversions';
import { evaluate, type Entry } from '../lib/expr';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { ConvField } from './conv-field';
import { Button, Card, T } from './ui';

export function ConversionDetail({ conv }: { conv: Conversion }) {
  const c = useTheme();
  const { state, update } = useStore();
  const cur = state.conversions[conv.id];
  const set = (source: string, text: string) => update((s) => ({ conversions: { ...s.conversions, [conv.id]: { source, text } } }));
  const negative = cur && (evaluate(cur.text) ?? 0) < 0 && conv.id !== 'temperature' && conv.id !== 'altitude' && conv.id !== 'vertical-speed';
  return (
    <>
      <Card style={{ gap: 12 }}>
        <T dim>Type in any box. The others update as you type.</T>
        {conv.units.map((u) => {
          const source = cur?.source === u.id;
          return (
            <View key={u.id}>
              <ConvField id={`${conv.id}.${u.id}`} group={`cv-${conv.id}`} label={u.label} source={source} time={u.hms}
                text={!cur ? '' : source ? cur.text : convertText(conv, cur.source, cur.text, u.id)}
                onChange={(e: Entry) => set(u.id, e.t)} />
            </View>
          );
        })}
        {negative && <T color={c.error}>A negative amount does not make sense here.</T>}
        {cur?.text ? <Button title="Clear all" onPress={() => update((s) => { const { [conv.id]: _drop, ...rest } = s.conversions; return { conversions: rest }; })} /> : null}
      </Card>
      <Card><T bold>How it works</T><T>{conv.note}</T></Card>
    </>
  );
}
