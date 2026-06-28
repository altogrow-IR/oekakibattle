import type { BattleDifficulty } from "../types/battle";
import { difficultySettings } from "../utils/battle";

type BattleHudProps = {
  playerName: string;
  playerLevel: number;
  playerHp: number;
  playerMaxHp: number;
  cpuName: string;
  cpuLevel: number;
  cpuHp: number;
  cpuMaxHp: number;
  difficulty: BattleDifficulty;
};

function HudHpBar({ current, max, side }: { current: number; max: number; side: "player" | "cpu" }) {
  const safeMax = Math.max(1, max);
  const safeCurrent = Math.max(0, Math.min(safeMax, current));
  const percentage = Math.round((safeCurrent / safeMax) * 100);
  const isDanger = percentage <= 25;

  return (
    <div className={isDanger ? "versus-hp is-danger" : "versus-hp"}>
      <div className="versus-hp__track" aria-label={`${side} HP ${percentage}%`}>
        <div className="versus-hp__fill" style={{ width: `${percentage}%` }} />
      </div>
      <strong>
        {safeCurrent} / {safeMax}
      </strong>
    </div>
  );
}

export default function BattleHud({
  playerName,
  playerLevel,
  playerHp,
  playerMaxHp,
  cpuName,
  cpuLevel,
  cpuHp,
  cpuMaxHp,
  difficulty,
}: BattleHudProps) {
  return (
    <div className="battle-hud">
      <div className="battle-hud__fighter">
        <div className="battle-hud__name-row">
          <strong>{playerName}</strong>
          <span>Lv.{playerLevel}</span>
        </div>
        <HudHpBar current={playerHp} max={playerMaxHp} side="player" />
      </div>

      <div className="battle-hud__center">
        <span>VS</span>
        <strong>{difficultySettings[difficulty].label}</strong>
      </div>

      <div className="battle-hud__fighter battle-hud__fighter--cpu">
        <div className="battle-hud__name-row">
          <strong>{cpuName}</strong>
          <span>Lv.{cpuLevel}</span>
        </div>
        <HudHpBar current={cpuHp} max={cpuMaxHp} side="cpu" />
      </div>
    </div>
  );
}
