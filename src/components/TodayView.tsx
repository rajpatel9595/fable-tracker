import { useMemo } from 'react';
import { addDays, daysBetween, eachDay, friendlyDate, type DateKey } from '../dates';
import { dayCredit, momentumSeries, trend } from '../momentum';
import type { AppData, Habit } from '../types';
import HabitRow from './HabitRow';

interface Props {
  data: AppData;
  viewDate: DateKey; // the day being logged — today, or a recent day being backfilled
  today: DateKey;
  habits: Habit[]; // active, sorted
  selectedIndex: number;
  onChangeDay: (delta: -1 | 1) => void;
  onBackToToday: () => void;
  onTap: (habit: Habit) => void;
  onAdjust: (habit: Habit, delta: number) => void;
  onOpen: (habit: Habit) => void;
  banner?: React.ReactNode;
}

const SPARK_DAYS = 14;
export const BACKFILL_LIMIT = 14; // how many days back a day can still be logged

function dayTitle(viewDate: DateKey, today: DateKey): string {
  const gap = daysBetween(viewDate, today);
  if (gap === 1) return `Yesterday · ${friendlyDate(viewDate)}`;
  return friendlyDate(viewDate);
}

export default function TodayView(props: Props) {
  const { data, viewDate, today, habits, selectedIndex, banner } = props;
  const isToday = viewDate === today;

  const doneCount = habits.filter((h) => dayCredit(h, data.logs[h.id]?.[viewDate]) >= 1).length;
  const fraction = habits.length ? doneCount / habits.length : 0;

  // One momentum walk per habit; the sparkline is its tail.
  const sparks = useMemo(() => {
    const map: Record<string, number[]> = {};
    for (const h of habits)
      map[h.id] = momentumSeries(h, data.logs[h.id], data.pauses[h.id], today).slice(-SPARK_DAYS);
    return map;
  }, [habits, data.logs, data.pauses, today]);

  // For "3× a week" habits: completions in the trailing 7 days ending on the
  // viewed day, so the row can show "2 of 3 this week".
  const weekCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const h of habits) {
      if ((h.cadence ?? 7) === 7) continue;
      map[h.id] = eachDay(addDays(viewDate, -6), viewDate).filter(
        (d) => dayCredit(h, data.logs[h.id]?.[d]) > 0,
      ).length;
    }
    return map;
  }, [habits, data.logs, viewDate]);

  return (
    <>
      <header className="day-header">
        <div className="day-nav">
          <h1>{dayTitle(viewDate, today)}</h1>
          <button
            className="nav-arrow"
            onClick={() => props.onChangeDay(-1)}
            disabled={daysBetween(viewDate, today) >= BACKFILL_LIMIT}
            aria-label="Previous day"
          >
            ‹
          </button>
          <button
            className="nav-arrow"
            onClick={() => props.onChangeDay(1)}
            disabled={isToday}
            aria-label="Next day"
          >
            ›
          </button>
        </div>
        <div className="sub">
          <span>
            {doneCount === habits.length
              ? isToday
                ? 'All done for today.'
                : 'Everything logged for this day.'
              : `${doneCount} of ${habits.length} done`}
          </span>
          {!isToday && (
            <button className="back-to-today" onClick={props.onBackToToday}>
              Back to today →
            </button>
          )}
        </div>
        <div className="day-progress" role="presentation">
          <div style={{ width: `${fraction * 100}%` }} />
        </div>
      </header>
      {banner}
      <div className="habit-list">
        {habits.map((h, i) => (
          <HabitRow
            key={h.id}
            habit={h}
            logged={data.logs[h.id]?.[viewDate] ?? 0}
            weekCount={weekCounts[h.id]}
            trendDir={trend(h, data.logs[h.id], data.pauses[h.id], today)}
            spark={sparks[h.id] ?? []}
            selected={i === selectedIndex}
            index={i}
            onTap={() => props.onTap(h)}
            onAdjust={(d) => props.onAdjust(h, d)}
            onOpen={() => props.onOpen(h)}
          />
        ))}
      </div>
    </>
  );
}
