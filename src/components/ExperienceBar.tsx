import type { Character } from '../types/character';
import { getRequiredExp } from '../utils/level';
import { growthMessage } from '../utils/progression';

export default function ExperienceBar({ character }: { character: Character }) {
  const max = getRequiredExp(character.level);
  return <div className="experience-bar"><label>{growthMessage(character)}<progress aria-label="レベルの進み具合" value={character.level >= 50 ? max : character.exp} max={max} /></label></div>;
}
