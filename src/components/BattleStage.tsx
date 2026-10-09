import type { CSSProperties } from "react";
import type { BattleResult, DamagePopup as DamagePopupType, FighterAnimationState, CpuCharge, CombatEffect } from "../types/battle";
import type { Character } from "../types/character";
import type { BattleCharacter } from "../types/cpuCharacter";
import DamagePopup from "./DamagePopup";
import FighterSprite from "./FighterSprite";
import HitEffect from "./HitEffect";
import CombatEffectView from './CombatEffectView';

type HitEffectState = {
  id: string;
  target: "player" | "cpu";
  critical: boolean;
};

type BattleStageProps = {
  backgroundImage: string;
  player: Character;
  cpu: BattleCharacter;
  playerAnimation: FighterAnimationState;
  cpuAnimation: FighterAnimationState;
  damagePopups: DamagePopupType[];
  hitEffects: HitEffectState[];
  statusMessage: string;
  result: BattleResult | null;
  isTensionMax: boolean;
  guarding: boolean;
  cpuCharge: CpuCharge | null;
  combatEffect: CombatEffect | null;
};

export default function BattleStage({
  backgroundImage,
  player,
  cpu,
  playerAnimation,
  cpuAnimation,
  damagePopups,
  hitEffects,
  statusMessage,
  result,
  isTensionMax,
  guarding,
  cpuCharge,
  combatEffect,
}: BattleStageProps) {
  const stageStyle = {
    "--battle-background-image": `url("${backgroundImage}")`,
  } as CSSProperties;

  return (
    <section className="battle-stage" style={stageStyle}>
      <div className={`battle-status-message ${cpuCharge && !result ? 'battle-status-message--charging' : ''}`} aria-live="polite">
        {cpuCharge && !result ? `⚠ ${cpuCharge.name} · ${cpuCharge.hits > 1 ? `${cpuCharge.hits}連撃` : '一撃'}` : statusMessage}
        {cpuCharge && !result ? <div key={cpuCharge.id} className="cpu-charge-track" data-duration-ms={cpuCharge.durationMs} aria-label={`大技発動まで${cpuCharge.durationMs / 1000}秒`}>
          <div className="cpu-charge-fill" style={{ '--combat-duration': `${cpuCharge.durationMs}ms` } as CSSProperties} />
        </div> : null}
      </div>

      <FighterSprite
        character={player}
        side="player"
        animationState={playerAnimation}
        isCharged={isTensionMax}
        guarding={guarding && !result}
      />
      <FighterSprite character={cpu} side="cpu" animationState={cpuAnimation} isCharged={Boolean(cpuCharge) && !result} />
      {combatEffect && !result ? <CombatEffectView key={combatEffect.id} effect={combatEffect} /> : null}

      {damagePopups.map((popup) => (
        <DamagePopup key={popup.id} popup={popup} />
      ))}

      {hitEffects.map((effect) => (
        <HitEffect key={effect.id} target={effect.target} critical={effect.critical} />
      ))}

      {result ? (
        <div className={result.outcome === "win" ? "battle-result-overlay is-win" : "battle-result-overlay is-lose"}>
          <strong>{result.outcome === "win" ? "WIN!" : "LOSE..."}</strong>
          <span>{result.outcome === "win" ? "勝利！" : "敗北……"}</span>
          <small>獲得EXP {result.expGained}</small>
        </div>
      ) : null}
    </section>
  );
}
