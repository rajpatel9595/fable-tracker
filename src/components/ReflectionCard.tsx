import type { Observation } from '../insights';

interface Props {
  observations: Observation[];
  onDismiss: () => void;
}

export default function ReflectionCard({ observations, onDismiss }: Props) {
  return (
    <section className="card" aria-label="Weekly reflection">
      <h2>This week, in your own data</h2>
      {observations.map((o, i) => (
        <p className="observation" key={i}>
          {o.text}
        </p>
      ))}
      <button className="dismiss" onClick={onDismiss}>
        Noted — see you next week
      </button>
    </section>
  );
}
