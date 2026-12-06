// Speedometer for the flash interval: left = slow (4 s), right = fast (0.15 s).
export const GAUGE_MIN = 150;
export const GAUGE_MAX = 4000;

const ZONES: { from: number; to: number; color: string }[] = [
  { from: 4000, to: 2000, color: '#dcd8fb' },
  { from: 2000, to: 1500, color: '#8b7cf6' },
  { from: 1500, to: 1000, color: '#22c55e' },
  { from: 1000, to: 500, color: '#facc15' },
  { from: 500, to: 150, color: '#ef4444' },
];
const TICKS = [4000, 3000, 2000, 1500, 1000, 500, 150];

const CX = 120, CY = 118, R = 92;
const angleOf = (ms: number) => 180 - ((GAUGE_MAX - ms) / (GAUGE_MAX - GAUGE_MIN)) * 180;
const pt = (deg: number, r = R) => {
  const a = (deg * Math.PI) / 180;
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)] as const;
};
const arc = (fromMs: number, toMs: number) => {
  const [x1, y1] = pt(angleOf(fromMs));
  const [x2, y2] = pt(angleOf(toMs));
  return `M ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2}`;
};
export const zoneColor = (ms: number) => ZONES.find((z) => ms <= z.from && ms >= z.to)?.color ?? '#22c55e';
const fmt = (ms: number) => String(+(ms / 1000).toFixed(2));

export const SpeedGauge = ({ value }: { value: number }) => {
  const rotation = 180 - angleOf(value); // needle is drawn pointing left, then rotated clockwise
  return (
    <svg viewBox="0 0 240 132" width="100%" style={{ maxWidth: 260, display: 'block', margin: '0 auto' }} role="img" aria-label={`${fmt(value)} s`}>
      {ZONES.map((z) => (
        <path key={z.from} d={arc(z.from, z.to)} stroke={z.color} strokeWidth={16} fill="none" strokeLinecap="butt" />
      ))}
      {TICKS.map((t) => {
        const [x, y] = pt(angleOf(t), R - 22);
        return <text key={t} x={x} y={y} fontSize={10} fill="#64748b" textAnchor="middle" dominantBaseline="middle">{fmt(t)}</text>;
      })}
      <g style={{ transform: `rotate(${rotation}deg)`, transformOrigin: `${CX}px ${CY}px`, transformBox: 'view-box', transition: 'transform .35s cubic-bezier(.34,1.56,.64,1)' }}>
        <line x1={CX} y1={CY} x2={CX - R + 10} y2={CY} stroke={zoneColor(value)} strokeWidth={6} strokeLinecap="round" />
      </g>
      <circle cx={CX} cy={CY} r={9} fill="#1e1b4b" />
      <circle cx={CX} cy={CY} r={4} fill="#fff" />
    </svg>
  );
};
