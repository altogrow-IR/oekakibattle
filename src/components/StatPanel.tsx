import type { CharacterPersonality, CharacterStats } from "../types/character";
import {
  getPersonalityDescription,
  getPersonalityLabel,
} from "../utils/statPersonality";

type StatPanelProps = {
  stats: CharacterStats;
  personality?: CharacterPersonality;
  compact?: boolean;
  showPersonalityDetails?: boolean;
  gains?: boolean;
};

const statItems: Array<{ key: keyof CharacterStats; label: string }> = [
  { key: "hp", label: "HP" },
  { key: "attack", label: "こうげき" },
  { key: "defense", label: "しゅび" },
  { key: "speed", label: "すばやさ" },
  { key: "critical", label: "クリティカル" },
];

export default function StatPanel({
  stats,
  personality,
  compact = false,
  showPersonalityDetails = false,
  gains = false,
}: StatPanelProps) {
  return (
    <>
      {personality ? (
        <div className={compact ? "personality-box personality-box--compact" : "personality-box"}>
          <p>個性: {getPersonalityLabel(personality)}</p>
          {showPersonalityDetails ? (
            <span>{getPersonalityDescription(personality, stats)}</span>
          ) : null}
        </div>
      ) : null}
      <dl className={compact ? "stat-grid stat-grid--compact" : "stat-grid"}>
        {statItems.map((item) => (
          <div className="stat-item" key={item.key}>
            <dt>{item.label}</dt>
            <dd>{gains ? '+' : ''}{stats[item.key]}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
