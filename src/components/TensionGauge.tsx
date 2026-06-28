type TensionGaugeProps = {
  mashBonus: number;
};

export default function TensionGauge({ mashBonus }: TensionGaugeProps) {
  const percentage = Math.round((Math.min(0.2, Math.max(0, mashBonus)) / 0.2) * 100);

  return (
    <div className={percentage >= 100 ? "tension-gauge is-max" : "tension-gauge"}>
      <div className="tension-gauge__label">
        <span>テンション</span>
        <strong>{percentage >= 100 ? "MAX" : `${percentage}%`}</strong>
      </div>
      <div className="tension-gauge__track">
        <div className="tension-gauge__fill" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}
