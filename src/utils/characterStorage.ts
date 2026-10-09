import type { Character, CharacterStats } from "../types/character";

export const STORAGE_KEY = "drawing-battle-arena.characters.v1";
export const MAX_CHARACTERS = 30;
const CURRENT_HP_SCALE_VERSION = 2;
const MAX_HP = 1000;
const MAX_STAT = 255;

export type SaveCharacterResult =
  | { ok: true; characters: Character[] }
  | { ok: false; reason: "max" | "storage"; message: string };

function isCharacter(value: unknown): value is Character {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Character;

  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.imageDataUrl === "string" &&
    typeof candidate.level === "number" &&
    typeof candidate.exp === "number" &&
    Number.isFinite(candidate.level) && candidate.level >= 1 && candidate.level <= 50 &&
    Number.isFinite(candidate.exp) && candidate.exp >= 0 &&
    (candidate.defeatedCpuIds === undefined || (Array.isArray(candidate.defeatedCpuIds) && candidate.defeatedCpuIds.every(id => typeof id === 'string'))) &&
    (
      candidate.personality === undefined ||
      candidate.personality === "power" ||
      candidate.personality === "tank" ||
      candidate.personality === "speed" ||
      candidate.personality === "critical" ||
      candidate.personality === "balanced" ||
      candidate.personality === "tricky"
    ) &&
    (candidate.createdAt === undefined || typeof candidate.createdAt === "string") &&
    (candidate.updatedAt === undefined || typeof candidate.updatedAt === "string") &&
    (candidate.hpScaleVersion === undefined || typeof candidate.hpScaleVersion === "number") &&
    typeof candidate.stats?.hp === "number" &&
    typeof candidate.stats.attack === "number" &&
    typeof candidate.stats.defense === "number" &&
    typeof candidate.stats.speed === "number" &&
    typeof candidate.stats.critical === "number"
  );
}

function clampStat(statName: keyof CharacterStats, value: number): number {
  const max = statName === "hp" ? MAX_HP : MAX_STAT;
  return Math.min(max, Math.max(1, Math.floor(value)));
}

function migrateCharacterHp(character: Character): Character {
  if (character.hpScaleVersion === CURRENT_HP_SCALE_VERSION) {
    return {
      ...character,
      stats: {
        hp: clampStat("hp", character.stats.hp),
        attack: clampStat("attack", character.stats.attack),
        defense: clampStat("defense", character.stats.defense),
        speed: clampStat("speed", character.stats.speed),
        critical: clampStat("critical", character.stats.critical),
      },
    };
  }

  return {
    ...character,
    stats: {
      hp: clampStat("hp", character.stats.hp * 3),
      attack: clampStat("attack", character.stats.attack),
      defense: clampStat("defense", character.stats.defense),
      speed: clampStat("speed", character.stats.speed),
      critical: clampStat("critical", character.stats.critical),
    },
    hpScaleVersion: CURRENT_HP_SCALE_VERSION,
  };
}

function persistCharacters(characters: Character[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(characters));
    return true;
  } catch {
    return false;
  }
}

export function createCharacterId(): string {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }

  return `character-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function loadCharacters(): Character[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    const validCharacters = parsed.filter(isCharacter).slice(0, MAX_CHARACTERS);
    const migratedCharacters = validCharacters.map(migrateCharacterHp);
    const needsPersist = migratedCharacters.some(
      (character, index) => JSON.stringify(character) !== JSON.stringify(validCharacters[index]),
    );

    if (needsPersist) {
      persistCharacters(migratedCharacters);
    }

    return migratedCharacters;
  } catch {
    return [];
  }
}

export function saveNewCharacter(character: Character): SaveCharacterResult {
  const characters = loadCharacters();

  if (characters.length >= MAX_CHARACTERS) {
    return {
      ok: false,
      reason: "max",
      message: "保存できるキャラクターは30体までです。古いキャラクターを削除してから登録してください。",
    };
  }

  const nextCharacters = [character, ...characters];

  if (!persistCharacters(nextCharacters)) {
    return {
      ok: false,
      reason: "storage",
      message: "キャラクターの保存に失敗しました。ブラウザの空き容量や設定を確認してください。",
    };
  }

  return { ok: true, characters: nextCharacters };
}

export function updateCharacter(character: Character): SaveCharacterResult {
  const characters = loadCharacters();
  const exists = characters.some((item) => item.id === character.id);
  const nextCharacters = exists
    ? characters.map((item) => (item.id === character.id ? character : item))
    : [character, ...characters].slice(0, MAX_CHARACTERS);

  if (!persistCharacters(nextCharacters)) {
    return {
      ok: false,
      reason: "storage",
      message: "キャラクターの更新に失敗しました。ブラウザの保存設定を確認してください。",
    };
  }

  return { ok: true, characters: nextCharacters };
}

export function deleteCharacter(characterId: string): SaveCharacterResult {
  const nextCharacters = loadCharacters().filter((character) => character.id !== characterId);
  if (!persistCharacters(nextCharacters)) return { ok: false, reason: 'storage', message: '削除を保存できませんでした。キャラクターは残しています。再度お試しください。' };
  return { ok: true, characters: nextCharacters };
}
