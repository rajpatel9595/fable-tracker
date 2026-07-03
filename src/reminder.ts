// The gentle evening reminder. Design rules, in order of importance:
//   1. Fires at most once a day, and only if something is actually unlogged.
//   2. Silent notification, neutral wording, zero guilt vocabulary.
//   3. Runs from the always-alive tray window in the desktop app, so it works
//      even when the main window is closed. (If the app is fully quit, there
//      is no reminder — deliberately. Fable never phones home or daemonizes.)

import { todayKey } from './dates';
import { dayCredit } from './momentum';
import type { AppData } from './types';

export function unloggedCount(data: AppData, day = todayKey()): number {
  return data.habits.filter(
    (h) => h.status === 'active' && dayCredit(h, data.logs[h.id]?.[day]) < 1,
  ).length;
}

/** "HH:MM" for the local clock right now. */
function nowHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Check whether the reminder should fire right now. If it should, shows the
 * notification and returns the data patch recording that (persist it);
 * otherwise returns null. Any time at-or-after the configured time counts,
 * so throttled background timers can't skip the minute.
 */
export function checkReminder(data: AppData, onOpen?: () => void): AppData | null {
  const reminder = data.meta.reminder;
  if (!reminder?.enabled) return null;
  const today = todayKey();
  if (data.meta.lastReminderDate === today) return null;
  if (nowHHMM() < reminder.time) return null;

  const n = unloggedCount(data, today);
  const marked: AppData = {
    ...data,
    meta: { ...data.meta, lastReminderDate: today },
  };
  if (n === 0) return marked; // day already complete — mark handled, stay quiet

  const note = new Notification('Fable', {
    body: n === 1 ? '1 habit still open today.' : `${n} habits still open today.`,
    silent: true,
  });
  note.onclick = () => onOpen?.();
  return marked;
}
