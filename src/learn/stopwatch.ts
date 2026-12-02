/** A count-up clock that can be paused (during praise and between questions). */
export type Stopwatch = { start(): void; pause(): void; elapsed(): number; running(): boolean };

export function createStopwatch(now: () => number): Stopwatch {
  let total = 0;
  let since: number | null = null;
  return {
    start() {
      if (since === null) since = now();
    },
    pause() {
      if (since !== null) total += now() - since;
      since = null;
    },
    elapsed: () => total + (since === null ? 0 : now() - since),
    running: () => since !== null,
  };
}

/** "m:ss", e.g. 61 000 ms → "1:01". */
export function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
