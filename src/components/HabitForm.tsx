import { useState } from 'react';
import type { Habit, HabitType } from '../types';

export interface HabitFields {
  name: string;
  type: HabitType;
  target?: number;
  unit?: string;
  cadence?: number;
}

interface Props {
  initial?: Habit;
  onSave: (fields: HabitFields) => void;
  onCancel: () => void;
}

const TYPE_LABELS: { value: HabitType; label: string }[] = [
  { value: 'check', label: 'Yes / no' },
  { value: 'quantity', label: 'Quantity' },
  { value: 'duration', label: 'Duration' },
];

export default function HabitForm({ initial, onSave, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? '');
  const [type, setType] = useState<HabitType>(initial?.type ?? 'check');
  const [target, setTarget] = useState(initial?.target ? String(initial.target) : '');
  const [unit, setUnit] = useState(initial?.unit ?? '');
  const [cadence, setCadence] = useState(initial?.cadence ?? 7);

  const needsTarget = type !== 'check';
  const valid = name.trim().length > 0 && (!needsTarget || Number(target) > 0);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    onSave({
      name,
      type,
      target: needsTarget ? Number(target) : undefined,
      unit: needsTarget ? unit || (type === 'duration' ? 'min' : '') : undefined,
      cadence: cadence === 7 ? undefined : cadence,
    });
  }

  return (
    <form className="form-grid" onSubmit={submit}>
      <div>
        <label htmlFor="hname">Habit</label>
        <input
          id="hname"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Read before bed"
          autoFocus
        />
      </div>
      <div>
        <label>Type</label>
        <div className="type-picker" role="radiogroup" aria-label="Habit type">
          {TYPE_LABELS.map((t) => (
            <button
              type="button"
              key={t.value}
              className={type === t.value ? 'on' : ''}
              onClick={() => setType(t.value)}
              role="radio"
              aria-checked={type === t.value}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label htmlFor="hcadence">How often</label>
        <select id="hcadence" value={cadence} onChange={(e) => setCadence(Number(e.target.value))}>
          <option value={7}>Every day</option>
          {[6, 5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n}× a week
            </option>
          ))}
        </select>
      </div>
      {needsTarget && (
        <div className="form-row2">
          <div>
            <label htmlFor="htarget">Daily goal</label>
            <input
              id="htarget"
              type="number"
              min="1"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder={type === 'duration' ? '20' : '30'}
            />
          </div>
          <div>
            <label htmlFor="hunit">Unit</label>
            <input
              id="hunit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder={type === 'duration' ? 'min' : 'pushups'}
            />
          </div>
        </div>
      )}
      <div className="form-actions">
        <button type="submit" className="btn" disabled={!valid}>
          {initial ? 'Save changes' : 'Add habit'}
        </button>
        <button type="button" className="btn subtle" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
