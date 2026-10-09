import type { Character, CharacterStats } from "./character";

export type BattleDifficulty = "easy" | "normal" | "hard";

export type BattleSetup = {
  playerCharacterId: string;
  cpuCharacterId: string;
  difficulty: BattleDifficulty;
};

export type BattleOutcome = "win" | "lose";

export type FighterAnimationState = "idle" | "attack" | "hit" | "win" | "lose";

export type CpuCharge = { id: number; name: string; durationMs: number; hits: number };
export type CombatEffect = { id: string; kind: 'special' | 'cpu-special' | 'guard-hit' | 'interrupt'; label: string };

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
  firstVictory?: boolean;
  firstVictoryBonus?: number;
};

export type DamageResult = {
  damage: number;
  critical: boolean;
};
