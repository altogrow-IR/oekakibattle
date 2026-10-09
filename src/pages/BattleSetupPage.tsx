import { useMemo, useState } from 'react';
import CharacterPicker from '../components/CharacterPicker';
import DifficultySelector from '../components/DifficultySelector';
import { cpuOnlyCharacters } from '../data/cpuOnlyCharacters';
import type { BattleDifficulty, BattleSetup } from '../types/battle';
import type { Character } from '../types/character';
import { sortUserCharacters, type CharacterSortType } from '../utils/sortCharacters';
import { difficultySettings, getBattleExperience } from '../utils/battle';
import { nextChallenge } from '../utils/progression';
import { getCpuBattleStyle } from '../data/cpuBattleStyles';

const KEY = 'drawing-battle-arena.setup.v1';
function loadSetup(): BattleSetup | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (value && typeof value === 'object' && 'playerCharacterId' in value && 'cpuCharacterId' in value && 'difficulty' in value && typeof value.playerCharacterId === 'string' && typeof value.cpuCharacterId === 'string' && (value.difficulty === 'easy' || value.difficulty === 'normal' || value.difficulty === 'hard')) return value as BattleSetup;
  } catch { /* Preferences are optional. */ }
  return null;
}

type Props = {
  characters: Character[];
  previousSetup: BattleSetup | null;
  saveBlocked: boolean;
  onStart: (setup: BattleSetup) => void;
  onNavigate: (screen: 'home' | 'draw' | 'list') => void;
};
export default function BattleSetupPage({ characters, previousSetup, saveBlocked, onStart, onNavigate }: Props) {
  const [previous] = useState(() => previousSetup ?? loadSetup());
  const [playerCharacterId, setPlayerCharacterId] = useState(characters.find(c => c.id === previous?.playerCharacterId)?.id ?? characters[0]?.id ?? '');
  const opponents = [...cpuOnlyCharacters, ...characters];
  const [cpuCharacterId, setCpuCharacterId] = useState(opponents.find(c => c.id === previous?.cpuCharacterId)?.id ?? cpuOnlyCharacters[0].id);
  const [difficulty, setDifficulty] = useState<BattleDifficulty>(previous?.difficulty ?? 'normal');
  const [sortType, setSortType] = useState<CharacterSortType>('created-desc');
  const sorted = useMemo(() => sortUserCharacters(characters, sortType), [characters, sortType]);
  const player = characters.find(c => c.id === playerCharacterId);
  const cpu = opponents.find(c => c.id === cpuCharacterId);
  const cpuStyle = getCpuBattleStyle(cpuCharacterId);
  const challenge = player ? nextChallenge(player) : undefined;
  if (!characters.length) return <main className="page"><section className="empty-state"><h1>CPU戦の準備</h1><p>まずは自分のキャラクターを描こう！</p><button className="primary-button" onClick={() => onNavigate('draw')}>キャラクターを描く</button><button className="ghost-button" onClick={() => onNavigate('home')}>ホームへ</button></section></main>;
  const start = () => {
    const setup = { playerCharacterId, cpuCharacterId, difficulty };
    try { localStorage.setItem(KEY, JSON.stringify(setup)); } catch { /* Keep preferences in App even if storage is unavailable. */ }
    onStart(setup);
  };
  return <main className="page setup-page">
    <div className="page-title-row"><h1>対戦準備</h1><button className="ghost-button" onClick={() => onNavigate('home')}>ホームへ</button></div>
    <div className="setup-columns">
      <section className="setup-block"><div className="setup-block__header"><h2>自分のキャラクター</h2><label className="sort-control">並び順<select value={sortType} onChange={e => setSortType(e.target.value as CharacterSortType)}><option value="created-desc">新しい順</option><option value="created-asc">古い順</option><option value="level-desc">レベルが高い順</option><option value="level-asc">レベルが低い順</option></select></label></div><CharacterPicker characters={sorted} value={playerCharacterId} onChange={setPlayerCharacterId} /></section>
      <section className="setup-block"><h2>対戦相手</h2>{challenge ? <button className="secondary-button" onClick={() => setCpuCharacterId(challenge.id)}>次の目標：{challenge.name}</button> : <p>🏅 全メダル獲得！</p>}<CharacterPicker characters={[...cpuOnlyCharacters, ...sorted]} value={cpuCharacterId} onChange={setCpuCharacterId} medals={player?.defeatedCpuIds} /></section>
    </div>
    <section className="setup-block"><h2>CPUの強さ</h2><DifficultySelector value={difficulty} onChange={setDifficulty} /><p className="cpu-style-hint"><strong>{cpuStyle.label}</strong>：{cpuStyle.hint}</p>{player && cpu ? <p className="match-summary">勝利 {getBattleExperience(difficultySettings[difficulty].winExp, player.level, cpu.level)} EXP{'isCpuOnly' in cpu && !player.defeatedCpuIds?.includes(cpu.id) ? ' ＋ 初勝利50 EXP・メダル' : ''}</p> : null}</section>
    <section className="setup-block setup-block--sticky setup-launch">{player && cpu ? <p className="match-summary">{player.name} VS {cpu.name}</p> : null}<button className="primary-button full-width" disabled={!player || !cpu || saveBlocked} onClick={start}>{saveBlocked ? '成長データの再保存が必要です' : 'バトル開始'}</button></section>
  </main>;
}
