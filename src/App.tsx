import { useEffect, useMemo, useState } from 'react';
import EmptyState from './components/EmptyState';
import HabitDetail from './components/HabitDetail';
import InsightsView from './components/InsightsView';
import ManageHabits from './components/ManageHabits';
import Modal, { type ModalState } from './components/Modal';
import ReflectionCard from './components/ReflectionCard';
import TodayView, { BACKFILL_LIMIT } from './components/TodayView';
import WelcomeBack from './components/WelcomeBack';
import { addDays, daysBetween, todayKey, type DateKey } from './dates';
import { weeklyObservations } from './insights';
import { momentumOn } from './momentum';
import * as store from './store';
import type { AppData, Habit } from './types';

type View = { name: 'today' } | { name: 'insights' } | { name: 'manage' } | { name: 'detail'; id: string };

const GAP_BANNER_DAYS = 7; // absence long enough to warrant a welcome back
const REFLECTION_EVERY = 7;

export default function App() {
  // Boot: load persisted data, measure the absence gap, stamp today's visit.
  const [boot] = useState(() => {
    const data = store.load();
    const prev = data.meta.lastOpenedDate;
    const gapDays = prev ? daysBetween(prev, todayKey()) : 0;
    const hasLogs = Object.values(data.logs).some((l) => Object.keys(l).length > 0);
    return {
      data: { ...data, meta: { ...data.meta, lastOpenedDate: todayKey() } },
      gapDays,
      hasLogs,
    };
  });

  const [data, setData] = useState<AppData>(boot.data);
  const [view, setView] = useState<View>({ name: 'today' });
  const [today, setToday] = useState(todayKey());
  const [viewDate, setViewDate] = useState<DateKey>(todayKey());
  const [selected, setSelected] = useState(-1);
  const [addFormOpen, setAddFormOpen] = useState(false);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [welcomeVisible, setWelcomeVisible] = useState(
    boot.gapDays >= GAP_BANNER_DAYS && boot.hasLogs,
  );

  // Every mutation persists immediately.
  useEffect(() => {
    store.save(data);
  }, [data]);

  // Each view starts at the top, like turning a page. Block body matters:
  // in Electron's sandboxed renderer scrollTo returns a Promise, and React
  // would treat a returned Promise as the effect's cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  // Changes made in the other window (tray quick-log ↔ main) arrive as
  // storage events; reload state so both views stay in step.
  useEffect(() => {
    const onStorage = () => setData(store.load());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Roll the day over if the app is left open past midnight.
  useEffect(() => {
    const tick = () =>
      setToday((t) => {
        const now = todayKey();
        if (t !== now) setViewDate((v) => (v === t ? now : v));
        return now;
      });
    const id = setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  const activeHabits = useMemo(
    () =>
      data.habits
        .filter((h) => h.status === 'active')
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [data.habits],
  );

  // Weekly reflection is due after 7+ days of history and 7+ days since the
  // last one — and only if the data yields real observations.
  const reflection = useMemo(() => {
    if (data.habits.length === 0) return null;
    const oldest = data.habits.reduce((a, b) => (a.createdAt < b.createdAt ? a : b));
    if (daysBetween(oldest.createdAt, today) < REFLECTION_EVERY) return null;
    const last = data.meta.lastReflectionDate;
    if (last && daysBetween(last, today) < REFLECTION_EVERY) return null;
    const obs = weeklyObservations(data, today);
    return obs.length > 0 ? obs : null;
  }, [data, today]);

  // ── Actions ────────────────────────────────────────────────────────────

  function logTap(habit: Habit) {
    const current = data.logs[habit.id]?.[viewDate] ?? 0;
    if (habit.type === 'check') {
      setData((d) => store.setLog(d, habit.id, viewDate, current > 0 ? 0 : 1));
    } else {
      // One tap = the whole daily goal; tapping again undoes it.
      const target = habit.target ?? 1;
      setData((d) => store.setLog(d, habit.id, viewDate, current >= target ? 0 : target));
    }
  }

  function logAdjust(habit: Habit, delta: number) {
    const current = data.logs[habit.id]?.[viewDate] ?? 0;
    setData((d) => store.setLog(d, habit.id, viewDate, Math.max(0, current + delta)));
  }

  function changeDay(delta: -1 | 1) {
    setViewDate((v) => {
      const next = addDays(v, delta);
      if (next > today || daysBetween(next, today) > BACKFILL_LIMIT) return v;
      return next;
    });
  }

  function openNewHabit() {
    setView({ name: 'manage' });
    setAddFormOpen(true);
  }

  function importData(text: string) {
    const imported = store.parseImport(text);
    if (!imported) {
      setModal({
        title: 'Import failed',
        body: "That file doesn't look like a Fable export.",
      });
      return;
    }
    // todayKey() rather than the captured `today` state: midnight can pass
    // while the confirm modal is open.
    const apply = () =>
      setData({ ...imported, meta: { ...imported.meta, lastOpenedDate: todayKey() } });
    if (data.habits.length > 0) {
      setModal({
        title: 'Replace current data?',
        body: 'Importing replaces your current habits and history with the file. Export first if you want a backup.',
        confirmLabel: 'Replace',
        danger: true,
        onConfirm: apply,
      });
    } else {
      apply();
    }
  }

  function requestDelete(habit: Habit) {
    setModal({
      title: `Delete “${habit.name}”?`,
      body: 'This removes the habit and its entire history. Export your data first if unsure.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => setData((d) => store.deleteHabit(d, habit.id)),
    });
  }

  // ── Keyboard ───────────────────────────────────────────────────────────

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (modal) return; // the modal owns the keyboard

      if (e.key === 'Escape') {
        setView({ name: 'today' });
        return;
      }
      if (e.key === 'n') {
        e.preventDefault();
        openNewHabit();
        return;
      }
      if (e.key === 'e') {
        store.exportJSON(data);
        return;
      }
      if (view.name !== 'today') return;

      if (/^[1-9]$/.test(e.key)) {
        const h = activeHabits[Number(e.key) - 1];
        if (h) logTap(h);
      } else if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        setSelected((s) => Math.min(s + 1, activeHabits.length - 1));
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        setSelected((s) => Math.max(s - 1, 0));
      } else if (e.key === 'ArrowLeft') {
        changeDay(-1);
      } else if (e.key === 'ArrowRight') {
        changeDay(1);
      } else if (e.key === 'Enter' && selected >= 0 && activeHabits[selected]) {
        logTap(activeHabits[selected]);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ── Render ─────────────────────────────────────────────────────────────

  const standings = useMemo(
    () =>
      welcomeVisible
        ? activeHabits.map((h) => ({
            habit: h,
            momentum: momentumOn(h, data.logs[h.id], data.pauses[h.id], today),
          }))
        : [],
    [welcomeVisible, activeHabits, data.logs, data.pauses, today],
  );

  const banner =
    viewDate !== today ? null : welcomeVisible ? (
      <WelcomeBack
        gapDays={boot.gapDays}
        standings={standings}
        onDismiss={() => setWelcomeVisible(false)}
      />
    ) : reflection ? (
      <ReflectionCard
        observations={reflection}
        onDismiss={() =>
          setData((d) => ({ ...d, meta: { ...d.meta, lastReflectionDate: today } }))
        }
      />
    ) : null;

  let content: React.ReactNode;
  if (view.name === 'detail') {
    const habit = data.habits.find((h) => h.id === view.id);
    if (!habit) {
      content = null;
      setTimeout(() => setView({ name: 'today' }));
    } else {
      content = (
        <HabitDetail
          data={data}
          habit={habit}
          today={today}
          onBack={() => setView({ name: 'today' })}
          onSave={(f) => setData((d) => store.updateHabit(d, habit.id, f))}
          onPauseToggle={() =>
            setData((d) => store.setPaused(d, habit.id, habit.status !== 'paused', today))
          }
          onArchive={() => {
            setData((d) => store.setArchived(d, habit.id, true, today));
            setView({ name: 'today' });
          }}
        />
      );
    }
  } else if (view.name === 'manage') {
    content = (
      <ManageHabits
        data={data}
        addFormOpen={addFormOpen}
        onAddFormOpen={setAddFormOpen}
        onAdd={(f) => setData((d) => store.addHabit(d, f))}
        onSaveEdit={(id, f) => setData((d) => store.updateHabit(d, id, f))}
        onPauseToggle={(h) => setData((d) => store.setPaused(d, h.id, h.status !== 'paused', today))}
        onArchiveToggle={(h) =>
          setData((d) => store.setArchived(d, h.id, h.status !== 'archived', today))
        }
        onDelete={requestDelete}
        onReorder={(h, dir) => setData((d) => store.reorderHabit(d, h.id, dir))}
        onExport={() => store.exportJSON(data)}
        onImport={importData}
        onReminderChange={(reminder) =>
          setData((d) => ({ ...d, meta: { ...d.meta, reminder } }))
        }
      />
    );
  } else if (view.name === 'insights') {
    content = <InsightsView data={data} today={today} />;
  } else if (activeHabits.length === 0 && data.habits.length === 0) {
    content = <EmptyState onAdd={openNewHabit} />;
  } else if (activeHabits.length === 0) {
    content = (
      <div className="empty">
        <h2>Nothing active today</h2>
        <p>All your habits are paused or archived. They're safe — resume any time.</p>
        <button className="btn quiet" onClick={() => setView({ name: 'manage' })}>
          Manage habits
        </button>
      </div>
    );
  } else {
    content = (
      <TodayView
        data={data}
        viewDate={viewDate}
        today={today}
        habits={activeHabits}
        selectedIndex={selected}
        onChangeDay={changeDay}
        onBackToToday={() => setViewDate(today)}
        onTap={logTap}
        onAdjust={logAdjust}
        onOpen={(h) => setView({ name: 'detail', id: h.id })}
        banner={banner}
      />
    );
  }

  return (
    <>
      {content}
      {modal && <Modal modal={modal} onClose={() => setModal(null)} />}
      <nav className="footer-nav" aria-label="Main">
        <div className="inner">
          {(
            [
              ['today', 'Today'],
              ['insights', 'Insights'],
              ['manage', 'Habits'],
            ] as const
          ).map(([name, label]) => (
            <button
              key={name}
              className={view.name === name ? 'on' : ''}
              onClick={() => setView({ name } as View)}
            >
              {label}
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}
