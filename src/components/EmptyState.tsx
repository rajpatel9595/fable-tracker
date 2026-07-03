interface Props {
  onAdd: () => void;
}

export default function EmptyState({ onAdd }: Props) {
  return (
    <div className="empty">
      <h2>A quiet place to keep habits</h2>
      <p>
        Add something you'd like to do most days. Logging takes one tap, and missing a day never
        resets your progress.
      </p>
      <button className="btn" onClick={onAdd}>
        Add your first habit
      </button>
    </div>
  );
}
