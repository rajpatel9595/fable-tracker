import type { DateKey } from '../dates';
import { weeklyObservations } from '../insights';
import { momentumOn, trend, type Trend } from '../momentum';
import type { AppData } from '../types';

interface Props {
  data: AppData;
  today: DateKey;
}

const TREND_WORD: Record<Trend, string> = {
  building: 'building',
  steady: 'steady',
  drifting: 'drifting',
};

// Always-available reflection: the same observations the weekly card shows,
// plus a momentum standing for every active habit.
export default function InsightsView({ data, today }: Props) {
  const observations = weeklyObservations(data, today);
  const active = data.habits
    .filter((h) => h.status !== 'archived')
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      <header className="day-header">
        <h1>Insights</h1>
      </header>

      <section className="card" aria-label="Observations">
        <h2>From your data</h2>
        {observations.length === 0 ? (
          <p style={{ color: 'var(--muted)' }}>
            Not enough history yet for honest observations. Log for a week or so and this fills in.
          </p>
        ) : (
          observations.map((o, i) => (
            <p className="observation" key={i}>
              {o.text}
            </p>
          ))
        )}
      </section>

      {active.length > 0 && (
        <section className="card" aria-label="Momentum standings">
          <h2>Momentum</h2>
          {active.map((h) => {
            const m = momentumOn(h, data.logs[h.id], data.pauses[h.id], today);
            const dir = trend(h, data.logs[h.id], data.pauses[h.id], today);
            return (
              <div className="momentum-line" key={h.id}>
                <span>
                  {h.name}
                  {h.status === 'paused' && (
                    <span style={{ color: 'var(--muted)' }}> · paused</span>
                  )}
                </span>
                <span className="pct">
                  {Math.round(m * 100)}% · {TREND_WORD[dir]}
                </span>
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}
