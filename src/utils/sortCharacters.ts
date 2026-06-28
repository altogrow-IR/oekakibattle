import type { Character } from "../types/character";

export type CharacterSortType = "level-desc" | "level-asc" | "created-desc" | "created-asc";

function getCreatedTime(character: Character): number {
  const timestamp = Date.parse(character.createdAt ?? "");
  return Number.isFinite(timestamp) ? timestamp : 0;
}

export function sortCharactersByLevelDesc(characters: Character[]): Character[] {
  return [...characters].sort((a, b) => b.level - a.level || getCreatedTime(b) - getCreatedTime(a));
}

export function sortCharactersByLevelAsc(characters: Character[]): Character[] {
  return [...characters].sort((a, b) => a.level - b.level || getCreatedTime(b) - getCreatedTime(a));
}

export function sortCharactersByCreatedAtDesc(characters: Character[]): Character[] {
  return [...characters].sort((a, b) => getCreatedTime(b) - getCreatedTime(a));
}

export function sortCharactersByCreatedAtAsc(characters: Character[]): Character[] {
  return [...characters].sort((a, b) => getCreatedTime(a) - getCreatedTime(b));
}

export function sortUserCharacters(
  characters: Character[],
  sortType: CharacterSortType,
): Character[] {
  switch (sortType) {
    case "level-desc":
      return sortCharactersByLevelDesc(characters);
    case "level-asc":
      return sortCharactersByLevelAsc(characters);
    case "created-asc":
      return sortCharactersByCreatedAtAsc(characters);
    case "created-desc":
    default:
      return sortCharactersByCreatedAtDesc(characters);
  }
}
