type HpBarProps = {
  current: number;
  max: number;
  label: string;
};

export default function HpBar({ current, max, label }: HpBarProps) {
  const safeMax = Math.max(1, max);
  const safeCurrent = Math.max(0, Math.min(safeMax, current));
  const percentage = Math.round((safeCurrent / safeMax) * 100);

  return (
    <div className="hp-block">
      <div className="hp-label">
        <span>{label}</span>
        <strong>
          {safeCurrent} / {safeMax}
        </strong>
      </div>
      <div className="hp-track" aria-label={`${label} HP ${percentage}%`}>
        <div className="hp-fill" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}
