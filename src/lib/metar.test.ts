import assert from 'node:assert/strict';
import { test } from 'node:test';
import { summarize } from './metar.ts';
import { elapsedMs, remainingMs } from './timer.ts';

test('reads a U.S. METAR', () => {
  const s = summarize('METAR KCVG 261252Z 22012G20KT 1 1/2SM -RA BR OVC008 M01/M03 A2992 RMK AO2 SLP135 T10111028', Date.UTC(2026, 11, 26, 13, 0));
  assert.equal(s.observed, Date.UTC(2026, 11, 26, 12, 52));
  assert.deepEqual([s.wind, s.visibility, s.temp, s.dew, s.altimeter], ['220° at 12, gusts 20 kt', '1 1/2 SM', -1, -3, 29.92]);
});
test('reads an international METAR and handles a month change', () => {
  const s = summarize('EGLL 312350Z 00000KT 9999 FEW020 08/05 Q1013', Date.UTC(2026, 0, 1, 0, 10));
  assert.equal(s.observed, Date.UTC(2025, 11, 31, 23, 50));
  assert.deepEqual([s.wind, s.visibility, s.temp], ['Calm', '10 km or more', 8]);
  assert.ok(Math.abs(s.altimeter! - 29.914) < 0.01);
});
test('missing groups are null', () => {
  const s = summarize('KXYZ AUTO', 0);
  assert.ok(Object.values(s).every((x) => x === null));
});
test('timer keeps time across a pause', () => {
  const t = { mode: 'down' as const, durationMs: 60000, elapsed: 10000, startedAt: 1000 };
  assert.equal(elapsedMs(t, 21000), 30000); assert.equal(remainingMs(t, 21000), 30000);
  assert.equal(elapsedMs({ ...t, startedAt: null }, 99999), 10000);
});
