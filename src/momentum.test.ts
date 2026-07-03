import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { DECAY, dayCredit, momentumOn, momentumSeries, trend } from './momentum';
import type { Habit, PauseSpan } from './types';

const START = '2026-01-01';

function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    name: 'Test',
    type: 'check',
    status: 'active',
    createdAt: START,
    sortOrder: 0,
    ...overrides,
  };
}

function logRange(from: string, days: number, value = 1): Record<string, number> {
  const logs: Record<string, number> = {};
  for (let i = 0; i < days; i++) logs[addDays(from, i)] = value;
  return logs;
}

describe('dayCredit', () => {
  it('is binary for check habits', () => {
    expect(dayCredit(habit(), 1)).toBe(1);
    expect(dayCredit(habit(), undefined)).toBe(0);
  });

  it('gives proportional credit for partial quantity, capped at 1', () => {
    const h = habit({ type: 'quantity', target: 30 });
    expect(dayCredit(h, 15)).toBeCloseTo(0.5);
    expect(dayCredit(h, 60)).toBe(1);
  });
});

describe('momentum', () => {
  it('builds toward 1 with consistent completion and never exceeds it', () => {
    const logs = logRange(START, 60);
    const series = momentumSeries(habit(), logs, undefined, addDays(START, 59));
    expect(series[6]).toBeGreaterThan(0.5); // a week in, clearly alive
    expect(series[59]).toBeGreaterThan(0.9);
    expect(series[59]).toBeLessThan(1);
    // monotonically increasing under full credit
    for (let i = 1; i < series.length; i++) expect(series[i]).toBeGreaterThan(series[i - 1]);
  });

  it('a single miss dents but does not reset', () => {
    const logs = logRange(START, 14);
    delete logs[addDays(START, 7)];
    const withMiss = momentumOn(habit(), logs, undefined, addDays(START, 13));
    const without = momentumOn(habit(), logRange(START, 14), undefined, addDays(START, 13));
    expect(withMiss).toBeGreaterThan(without * 0.9); // barely visible
    expect(withMiss).toBeGreaterThan(0.5); // nowhere near zero
  });

  it('a 2-week gap roughly halves momentum (DECAY^14)', () => {
    const logs = logRange(START, 14);
    const beforeGap = momentumOn(habit(), logs, undefined, addDays(START, 13));
    const afterGap = momentumOn(habit(), logs, undefined, addDays(START, 27));
    expect(afterGap / beforeGap).toBeCloseTo(DECAY ** 14, 5);
    expect(afterGap).toBeGreaterThan(0.3); // dented but standing
  });

  it('paused days neither build nor decay', () => {
    const logs = logRange(START, 14);
    const pauses: PauseSpan[] = [{ from: addDays(START, 14), to: addDays(START, 28) }];
    const atPauseStart = momentumOn(habit(), logs, pauses, addDays(START, 13));
    const atPauseEnd = momentumOn(habit(), logs, pauses, addDays(START, 27));
    expect(atPauseEnd).toBeCloseTo(atPauseStart, 10);
  });

  it('partial completions build momentum more slowly than full ones', () => {
    const h = habit({ type: 'quantity', target: 30 });
    const full = momentumOn(h, logRange(START, 14, 30), undefined, addDays(START, 13));
    const half = momentumOn(h, logRange(START, 14, 15), undefined, addDays(START, 13));
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(full);
  });

  it('recovery: a few good days after a gap bend the curve back up', () => {
    const logs = { ...logRange(START, 14), ...logRange(addDays(START, 28), 5) };
    const gapLow = momentumOn(habit(), logs, undefined, addDays(START, 27));
    const recovered = momentumOn(habit(), logs, undefined, addDays(START, 32));
    expect(recovered).toBeGreaterThan(gapLow * 1.3);
  });
});

describe('trend', () => {
  it('reports building while completing, drifting during a gap', () => {
    const logs = logRange(START, 10);
    expect(trend(habit(), logs, undefined, addDays(START, 9))).toBe('building');
    expect(trend(habit(), logs, undefined, addDays(START, 20))).toBe('drifting');
  });

  it('reports steady with no activity at all', () => {
    expect(trend(habit(), {}, undefined, addDays(START, 20))).toBe('steady');
  });
});
