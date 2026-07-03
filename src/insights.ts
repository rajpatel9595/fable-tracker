// Weekly reflection: 2–3 honest observations computed from the user's own
// logs. Every sentence here must be specific and data-backed — no generic
// encouragement, ever. If the data is too thin for an observation, we skip it
// rather than pad with fluff.

import { addDays, eachDay, type DateKey } from './dates';
import { dayCredit, isPausedOn, momentumOn } from './momentum';
import type { AppData, Habit } from './types';

export interface Observation {
  text: string;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function activeHabits(data: AppData): Habit[] {
  return data.habits.filter((h) => h.status === 'active');
}

/** Days in the window a habit was actually expected: created and not paused. */
function expectedDays(data: AppData, habit: Habit, days: DateKey[]): DateKey[] {
  return days.filter((d) => d >= habit.createdAt && !isPausedOn(data.pauses[habit.id], d));
}

/** Habits that expect every day — cadence habits would skew day-of-week and run stats. */
function dailyHabits(data: AppData): Habit[] {
  return activeHabits(data).filter((h) => (h.cadence ?? 7) === 7);
}

/** Best and weakest day of the week by average completion over the last 28 days. */
function dayOfWeekObservation(data: AppData, today: DateKey): Observation | null {
  const days = eachDay(addDays(today, -27), today);
  const habits = dailyHabits(data);
  const byDow: { sum: number; n: number }[] = WEEKDAYS.map(() => ({ sum: 0, n: 0 }));

  for (const habit of habits) {
    for (const day of expectedDays(data, habit, days)) {
      const dow = new Date(day + 'T12:00:00').getDay();
      byDow[dow].sum += dayCredit(habit, data.logs[habit.id]?.[day]);
      byDow[dow].n += 1;
    }
  }

  // Need at least 2 sampled weeks per weekday to say anything honest.
  const rates = byDow.map((b, i) => ({ name: WEEKDAYS[i], rate: b.n >= 2 ? b.sum / b.n : null, n: b.n }));
  const usable = rates.filter((r) => r.rate !== null) as { name: string; rate: number }[];
  if (usable.length < 4) return null;

  const best = usable.reduce((a, b) => (b.rate > a.rate ? b : a));
  const worst = usable.reduce((a, b) => (b.rate < a.rate ? b : a));
  if (best.rate - worst.rate < 0.15) return null; // no meaningful spread — say nothing

  return {
    text: `${best.name}s are your strongest day (${Math.round(best.rate * 100)}% completion over the last four weeks); ${worst.name}s are where things slip (${Math.round(worst.rate * 100)}%).`,
  };
}

/** The habit whose momentum dropped the most this week. */
function slippingObservation(data: AppData, today: DateKey): Observation | null {
  let worst: { habit: Habit; drop: number; now: number } | null = null;
  for (const habit of activeHabits(data)) {
    const logs = data.logs[habit.id];
    const pauses = data.pauses[habit.id];
    const now = momentumOn(habit, logs, pauses, today);
    const then = momentumOn(habit, logs, pauses, addDays(today, -7));
    const drop = then - now;
    if (drop > 0.04 && (!worst || drop > worst.drop)) worst = { habit, drop, now };
  }
  if (!worst) return null;
  return {
    text: `“${worst.habit.name}” is drifting — momentum fell ${Math.round(worst.drop * 100)} points this week. One or two completions would turn it around.`,
  };
}

/** Longest sustained run (consecutive expected days with any credit) among daily habits. */
function strongestRunObservation(data: AppData, today: DateKey): Observation | null {
  let best: { habit: Habit; run: number } | null = null;
  for (const habit of dailyHabits(data)) {
    const days = expectedDays(data, habit, eachDay(habit.createdAt, today));
    let run = 0;
    let longest = 0;
    for (const day of days) {
      run = dayCredit(habit, data.logs[habit.id]?.[day]) > 0 ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
    if (longest >= 4 && (!best || longest > best.run)) best = { habit, run: longest };
  }
  if (!best) return null;
  return {
    text: `Your strongest sustained run: ${best.run} straight days of “${best.habit.name}.”`,
  };
}

/** Total completions this week vs last, if the comparison is meaningful. */
function weekOverWeekObservation(data: AppData, today: DateKey): Observation | null {
  const habits = activeHabits(data);
  const sumWeek = (start: DateKey) => {
    let sum = 0;
    for (const habit of habits)
      for (const day of expectedDays(data, habit, eachDay(start, addDays(start, 6))))
        sum += dayCredit(habit, data.logs[habit.id]?.[day]);
    return sum;
  };
  const thisWeek = sumWeek(addDays(today, -6));
  const lastWeek = sumWeek(addDays(today, -13));
  if (lastWeek < 3) return null;
  const change = (thisWeek - lastWeek) / lastWeek;
  if (Math.abs(change) < 0.15) return null;
  const pct = Math.round(Math.abs(change) * 100);
  return {
    text:
      change > 0
        ? `You logged ${pct}% more completed work this week than last.`
        : `Completions were down ${pct}% from last week — worth a glance at what changed.`,
  };
}

/** Up to 3 observations, most specific first. Empty array = not enough data yet. */
export function weeklyObservations(data: AppData, today: DateKey): Observation[] {
  return [
    dayOfWeekObservation(data, today),
    slippingObservation(data, today),
    strongestRunObservation(data, today),
    weekOverWeekObservation(data, today),
  ]
    .filter((o): o is Observation => o !== null)
    .slice(0, 3);
}
