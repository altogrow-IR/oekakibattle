import TensionGauge from './TensionGauge';
import type { CSSProperties } from 'react';
import { battleRules } from '../utils/battle';

type Props = {
  tension: number;
  coolingDown: boolean;
  guarding: boolean;
  guardReady: boolean;
  charging: boolean;
  onAttack: () => void;
  onSpecial: () => void;
  onGuard: () => void;
};

export default function BattleControls({ tension, coolingDown, guarding, guardReady, charging, onAttack, onSpecial, onGuard }: Props) {
  const full = tension >= battleRules.maxTension;
  return <div className="battle-controls battle-controls--tactics">
    <TensionGauge mashBonus={tension} />
    <p className={charging ? 'battle-tactic-message is-warning' : 'battle-tactic-message'} role="status">
      {charging ? '⚠ 大技がくる！ 必殺技で中断 / まもるで軽減' : guarding ? '🛡 まもり中！ ダメージ70%軽減' : full ? '✨ 必殺技OK！ 今使う？ 大技まで温存？' : 'こうげきでためる → MAXで必殺技'}
    </p>
    <div className="battle-action-row">
      <button type="button" className={`attack-button ${coolingDown ? 'is-cooling' : ''} ${full ? 'is-tension-max' : ''}`}
        aria-label="こうげき。SpaceキーまたはEnterキーでも実行できます。" onClick={onAttack}>
        <span>こうげき</span>
      </button>
      <button type="button" className="special-button" disabled={!full || coolingDown} onClick={onSpecial}>
        <span>✨ 必殺技</span><small>{full ? '大技を中断！' : 'MAXで使える'}</small>
      </button>
      <button type="button" className={`guard-button ${guarding ? 'is-guarding' : ''}`} disabled={!guardReady} onClick={onGuard}>
        <span>🛡 まもる</span><small>{guarding ? 'まもり中' : guardReady ? '70%軽減' : '回復中…'}</small>
        {!guardReady ? <span key={guarding ? 'active' : 'recover'} className="guard-time-track" aria-hidden="true"><span className="guard-time-fill" style={{ '--combat-duration': `${guarding ? battleRules.guardDurationMs : battleRules.guardCooldownMs - battleRules.guardDurationMs}ms` } as CSSProperties} /></span> : null}
      </button>
    </div>
  </div>;
}
