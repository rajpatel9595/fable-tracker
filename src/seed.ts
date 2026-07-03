// Dev-only helpers, exposed on window in dev builds (see main.tsx):
//   __seedDemo()            — ~10 weeks of realistic history for 3 habits
//   __seedDemo({ gap: 14 }) — same, but you "return" after a 14-day absence
//   __resetData()           — wipe everything back to first run

import { addDays, todayKey } from './dates';
import { save } from './store';
import type { AppData, Habit } from './types';

export function seedDemo(opts: { gap?: number } = {}): void {
  const gap = opts.gap ?? 0;
  const today = todayKey();
  const start = addDays(today, -70);

  const habits: Habit[] = [
    { id: 'seed-read', name: 'Read before bed', type: 'duration', target: 20, unit: 'min', status: 'active', createdAt: start, sortOrder: 0 },
    { id: 'seed-push', name: 'Pushups', type: 'quantity', target: 30, unit: 'pushups', status: 'active', createdAt: start, sortOrder: 1 },
    { id: 'seed-med', name: 'Meditate', type: 'check', status: 'active', createdAt: addDays(start, 14), sortOrder: 2 },
  ];

  const logs: AppData['logs'] = { 'seed-read': {}, 'seed-push': {}, 'seed-med': {} };
  // Deterministic pseudo-randomness so repeated seeds look the same.
  const rand = (i: number, salt: number) => ((i * 2654435761 + salt * 40503) % 997) / 997;

  const lastLogDay = gap > 0 ? 70 - gap : 70;
  for (let i = 0; i < lastLogDay; i++) {
    const day = addDays(start, i);
    const dow = new Date(day + 'T12:00:00').getDay();
    // Reading: strong habit, weaker on Fridays/Saturdays.
    if (rand(i, 1) < (dow === 5 || dow === 6 ? 0.45 : 0.85))
      logs['seed-read'][day] = rand(i, 2) < 0.75 ? 20 : 10;
    // Pushups: decent, sometimes partial.
    if (rand(i, 3) < 0.7) logs['seed-push'][day] = rand(i, 4) < 0.6 ? 30 : 15;
    // Meditation: started later, has been slipping the last 10 days.
    if (i >= 14) {
      const slipping = i > lastLogDay - 10;
      if (rand(i, 5) < (slipping ? 0.15 : 0.8)) logs['seed-med'][day] = 1;
    }
  }

  const data: AppData = {
    version: 1,
    habits,
    logs,
    pauses: {},
    meta: {
      lastOpenedDate: gap > 0 ? addDays(today, -gap) : addDays(today, -1),
      lastReflectionDate: addDays(today, -8), // reflection is due
    },
  };
  save(data);
  location.reload();
}

export function resetData(): void {
  localStorage.removeItem('fable-tracker-v1');
  location.reload();
}
