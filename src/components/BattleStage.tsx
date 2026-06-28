import type { CSSProperties } from "react";
import type { BattleResult, DamagePopup as DamagePopupType, FighterAnimationState } from "../types/battle";
import type { Character } from "../types/character";
import type { BattleCharacter } from "../types/cpuCharacter";
import DamagePopup from "./DamagePopup";
import FighterSprite from "./FighterSprite";
import HitEffect from "./HitEffect";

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
}: BattleStageProps) {
  const stageStyle = {
    "--battle-background-image": `url("${backgroundImage}")`,
  } as CSSProperties;

  return (
    <section className="battle-stage" style={stageStyle}>
      <div className="battle-status-message" aria-live="polite">
        {statusMessage}
      </div>

      <FighterSprite
        character={player}
        side="player"
        animationState={playerAnimation}
        isCharged={isTensionMax}
      />
      <FighterSprite character={cpu} side="cpu" animationState={cpuAnimation} />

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
