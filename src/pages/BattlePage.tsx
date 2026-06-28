import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import BattleHud from "../components/BattleHud";
import BattleLog from "../components/BattleLog";
import BattleStage from "../components/BattleStage";
import StatPanel from "../components/StatPanel";
import TensionGauge from "../components/TensionGauge";
import { cpuOnlyCharacters } from "../data/cpuOnlyCharacters";
import type {
  BattleResult,
  BattleSetup,
  DamagePopup,
  FighterAnimationState,
} from "../types/battle";
import type { Character } from "../types/character";
import { calculateDamage, difficultySettings, getBattleMaxHp, scaleCpuStats } from "../utils/battle";
import { getBattleBackground } from "../utils/battleBackgroundStorage";
import { addExperience } from "../utils/level";

type BattlePageProps = {
  characters: Character[];
  setup: BattleSetup;
  onBattleResult: (result: BattleResult) => void;
  onNavigate: (screen: "home" | "list" | "battleSetup") => void;
};

type HitEffectState = {
  id: string;
  target: "player" | "cpu";
  critical: boolean;
};

const maxLogCount = 8;
const attackCooldownMs = 450;

const createLog = (current: string[], next: string[]) => [...next, ...current].slice(0, maxLogCount);

const createId = (prefix: string) => {
  if (window.crypto?.randomUUID) {
    return `${prefix}-${window.crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

export default function BattlePage({ characters, setup, onBattleResult, onNavigate }: BattlePageProps) {
  const player = characters.find((character) => character.id === setup.playerCharacterId);
  const cpuBase =
    characters.find((character) => character.id === setup.cpuCharacterId) ??
    cpuOnlyCharacters.find((character) => character.id === setup.cpuCharacterId);
  const cpuStats = useMemo(
    () => (cpuBase ? scaleCpuStats(cpuBase.stats, setup.difficulty) : null),
    [cpuBase, setup.difficulty],
  );
  const settings = difficultySettings[setup.difficulty];
  const computedPlayerMaxHp = player ? getBattleMaxHp(player.stats.hp) : 1;
  const computedCpuMaxHp = cpuStats ? getBattleMaxHp(cpuStats.hp) : 1;
  const [playerBattleMaxHp, setPlayerBattleMaxHp] = useState(computedPlayerMaxHp);
  const [cpuBattleMaxHp, setCpuBattleMaxHp] = useState(computedCpuMaxHp);
  const [playerHp, setPlayerHp] = useState(computedPlayerMaxHp);
  const [cpuHp, setCpuHp] = useState(computedCpuMaxHp);
  const [logs, setLogs] = useState<string[]>(["バトル開始！"]);
  const [statusMessage, setStatusMessage] = useState("バトル開始！");
  const [mashBonus, setMashBonus] = useState(0);
  const [result, setResult] = useState<BattleResult | null>(null);
  const [showResultPanel, setShowResultPanel] = useState(false);
  const [playerAnimation, setPlayerAnimation] = useState<FighterAnimationState>("idle");
  const [cpuAnimation, setCpuAnimation] = useState<FighterAnimationState>("idle");
  const [damagePopups, setDamagePopups] = useState<DamagePopup[]>([]);
  const [hitEffects, setHitEffects] = useState<HitEffectState[]>([]);
  const [backgroundImage, setBackgroundImage] = useState(getBattleBackground);
  const [isCoolingDown, setIsCoolingDown] = useState(false);
  const endedRef = useRef(false);
  const lastAttackAtRef = useRef(0);
  const mashBonusRef = useRef(0);
  const cooldownTimerRef = useRef<number | null>(null);

  const resetAnimations = useCallback(() => {
    if (!endedRef.current) {
      setPlayerAnimation("idle");
      setCpuAnimation("idle");
    }
  }, []);

  useEffect(() => {
    setPlayerBattleMaxHp(computedPlayerMaxHp);
    setCpuBattleMaxHp(computedCpuMaxHp);
    setPlayerHp(computedPlayerMaxHp);
    setCpuHp(computedCpuMaxHp);
    setLogs(["バトル開始！"]);
    setStatusMessage("バトル開始！");
    setResult(null);
    setShowResultPanel(false);
    setMashBonus(0);
    setPlayerAnimation("idle");
    setCpuAnimation("idle");
    setDamagePopups([]);
    setHitEffects([]);
    setBackgroundImage(getBattleBackground());
    setIsCoolingDown(false);
    mashBonusRef.current = 0;
    endedRef.current = false;
    lastAttackAtRef.current = 0;
  }, [setup.cpuCharacterId, setup.difficulty, setup.playerCharacterId]);

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) {
        window.clearTimeout(cooldownTimerRef.current);
      }
    };
  }, []);

  const finishBattle = useCallback(
    (outcome: "win" | "lose") => {
      if (!player || endedRef.current) {
        return;
      }

      endedRef.current = true;
      const expGained = outcome === "win" ? settings.winExp : settings.loseExp;
      const levelResult = addExperience(player, expGained);
      const nextResult: BattleResult = {
        outcome,
        expGained,
        leveledUp: levelResult.leveledUp,
        levelBefore: levelResult.levelBefore,
        levelAfter: levelResult.levelAfter,
        statGains: levelResult.statGains,
        updatedCharacter: levelResult.character,
      };

      setStatusMessage(outcome === "win" ? "勝利！" : "敗北……");
      setPlayerAnimation(outcome === "win" ? "win" : "lose");
      setCpuAnimation(outcome === "win" ? "lose" : "win");
      setLogs((current) => createLog(current, [outcome === "win" ? "勝利！" : "敗北……"]));
      setResult(nextResult);
      onBattleResult(nextResult);
      window.setTimeout(() => setShowResultPanel(true), 1700);
    },
    [onBattleResult, player, settings.loseExp, settings.winExp],
  );

  const addVisualHit = useCallback((target: "player" | "cpu", amount: number, critical: boolean) => {
    const popupId = createId("damage");
    const effectId = createId("hit");

    setDamagePopups((current) => [
      ...current,
      {
        id: popupId,
        target,
        amount,
        critical,
        createdAt: Date.now(),
      },
    ]);
    setHitEffects((current) => [...current, { id: effectId, target, critical }]);
    window.setTimeout(
      () => setDamagePopups((current) => current.filter((popup) => popup.id !== popupId)),
      1100,
    );
    window.setTimeout(
      () => setHitEffects((current) => current.filter((effect) => effect.id !== effectId)),
      520,
    );
  }, []);

  const executeCpuAttack = useCallback(() => {
    if (!player || !cpuBase || !cpuStats || endedRef.current) {
      return;
    }

    const attackResult = calculateDamage({
      attackerStats: cpuStats,
      defenderStats: player.stats,
      attackerLevel: cpuBase.level,
      defenderMaxHp: playerBattleMaxHp,
      mashBonus: 0,
    });

    setCpuAnimation("attack");
    setPlayerAnimation("hit");
    addVisualHit("player", attackResult.damage, attackResult.critical);
    setStatusMessage(attackResult.critical ? "CPUのクリティカル！" : "CPUのこうげき！");
    setLogs((current) =>
      createLog(current, [
        `${cpuBase.name}のこうげき！`,
        `${player.name}に${attackResult.damage}ダメージ！`,
        ...(attackResult.critical ? ["クリティカル！"] : []),
      ]),
    );

    setPlayerHp((currentHp) => {
      const nextHp = Math.max(0, currentHp - attackResult.damage);
      if (nextHp <= 0) {
        finishBattle("lose");
      }
      return nextHp;
    });
    window.setTimeout(resetAnimations, 620);
  }, [addVisualHit, cpuBase, cpuStats, finishBattle, player, playerBattleMaxHp, resetAnimations]);

  const attack = useCallback(() => {
    if (!player || !cpuStats || endedRef.current || result) {
      return;
    }

    const now = Date.now();
    mashBonusRef.current = Math.min(0.2, mashBonusRef.current + 0.03);
    setMashBonus(mashBonusRef.current);

    if (now - lastAttackAtRef.current < attackCooldownMs) {
      return;
    }

    lastAttackAtRef.current = now;
    setIsCoolingDown(true);

    if (cooldownTimerRef.current) {
      window.clearTimeout(cooldownTimerRef.current);
    }

    cooldownTimerRef.current = window.setTimeout(() => {
      setIsCoolingDown(false);
      cooldownTimerRef.current = null;
    }, attackCooldownMs);

    const attackResult = calculateDamage({
      attackerStats: player.stats,
      defenderStats: cpuStats,
      attackerLevel: player.level,
      defenderMaxHp: cpuBattleMaxHp,
      mashBonus: mashBonusRef.current,
    });

    setPlayerAnimation("attack");
    setCpuAnimation("hit");
    addVisualHit("cpu", attackResult.damage, attackResult.critical);
    setStatusMessage(attackResult.critical ? "クリティカル！" : "こうげき！");
    setLogs((current) =>
      createLog(current, [
        `${player.name}がこうげき！`,
        `CPUに${attackResult.damage}ダメージ！`,
        ...(attackResult.critical ? ["クリティカル！"] : []),
      ]),
    );

    setCpuHp((currentHp) => {
      const nextHp = Math.max(0, currentHp - attackResult.damage);
      if (nextHp <= 0) {
        finishBattle("win");
      }
      return nextHp;
    });
    window.setTimeout(resetAnimations, 620);
  }, [addVisualHit, cpuBattleMaxHp, cpuStats, finishBattle, player, resetAnimations, result]);

  useEffect(() => {
    if (!player || !cpuBase || !cpuStats || result) {
      return;
    }

    const cpuTimer = window.setInterval(executeCpuAttack, settings.attackIntervalMs);
    const mashTimer = window.setInterval(() => {
      if (endedRef.current) {
        return;
      }

      mashBonusRef.current = Math.max(0, mashBonusRef.current - 0.02);
      setMashBonus(mashBonusRef.current);
    }, 500);

    return () => {
      window.clearInterval(cpuTimer);
      window.clearInterval(mashTimer);
    };
  }, [cpuBase, cpuStats, executeCpuAttack, player, result, settings.attackIntervalMs]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space" && event.code !== "Enter") {
        return;
      }

      const target = event.target;

      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLButtonElement
      ) {
        return;
      }

      event.preventDefault();
      attack();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [attack]);

  if (!player || !cpuBase || !cpuStats) {
    return (
      <main className="page">
        <section className="empty-state">
          <h1>バトルを開始できません</h1>
          <p>選択したキャラクターが見つかりませんでした。</p>
          <button className="primary-button" type="button" onClick={() => onNavigate("battleSetup")}>
            対戦準備へ戻る
          </button>
        </section>
      </main>
    );
  }

  const tensionMax = mashBonus >= 0.2;

  return (
    <main className="page battle-page">
      <div className="battle-header">
        <div>
          <p className="eyebrow">Arena Battle</p>
          <h1>CPU戦</h1>
        </div>
        <button className="ghost-button" type="button" onClick={() => onNavigate("battleSetup")}>
          準備へ戻る
        </button>
      </div>

      <BattleHud
        playerName={player.name}
        playerLevel={player.level}
        playerHp={playerHp}
        playerMaxHp={playerBattleMaxHp}
        cpuName={cpuBase.name}
        cpuLevel={cpuBase.level}
        cpuHp={cpuHp}
        cpuMaxHp={cpuBattleMaxHp}
        difficulty={setup.difficulty}
      />

      <BattleStage
        backgroundImage={backgroundImage}
        player={player}
        cpu={cpuBase}
        playerAnimation={playerAnimation}
        cpuAnimation={cpuAnimation}
        damagePopups={damagePopups}
        hitEffects={hitEffects}
        statusMessage={statusMessage}
        result={result}
        isTensionMax={tensionMax}
      />

      <div className="battle-controls">
        <TensionGauge mashBonus={mashBonus} />
        <button
          className={[
            "attack-button",
            isCoolingDown ? "is-cooling" : "",
            tensionMax ? "is-tension-max" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          type="button"
          onClick={attack}
          disabled={Boolean(result)}
          aria-label="こうげき。SpaceキーまたはEnterキーでも実行できます。"
        >
          <span>こうげき</span>
        </button>
      </div>

      <details className="detail-log">
        <summary>詳細ログ</summary>
        <BattleLog logs={logs} />
      </details>

      {result && showResultPanel ? (
        <section className={result.outcome === "win" ? "result-banner is-win" : "result-banner is-lose"}>
          <p className="eyebrow">Battle Result</p>
          <h2>{result.outcome === "win" ? "勝利！" : "敗北……"}</h2>
          <p>{result.expGained}経験値を獲得しました。</p>
          {result.leveledUp ? (
            <div className="level-up-box">
              <h3>レベルアップ！ Lv.{result.levelBefore} → Lv.{result.levelAfter}</h3>
              <StatPanel stats={result.statGains} />
            </div>
          ) : (
            <p>次の勝負でさらに成長しましょう。</p>
          )}
          <div className="result-actions">
            <button className="primary-button" type="button" onClick={() => onNavigate("battleSetup")}>
              もう一度戦う
            </button>
            <button className="secondary-button" type="button" onClick={() => onNavigate("list")}>
              キャラクター一覧へ戻る
            </button>
            <button className="ghost-button" type="button" onClick={() => onNavigate("home")}>
              ホームへ戻る
            </button>
          </div>
        </section>
      ) : null}
    </main>
  );
}
