import { useMemo } from 'react';
import type { DateKey } from '../dates';
import { weeklyObservations } from '../insights';
import { momentumSeries, trend } from '../momentum';
import type { AppData } from '../types';
import Sparkline from './Sparkline';

interface Props {
  data: AppData;
  today: DateKey;
}

// Always-available reflection: the same observations the weekly card shows,
// plus a momentum standing with a mini trace for every non-archived habit.
export default function InsightsView({ data, today }: Props) {
  const habits = useMemo(
    () =>
      data.habits
        .filter((h) => h.status !== 'archived')
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [data.habits],
  );

  const observations = weeklyObservations(data, today);

  const standings = useMemo(
    () =>
      habits.map((h) => {
        const series = momentumSeries(h, data.logs[h.id], data.pauses[h.id], today);
        return {
          habit: h,
          momentum: series[series.length - 1] ?? 0,
          spark: series.slice(-28),
          dir: trend(h, data.logs[h.id], data.pauses[h.id], today),
        };
      }),
    [habits, data.logs, data.pauses, today],
  );

  return (
    <>
      <header className="day-header">
        <h1>Insights</h1>
      </header>

      <section className="card" aria-label="Observations">
        <h2>From your data</h2>
        {observations.length === 0 ? (
          <p>Not enough history yet for honest observations. Log for a week or so and this fills in.</p>
        ) : (
          observations.map((o, i) => (
            <p className="observation" key={i}>
              {o.text}
            </p>
          ))
        )}
      </section>

      {standings.length > 0 && (
        <section className="card" aria-label="Momentum standings">
          <h2>Momentum</h2>
          {standings.map(({ habit, momentum, spark, dir }) => (
            <div className="momentum-line" key={habit.id}>
              <span className="who">
                {habit.name}
                {habit.status === 'paused' && <span style={{ color: 'var(--muted)' }}> · paused</span>}
              </span>
              <Sparkline series={spark} tone={dir} />
              <span className="pct">
                {Math.round(momentum * 100)}% · <span className={`trend-word ${dir}`}>{dir}</span>
              </span>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
