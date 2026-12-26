import { useState } from 'react';
import { View } from 'react-native';
import { entryToBase, type Entry } from '../lib/expr';
import { withUnit, type Category } from '../lib/units';
import { computeWb, type Aircraft, type LimitRow, type Station } from '../lib/wb';
import { newId, useStore } from '../store';
import { useTheme } from '../theme';
import { Envelope, Marker } from './envelope';
import { Button, Card, Dialog, Heading, NumField, Segmented, T, TextField, useWide } from './ui';

const half = { flex: 1, minWidth: 130 };
const row = { flexDirection: 'row', gap: 10, flexWrap: 'wrap' } as const;

export function AircraftDetail({ ac, onDelete }: { ac: Aircraft; onDelete: () => void }) {
  const c = useTheme();
  const wide = useWide();
  const { state, update } = useStore();
  const units = state.units;
  const [editing, setEditing] = useState(!ac.emptyWeight);
  const [confirm, setConfirm] = useState(false);
  const r = computeWb(ac, units);
  // Edits go through the latest stored aircraft so that quick changes are not lost.
  const edit = (fn: (a: Aircraft) => Partial<Aircraft>) => update((s) => ({ aircraft: s.aircraft.map((a) => (a.id === ac.id ? { ...a, ...fn(a) } : a)) }));
  const station = (id: string, patch: Partial<Station>) => edit((a) => ({ stations: a.stations.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  const limit = (id: string, patch: Partial<LimitRow>) => edit((a) => ({ limits: a.limits.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  const field = (k: 'emptyWeight' | 'emptyArm' | 'density' | 'maxTakeoff' | 'maxLanding' | 'maxZeroFuel' | 'burn', label: string, cat: Category, group: string, placeholder?: string) => (
    <NumField id={`${ac.id}.${k}`} group={group} label={label} cat={cat} entry={ac[k]} placeholder={placeholder} onChange={(e: Entry) => edit(() => ({ [k]: e }))} style={half} />
  );
  const complete = r.missing.length === 0;
  const problems = r.stationProblems.length + r.conditions.reduce((n, k) => n + k.problems.length, 0);
  const [bg, ink] = !complete ? [c.warnContainer, c.onWarnContainer] : problems ? [c.errorContainer, c.onErrorContainer] : [c.goodContainer, c.onGoodContainer];

  const results = (
    <Card style={{ gap: 12 }}>
      <View style={{ backgroundColor: bg, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12 }} accessibilityLiveRegion="polite">
        <T size={16} bold color={ink}>{!complete ? 'Not complete' : problems ? 'Outside limits' : 'Within limits'}</T>
        {!complete && <T color={ink}>Enter: {r.missing.join(', ')}.</T>}
        {r.stationProblems.map((p) => <T key={p} color={ink}>{p}.</T>)}
      </View>
      {complete && (
        <>
          {r.conditions.map((k, i) => (
            <View key={k.label} style={{ flexDirection: 'row', gap: 10, borderTopWidth: 1, borderColor: c.outlineVariant, paddingTop: 10 }}>
              <View style={{ paddingTop: 3 }}><Marker index={i} color={k.problems.length ? c.error : c.tertiary} /></View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 10 }}>
                  <T bold>{k.label}</T>
                  <T bold color={c.tertiary}>{withUnit(k.weight, 'weight', units)}, CG {withUnit(k.cg, 'arm', units)}</T>
                </View>
                <T size={12} dim>Moment {withUnit(k.moment, 'moment', units)}{k.max !== null ? `. Maximum ${withUnit(k.max, 'weight', units)}` : ''}</T>
                {k.problems.map((p) => <T key={p} bold color={c.error}>{p}</T>)}
              </View>
            </View>
          ))}
          <Envelope r={r} emptyWeight={entryToBase(ac.emptyWeight, 'weight', units) ?? 0} />
        </>
      )}
    </Card>
  );
  const loads = (
    <Card style={{ gap: 12 }}>
      <Heading>Loads</Heading>
      <Segmented label="Load entry" value={ac.entry} onChange={(entry) => edit(() => ({ entry }))} options={[{ id: 'arm', label: 'Use station arms' }, { id: 'moment', label: 'Enter moments' }]} />
      {ac.stations.map((s) => (
        <View key={s.id} style={row}>
          <NumField id={`${ac.id}.load.${s.id}`} group={`${ac.id}.loads`} label={s.name} cat={s.fuel ? 'volume' : 'weight'} entry={ac.loads[s.id]} style={half}
            onChange={(e) => edit((a) => ({ loads: { ...a.loads, [s.id]: e } }))} />
          {ac.entry === 'moment' && <NumField id={`${ac.id}.mom.${s.id}`} group={`${ac.id}.loads`} label={`${s.name} moment`} cat="moment" entry={ac.moments[s.id]} style={half}
            onChange={(e) => edit((a) => ({ moments: { ...a.moments, [s.id]: e } }))} />}
        </View>
      ))}
      <View style={row}>{field('burn', 'Planned fuel burn', 'volume', `${ac.id}.loads`)}</View>
    </Card>
  );
  const g = `${ac.id}.profile`;
  const profile = (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Heading>Aircraft profile</Heading>
        <Button kind="tonal" title={editing ? 'Close' : 'Edit'} onPress={() => setEditing(!editing)} />
      </View>
      {!editing ? <T dim>Copy the empty weight, arms, and limits from the weight and balance record of your own aircraft.</T> : (
        <>
          <TextField label="Aircraft name" maxLength={40} value={ac.name} onChangeText={(name) => edit(() => ({ name }))} />
          <View style={row}>{field('emptyWeight', 'Empty weight', 'weight', g)}{field('emptyArm', 'Empty CG', 'arm', g)}</View>
          <View style={row}>{field('maxTakeoff', 'Maximum takeoff', 'weight', g)}{field('maxLanding', 'Maximum landing', 'weight', g, 'Same')}</View>
          <View style={row}>{field('maxZeroFuel', 'Maximum zero fuel', 'weight', g, 'None')}{field('density', 'Fuel weight', 'fuelDensity', g)}</View>
          <T bold>Loading stations</T>
          {ac.stations.map((s) => (
            <View key={s.id} style={{ gap: 8, borderTopWidth: 1, borderColor: c.outlineVariant, paddingTop: 12 }}>
              <TextField label="Station name" maxLength={40} value={s.name} onChangeText={(name) => station(s.id, { name })} />
              <View style={row}>
                <NumField id={`${ac.id}.arm.${s.id}`} group={g} label="Arm" cat="arm" entry={s.arm} onChange={(arm) => station(s.id, { arm })} style={half} />
                <NumField id={`${ac.id}.max.${s.id}`} group={g} label="Maximum" cat={s.fuel ? 'volume' : 'weight'} entry={s.max} placeholder="None" onChange={(max) => station(s.id, { max })} style={half} />
              </View>
              <Button title={`Remove ${s.name || 'station'}`} kind="danger" onPress={() => edit((a) => {
                const { [s.id]: _l, ...loadsLeft } = a.loads;
                const { [s.id]: _m, ...momentsLeft } = a.moments;
                return { stations: a.stations.filter((x) => x.id !== s.id), loads: loadsLeft, moments: momentsLeft };
              })} />
            </View>
          ))}
          <View style={row}>
            <Button title="Add load station" style={half} onPress={() => edit((a) => ({ stations: [...a.stations, { id: newId(), name: 'New station', fuel: false }] }))} />
            <Button title="Add fuel tank" style={half} onPress={() => edit((a) => ({ stations: [...a.stations, { id: newId(), name: 'Fuel tank', fuel: true }] }))} />
          </View>
          <T bold>CG limits</T>
          <T size={12} dim>Add one row for each corner of the CG envelope. Limits between rows are a straight line. The lowest row also applies to lighter weights.</T>
          {ac.limits.map((l) => (
            <View key={l.id} style={{ gap: 8, borderTopWidth: 1, borderColor: c.outlineVariant, paddingTop: 10 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <NumField id={`${ac.id}.lw.${l.id}`} group={g} label="Weight" cat="weight" entry={l.weight} onChange={(weight) => limit(l.id, { weight })} style={{ flex: 1 }} />
                <NumField id={`${ac.id}.lf.${l.id}`} group={g} label="Forward" cat="arm" entry={l.fwd} onChange={(fwd) => limit(l.id, { fwd })} style={{ flex: 1 }} />
                <NumField id={`${ac.id}.la.${l.id}`} group={g} label="Aft" cat="arm" entry={l.aft} onChange={(aft) => limit(l.id, { aft })} style={{ flex: 1 }} />
              </View>
              <Button title="Remove row" kind="danger" onPress={() => edit((a) => ({ limits: a.limits.filter((x) => x.id !== l.id) }))} />
            </View>
          ))}
          <Button title="Add limit row" onPress={() => edit((a) => ({ limits: [...a.limits, { id: newId() }] }))} />
          <Button kind="danger" title="Delete aircraft" onPress={() => setConfirm(true)} />
          <Dialog title="Delete this aircraft?" open={confirm} onClose={() => setConfirm(false)}
            actions={<><Button kind="text" title="Cancel" onPress={() => setConfirm(false)} /><Button kind="danger" title="Delete" onPress={() => { setConfirm(false); onDelete(); }} /></>}>
            <T dim>{ac.name || 'This aircraft'} and its saved loads will be removed. You cannot undo this.</T>
          </Dialog>
        </>
      )}
    </Card>
  );
  return wide ? (
    <View style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
      <View style={{ flex: 1, gap: 14 }}>{loads}{profile}</View>
      <View style={{ flex: 1 }}>{results}</View>
    </View>
  ) : <>{loads}{results}{profile}</>;
}
