import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { todayKey } from './dates';
import { checkReminder, unloggedCount } from './reminder';
import { emptyData } from './store';
import type { AppData, Habit } from './types';

function withHabit(data: AppData, id: string, logToday = false): AppData {
  const habit: Habit = {
    id,
    name: id,
    type: 'check',
    status: 'active',
    createdAt: todayKey(),
    sortOrder: 0,
  };
  return {
    ...data,
    habits: [...data.habits, habit],
    logs: logToday ? { ...data.logs, [id]: { [todayKey()]: 1 } } : data.logs,
  };
}

describe('reminder', () => {
  const fired: string[] = [];

  beforeEach(() => {
    fired.length = 0;
    vi.stubGlobal(
      'Notification',
      class {
        onclick: null = null;
        constructor(_title: string, opts: { body: string }) {
          fired.push(opts.body);
        }
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  function enabled(data: AppData, time: string): AppData {
    return { ...data, meta: { ...data.meta, reminder: { enabled: true, time } } };
  }

  it('counts only active, incomplete habits as unlogged', () => {
    let data = withHabit(emptyData(), 'a');
    data = withHabit(data, 'b', true);
    expect(unloggedCount(data)).toBe(1);
  });

  it('fires once after the configured time, then never again that day', () => {
    let data = enabled(withHabit(emptyData(), 'a'), '00:00'); // always past
    const marked = checkReminder(data);
    expect(marked).not.toBeNull();
    expect(fired).toEqual(['1 habit still open today.']);
    expect(checkReminder(marked!)).toBeNull(); // deduped by lastReminderDate
  });

  it('stays silent before the configured time', () => {
    const data = enabled(withHabit(emptyData(), 'a'), '23:59');
    expect(checkReminder(data)).toBeNull();
    expect(fired).toEqual([]);
  });

  it('stays silent when everything is already logged, but still marks the day', () => {
    const data = enabled(withHabit(emptyData(), 'a', true), '00:00');
    const marked = checkReminder(data);
    expect(marked?.meta.lastReminderDate).toBe(todayKey());
    expect(fired).toEqual([]);
  });

  it('does nothing when disabled', () => {
    const data = withHabit(emptyData(), 'a');
    expect(checkReminder(data)).toBeNull();
  });
});
