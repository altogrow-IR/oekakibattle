import type { Character, CharacterStats } from "../types/character";

const MAX_LEVEL = 50;
const MAX_HP = 1000;
const MAX_STAT = 255;

const emptyGains = (): CharacterStats => ({
  hp: 0,
  attack: 0,
  defense: 0,
  speed: 0,
  critical: 0,
});

const randomInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const addCapped = (current: number, gain: number, max: number) => Math.min(max, current + gain);

export function getRequiredExp(level: number): number {
  return level * 20 + 80;
}

export function addExperience(
  character: Character,
  expGained: number,
): {
  character: Character;
  leveledUp: boolean;
  levelBefore: number;
  levelAfter: number;
  statGains: CharacterStats;
} {
  const levelBefore = character.level;
  let level = character.level;
  let exp = character.level >= MAX_LEVEL ? 0 : character.exp + expGained;
  let stats = { ...character.stats };
  const statGains = emptyGains();
  let leveledUp = false;

  while (level < MAX_LEVEL && exp >= getRequiredExp(level)) {
    exp -= getRequiredExp(level);
    level += 1;
    leveledUp = true;

    const gains: CharacterStats = {
      hp: randomInt(10, 24),
      attack: randomInt(2, 6),
      defense: randomInt(2, 6),
      speed: randomInt(2, 6),
      critical: randomInt(0, 2),
    };

    const nextStats = {
      hp: addCapped(stats.hp, gains.hp, MAX_HP),
      attack: addCapped(stats.attack, gains.attack, MAX_STAT),
      defense: addCapped(stats.defense, gains.defense, MAX_STAT),
      speed: addCapped(stats.speed, gains.speed, MAX_STAT),
      critical: addCapped(stats.critical, gains.critical, MAX_STAT),
    };

    statGains.hp += nextStats.hp - stats.hp;
    statGains.attack += nextStats.attack - stats.attack;
    statGains.defense += nextStats.defense - stats.defense;
    statGains.speed += nextStats.speed - stats.speed;
    statGains.critical += nextStats.critical - stats.critical;
    stats = nextStats;
  }

  if (level >= MAX_LEVEL) {
    level = MAX_LEVEL;
    exp = 0;
  }

  return {
    character: {
      ...character,
      level,
      exp,
      stats,
      updatedAt: new Date().toISOString(),
    },
    leveledUp,
    levelBefore,
    levelAfter: level,
    statGains,
  };
}
