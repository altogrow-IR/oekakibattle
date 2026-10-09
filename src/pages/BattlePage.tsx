import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import BattleHud from "../components/BattleHud";
import BattleLog from "../components/BattleLog";
import BattleStage from "../components/BattleStage";
import StatPanel from "../components/StatPanel";
import ExperienceBar from '../components/ExperienceBar';
import { nextChallenge } from '../utils/progression';
import BattleControls from "../components/BattleControls";
import { cpuOnlyCharacters } from "../data/cpuOnlyCharacters";
import { getCpuBattleStyle, getCpuMove } from '../data/cpuBattleStyles';
import type {
  BattleResult,
  BattleSetup,
  DamagePopup,
  FighterAnimationState,
  CpuCharge,
  CombatEffect,
} from "../types/battle";
import type { Character } from "../types/character";
import { battleRules, calculateDamage, difficultySettings, getBattleMaxHp, scaleCpuStats, getAttackInterval, getBattleExperience } from "../utils/battle";
import { getBattleBackground } from "../utils/battleBackgroundStorage";
import { addExperience } from "../utils/level";

type BattlePageProps = {
  characters: Character[];
  setup: BattleSetup;
  onBattleResult: (result: BattleResult) => void;
  onNavigate: (screen: "home" | "list" | "battleSetup") => void;
  onRematch: () => void;
  saveBlocked: boolean;
};

type HitEffectState = {
  id: string;
  target: "player" | "cpu";
  critical: boolean;
};

const maxLogCount = 8;

const createLog = (current: string[], next: string[]) => [...next, ...current].slice(0, maxLogCount);

