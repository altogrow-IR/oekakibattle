import type { BattleDifficulty } from "../types/battle";
import { difficultySettings } from "../utils/battle";

type DifficultySelectorProps = {
  value: BattleDifficulty;
  onChange: (difficulty: BattleDifficulty) => void;
};

const difficulties: BattleDifficulty[] = ["easy", "normal", "hard"];

export default function DifficultySelector({ value, onChange }: DifficultySelectorProps) {
  return (
    <div className="segmented" role="group" aria-label="CPUの強さ">
      {difficulties.map((difficulty) => (
        <button
          className={value === difficulty ? "segmented__button is-active" : "segmented__button"}
          key={difficulty}
          type="button"
          onClick={() => onChange(difficulty)}
        >
          {difficultySettings[difficulty].label}
        </button>
      ))}
    </div>
  );
}
