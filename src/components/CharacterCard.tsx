import { useState } from "react";
import type { Character } from "../types/character";
import type { BattleCharacter } from "../types/cpuCharacter";
import { getBattleCharacterImage, isCpuOnlyCharacter } from "../types/cpuCharacter";
import { inferPersonalityFromStats } from "../utils/statPersonality";
import { getRequiredExp } from "../utils/level";
import StatPanel from "./StatPanel";
import ExperienceBar from './ExperienceBar';

type CharacterCardProps = {
  character: BattleCharacter;
  selected?: boolean;
  onSelect?: (character: BattleCharacter) => void;
  onDelete?: (character: Character) => void;
};

export default function CharacterCard({
  character,
  selected = false,
  onSelect,
  onDelete,
}: CharacterCardProps) {
  const canSelect = Boolean(onSelect);
  const isCpuOnly = isCpuOnlyCharacter(character);
  const imageSrc = getBattleCharacterImage(character);
  const [imageFailed, setImageFailed] = useState(false);
  const personality = isCpuOnly ? undefined : character.personality ?? inferPersonalityFromStats(character.stats);

  return (
    <article
      className={[
        "character-card",
        selected ? "is-selected" : "",
        isCpuOnly ? "character-card--cpu-only" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <button
        className="character-card__main"
        type="button"
        onClick={() => onSelect?.(character)}
        disabled={!canSelect}
        aria-pressed={canSelect ? selected : undefined}
      >
        <div className="character-card__image-wrap">
          {imageFailed ? (
            <span className="character-card__image-fallback">CPU Lv.{character.level}</span>
          ) : (
            <img
              src={imageSrc}
              alt={`${character.name}の画像`}
              onError={() => setImageFailed(true)}
            />
          )}
        </div>
        <div className="character-card__body">
          <div className="character-card__title-row">
            <h3>{character.name}</h3>
            <span>Lv.{character.level}</span>
          </div>
          {isCpuOnly ? (
            <p className="cpu-only-badge">CPU限定</p>
          ) : (
            <p>
              経験値 {character.exp} / {character.level >= 50 ? "-" : getRequiredExp(character.level)}
            </p>
          )}
          <StatPanel stats={character.stats} personality={personality} compact />
        </div>
      </button>
      {!isCpuOnly ? <ExperienceBar character={character} /> : null}
      {onDelete && !isCpuOnly ? (
        <button className="danger-button" type="button" onClick={() => onDelete(character)}>
          削除
        </button>
      ) : null}
    </article>
  );
}
