export type TimerState = { mode: 'up' | 'down'; durationMs: number; elapsed: number; startedAt: number | null };
/** Based on clock times, so it stays correct while the app is closed. */
export const elapsedMs = (t: TimerState, now: number) => t.elapsed + (t.startedAt === null ? 0 : Math.max(0, now - t.startedAt));
export const remainingMs = (t: TimerState, now: number) => t.durationMs - elapsedMs(t, now);
export const isFinished = (t: TimerState, now: number) => t.mode === 'down' && t.durationMs > 0 && remainingMs(t, now) <= 0;
