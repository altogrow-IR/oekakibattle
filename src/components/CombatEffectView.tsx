import type { CombatEffect } from '../types/battle';

export default function CombatEffectView({ effect }: { effect: CombatEffect }) {
  return <div className={`combat-effect combat-effect--${effect.kind}`} aria-hidden="true">
    <div className="combat-effect__wave" />
    <div className="combat-effect__slash" />
    <strong className="combat-effect__label">{effect.label}</strong>
  </div>;
}
