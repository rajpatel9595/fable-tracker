// Tiny inline momentum trace — two weeks of trajectory in 60px. Sits quietly
// at the end of a habit row so "trending up or drifting?" is answerable at a
// glance without opening the detail view.

interface Props {
  series: number[]; // momentum 0..1, oldest first (last ~14 days)
  tone: 'building' | 'steady' | 'drifting';
}

const TONE_VAR = {
  building: 'var(--accent)',
  steady: 'var(--muted)',
  drifting: 'var(--drift)',
} as const;

export default function Sparkline({ series, tone }: Props) {
  if (series.length < 2) return null;
  const W = 60;
  const H = 20;
  const x = (i: number) => (i / (series.length - 1)) * (W - 2) + 1;
  const y = (m: number) => H - 2 - m * (H - 4);
  const d = series.map((m, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(m).toFixed(1)}`).join(' ');
  const last = series[series.length - 1];

  return (
    <svg className="sparkline" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <path d={d} fill="none" stroke={TONE_VAR[tone]} strokeWidth="1.5" strokeLinecap="round" opacity="0.75" />
      <circle cx={x(series.length - 1)} cy={y(last)} r="2" fill={TONE_VAR[tone]} />
    </svg>
  );
}
