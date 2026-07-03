// Hand-rolled SVG momentum line. Quiet by design: faint reference lines at
// 25/50/75%, a soft gradient fill, no axes screaming for attention.

interface Props {
  series: number[]; // momentum values 0..1, one per day, oldest first
  height?: number;
}

export default function TrendChart({ series, height = 150 }: Props) {
  const W = 580;
  const H = height;
  const PAD = 6;

  if (series.length < 2) {
    return <div className="chart-caption">Not enough days yet — the line appears after a couple of days.</div>;
  }

  const x = (i: number) => PAD + (i / (series.length - 1)) * (W - PAD * 2);
  const y = (m: number) => H - PAD - m * (H - PAD * 2);

  const line = series.map((m, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(m).toFixed(1)}`).join(' ');
  const area = `${line} L${x(series.length - 1).toFixed(1)},${H - PAD} L${x(0).toFixed(1)},${H - PAD} Z`;
  const last = series[series.length - 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Momentum trend line">
      <defs>
        <linearGradient id="momentum-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.18" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((g) => (
        <line key={g} x1={PAD} x2={W - PAD} y1={y(g)} y2={y(g)} stroke="var(--hairline)" strokeWidth="1" />
      ))}
      <path d={area} fill="url(#momentum-fill)" />
      <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(series.length - 1)} cy={y(last)} r="3.5" fill="var(--accent)" />
    </svg>
  );
}
