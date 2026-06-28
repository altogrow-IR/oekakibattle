import type { BattleDifficulty, DamageResult } from "../types/battle";
import type { CharacterStats } from "../types/character";

export const difficultySettings: Record<
  BattleDifficulty,
  {
    label: string;
    statMultiplier: number;
    attackIntervalMs: number;
    winExp: number;
    loseExp: number;
  }
> = {
  easy: {
    label: "よわい",
    statMultiplier: 0.75,
    attackIntervalMs: 1900,
    winExp: 40,
    loseExp: 5,
  },
  normal: {
    label: "ふつう",
    statMultiplier: 1,
    attackIntervalMs: 1500,
    winExp: 70,
    loseExp: 10,
  },
  hard: {
    label: "つよい",
    statMultiplier: 1.35,
    attackIntervalMs: 1150,
    winExp: 120,
    loseExp: 20,
  },
};

const clampStat = (statName: keyof CharacterStats, value: number) => {
  const max = statName === "hp" ? 1000 : 255;
  return Math.min(max, Math.max(1, Math.floor(value)));
};

export function scaleCpuStats(stats: CharacterStats, difficulty: BattleDifficulty): CharacterStats {
  const multiplier = difficultySettings[difficulty].statMultiplier;

  return {
    hp: clampStat("hp", stats.hp * multiplier),
    attack: clampStat("attack", stats.attack * multiplier),
    defense: clampStat("defense", stats.defense * multiplier),
    speed: clampStat("speed", stats.speed * multiplier),
    critical: clampStat("critical", stats.critical * multiplier),
  };
}

export function getBattleMaxHp(baseHp: number): number {
  return clampStat("hp", baseHp);
}

export function calculateDamage(params: {
  attackerStats: CharacterStats;
  defenderStats: CharacterStats;
  attackerLevel: number;
  defenderMaxHp: number;
  mashBonus: number;
}): DamageResult {
  const attackPower = params.attackerStats.attack * 0.32;
  const defensePower = params.defenderStats.defense * 0.18;
  const levelBonus = params.attackerLevel * 0.15;
  const randomBonus = Math.floor(Math.random() * 4) + 2;
  const rawDamage = attackPower - defensePower + levelBonus + randomBonus;
  const criticalChance = Math.min(40, params.attackerStats.critical);
  const critical = Math.random() * 100 < criticalChance;
  const criticalMultiplier = critical ? 1.35 : 1;
  const mashMultiplier = 1 + Math.min(0.2, Math.max(0, params.mashBonus));
  const calculatedDamage = Math.max(
    3,
    Math.floor(rawDamage * criticalMultiplier * mashMultiplier),
  );
  const maxDamage = Math.max(6, Math.floor(params.defenderMaxHp * 0.08));
  const damage = Math.max(3, Math.min(calculatedDamage, maxDamage));

  return {
    damage,
    critical,
  };
}
