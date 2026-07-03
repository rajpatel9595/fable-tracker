import { dayCredit, type Trend } from '../momentum';
import type { Habit } from '../types';

interface Props {
  habit: Habit;
  logged: number; // today's raw value, 0 if none
  trendDir: Trend;
  selected: boolean;
  index: number; // 0-based position, for the 1–9 keyboard hint
  onTap: () => void;
  onAdjust: (delta: number) => void;
  onOpen: () => void;
}

const TREND_GLYPH: Record<Trend, string> = { building: '▲', steady: '—', drifting: '▽' };

export default function HabitRow({ habit, logged, trendDir, selected, index, onTap, onAdjust, onOpen }: Props) {
  const credit = dayCredit(habit, logged);
  const done = credit >= 1;
  const partial = credit > 0 && credit < 1;
  const hasAmount = habit.type !== 'check' && habit.target;
  // Stepper granularity: coarse for big targets so partial logging stays quick.
  const step = hasAmount ? (habit.target! >= 20 ? 5 : 1) : 1;

  const progress = hasAmount
    ? `${logged} / ${habit.target} ${habit.unit ?? (habit.type === 'duration' ? 'min' : '')}`.trim()
    : null;

  return (
    <div className={`habit-row ${done ? 'done' : ''} ${partial ? 'partial' : ''} ${selected ? 'selected' : ''}`}>
      <button
        className="habit-mark"
        onClick={onTap}
        aria-label={done ? `Unlog ${habit.name}` : `Log ${habit.name}`}
      >
        {done ? '✓' : partial ? '·' : ''}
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
        <span className={`trend-chip ${trendDir}`} title={`Momentum ${trendDir}`}>
          {TREND_GLYPH[trendDir]}
        </span>
        {index < 9 && <span className="kbd-hint">{index + 1}</span>}
      </div>
    </div>
  );
}
