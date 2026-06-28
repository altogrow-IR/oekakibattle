import type { Character, CharacterStats } from "./character";

export type CpuOnlyCharacter = {
  id: string;
  name: string;
  imageUrl: string;
  level: number;
  exp: number;
  stats: CharacterStats;
  isCpuOnly: true;
};

export type BattleCharacter = Character | CpuOnlyCharacter;

export type SelectableBattleCharacter =
  | {
      source: "user";
      character: Character;
    }
  | {
      source: "cpu";
      character: CpuOnlyCharacter;
    };

export function isCpuOnlyCharacter(character: BattleCharacter): character is CpuOnlyCharacter {
  return "isCpuOnly" in character && character.isCpuOnly;
}

export function getBattleCharacterImage(character: BattleCharacter): string {
  return isCpuOnlyCharacter(character) ? character.imageUrl : character.imageDataUrl;
}
