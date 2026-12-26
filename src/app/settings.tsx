import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Card, Heading, Screen, Segmented, T, Button, Dialog, Touch } from '../components/ui';
import { CHOICES, type ChoiceKey } from '../lib/units';
import { ZONES, zoneLabel } from '../lib/zones';
import { useStore } from '../store';
import { useTheme } from '../theme';

const LABELS: Record<ChoiceKey, string> = { speed: 'Speed', distance: 'Distance', altitude: 'Altitude', temperature: 'Temperature', pressure: 'Pressure', volume: 'Fuel volume', weight: 'Weight', arm: 'Balance arm' };

export default function Settings() {
  const c = useTheme();
  const { state, update } = useStore();
  const [zones, setZones] = useState(false);
  return (
    <Screen title="Settings">
      <Card style={{ gap: 12 }}>
        <Heading>Units</Heading>
        <T dim>These apply to every function and to weight and balance. Values you have entered are converted.</T>
        {(Object.keys(CHOICES) as ChoiceKey[]).map((k) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <T style={{ width: 92 }}>{LABELS[k]}</T>
            <View style={{ flex: 1 }}><Segmented label={LABELS[k]} options={CHOICES[k]} value={state.units[k]} onChange={(v) => update((s) => ({ units: { ...s.units, [k]: v } }))} /></View>
          </View>
        ))}
      </Card>
      <Card style={{ gap: 12 }}>
        <Heading>Appearance</Heading>
        <Segmented label="Appearance" value={state.theme} onChange={(theme) => update(() => ({ theme }))} options={[{ id: 'system', label: 'Automatic' }, { id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }]} />
      </Card>
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}><Heading>Home time zone</Heading><T dim>{state.homeZone ? zoneLabel(state.homeZone) : 'Same as this device'}</T></View>
          <Button kind="text" title="Change" onPress={() => setZones(true)} />
        </View>
        <Dialog title="Home time zone" open={zones} onClose={() => setZones(false)} actions={<Button kind="text" title="Cancel" onPress={() => setZones(false)} />}>
          <ScrollView>
            {['', ...ZONES].map((z) => {
              const on = z === state.homeZone;
              return (
                <Touch key={z} ink={c.onSurface} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { update(() => ({ homeZone: z })); setZones(false); }}
                  style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                  <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: on ? c.primary : c.onSurfaceVariant, alignItems: 'center', justifyContent: 'center' }}>
                    {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.primary }} />}
                  </View>
                  <T size={16} style={{ flex: 1 }}>{z ? zoneLabel(z) : 'Same as this device'}</T>
                </Touch>
              );
            })}
          </ScrollView>
        </Dialog>
      </Card>
      <Card style={{ gap: 8 }}>
        <Heading>Before you fly</Heading>
        <T>This app is a planning and training aid. It is not approved for navigation. Check every result against your flight manual and official sources.</T>
      </Card>
    </Screen>
  );
}
