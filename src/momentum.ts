// ─────────────────────────────────────────────────────────────────────────────
// The momentum model.
//
// Momentum is a number between 0 and 1 that answers "how alive is this habit
// right now?" It is never stored — it's recomputed from your raw logs every
// time, so you can tweak the constants below and your entire history will be
// re-scored under the new rules.
//
// The walk: start at 0 on the day the habit was created, then step through
// every calendar day up to today, applying exactly one rule per day:
//
//   credit = min(loggedValue / target, 1)   // partial work counts partially;
//                                           // check habits are 1 or 0
//
//   paused day:    m unchanged              // pausing freezes, never punishes
//   credit > 0:    m += GAIN * credit * (1 - m)
//   credit == 0:   m *= DECAY
//
// Why this shape:
//
//   • The gain is proportional to (1 - m), the remaining headroom. Early
//     completions move you fast (0 → ~0.55 in a week of full credit); near
//     the top each day adds a little less, so momentum asymptotes toward 1
//     instead of maxing out. Consistency is what keeps it high.
//
//   • A miss multiplies by DECAY instead of subtracting or resetting. With
//     DECAY = 0.95 one missed day costs 5% of what you have — visible on the
//     trend line, invisible to your self-worth. A 2-week gap leaves
//     0.95^14 ≈ 49% standing, and because the gain works on headroom,
//     4–5 good days bend the curve right back up.
//
// Tuning:
//
//   GAIN   (default 0.15) — how fast momentum builds.
//          Higher = quicker gratification, but also means less history is
//          "remembered" (recent days dominate). 0.10 is slow-burn, 0.25 is
//          eager. Days of full credit to reach 0.75: ~9 at 0.15, ~13 at 0.10.
//
//   DECAY  (default 0.95) — how forgiving a miss is.
//          Fraction of momentum kept per missed day. 0.97 is very gentle
//          (2-week gap keeps 65%), 0.90 is stern (2-week gap keeps 23%).
//          Set it lower if the trend line feels dishonest after long gaps,
//          higher if dips feel discouraging.
// ─────────────────────────────────────────────────────────────────────────────

import { addDays, daysBetween, eachDay, type DateKey } from './dates';
import type { Habit, PauseSpan } from './types';

export const GAIN = 0.15;
export const DECAY = 0.95;

/** Fraction of the daily goal met on one day, in [0, 1]. */
export function dayCredit(habit: Habit, logged: number | undefined): number {
  if (!logged || logged <= 0) return 0;
  if (habit.type === 'check' || !habit.target) return 1;
  return Math.min(logged / habit.target, 1);
}

export function isPausedOn(pauses: PauseSpan[] | undefined, day: DateKey): boolean {
  if (!pauses) return false;
  return pauses.some((p) => day >= p.from && (p.to === undefined || day < p.to));
}

/**
 * One momentum step: the rules above, in order. `onPace` marks a miss day
 * where the habit's weekly cadence is already met — an earned rest day that
 * neither builds nor decays.
 */
export function stepMomentum(m: number, credit: number, paused: boolean, onPace = false): number {
  if (paused) return m;
  if (credit > 0) return m + GAIN * credit * (1 - m);
  if (onPace) return m;
  return m * DECAY;
}

/**
 * Momentum for each day from habit creation through `today`, inclusive.
 * Returned array is parallel to eachDay(habit.createdAt, today).
 *
 * Cadence: a habit declaring "3× a week" (habit.cadence = 3) shouldn't bleed
 * momentum on its four planned off-days. So on a miss day we count the
 * completions in the trailing 7 days (that day and the 6 before): at or above
 * cadence → earned rest, no decay; below → a real miss, normal decay.
 * For daily habits (cadence 7, the default) a miss day can have at most 6
 * trailing completions, so this rule never fires and behavior is unchanged.
 */
export function momentumSeries(
  habit: Habit,
  logs: Record<DateKey, number> | undefined,
  pauses: PauseSpan[] | undefined,
  today: DateKey,
): number[] {
  const cadence = habit.cadence ?? 7;
  const out: number[] = [];
  // Rolling window: window[i % 7] = 1 if day i had credit, summed cheaply.
  const window: number[] = [0, 0, 0, 0, 0, 0, 0];
  let inWindow = 0;
  let m = 0;
  let i = 0;
  for (const day of eachDay(habit.createdAt, today)) {
    const credit = dayCredit(habit, logs?.[day]);
    inWindow -= window[i % 7];
    window[i % 7] = credit > 0 ? 1 : 0;
    inWindow += window[i % 7];
    const onPace = credit === 0 && inWindow >= cadence;
    m = stepMomentum(m, credit, isPausedOn(pauses, day), onPace);
    out.push(m);
    i++;
  }
  return out;
}

export function momentumOn(
  habit: Habit,
  logs: Record<DateKey, number> | undefined,
  pauses: PauseSpan[] | undefined,
  day: DateKey,
): number {
  if (daysBetween(habit.createdAt, day) < 0) return 0;
  const series = momentumSeries(habit, logs, pauses, day);
  return series[series.length - 1] ?? 0;
}

export type Trend = 'building' | 'steady' | 'drifting';

/**
 * Direction of travel: today's momentum vs a week ago. The dead band (±0.02)
 * keeps tiny wobbles from flapping between arrows.
 */
export function trend(
  habit: Habit,
  logs: Record<DateKey, number> | undefined,
  pauses: PauseSpan[] | undefined,
  today: DateKey,
): Trend {
  const now = momentumOn(habit, logs, pauses, today);
  const then = momentumOn(habit, logs, pauses, addDays(today, -7));
  const delta = now - then;
  if (delta > 0.02) return 'building';
  if (delta < -0.02) return 'drifting';
  return 'steady';
}
