import type { Character, CharacterStats } from "./character";

export type BattleDifficulty = "easy" | "normal" | "hard";

export type BattleSetup = {
  playerCharacterId: string;
  cpuCharacterId: string;
  difficulty: BattleDifficulty;
};

export type BattleOutcome = "win" | "lose";

export type FighterAnimationState = "idle" | "attack" | "hit" | "win" | "lose";

export type DamagePopup = {
  id: string;
  target: "player" | "cpu";
  amount: number;
  critical: boolean;
  createdAt: number;
};

export type BattleResult = {
  outcome: BattleOutcome;
  expGained: number;
  leveledUp: boolean;
  levelBefore: number;
  levelAfter: number;
  statGains: CharacterStats;
  updatedCharacter: Character;
};

export type DamageResult = {
  damage: number;
  critical: boolean;
};
