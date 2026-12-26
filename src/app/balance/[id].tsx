import { router, useLocalSearchParams } from 'expo-router';
import { AircraftDetail } from '../../components/aircraft-detail';
import { Card, Screen, T } from '../../components/ui';
import { useStore } from '../../store';

export default function AircraftScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, update } = useStore();
  const ac = state.aircraft.find((a) => a.id === id);
  const back = () => router.dismissTo('/balance');
  return (
    <Screen title={ac ? ac.name || 'Unnamed aircraft' : 'Not found'} onBack={back}>
      {ac ? <AircraftDetail ac={ac} onDelete={() => { back(); update((s) => ({ aircraft: s.aircraft.filter((a) => a.id !== ac.id) })); }} /> : <Card><T>This aircraft was deleted.</T></Card>}
    </Screen>
  );
}
