import { dayCredit, type Trend } from '../momentum';
import type { Habit } from '../types';
import Sparkline from './Sparkline';

interface Props {
  habit: Habit;
  logged: number; // the viewed day's raw value, 0 if none
  /** For cadence habits: completions in the trailing week ending on the viewed day. */
  weekCount?: number;
  trendDir: Trend;
  spark: number[]; // last ~14 days of momentum for the mini trace
  selected: boolean;
  index: number; // 0-based position, for the 1–9 keyboard hint
  onTap: () => void;
  onAdjust: (delta: number) => void;
  onOpen: () => void;
}

export default function HabitRow({ habit, logged, weekCount, trendDir, spark, selected, index, onTap, onAdjust, onOpen }: Props) {
  const credit = dayCredit(habit, logged);
  const done = credit >= 1;
  const partial = credit > 0 && credit < 1;
  const hasAmount = habit.type !== 'check' && habit.target;
  // Stepper granularity: coarse for big targets so partial logging stays quick.
  const step = hasAmount ? (habit.target! >= 20 ? 5 : 1) : 1;

  const cadence = habit.cadence ?? 7;
  const parts: string[] = [];
  if (hasAmount)
    parts.push(`${logged} / ${habit.target} ${habit.unit ?? (habit.type === 'duration' ? 'min' : '')}`.trim());
  if (cadence < 7 && weekCount !== undefined) {
    const onPace = weekCount >= cadence;
    parts.push(`${Math.min(weekCount, cadence)} of ${cadence} this week${onPace ? ' ✓' : ''}`);
  }
  const progress = parts.length ? parts.join(' · ') : null;

  return (
    <div className={`habit-row ${done ? 'done' : ''} ${partial ? 'partial' : ''} ${selected ? 'selected' : ''}`}>
      {hasAmount && <div className="habit-fill" style={{ width: `${credit * 100}%` }} />}
      <button
        className="habit-mark"
        onClick={onTap}
        aria-label={done ? `Unlog ${habit.name}` : `Log ${habit.name}`}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path className="tick" d="M3.5 8.5 L6.5 11.5 L12.5 4.5" />
        </svg>
      </button>
      <button className="habit-body" onClick={onOpen} aria-label={`Open ${habit.name} details`}>
        <div className="habit-name">{habit.name}</div>
        {progress && <div className="habit-progress">{progress}</div>}
      </button>
      <div className="habit-side">
        {hasAmount && !done && (
          <div className="stepper">
            <button onClick={() => onAdjust(-step)} aria-label={`Subtract ${step}`}>−</button>
            <button onClick={() => onAdjust(step)} aria-label={`Add ${step}`}>+</button>
          </div>
        )}
        <Sparkline series={spark} tone={trendDir} />
        {index < 9 && <span className="kbd-hint">{index + 1}</span>}
      </div>
    </div>
  );
}
