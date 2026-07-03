import type { Habit } from '../types';

interface Props {
  gapDays: number;
  standings: { habit: Habit; momentum: number }[];
  onDismiss: () => void;
}

// The anti-shame screen. States the gap plainly, shows what's still standing,
// and points forward. No red, no "you lost", no exclamation marks.
export default function WelcomeBack({ gapDays, standings, onDismiss }: Props) {
  return (
    <section className="card" aria-label="Welcome back">
      <h2>Welcome back</h2>
      <p>
        It's been {gapDays} days. Your momentum took a dent, but it's still standing — nothing
        reset. A couple of good days will bend the lines back up.
      </p>
      {standings.map(({ habit, momentum }) => (
        <div className="momentum-line" key={habit.id}>
          <span>{habit.name}</span>
          <span className="pct">{Math.round(momentum * 100)}%</span>
        </div>
      ))}
      <button className="dismiss" onClick={onDismiss}>
        Pick up where I left off
      </button>
    </section>
  );
}
