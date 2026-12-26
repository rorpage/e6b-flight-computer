import { View } from 'react-native';
import { itemInfo, openItem } from '../components/catalog';
import { TimerCard } from '../components/timer';
import { Card, Heading, Screen, T, Touch, useWide } from '../components/ui';
import { WeatherCard } from '../components/weather';
import { clockIn, zoneLabel } from '../lib/zones';
import { useNow, useStore } from '../store';
import { useTheme } from '../theme';

function Clocks() {
  const c = useTheme();
  const { state } = useStore();
  const now = useNow(1000);
  const rows = [
    { label: 'Zulu', ...clockIn(now, 'UTC') },
    { label: 'Local', ...clockIn(now) },
    { label: state.homeZone ? `Home, ${zoneLabel(state.homeZone).replace(/ \(.*/, '')}` : 'Home', ...clockIn(now, state.homeZone) },
  ];
  return (
    <Card style={{ flexDirection: 'row', padding: 0 }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 6, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderColor: c.outlineVariant }}>
          <T size={12} dim numberOfLines={1}>{r.label}</T>
          <T size={22} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={{ fontVariant: ['tabular-nums'] }}>{r.time}</T>
          <T size={12} dim numberOfLines={1}>{r.date}</T>
        </View>
      ))}
    </Card>
  );
}
function Favorites() {
  const c = useTheme();
  const { state } = useStore();
  const items = state.favorites.map(itemInfo).filter((x) => x !== null);
  return (
    <View style={{ gap: 8 }}>
      <Heading>Favorites</Heading>
      {!items.length && <Card><T dim>Tap the star on any function or conversion to keep it here.</T></Card>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {items.map((x) => (
          <Touch key={`${x.kind}:${x.id}`} ink={c.onSurface} onPress={() => openItem(x.kind, x.id)}
            style={{ flexBasis: '46%', flexGrow: 1, minHeight: 72, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, backgroundColor: c.surfaceContainerLow, justifyContent: 'center' }}>
            <T size={16}>{x.title}</T>
            <T dim>{x.sub}</T>
          </Touch>
        ))}
      </View>
    </View>
  );
}
export default function Home() {
  const wide = useWide();
  return (
    <Screen title="E6B Flight Computer">
      <Clocks />
      {wide ? (
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, gap: 14 }}><Favorites /></View>
          <View style={{ flex: 1, gap: 14 }}><WeatherCard /><TimerCard /></View>
        </View>
      ) : <><WeatherCard /><Favorites /><TimerCard /></>}
    </Screen>
  );
}
