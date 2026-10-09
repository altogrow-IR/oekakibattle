import { useState } from "react";
import type { FighterAnimationState } from "../types/battle";
import type { BattleCharacter } from "../types/cpuCharacter";
import { getBattleCharacterImage, isCpuOnlyCharacter } from "../types/cpuCharacter";

type FighterSpriteProps = {
  character: BattleCharacter;
  side: "player" | "cpu";
  animationState: FighterAnimationState;
  isCharged?: boolean;
  guarding?: boolean;
};

export default function FighterSprite({
  character,
  side,
  animationState,
  isCharged = false,
  guarding = false,
}: FighterSpriteProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const shouldKeepOriginalDirection = side === "cpu" && isCpuOnlyCharacter(character);

  return (
    <div className={`fighter-position fighter-position--${side}`}>
      {guarding ? <div className="fighter-guard" role="img" aria-label="防御中の盾">
        <svg viewBox="0 0 100 120" aria-hidden="true"><path d="M50 5 L93 23 L88 69 Q80 100 50 115 Q20 100 12 69 L7 23 Z" /><path className="fighter-guard__crest" d="M50 30 V83 M29 53 H71" /></svg>
        <span>70% 軽減</span>
      </div> : null}
      <div
        className={[
          "fighter-sprite",
          `fighter-sprite--${side}`,
          `is-${animationState}`,
          shouldKeepOriginalDirection ? "fighter-sprite--original-direction" : "",
          isCharged ? "is-charged" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <div className="fighter-sprite__motion">
          {imageFailed ? (
            <span className="fighter-sprite__fallback">{character.name}</span>
          ) : (
            <img
              className="fighter-sprite__image"
              src={getBattleCharacterImage(character)}
              alt={`${character.name}の画像`}
              onError={() => setImageFailed(true)}
            />
          )}
        </div>
      </div>
      <strong className="fighter-name-tag">{character.name}</strong>
    </div>
  );
}
