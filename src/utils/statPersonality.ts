import type { DrawingAnalysis } from "./analyzeDrawing";
import type { Character, CharacterPersonality, CharacterStats } from "../types/character";

const MAX_HP = 1000;
const MAX_STAT = 255;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const clampStat = (key: keyof CharacterStats, value: number) =>
  Math.round(clamp(value, 1, key === "hp" ? MAX_HP : MAX_STAT));

const normalize = (value: number, min: number, max: number) =>
  clamp((value - min) / Math.max(1, max - min), 0, 1);

const seededNoise = (seed: number, offset: number) => {
  const value = Math.sin(seed * 12.9898 + offset * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

const statWithNoise = (
  base: number,
  range: number,
  seed: number,
  offset: number,
  key: keyof CharacterStats,
) => clampStat(key, base + (seededNoise(seed, offset) - 0.5) * range);

const getSeed = (analysis: DrawingAnalysis) =>
  analysis.drawnPixelCount * 0.13 +
  analysis.boundingBoxWidth * 0.71 +
  analysis.boundingBoxHeight * 1.17 +
  analysis.colorCount * 2.31 +
  analysis.centerMassX * 5.13 +
  analysis.centerMassY * 7.07;

const scorePersonality = (analysis: DrawingAnalysis) => {
  const wide = normalize(analysis.aspectRatio, 1.1, 2.2);
  const tall = normalize(1 / Math.max(0.1, analysis.aspectRatio), 1.15, 2.4);
  const large = normalize(analysis.fillRatio, 0.08, 0.45);
  const tiny = 1 - normalize(analysis.fillRatio, 0.015, 0.12);
  const dense = normalize(analysis.density, 0.42, 0.88);
  const sparse = 1 - normalize(analysis.density, 0.22, 0.62);
  const colorful = normalize(analysis.colorCount, 4, 16);
  const complex = analysis.edgeComplexity;
  const symmetric = analysis.symmetryScore;
  const asymmetric = 1 - symmetric;
  const offCenter =
    Math.abs(analysis.centerMassX - 0.5) + Math.abs(analysis.centerMassY - 0.5);
  const veryFilled =
    analysis.fillRatio > 0.64 && analysis.density > 0.78 && analysis.edgeComplexity < 0.28;

  return {
    power:
      wide * 1.55 +
      complex * 1.15 +
      analysis.sharpnessScore * 1.05 +
      large * 0.8 +
      asymmetric * 0.55,
    tank:
      dense * 1.45 +
      large * 1.25 +
      symmetric * 0.95 +
      (1 - complex) * 0.55 +
      (veryFilled ? 0.7 : 0),
    speed:
      tall * 1.55 +
      sparse * 1.05 +
      analysis.verticalityScore * 0.95 +
      tiny * 0.65 +
      (1 - dense) * 0.5,
    critical:
      colorful * 1.45 +
      complex * 1.2 +
      analysis.sharpnessScore * 0.9 +
      sparse * 0.4,
    balanced:
      symmetric * 1.35 +
      (1 - Math.abs(analysis.aspectRatio - 1)) * 0.75 +
      (1 - Math.abs(analysis.density - 0.48)) * 0.65 +
      (1 - Math.abs(analysis.colorCount - 6) / 10) * 0.45 +
      (veryFilled ? 0.35 : 0),
    tricky:
      asymmetric * 1.35 +
      offCenter * 1.45 +
      colorful * 0.9 +
      complex * 0.85 +
      Math.abs(analysis.aspectRatio - 1) * 0.35,
  };
};

export function determinePersonality(analysis: DrawingAnalysis): CharacterPersonality {
  const scores = scorePersonality(analysis);
  const entries = Object.entries(scores) as Array<[CharacterPersonality, number]>;
  entries.sort((a, b) => b[1] - a[1]);

  if (analysis.drawnPixelCount < 42 || analysis.fillRatio < 0.006) {
    return analysis.aspectRatio < 0.75 ? "speed" : "balanced";
  }

  return entries[0][0];
}

function baseStatsForPersonality(
  personality: CharacterPersonality,
  analysis: DrawingAnalysis,
): CharacterStats {
  const seed = getSeed(analysis);

  if (personality === "tricky") {
    const keys: Array<keyof CharacterStats> = ["hp", "attack", "defense", "speed", "critical"];
    const highKey = keys[Math.floor(seededNoise(seed, 31) * keys.length)];
    const lowKey = keys.filter((key) => key !== highKey)[
      Math.floor(seededNoise(seed, 37) * (keys.length - 1))
    ];
    const stats: CharacterStats = {
      hp: statWithNoise(260, 80, seed, 1, "hp"),
      attack: statWithNoise(52, 36, seed, 2, "attack"),
      defense: statWithNoise(45, 32, seed, 3, "defense"),
      speed: statWithNoise(55, 42, seed, 4, "speed"),
      critical: statWithNoise(18, 22, seed, 5, "critical"),
    };

    stats[highKey] = clampStat(highKey, stats[highKey] * (highKey === "hp" ? 1.55 : 1.85) + 18);
    stats[lowKey] = clampStat(lowKey, stats[lowKey] * 0.45);
    return stats;
  }

  const presets: Record<Exclude<CharacterPersonality, "tricky">, CharacterStats> = {
    power: { hp: 280, attack: 95, defense: 25, speed: 25, critical: 15 },
    tank: { hp: 420, attack: 45, defense: 85, speed: 20, critical: 5 },
    speed: { hp: 180, attack: 45, defense: 20, speed: 95, critical: 20 },
    critical: { hp: 200, attack: 65, defense: 20, speed: 50, critical: 45 },
    balanced: { hp: 300, attack: 55, defense: 55, speed: 55, critical: 15 },
  };
  const ranges: Record<Exclude<CharacterPersonality, "tricky">, CharacterStats> = {
    power: { hp: 120, attack: 50, defense: 15, speed: 10, critical: 18 },
    tank: { hp: 180, attack: 15, defense: 50, speed: 12, critical: 10 },
    speed: { hp: 70, attack: 15, defense: 12, speed: 50, critical: 18 },
    critical: { hp: 80, attack: 25, defense: 12, speed: 18, critical: 35 },
    balanced: { hp: 90, attack: 20, defense: 20, speed: 20, critical: 12 },
  };
  const base = presets[personality];
  const range = ranges[personality];

  return {
    hp: statWithNoise(base.hp, range.hp, seed, 1, "hp"),
    attack: statWithNoise(base.attack, range.attack, seed, 2, "attack"),
    defense: statWithNoise(base.defense, range.defense, seed, 3, "defense"),
    speed: statWithNoise(base.speed, range.speed, seed, 4, "speed"),
    critical: statWithNoise(base.critical, range.critical, seed, 5, "critical"),
  };
}

function applyFeatureAdjustments(stats: CharacterStats, analysis: DrawingAnalysis): CharacterStats {
  const fullFillPenalty =
    analysis.fillRatio > 0.62 && analysis.density > 0.78 && analysis.edgeComplexity < 0.25;
  const tinyPenalty = analysis.drawnPixelCount < 70 || analysis.fillRatio < 0.01;

  const adjusted: CharacterStats = {
    hp: stats.hp + analysis.fillRatio * 80 + analysis.density * 24,
    attack: stats.attack + analysis.horizontalityScore * 18 + analysis.sharpnessScore * 15,
    defense: stats.defense + analysis.density * 24 + analysis.symmetryScore * 12,
    speed: stats.speed + analysis.verticalityScore * 20 + (1 - analysis.density) * 10,
    critical: stats.critical + normalize(analysis.colorCount, 3, 14) * 16 + analysis.edgeComplexity * 12,
  };

  if (fullFillPenalty) {
    adjusted.hp += 35;
    adjusted.defense += 20;
    adjusted.attack *= 0.72;
    adjusted.speed *= 0.68;
    adjusted.critical *= 0.62;
  }

  if (tinyPenalty) {
    adjusted.hp *= 0.72;
    adjusted.attack *= 0.72;
    adjusted.defense *= 0.66;
    adjusted.speed *= 0.92;
    adjusted.critical *= 0.92;
  }

  return {
    hp: clampStat("hp", adjusted.hp),
    attack: clampStat("attack", adjusted.attack),
    defense: clampStat("defense", adjusted.defense),
    speed: clampStat("speed", adjusted.speed),
    critical: clampStat("critical", adjusted.critical),
  };
}

function limitInitialStats(stats: CharacterStats, personality: CharacterPersonality): CharacterStats {
  const nonHpKeys: Array<keyof CharacterStats> = ["attack", "defense", "speed", "critical"];
  const total = stats.hp + stats.attack + stats.defense + stats.speed + stats.critical;
  const totalLimit = personality === "tricky" ? 680 : 720;
  let next = { ...stats };

  if (total > totalLimit) {
    const ratio = totalLimit / total;
    next = {
      hp: clampStat("hp", next.hp * ratio),
      attack: clampStat("attack", next.attack * ratio),
      defense: clampStat("defense", next.defense * ratio),
      speed: clampStat("speed", next.speed * ratio),
      critical: clampStat("critical", next.critical * ratio),
    };
  }

  if (personality === "balanced") {
    const values = nonHpKeys.map((key) => next[key]);
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    next = {
      ...next,
      attack: clampStat("attack", next.attack * 0.45 + average * 0.55),
      defense: clampStat("defense", next.defense * 0.45 + average * 0.55),
      speed: clampStat("speed", next.speed * 0.45 + average * 0.55),
      critical: clampStat("critical", next.critical * 0.45 + average * 0.55),
    };
  }

  return next;
}

export function generateStatsFromPersonality(
  analysis: DrawingAnalysis,
  personality: CharacterPersonality,
): CharacterStats {
  return limitInitialStats(
    applyFeatureAdjustments(baseStatsForPersonality(personality, analysis), analysis),
    personality,
  );
}

export function inferPersonalityFromStats(stats: CharacterStats): CharacterPersonality {
  const nonHp = [stats.attack, stats.defense, stats.speed, stats.critical];
  const max = Math.max(...nonHp);
  const min = Math.min(...nonHp);

  if (max - min <= 24) {
    return "balanced";
  }

  if (max - min >= 70) {
    return "tricky";
  }

  if (stats.attack === max) {
    return "power";
  }

  if (stats.defense === max || stats.hp >= 380) {
    return "tank";
  }

  if (stats.speed === max) {
    return "speed";
  }

  return "critical";
}

export function getCharacterPersonality(character: Character): CharacterPersonality {
  return character.personality ?? inferPersonalityFromStats(character.stats);
}

export function getPersonalityLabel(personality: CharacterPersonality): string {
  const labels: Record<CharacterPersonality, string> = {
    power: "パワー型",
    tank: "タンク型",
    speed: "スピード型",
    critical: "会心型",
    balanced: "バランス型",
    tricky: "トリッキー型",
  };

  return labels[personality];
}

function getStrongWeakStats(stats: CharacterStats) {
  const items: Array<{ key: keyof CharacterStats; label: string; value: number }> = [
    { key: "hp", label: "HP", value: stats.hp / 4 },
    { key: "attack", label: "こうげき", value: stats.attack },
    { key: "defense", label: "しゅび", value: stats.defense },
    { key: "speed", label: "すばやさ", value: stats.speed },
    { key: "critical", label: "クリティカル", value: stats.critical * 2 },
  ];
  const strongest = [...items].sort((a, b) => b.value - a.value)[0];
  const weakest = [...items].sort((a, b) => a.value - b.value)[0];

  return { strongest, weakest };
}

export function getPersonalityDescription(
  personality: CharacterPersonality,
  stats: CharacterStats,
): string {
  const { strongest, weakest } = getStrongWeakStats(stats);
  const descriptions: Record<CharacterPersonality, string> = {
    power: "横に広く力強い絵です。こうげきが伸びやすいかわりに、守りや速さは控えめです。",
    tank: "大きくどっしりした絵です。HPとしゅびが高く、粘り強く戦えます。",
    speed: "細長く軽い絵です。すばやさが高く、先に動きやすいキャラクターです。",
    critical: "色や輪郭の変化が多い絵です。クリティカルが高く、一撃の期待があります。",
    balanced: "まとまりのよい絵です。大きな弱点が少なく、安定して戦えます。",
    tricky: "クセの強い絵です。強みと弱みが大きく分かれる、当たり外れのある性能です。",
  };

  return `${descriptions[personality]} 得意: ${strongest.label} / 苦手: ${weakest.label}`;
}
