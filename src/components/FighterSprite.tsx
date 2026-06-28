import { useState } from "react";
import type { FighterAnimationState } from "../types/battle";
import type { BattleCharacter } from "../types/cpuCharacter";
import { getBattleCharacterImage, isCpuOnlyCharacter } from "../types/cpuCharacter";

type FighterSpriteProps = {
  character: BattleCharacter;
  side: "player" | "cpu";
  animationState: FighterAnimationState;
  isCharged?: boolean;
};

export default function FighterSprite({
  character,
  side,
  animationState,
  isCharged = false,
}: FighterSpriteProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const shouldKeepOriginalDirection = side === "cpu" && isCpuOnlyCharacter(character);

  return (
    <div className={`fighter-position fighter-position--${side}`}>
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
