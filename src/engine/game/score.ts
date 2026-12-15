import type { Outcome } from "./round";

export const TIME_BUDGET = 5 * 60;
export const ACTION_VALUE = 10;

export function scoreRound(outcome: Outcome, elapsedMs: number, points: number) {
  const seconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const timeBonus = outcome === "stable" ? Math.max(0, TIME_BUDGET - seconds) : 0;
  const actionBonus = outcome === "stable" ? points * ACTION_VALUE : 0;
  return { seconds, timeBonus, actionBonus, total: timeBonus + actionBonus };
}

export type Score = ReturnType<typeof scoreRound>;

export function formatTime(seconds: number) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return pad(Math.floor(seconds / 60)) + ":" + pad(seconds % 60);
}

// Count only active play, independent of frame rate and background timer throttling.
export class RoundClock {
  private since: number | null = null;
  private accumulated = 0;

  reset(elapsed = 0) {
    this.accumulated = elapsed;
    this.since = null;
  }

  start() {
    this.since ??= performance.now();
  }

  pause() {
    this.reset(this.elapsed);
  }

  get elapsed() {
    return this.accumulated + (this.since === null ? 0 : performance.now() - this.since);
  }
}
