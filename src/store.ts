// localStorage persistence. Every mutation goes through save(), which writes
// synchronously — the app can be killed at any moment without losing a log.

import { todayKey, type DateKey } from './dates';
import type { AppData, Habit, HabitType, PauseSpan } from './types';

const STORAGE_KEY = 'fable-tracker-v1';

export function emptyData(): AppData {
  return {
    version: 1,
    habits: [],
    logs: {},
    pauses: {},
    meta: { lastOpenedDate: null, lastReflectionDate: null },
  };
}

/** Future schema versions migrate here; v1 passes through. */
function migrate(raw: unknown): AppData {
  const d = raw as AppData;
  if (!d || typeof d !== 'object' || !Array.isArray(d.habits)) return emptyData();
  return {
    ...emptyData(),
    ...d,
    meta: { ...emptyData().meta, ...(d.meta ?? {}) },
    version: 1,
  };
}

export function load(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    return migrate(JSON.parse(raw));
  } catch {
    return emptyData();
  }
}

export function save(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ── Mutations. Each returns a new AppData (React-friendly) ──────────────────

export function addHabit(
  data: AppData,
  fields: { name: string; type: HabitType; target?: number; unit?: string; cadence?: number },
): AppData {
  const habit: Habit = {
    id: crypto.randomUUID(),
    name: fields.name.trim(),
    type: fields.type,
    target: fields.type === 'check' ? undefined : fields.target,
    unit: fields.type === 'check' ? undefined : fields.unit?.trim() || undefined,
    cadence: fields.cadence,
    status: 'active',
    createdAt: todayKey(),
    sortOrder: Math.max(0, ...data.habits.map((h) => h.sortOrder + 1)),
  };
  return { ...data, habits: [...data.habits, habit] };
}

export function updateHabit(data: AppData, id: string, patch: Partial<Habit>): AppData {
  return {
    ...data,
    habits: data.habits.map((h) => (h.id === id ? { ...h, ...patch, id: h.id } : h)),
  };
}

/** Pausing opens a pause span; resuming closes it (exclusive of today). */
export function setPaused(data: AppData, id: string, paused: boolean, today: DateKey): AppData {
  const spans: PauseSpan[] = [...(data.pauses[id] ?? [])];
  const open = spans.findIndex((s) => s.to === undefined);
  if (paused && open === -1) spans.push({ from: today });
  if (!paused && open !== -1) {
    // A pause opened and closed the same day disappears entirely.
    if (spans[open].from === today) spans.splice(open, 1);
    else spans[open] = { ...spans[open], to: today };
  }
  return {
    ...updateHabit(data, id, { status: paused ? 'paused' : 'active' }),
    pauses: { ...data.pauses, [id]: spans },
  };
}

export function setArchived(data: AppData, id: string, archived: boolean, today: DateKey): AppData {
  // Archiving also closes any open pause; the habit simply stops existing
  // day-to-day (excluded from views and from decay) until restored.
  const closed = setPaused(data, id, false, today);
  return updateHabit(closed, id, { status: archived ? 'archived' : 'active' });
}

export function deleteHabit(data: AppData, id: string): AppData {
  const logs = { ...data.logs };
  const pauses = { ...data.pauses };
  delete logs[id];
  delete pauses[id];
  return { ...data, habits: data.habits.filter((h) => h.id !== id), logs, pauses };
}

export function setLog(data: AppData, habitId: string, day: DateKey, value: number): AppData {
  const habitLogs = { ...(data.logs[habitId] ?? {}) };
  if (value <= 0) delete habitLogs[day];
  else habitLogs[day] = value;
  return { ...data, logs: { ...data.logs, [habitId]: habitLogs } };
}

export function reorderHabit(data: AppData, id: string, dir: -1 | 1): AppData {
  const sorted = [...data.habits].sort((a, b) => a.sortOrder - b.sortOrder);
  const i = sorted.findIndex((h) => h.id === id);
  const j = i + dir;
  if (i === -1 || j < 0 || j >= sorted.length) return data;
  [sorted[i], sorted[j]] = [sorted[j], sorted[i]];
  return {
    ...data,
    habits: sorted.map((h, idx) => ({ ...h, sortOrder: idx })),
  };
}

// ── Import / Export ─────────────────────────────────────────────────────────

/** Parse a previously exported JSON file. Returns null if it isn't one. */
export function parseImport(text: string): AppData | null {
  try {
    const raw = JSON.parse(text);
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.habits)) return null;
    if (!raw.habits.every((h: Habit) => h && typeof h.id === 'string' && typeof h.name === 'string'))
      return null;
    const data = migrate(raw);
    return data.habits.length > 0 || Object.keys(data.logs).length > 0 ? data : null;
  } catch {
    return null;
  }
}


export function exportJSON(data: AppData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `habits-export-${todayKey()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
