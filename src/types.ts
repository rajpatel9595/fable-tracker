import type { DateKey } from './dates';

export type HabitType = 'check' | 'quantity' | 'duration';
export type HabitStatus = 'active' | 'paused' | 'archived';

export interface Habit {
  id: string;
  name: string;
  type: HabitType;
  /** Daily goal for quantity/duration habits (e.g. 30 pushups, 20 min). Undefined for 'check'. */
  target?: number;
  /** Display unit, e.g. "pushups", "min". */
  unit?: string;
  /**
   * Times per week this habit expects (1–7). Absent = 7 (every day).
   * With cadence < 7, a missed day only decays momentum when the trailing
   * 7 days have fewer completions than the cadence — see momentum.ts.
   */
  cadence?: number;
  status: HabitStatus;
  createdAt: DateKey;
  sortOrder: number;
}

/** One pause window. `to` is the day the habit resumed (exclusive); open-ended while paused. */
export interface PauseSpan {
  from: DateKey;
  to?: DateKey;
}

/** logs[habitId][date] = raw logged value (1 for check habits). */
export type Logs = Record<string, Record<DateKey, number>>;

export interface AppData {
  version: 1;
  habits: Habit[];
  logs: Logs;
  pauses: Record<string, PauseSpan[]>;
  meta: {
    lastOpenedDate: DateKey | null;
    lastReflectionDate: DateKey | null;
    /** Optional quiet evening nudge; fires only when something is unlogged. */
    reminder?: { enabled: boolean; time: string }; // time = "HH:MM"
    /** Day the reminder last fired, so it never fires twice. */
    lastReminderDate?: DateKey | null;
  };
}
