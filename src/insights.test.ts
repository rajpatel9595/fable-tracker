import { describe, expect, it } from 'vitest';
import { addDays, fromKey } from './dates';
import { weeklyObservations } from './insights';
import { emptyData } from './store';
import type { AppData, Habit } from './types';

const START = '2026-01-05'; // a Monday

function withHabit(data: AppData, h: Partial<Habit> & { id: string; name: string }): AppData {
  const habit: Habit = {
    type: 'check',
    status: 'active',
    createdAt: START,
    sortOrder: 0,
    ...h,
  };
  return { ...data, habits: [...data.habits, habit] };
}

function log(data: AppData, habitId: string, day: string, value = 1): AppData {
  return {
    ...data,
    logs: { ...data.logs, [habitId]: { ...(data.logs[habitId] ?? {}), [day]: value } },
  };
}

describe('weeklyObservations', () => {
  it('returns nothing on day one with no data', () => {
    let data = emptyData();
    data = withHabit(data, { id: 'a', name: 'Read' });
    expect(weeklyObservations(data, START)).toEqual([]);
  });

  it('finds the weekday pattern when one day is consistently skipped', () => {
    let data = emptyData();
    data = withHabit(data, { id: 'a', name: 'Read' });
    const today = addDays(START, 27);
    // Complete every day for 4 weeks except Saturdays.
    for (let i = 0; i < 28; i++) {
      const day = addDays(START, i);
      if (fromKey(day).getDay() !== 6) data = log(data, 'a', day);
    }
    const texts = weeklyObservations(data, today).map((o) => o.text);
    expect(texts.some((t) => t.includes('Saturdays'))).toBe(true);
  });

  it('flags the habit that is slipping', () => {
    let data = emptyData();
    data = withHabit(data, { id: 'a', name: 'Meditate' });
    // Two solid weeks, then a week of silence.
    for (let i = 0; i < 14; i++) data = log(data, 'a', addDays(START, i));
    const texts = weeklyObservations(data, addDays(START, 20)).map((o) => o.text);
    expect(texts.some((t) => t.includes('Meditate') && t.includes('drifting'))).toBe(true);
  });

  it('reports the strongest sustained run', () => {
    let data = emptyData();
    data = withHabit(data, { id: 'a', name: 'Stretch' });
    for (let i = 0; i < 9; i++) data = log(data, 'a', addDays(START, i));
    const texts = weeklyObservations(data, addDays(START, 9)).map((o) => o.text);
    expect(texts.some((t) => t.includes('9 straight days'))).toBe(true);
  });

  it('never returns more than 3 observations', () => {
    let data = emptyData();
    data = withHabit(data, { id: 'a', name: 'Read' });
    data = withHabit(data, { id: 'b', name: 'Run' });
    for (let i = 0; i < 28; i++) {
      const day = addDays(START, i);
      if (fromKey(day).getDay() !== 0) data = log(data, 'a', day);
      if (i < 14) data = log(data, 'b', day);
    }
    expect(weeklyObservations(data, addDays(START, 27)).length).toBeLessThanOrEqual(3);
  });
});
