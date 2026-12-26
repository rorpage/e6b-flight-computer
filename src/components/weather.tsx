import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { fetchMetar, summarize } from '../lib/metar';
import { withUnit } from '../lib/units';
import { useNow, useStore } from '../store';
import { useTheme } from '../theme';
import { Button, Card, Heading, IconButton, T, TextField } from './ui';

export function WeatherCard() {
  const c = useTheme();
  const { state, update } = useStore();
  const now = useNow(30000);
  const { airport, metar, units } = state;
  const [editing, setEditing] = useState(!airport);
  const [draft, setDraft] = useState(airport);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const latest = useRef(0);

  const load = useCallback(async (station: string) => {
    const id = ++latest.current;
    setBusy(true);
    setError('');
    try {
      const m = await fetchMetar(station);
      if (id === latest.current) update(() => ({ metar: m }));
    } catch (e) {
      if (id === latest.current) setError(e instanceof Error ? e.message : 'The weather request failed.');
    } finally {
      if (id === latest.current) setBusy(false);
    }
  }, [update]);
  // Shows the loading state as soon as the airport changes.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (airport) void load(airport); }, [airport, load]);

  const save = () => {
    const code = draft.trim().toUpperCase();
    if (!/^[A-Z][A-Z0-9]{3}$/.test(code)) return setError('Enter a four-letter airport code, for example KCVG.');
    setError('');
    setEditing(false);
    update((s) => ({ airport: code, metar: s.metar?.station === code ? s.metar : null }));
  };
  const s = metar ? summarize(metar.raw, now) : null;
  const age = s?.observed ? Math.max(0, Math.round((now - s.observed) / 60000)) : null;
  const old = age !== null && age > 90;
  const cat = metar?.category;
  const catColor = cat === 'VFR' ? c.good : cat === 'MVFR' ? c.primary : cat === 'IFR' ? c.error : c.tertiary;
  const cells: [string, string | null][] = s ? [
    ['Wind', s.wind], ['Visibility', s.visibility],
    ['Temperature', s.temp === null ? null : withUnit(s.temp, 'temperature', units)], ['Dew point', s.dew === null ? null : withUnit(s.dew, 'temperature', units)],
    ['Altimeter', s.altimeter === null ? null : withUnit(s.altimeter, 'pressure', units)],
  ] : [];
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}><Heading>{airport ? `${airport} weather` : 'Airport weather'}</Heading></View>
        {cat ? <View style={{ borderWidth: 1, borderColor: catColor, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3 }}><T bold color={catColor}>{cat}</T></View> : null}
        {airport && !editing ? <IconButton name="refresh" label="Update weather" onPress={() => void load(airport)} /> : null}
        {!editing && <Button kind="text" title="Change" onPress={() => { setDraft(airport); setEditing(true); }} />}
      </View>
      {editing && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <TextField label="Airport code" value={draft} onChangeText={setDraft} onSubmitEditing={save} placeholder="KCVG" autoCapitalize="characters" autoCorrect={false} maxLength={4} style={{ flex: 1, minWidth: 0 }} />
          <Button kind="main" title="Get weather" onPress={save} />
        </View>
      )}
      {error ? <T color={c.error}>{error}</T> : null}
      {busy && !metar ? <T dim>Getting the latest report</T> : null}
      {metar && s && (
        <>
          <T bold={old} color={old ? c.warn : c.onSurfaceVariant}>{age === null ? 'Observation time not known' : `Observed ${age} min ago${old ? '. This report is old.' : ''}`}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
            {cells.map(([k, v]) => v && <View key={k} style={{ width: '50%', paddingRight: 8 }}><T size={12} dim>{k}</T><T bold>{v}</T></View>)}
          </View>
          <T size={12} selectable>{metar.raw}</T>
        </>
      )}
    </Card>
  );
}