const createId = (prefix: string) => {
  if (window.crypto?.randomUUID) {
    return `${prefix}-${window.crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

export default function BattlePage({ characters, setup, onBattleResult, onNavigate, onRematch, saveBlocked }: BattlePageProps) {
  const player = characters.find((character) => character.id === setup.playerCharacterId);
  const cpuBase =
    characters.find((character) => character.id === setup.cpuCharacterId) ??
    cpuOnlyCharacters.find((character) => character.id === setup.cpuCharacterId);
  const cpuStats = useMemo(
    () => (cpuBase ? scaleCpuStats(cpuBase.stats, setup.difficulty) : null),
    [cpuBase, setup.difficulty],
  );
  const settings = difficultySettings[setup.difficulty];
  const cpuStyle = getCpuBattleStyle(setup.cpuCharacterId);
  const attackCooldownMs = getAttackInterval(player?.stats.speed ?? 1, 450);
  const cpuIntervalMs = Math.round(getAttackInterval(cpuStats?.speed ?? 1, settings.attackIntervalMs) * cpuStyle.intervalMultiplier);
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
  const [cpuCharging, setCpuCharging] = useState(false);
  const [cpuCharge, setCpuCharge] = useState<CpuCharge | null>(null);
  const [combatEffect, setCombatEffect] = useState<CombatEffect | null>(null);
  const [guarding, setGuarding] = useState(false);
  const [guardReady, setGuardReady] = useState(true);
  const cpuChargingRef = useRef(false);
  const cpuAttackCountRef = useRef(0);
  const cpuMoveCycleRef = useRef(0);
  const chargeTokenRef = useRef(0);
  const guardUntilRef = useRef(0);
  const guardReadyAtRef = useRef(0);
  const endedRef = useRef(false);
  const playerHpRef = useRef(computedPlayerMaxHp);
  const cpuHpRef = useRef(computedCpuMaxHp);
  const timersRef = useRef<number[]>([]);
  const schedule = useCallback((callback: () => void, delay: number) => {
    const id = window.setTimeout(() => { timersRef.current = timersRef.current.filter(timer => timer !== id); callback(); }, delay);
    timersRef.current.push(id);
  }, []);
  const lastAttackAtRef = useRef(0);
  const mashBonusRef = useRef(0);
  const cooldownTimerRef = useRef<number | null>(null);

  const showCombatEffect = useCallback((kind: CombatEffect['kind'], label: string) => {
    const effect = { id: createId('combat'), kind, label };
    setCombatEffect(effect);
    schedule(() => setCombatEffect(current => current?.id === effect.id ? null : current), 900);
  }, [schedule]);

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
    cpuChargingRef.current = false;
    cpuAttackCountRef.current = 0;
    cpuMoveCycleRef.current = 0;
    guardUntilRef.current = 0;
    guardReadyAtRef.current = 0;
    setCpuCharging(false);
    setCpuCharge(null);
    setCombatEffect(null);
    setGuarding(false);
    setGuardReady(true);
  }, [setup.cpuCharacterId, setup.difficulty, setup.playerCharacterId]);

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) {
        window.clearTimeout(cooldownTimerRef.current);
      }
      timersRef.current.forEach(window.clearTimeout);
    };
  }, []);

  const finishBattle = useCallback(
    (outcome: "win" | "lose") => {
      if (!player || endedRef.current) {
        return;
      }

      endedRef.current = true;
      cpuChargingRef.current = false;
      chargeTokenRef.current += 1;
      setCpuCharging(false);
      setCpuCharge(null);
      setGuarding(false);
      setCombatEffect(null);
      const firstVictory = outcome === 'win' && Boolean(cpuBase && 'isCpuOnly' in cpuBase) && !player.defeatedCpuIds?.includes(setup.cpuCharacterId);
      const firstVictoryBonus = firstVictory ? 50 : 0;
      const expGained = (outcome === 'win' ? getBattleExperience(settings.winExp, player.level, cpuBase?.level ?? 1) : settings.loseExp) + firstVictoryBonus;
      const levelResult = addExperience(player, expGained);
      if (firstVictory) levelResult.character.defeatedCpuIds = [...(player.defeatedCpuIds ?? []), setup.cpuCharacterId];
      const nextResult: BattleResult = {
        outcome,
        expGained,
        leveledUp: levelResult.leveledUp,
        levelBefore: levelResult.levelBefore,
        levelAfter: levelResult.levelAfter,
        statGains: levelResult.statGains,
        updatedCharacter: levelResult.character,
        firstVictory,
        firstVictoryBonus,
      };

      setStatusMessage(outcome === "win" ? "勝利！" : "敗北……");
      setPlayerAnimation(outcome === "win" ? "win" : "lose");
      setCpuAnimation(outcome === "win" ? "lose" : "win");
      setLogs((current) => createLog(current, [outcome === "win" ? "勝利！" : "敗北……"]));
      setResult(nextResult);
      onBattleResult(nextResult);
      schedule(() => { setShowResultPanel(true); requestAnimationFrame(() => document.getElementById('battle-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); }, 1700);
    },
    [onBattleResult, player, cpuBase, setup.cpuCharacterId, settings.loseExp, settings.winExp, schedule],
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
    schedule(
      () => setDamagePopups((current) => current.filter((popup) => popup.id !== popupId)),
      1100,
    );
    schedule(
      () => setHitEffects((current) => current.filter((effect) => effect.id !== effectId)),
      520,
    );
  }, [schedule]);

  const executeCpuHit = useCallback((powerMultiplier: number, moveName?: string) => {
    if (!player || !cpuBase || !cpuStats || endedRef.current) {
      return;
    }

    const attackResult = calculateDamage({
      attackerStats: cpuStats,
      defenderStats: player.stats,
      attackerLevel: cpuBase.level,
      defenderMaxHp: playerBattleMaxHp,
      mashBonus: 0,
      powerMultiplier,
      damageMultiplier: Date.now() < guardUntilRef.current ? battleRules.guardMultiplier : 1,
    });

    setCpuAnimation("attack");
    const guarded = Date.now() < guardUntilRef.current;
    if (!guarded) setPlayerAnimation("hit");
    addVisualHit("player", attackResult.damage, attackResult.critical);
    setStatusMessage(guarded ? 'まもった！ ダメージ軽減！' : moveName ? `CPUの大技！ ${moveName}` : attackResult.critical ? "CPUのクリティカル！" : "CPUのこうげき！");
    if (guarded) showCombatEffect('guard-hit', 'ガード成功！');
    else if (moveName) showCombatEffect('cpu-special', moveName);
    setLogs((current) =>
      createLog(current, [
        `${cpuBase.name}の${moveName ?? 'こうげき'}！${guarded ? ' まもるで軽減！' : ''}`,
        `${player.name}に${attackResult.damage}ダメージ！`,
        ...(attackResult.critical ? ["クリティカル！"] : []),
      ]),
    );

    playerHpRef.current = Math.max(0, playerHpRef.current - attackResult.damage);
    setPlayerHp(playerHpRef.current);
    if (playerHpRef.current === 0) finishBattle('lose');
    schedule(resetAnimations, 620);
  }, [addVisualHit, cpuBase, cpuStats, finishBattle, player, playerBattleMaxHp, resetAnimations, schedule, showCombatEffect]);

  const executeCpuAttack = useCallback(() => {
    if (endedRef.current || cpuChargingRef.current) return;
    const move = getCpuMove(cpuStyle, cpuMoveCycleRef.current);
    if (cpuAttackCountRef.current >= move.normalAttacks) {
      cpuAttackCountRef.current = 0;
      cpuChargingRef.current = true;
      setCpuCharging(true);
      setStatusMessage(`CPUが大技をためている！ ${move.name}`);
      const token = ++chargeTokenRef.current;
      cpuMoveCycleRef.current += 1;
      setCpuCharge({ id: token, name: move.name, durationMs: move.chargeMs, hits: move.hitMultipliers.length });
      schedule(() => {
        if (endedRef.current || !cpuChargingRef.current || token !== chargeTokenRef.current) return;
        setCpuCharging(false);
        setCpuCharge(null);
        move.hitMultipliers.forEach((multiplier, index) => {
          const hit = () => {
            if (endedRef.current || !cpuChargingRef.current || token !== chargeTokenRef.current) return;
            executeCpuHit(multiplier, `${move.name}${move.hitMultipliers.length > 1 ? ` ${index + 1}/${move.hitMultipliers.length}` : ''}`);
            if (index === move.hitMultipliers.length - 1) cpuChargingRef.current = false;
          };
          if (index === 0) hit();
          else schedule(hit, index * move.hitGapMs);
        });
      }, move.chargeMs);
      return;
    }
    cpuAttackCountRef.current += 1;
    executeCpuHit(cpuStyle.normalMultiplier);
  }, [cpuStyle, executeCpuHit, schedule]);

  const guard = useCallback(() => {
    const now = Date.now();
    if (endedRef.current || now < guardReadyAtRef.current) return;
    guardUntilRef.current = now + battleRules.guardDurationMs;
    guardReadyAtRef.current = now + battleRules.guardCooldownMs;
    setGuarding(true);
    setGuardReady(false);
    schedule(() => setGuarding(false), battleRules.guardDurationMs);
    schedule(() => setGuardReady(true), battleRules.guardCooldownMs);
  }, [schedule]);

  const executePlayerAttack = useCallback((special: boolean) => {
    if (!player || !cpuStats || endedRef.current || result) {
      return;
    }

    const now = Date.now();
    if (special && mashBonusRef.current < battleRules.maxTension) return;
    if (!special) mashBonusRef.current = Math.min(battleRules.maxTension, mashBonusRef.current + battleRules.tensionPerTap);
    setMashBonus(mashBonusRef.current);

    if (now - lastAttackAtRef.current < attackCooldownMs) {
      return;
    }

    lastAttackAtRef.current = now;
    const interrupted = special && cpuChargingRef.current;
    if (special) {
      mashBonusRef.current = 0;
      setMashBonus(0);
      if (interrupted) {
        cpuChargingRef.current = false;
        chargeTokenRef.current += 1;
        setCpuCharging(false);
        setCpuCharge(null);
      }
    }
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
      powerMultiplier: special ? battleRules.specialMultiplier : 1,
    });

    setPlayerAnimation("attack");
    setCpuAnimation("hit");
    addVisualHit("cpu", attackResult.damage, attackResult.critical);
    if (special) showCombatEffect(interrupted ? 'interrupt' : 'special', interrupted ? '大技 BREAK！' : '必殺・ラクガキ斬り！');
    setStatusMessage(interrupted ? '必殺技！ CPUの大技を中断！' : special ? '必殺技！' : attackResult.critical ? "クリティカル！" : "こうげき！");
    setLogs((current) =>
      createLog(current, [
        `${player.name}の${special ? '必殺技' : 'こうげき'}！${interrupted ? ' CPUの大技を中断！' : ''}`,
        `CPUに${attackResult.damage}ダメージ！`,
        ...(attackResult.critical ? ["クリティカル！"] : []),
      ]),
    );

    cpuHpRef.current = Math.max(0, cpuHpRef.current - attackResult.damage);
    setCpuHp(cpuHpRef.current);
    if (cpuHpRef.current === 0) finishBattle('win');
    schedule(resetAnimations, 620);
  }, [addVisualHit, cpuBattleMaxHp, cpuStats, finishBattle, player, resetAnimations, result, attackCooldownMs, schedule, showCombatEffect]);

  const attack = useCallback(() => executePlayerAttack(false), [executePlayerAttack]);
  const specialAttack = useCallback(() => executePlayerAttack(true), [executePlayerAttack]);

  useEffect(() => {
    if (!player || !cpuBase || !cpuStats || result) {
      return;
    }

    const cpuTimer = window.setInterval(executeCpuAttack, cpuIntervalMs);
    const mashTimer = window.setInterval(() => {
      if (endedRef.current) {
        return;
      }

      // Full tension is held so the player can choose when to interrupt a big move.
      if (mashBonusRef.current >= battleRules.maxTension) return;
      mashBonusRef.current = Math.max(0, mashBonusRef.current - battleRules.tensionDecay);
      setMashBonus(mashBonusRef.current);
    }, 500);

    return () => {
      window.clearInterval(cpuTimer);
      window.clearInterval(mashTimer);
    };
  }, [cpuBase, cpuStats, executeCpuAttack, player, result, cpuIntervalMs]);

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

  const tensionMax = mashBonus >= battleRules.maxTension;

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
        guarding={guarding}
        cpuCharge={cpuCharge}
        combatEffect={combatEffect}
      />

      {!result ? <BattleControls tension={mashBonus} coolingDown={isCoolingDown}
        guarding={guarding} guardReady={guardReady} charging={cpuCharging}
        onAttack={attack} onSpecial={specialAttack} onGuard={guard} /> : null}
      {!result ? <p className="attack-guide">すばやさで攻撃間隔が変化 · 自分 {(attackCooldownMs / 1000).toFixed(2)}秒 / CPU {(cpuIntervalMs / 1000).toFixed(2)}秒</p> : null}

      <details className="detail-log">
        <summary>詳細ログ</summary>
        <p className="cpu-style-hint">{cpuStyle.label}：{cpuStyle.hint}</p>
        <BattleLog logs={logs} />
      </details>

      {result && showResultPanel ? (
        <section id="battle-result" className={result.outcome === "win" ? "result-banner is-win" : "result-banner is-lose"}>
          <p className="eyebrow">Battle Result</p>
          <h2>{result.outcome === "win" ? "勝利！" : "敗北……"}</h2>
          <p>{result.expGained}経験値を獲得しました。</p>
          {result.firstVictory ? <p className="medal-reward">🏅 {cpuBase.name} 初勝利！ メダル獲得・ボーナス {result.firstVictoryBonus} EXP</p> : null}
          <ExperienceBar character={result.updatedCharacter} />
          <p>{nextChallenge(result.updatedCharacter) ? `次の目標：${nextChallenge(result.updatedCharacter)?.name}に勝とう！` : '全メダル獲得！ 強い難易度にも挑戦しよう'}</p>
          {result.leveledUp ? (
            <div className="level-up-box">
              <h3>レベルアップ！ Lv.{result.levelBefore} → Lv.{result.levelAfter}</h3>
              <StatPanel stats={result.statGains} gains />
            </div>
          ) : (
            <p>次の勝負でさらに成長しましょう。</p>
          )}
          <div className="result-actions">
            <button className="primary-button" type="button" disabled={saveBlocked} onClick={onRematch}>
              同じ相手と再戦
            </button>
            <button className="secondary-button" type="button" onClick={() => onNavigate('battleSetup')}>相手を変える</button>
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
