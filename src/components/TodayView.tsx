import { friendlyDate, type DateKey } from '../dates';
import { dayCredit, trend } from '../momentum';
import type { AppData, Habit } from '../types';
import HabitRow from './HabitRow';

interface Props {
  data: AppData;
  today: DateKey;
  habits: Habit[]; // active, sorted
  selectedIndex: number;
  onTap: (habit: Habit) => void;
  onAdjust: (habit: Habit, delta: number) => void;
  onOpen: (habit: Habit) => void;
  banner?: React.ReactNode;
}

export default function TodayView({ data, today, habits, selectedIndex, onTap, onAdjust, onOpen, banner }: Props) {
  const doneCount = habits.filter((h) => dayCredit(h, data.logs[h.id]?.[today]) >= 1).length;

  return (
    <>
      <header className="day-header">
        <h1>{friendlyDate(today)}</h1>
        <div className="sub">
          {doneCount === habits.length
            ? 'All done for today.'
            : `${doneCount} of ${habits.length} done · ${habits.length - doneCount} remaining`}
        </div>
      </header>
      {banner}
      <div className="habit-list">
        {habits.map((h, i) => (
          <HabitRow
            key={h.id}
            habit={h}
            logged={data.logs[h.id]?.[today] ?? 0}
            trendDir={trend(h, data.logs[h.id], data.pauses[h.id], today)}
            selected={i === selectedIndex}
            index={i}
            onTap={() => onTap(h)}
            onAdjust={(d) => onAdjust(h, d)}
            onOpen={() => onOpen(h)}
          />
        ))}
      </div>
    </>
  );
}
