import type { Character } from '../types/character';
import { cpuOnlyCharacters } from '../data/cpuOnlyCharacters';
import { getRequiredExp } from './level';

export function nextChallenge(character: Character) {
  return cpuOnlyCharacters.find(cpu => !character.defeatedCpuIds?.includes(cpu.id));
}

export function growthMessage(character: Character) {
  return character.level >= 50 ? 'レベルMAX！ 全メダルを目指そう' : `次のレベルまで ${getRequiredExp(character.level) - character.exp} EXP`;
}
