import { useMemo, useState } from 'react';
import { addDays, daysBetween, eachDay, friendlyDate, type DateKey } from '../dates';
import { dayCredit, isPausedOn, momentumSeries, trend, type Trend } from '../momentum';
import type { AppData, Habit } from '../types';
import HabitForm, { type HabitFields } from './HabitForm';
import TrendChart from './TrendChart';

interface Props {
  data: AppData;
  habit: Habit;
  today: DateKey;
  onBack: () => void;
  onSave: (fields: HabitFields) => void;
  onPauseToggle: () => void;
  onArchive: () => void;
}

const TREND_TEXT: Record<Trend, string> = {
  building: 'Trending up — momentum is building.',
  steady: 'Holding steady.',
  drifting: 'Drifting a little. A completion or two turns this around.',
};

const CHART_DAYS = 84; // ~12 weeks

export default function HabitDetail({ data, habit, today, onBack, onSave, onPauseToggle, onArchive }: Props) {
  const [editing, setEditing] = useState(false);
  const logs = data.logs[habit.id];
  const pauses = data.pauses[habit.id];

  const series = useMemo(
    () => momentumSeries(habit, logs, pauses, today),
    [habit, logs, pauses, today],
  );
  const chartSeries = series.slice(-CHART_DAYS);
  const momentum = series[series.length - 1] ?? 0;
  const dir = trend(habit, logs, pauses, today);
  const chartStart = addDays(today, -(chartSeries.length - 1));

  const stats = useMemo(() => {
    let run = 0;
    let bestRun = 0;
    for (const day of eachDay(habit.createdAt, today)) {
      if (isPausedOn(pauses, day)) continue;
      run = dayCredit(habit, logs?.[day]) > 0 ? run + 1 : 0;
      bestRun = Math.max(bestRun, run);
    }
    const week = eachDay(addDays(today, -6), today).filter(
      (d) => d >= habit.createdAt && dayCredit(habit, logs?.[d]) > 0,
    ).length;
    return { bestRun, week };
  }, [habit, logs, pauses, today]);

  const recent = useMemo(() => {
    const days = Math.min(daysBetween(habit.createdAt, today), 30);
    const out: { day: DateKey; value: number }[] = [];
    for (let i = 0; i <= days && out.length < 7; i++) {
      const day = addDays(today, -i);
      const value = logs?.[day] ?? 0;
      if (value > 0) out.push({ day, value });
    }
    return out;
  }, [habit, logs, today]);

  return (
    <>
      <button className="back-link" onClick={onBack}>
        ← Today
      </button>
      <div className="detail-head">
        <h1>{habit.name}</h1>
        <div className="detail-sub">
          {habit.status === 'paused' ? 'Paused — momentum is frozen, not decaying.' : TREND_TEXT[dir]}
        </div>
      </div>

      <div className="stat-row">
        <div className="stat">
          <div className="v accent">{Math.round(momentum * 100)}%</div>
          <div className="k">momentum</div>
        </div>
        <div className="stat">
          <div className={`v ${dir === 'building' ? 'accent' : dir === 'drifting' ? 'drift' : ''}`}>
            {dir === 'building' ? '▲' : dir === 'drifting' ? '▽' : '—'}
          </div>
          <div className="k">trend</div>
        </div>
        <div className="stat">
          <div className="v">{stats.bestRun}</div>
          <div className="k">best run</div>
        </div>
        <div className="stat">
          <div className="v">{stats.week}/7</div>
          <div className="k">this week</div>
        </div>
      </div>

      <div className="chart-wrap">
        <TrendChart series={chartSeries} />
        <div className="chart-caption">
          <span>{friendlyDate(chartStart)}</span>
          <span>today</span>
        </div>
      </div>

      {editing ? (
        <div className="card">
          <h2>Edit habit</h2>
          <HabitForm
            initial={habit}
            onSave={(f) => {
              onSave(f);
              setEditing(false);
            }}
            onCancel={() => setEditing(false)}
          />
        </div>
      ) : (
        <>
          {recent.length > 0 && (
            <div className="history">
              {recent.map(({ day, value }) => (
                <div className="history-row" key={day}>
                  <span className="d">{friendlyDate(day)}</span>
                  <span>
                    {habit.type === 'check' ? '✓' : `${value} ${habit.unit ?? ''}`.trim()}
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="detail-actions">
            <button className="btn quiet" onClick={() => setEditing(true)}>
              Edit
            </button>
            <button className="btn quiet" onClick={onPauseToggle}>
              {habit.status === 'paused' ? 'Resume' : 'Pause'}
            </button>
            <button className="btn subtle" onClick={onArchive}>
              Archive
            </button>
          </div>
        </>
      )}
    </>
  );
}
