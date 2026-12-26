import { useEffect } from 'react';
import { Vibration, View } from 'react-native';
import { parseInput } from '../lib/expr';
import { elapsedMs, isFinished, remainingMs } from '../lib/timer';
import { formatTime } from '../lib/units';
import { useNow, useStore } from '../store';
import { useTheme } from '../theme';
import { Button, Card, Chip, Heading, NumField, Segmented, T } from './ui';

const PRESETS = [5, 10, 15, 30, 60];
export function TimerCard() {
  const c = useTheme();
  const { state, update } = useStore();
  const now = useNow(250);
  const t = state.timer;
  const set = (p: Partial<typeof t>) => update((s) => ({ timer: { ...s.timer, ...p } }));
  const running = t.startedAt !== null;
  const done = isFinished(t, now);
  const ms = t.mode === 'up' ? elapsedMs(t, now) : remainingMs(t, now);
  const secs = t.mode === 'up' ? Math.floor(ms / 1000) : Math.ceil(ms / 1000);
  const idle = !running && t.elapsed === 0;
  return (
    <Card style={{ gap: 12 }}>
      <Heading>Timer</Heading>
      <Segmented label="Timer type" value={t.mode} options={[{ id: 'down', label: 'Count down' }, { id: 'up', label: 'Count up' }]} onChange={(mode) => set({ mode, elapsed: 0, startedAt: null })} />
      <T size={57} color={done ? c.error : c.onSurface} style={{ textAlign: 'center', fontVariant: ['tabular-nums'] }} accessibilityRole="timer">{formatTime(secs / 3600)}</T>
      {done && <T bold color={c.error} style={{ textAlign: 'center' }}>The countdown has ended. The timer now shows the time since it reached zero.</T>}
      {t.mode === 'down' && idle && (
        <>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {PRESETS.map((m) => <Chip key={m} title={`${m} min`} style={{ flex: 1 }} onPress={() => set({ durationMs: m * 60000 })} />)}
          </View>
          <NumField id="timer.duration" group="timer" label="Set a time" cat="time" entry={{ t: formatTime(t.durationMs / 3600000), u: 'hr' }} onChange={(e) => { const h = parseInput('time', e.t); if (h !== null && h < 100) set({ durationMs: Math.round(h * 3600) * 1000 }); }} />
        </>
      )}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {!idle && <Button title="Reset" style={{ flex: 1 }} onPress={() => set({ elapsed: 0, startedAt: null })} />}
        {(t.mode === 'up' || t.durationMs > 0) && (
          <Button kind="main" title={running ? 'Pause' : idle ? 'Start' : 'Resume'} style={{ flex: 1 }}
            onPress={() => update((s) => ({ timer: s.timer.startedAt !== null ? { ...s.timer, elapsed: elapsedMs(s.timer, Date.now()), startedAt: null } : { ...s.timer, startedAt: Date.now() } }))} />
        )}
      </View>
      {t.mode === 'down' && <T size={12} dim>The phone vibrates at zero only while this app is open on the screen.</T>}
    </Card>
  );
}
/** Vibrates once when a countdown reaches zero, on any screen. */
export function TimerAlarm() {
  const { state } = useStore();
  const t = state.timer;
  useEffect(() => {
    const left = t.startedAt === null || t.mode !== 'down' ? -1 : remainingMs(t, Date.now());
    if (left <= 0) return;
    const id = setTimeout(() => Vibration.vibrate([0, 600, 300, 600, 300, 600]), Math.min(left, 2 ** 31 - 1));
    return () => clearTimeout(id);
  }, [t]);
  return null;
}
