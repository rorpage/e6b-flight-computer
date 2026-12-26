import { router } from 'expo-router';
import { View } from 'react-native';
import { Icon } from '../../components/icons';
import { Card, Screen, T, Touch } from '../../components/ui';
import { withUnit } from '../../lib/units';
import { blankAircraft, computeWb } from '../../lib/wb';
import { newId, useStore } from '../../store';
import { useTheme } from '../../theme';

export default function AircraftList() {
  const c = useTheme();
  const { state, update } = useStore();
  const open = (id: string) => router.push({ pathname: '/balance/[id]', params: { id } });
  const add = () => {
    const id = newId();
    update((s) => ({ aircraft: [...s.aircraft, blankAircraft(id)] }));
    open(id);
  };
  return (
    <Screen title="Weight and Balance" fab={{ label: 'Add aircraft', onPress: add }}>
      {state.aircraft.map((a) => {
        const r = computeWb(a, state.units);
        const bad = r.stationProblems.length > 0 || r.conditions.some((k) => k.problems.length);
        const status = r.missing.length ? 'Not complete' : bad ? 'Outside limits' : 'Within limits';
        return (
          <Touch key={a.id} ink={c.onSurface} onPress={() => open(a.id)} style={{ borderRadius: 12, backgroundColor: c.surfaceContainerLow, padding: 16, flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <T size={16}>{a.name || 'Unnamed aircraft'}</T>
                <T color={r.missing.length ? c.warn : bad ? c.error : c.good}>{status}</T>
                {!r.missing.length && <T size={12} dim>Takeoff {withUnit(r.conditions[0].weight, 'weight', state.units)}, CG {withUnit(r.conditions[0].cg, 'arm', state.units)}</T>}
              </View>
              <Icon name="next" size={18} color={c.onSurfaceVariant} />
          </Touch>
        );
      })}
      {!state.aircraft.length && <Card><T>Add an aircraft to check its weight and balance.</T></Card>}
      <T size={12} dim>The sample aircraft shows how a profile works. Its numbers are not for flight. Use the records of your own aircraft.</T>
    </Screen>
  );
}
