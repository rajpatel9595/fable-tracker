// The menu bar quick-log: a compact always-alive window the tray icon toggles.
// One click logs a habit without opening the main window. This window also
// hosts the evening reminder (see reminder.ts) and pushes the remaining-count
// badge to the tray, because it exists for the whole app lifetime.

import { useEffect, useState } from 'react';
import { todayKey } from './dates';
import { dayCredit } from './momentum';
import { checkReminder, unloggedCount } from './reminder';
import * as store from './store';
import type { AppData, Habit } from './types';

declare global {
  interface Window {
    fable?: {
      openMain: () => void;
      setBadge: (n: number) => void;
    };
  }
}

export default function TrayApp() {
  const [data, setData] = useState<AppData>(() => store.load());
  const [today, setToday] = useState(todayKey());

  // Stay in step with the main window; localStorage is the shared truth.
  useEffect(() => {
    const onStorage = () => setData(store.load());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Heartbeat: day rollover + reminder check. Any tick at-or-after the
  // configured time fires, so background-throttled timers can't skip it.
  useEffect(() => {
    const tick = () => {
      setToday(todayKey());
      setData((d) => {
        const marked = checkReminder(d, () => window.fable?.openMain());
        if (marked) {
          store.save(marked);
          return marked;
        }
        return d;
      });
    };
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);

  // Tray badge = habits still open today (empty when none).
  useEffect(() => {
    window.fable?.setBadge(unloggedCount(data, today));
  }, [data, today]);

  const habits = data.habits
    .filter((h) => h.status === 'active')
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const doneCount = habits.filter((h) => dayCredit(h, data.logs[h.id]?.[today]) >= 1).length;

  function tap(habit: Habit) {
    const current = data.logs[habit.id]?.[today] ?? 0;
    const target = habit.type === 'check' ? 1 : habit.target ?? 1;
    const next = store.setLog(data, habit.id, today, current >= target ? 0 : target);
    store.save(next);
    setData(next);
  }

  return (
    <div className="tray-root">
      <header className="tray-head">
        <span className="tray-title">Today</span>
        <span className="tray-count">
          {habits.length === 0 ? '' : `${doneCount} of ${habits.length}`}
        </span>
      </header>
      {habits.length === 0 ? (
        <div className="tray-empty">No active habits yet — add one in Fable.</div>
      ) : (
        <div className="tray-list">
          {habits.map((h) => {
            const credit = dayCredit(h, data.logs[h.id]?.[today]);
            return (
              <button
                key={h.id}
                className={`tray-habit ${credit >= 1 ? 'done' : ''}`}
                onClick={() => tap(h)}
              >
                <span className={`tray-mark ${credit >= 1 ? 'done' : credit > 0 ? 'partial' : ''}`} />
                <span className="tray-name">{h.name}</span>
                {h.type !== 'check' && h.target && (
                  <span className="tray-amount">
                    {data.logs[h.id]?.[today] ?? 0}/{h.target}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
      <button className="tray-open" onClick={() => window.fable?.openMain()}>
        Open Fable
      </button>
    </div>
  );
}
