import { router } from 'expo-router';
import { View } from 'react-native';
import { CONVERSIONS } from '../lib/conversions';
import { FUNCTIONS, GROUPS } from '../lib/functions';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { Icon } from './icons';
import { Card, IconButton, T, Touch } from './ui';

export type Kind = 'fn' | 'cv';
export function openItem(kind: Kind, id: string) {
  if (kind === 'fn') router.push({ pathname: '/functions/[id]', params: { id } }, { withAnchor: true });
  else router.push({ pathname: '/convert/[id]', params: { id } }, { withAnchor: true });
}
export function itemInfo(key: string) {
  const [kind, id] = key.split(':') as [Kind, string];
  const f = kind === 'fn' ? FUNCTIONS.find((x) => x.id === id) : undefined;
  const c = kind === 'cv' ? CONVERSIONS.find((x) => x.id === id) : undefined;
  return f ? { kind, id, title: f.title, sub: f.group } : c ? { kind, id, title: c.title, sub: 'Conversion' } : null;
}
export function FavoriteButton({ item }: { item: string }) {
  const { state, update } = useStore();
  const c = useTheme();
  const on = state.favorites.includes(item);
  return (
    <IconButton name="star" fill={on} color={on ? c.primary : undefined} label={on ? 'Remove from favorites' : 'Add to favorites'}
      onPress={() => update((s) => ({ favorites: s.favorites.includes(item) ? s.favorites.filter((x) => x !== item) : [...s.favorites, item] }))} />
  );
}
function Row({ title, sub, selected, onPress }: { title: string; sub?: string; selected: boolean; onPress: () => void }) {
  const c = useTheme();
  const ink = selected ? c.onSecondaryContainer : c.onSurface;
  return (
    <Touch ink={ink} accessibilityState={{ selected }} onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: sub ? 72 : 56, paddingVertical: 8, paddingLeft: 16, paddingRight: 12, borderRadius: selected ? 12 : 0, backgroundColor: selected ? c.secondaryContainer : 'transparent' }}>
      <View style={{ flex: 1 }}>
        <T size={16} color={ink}>{title}</T>
        {sub ? <T color={selected ? ink : c.onSurfaceVariant}>{sub}</T> : null}
      </View>
      <Icon name="next" color={selected ? ink : c.onSurfaceVariant} />
    </Touch>
  );
}
function Group({ title, rows, selected, onSelect }: { title?: string; rows: { id: string; title: string; sub?: string }[]; selected?: string; onSelect: (id: string) => void }) {
  const c = useTheme();
  return (
    <View style={{ gap: 8 }}>
      {title ? <T bold color={c.primary} accessibilityRole="header" style={{ paddingLeft: 16 }}>{title}</T> : null}
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {rows.map((r) => <Row key={r.id} title={r.title} sub={r.sub} selected={r.id === selected} onPress={() => onSelect(r.id)} />)}
      </Card>
    </View>
  );
}
export function FunctionList({ selected, onSelect }: { selected?: string; onSelect: (id: string) => void }) {
  return <>{GROUPS.map((g) => <Group key={g} title={g} selected={selected} onSelect={onSelect} rows={FUNCTIONS.filter((f) => f.group === g).map((f) => ({ id: f.id, title: f.title, sub: f.summary }))} />)}</>;
}
export function ConversionList({ selected, onSelect }: { selected?: string; onSelect: (id: string) => void }) {
  return <Group selected={selected} onSelect={onSelect} rows={CONVERSIONS.map((c) => ({ id: c.id, title: c.title, sub: c.units.length > 2 ? c.units.map((u) => u.label.replace(/ \(.*/, '')).join(', ') : undefined }))} />;
}
