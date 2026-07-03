interface Props {
  onAdd: () => void;
}

export default function EmptyState({ onAdd }: Props) {
  return (
    <div className="empty">
      <div className="glyph" aria-hidden="true">
        <svg width="72" height="40" viewBox="0 0 72 40">
          <path
            d="M4 34 C 18 30, 24 22, 34 18 S 56 14, 68 6"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
          <circle cx="68" cy="6" r="3" fill="var(--accent)" />
        </svg>
      </div>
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
