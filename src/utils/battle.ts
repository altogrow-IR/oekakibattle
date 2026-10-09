import type { BattleDifficulty, DamageResult } from "../types/battle";
import type { CharacterStats } from "../types/character";

export const battleRules = {
  maxTension: 0.2,
  tensionPerTap: 0.03,
  tensionDecay: 0.02,
  specialMultiplier: 2.2,
  cpuSpecialMultiplier: 2,
  cpuAttacksBeforeCharge: 3,
  cpuChargeMs: 1600,
  guardDurationMs: 1800,
  guardCooldownMs: 4000,
  guardMultiplier: 0.3,
} as const;

// Every saved point remains useful, including critical stats above the old 40 cap.
export function getCriticalChance(value: number): number {
  return 0.05 + Math.sqrt(Math.min(255, Math.max(0, value)) / 255) * 0.5;
}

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

// Bounded so fast characters feel different without requiring frantic tapping.
export function getAttackInterval(speed: number, baseMs: number): number {
  return Math.round(baseMs * (1.15 - Math.min(255, Math.max(1, speed)) / 255 * 0.45));
}

export function getBattleExperience(baseExp: number, playerLevel: number, cpuLevel: number): number {
  const relativeStrength = Math.min(2, Math.max(0.6, 1 + (cpuLevel - playerLevel) / 30));
  return Math.round(baseExp * relativeStrength);
}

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
  powerMultiplier?: number;
  damageMultiplier?: number;
  random?: () => number;
}): DamageResult {
  const random = params.random ?? Math.random;
  const attackPower = 6 + params.attackerStats.attack * 0.24 + params.attackerLevel * 0.15;
  // Multiplicative mitigation avoids flattening tank matchups to minimum damage.
  const defenseMultiplier = 100 / (100 + params.defenderStats.defense * 0.65);
  const critical = random() < getCriticalChance(params.attackerStats.critical);
  const rawDamage = attackPower * defenseMultiplier * (0.95 + random() * 0.1)
    * (critical ? 1.8 : 1)
    * (1 + Math.min(battleRules.maxTension, Math.max(0, params.mashBonus)))
    * (params.powerMultiplier ?? 1);
  // A soft limit preserves growth and criticals while preventing instant KOs.
  const softLimit = Math.max(12, params.defenderMaxHp * 0.18);
  const softened = rawDamage <= softLimit ? rawDamage : softLimit + (rawDamage - softLimit) * 0.35;
  const damage = Math.max(1, Math.floor(softened * (params.damageMultiplier ?? 1)));

  return {
    damage,
    critical,
  };
}
