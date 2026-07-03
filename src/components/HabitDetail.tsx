import { useMemo, useState } from 'react';
import { addDays, daysBetween, friendlyDate, type DateKey } from '../dates';
import { momentumSeries, trend, type Trend } from '../momentum';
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
    () => momentumSeries(habit, logs, pauses, today).slice(-CHART_DAYS),
    [habit, logs, pauses, today],
  );
  const momentum = series[series.length - 1] ?? 0;
  const dir = trend(habit, logs, pauses, today);
  const chartStart = addDays(today, -(series.length - 1));

  const recent = useMemo(() => {
    const days = Math.min(daysBetween(habit.createdAt, today), 13);
    const out: { day: DateKey; value: number }[] = [];
    for (let i = 0; i <= days; i++) {
      const day = addDays(today, -i);
      const value = logs?.[day] ?? 0;
      if (value > 0) out.push({ day, value });
    }
    return out.slice(0, 7);
  }, [habit, logs, today]);

  return (
    <>
      <button className="back-link" onClick={onBack}>
        ← Today
      </button>
      <div className="detail-head">
        <h1>{habit.name}</h1>
        <span className="detail-momentum">{Math.round(momentum * 100)}%</span>
      </div>
      <div className="trend-label">
        {habit.status === 'paused' ? 'Paused — momentum is frozen, not decaying.' : TREND_TEXT[dir]}
      </div>

      <div className="chart-wrap">
        <TrendChart series={series} />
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
