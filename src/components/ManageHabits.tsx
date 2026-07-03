import { useRef, useState } from 'react';
import type { AppData, Habit } from '../types';
import HabitForm, { type HabitFields } from './HabitForm';

interface Props {
  data: AppData;
  addFormOpen: boolean;
  onAddFormOpen: (open: boolean) => void;
  onAdd: (fields: HabitFields) => void;
  onSaveEdit: (id: string, fields: HabitFields) => void;
  onPauseToggle: (habit: Habit) => void;
  onArchiveToggle: (habit: Habit) => void;
  onDelete: (habit: Habit) => void;
  onReorder: (habit: Habit, dir: -1 | 1) => void;
  onExport: () => void;
  onImport: (fileText: string) => void;
  onReminderChange: (reminder: { enabled: boolean; time: string }) => void;
}

function describe(h: Habit): string {
  const cadence = h.cadence ?? 7;
  const when = cadence === 7 ? 'daily' : `${cadence}× a week`;
  if (h.type === 'check') return `yes / no · ${when}`;
  return `${h.target} ${h.unit ?? ''}${h.type === 'duration' && !h.unit ? 'min' : ''} ${when}`.trim();
}

export default function ManageHabits(props: Props) {
  const { data, addFormOpen, onAddFormOpen } = props;
  const [editingId, setEditingId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const reminder = data.meta.reminder ?? { enabled: false, time: '20:30' };
  const sorted = [...data.habits].sort((a, b) => a.sortOrder - b.sortOrder);
  const current = sorted.filter((h) => h.status !== 'archived');
  const archived = sorted.filter((h) => h.status === 'archived');

  function row(h: Habit, i: number, list: Habit[]) {
    if (editingId === h.id) {
      return (
        <div className="card" key={h.id}>
          <h2>Edit habit</h2>
          <HabitForm
            initial={h}
            onSave={(f) => {
              props.onSaveEdit(h.id, f);
              setEditingId(null);
            }}
            onCancel={() => setEditingId(null)}
          />
        </div>
      );
    }
    const archivedRow = h.status === 'archived';
    return (
      <div className="manage-row" key={h.id}>
        <div className="name">
          {h.name}
          <div className="meta">
            {describe(h)}
            {h.status === 'paused' && ' · paused'}
          </div>
        </div>
        <div className="actions">
          {!archivedRow && (
            <>
              {i > 0 && (
                <button onClick={() => props.onReorder(h, -1)} aria-label={`Move ${h.name} up`}>↑</button>
              )}
              {i < list.length - 1 && (
                <button onClick={() => props.onReorder(h, 1)} aria-label={`Move ${h.name} down`}>↓</button>
              )}
              <button onClick={() => setEditingId(h.id)}>Edit</button>
              <button onClick={() => props.onPauseToggle(h)}>
                {h.status === 'paused' ? 'Resume' : 'Pause'}
              </button>
              <button onClick={() => props.onArchiveToggle(h)}>Archive</button>
            </>
          )}
          {archivedRow && (
            <>
              <button onClick={() => props.onArchiveToggle(h)}>Restore</button>
              <button onClick={() => props.onDelete(h)}>Delete</button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <header className="day-header">
        <h1>Habits</h1>
      </header>

      {addFormOpen ? (
        <div className="card">
          <h2>New habit</h2>
          <HabitForm
            onSave={(f) => {
              props.onAdd(f);
              onAddFormOpen(false);
            }}
            onCancel={() => onAddFormOpen(false)}
          />
        </div>
      ) : (
        <div className="manage-section">
          <button className="btn" onClick={() => onAddFormOpen(true)}>
            Add habit
          </button>
        </div>
      )}

      {current.length > 0 && (
        <div className="manage-section">{current.map((h, i) => row(h, i, current))}</div>
      )}

      {archived.length > 0 && (
        <div className="manage-section">
          <h2>Archived</h2>
          {archived.map((h, i) => row(h, i, archived))}
        </div>
      )}

      <div className="manage-section">
        <h2>Reminder</h2>
        <div className="manage-row reminder-row">
          <div className="name">
            Quiet evening nudge
            <div className="meta">
              One silent notification, only if something's unlogged. Desktop app only.
            </div>
          </div>
          <input
            type="time"
            className="time-input"
            value={reminder.time}
            disabled={!reminder.enabled}
            onChange={(e) => props.onReminderChange({ ...reminder, time: e.target.value })}
            aria-label="Reminder time"
          />
          <button
            className={`toggle ${reminder.enabled ? 'on' : ''}`}
            role="switch"
            aria-checked={reminder.enabled}
            aria-label="Enable reminder"
            onClick={() => props.onReminderChange({ ...reminder, enabled: !reminder.enabled })}
          >
            <span />
          </button>
        </div>
      </div>

      <div className="manage-section" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className="btn quiet" onClick={props.onExport}>
          Export data as JSON
        </button>
        <button className="btn subtle" onClick={() => fileRef.current?.click()}>
          Import from JSON
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file) props.onImport(await file.text());
            e.target.value = '';
          }}
        />
      </div>
    </>
  );
}
