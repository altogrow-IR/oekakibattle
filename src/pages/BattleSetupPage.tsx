import { useMemo, useState } from "react";
import CharacterCard from "../components/CharacterCard";
import DifficultySelector from "../components/DifficultySelector";
import { cpuOnlyCharacters } from "../data/cpuOnlyCharacters";
import type { BattleDifficulty, BattleSetup } from "../types/battle";
import type { Character } from "../types/character";
import type { CharacterSortType } from "../utils/sortCharacters";
import { sortUserCharacters } from "../utils/sortCharacters";

type BattleSetupPageProps = {
  characters: Character[];
  onStart: (setup: BattleSetup) => void;
  onNavigate: (screen: "home" | "draw" | "list") => void;
};

export default function BattleSetupPage({ characters, onStart, onNavigate }: BattleSetupPageProps) {
  const firstCharacterId = characters[0]?.id ?? "";
  const [playerCharacterId, setPlayerCharacterId] = useState(firstCharacterId);
  const [cpuCharacterId, setCpuCharacterId] = useState(cpuOnlyCharacters[0]?.id ?? firstCharacterId);
  const [difficulty, setDifficulty] = useState<BattleDifficulty>("normal");
  const [sortType, setSortType] = useState<CharacterSortType>("created-desc");
  const sortedCharacters = useMemo(() => sortUserCharacters(characters, sortType), [characters, sortType]);

  const canStart = useMemo(
    () =>
      characters.length > 0 &&
      characters.some((character) => character.id === playerCharacterId) &&
      (characters.some((character) => character.id === cpuCharacterId) ||
        cpuOnlyCharacters.some((character) => character.id === cpuCharacterId)),
    [characters, cpuCharacterId, playerCharacterId],
  );

  if (characters.length === 0) {
    return (
      <main className="page">
        <section className="empty-state">
          <h1>CPU戦の準備</h1>
          <p>キャラクターが1体もいないため、まだCPU戦に進めません。</p>
          <button className="primary-button" type="button" onClick={() => onNavigate("draw")}>
            キャラクターを描く
          </button>
          <button className="ghost-button" type="button" onClick={() => onNavigate("home")}>
            ホームへ
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">CPU Battle</p>
          <h1>対戦準備</h1>
        </div>
        <button className="ghost-button" type="button" onClick={() => onNavigate("home")}>
          ホームへ
        </button>
      </div>

      <section className="setup-block">
        <div className="setup-block__header">
          <h2>自分のキャラクター</h2>
          <label className="sort-control">
            並び順
            <select
              value={sortType}
              onChange={(event) => setSortType(event.target.value as CharacterSortType)}
            >
              <option value="level-desc">レベルが高い順</option>
              <option value="level-asc">レベルが低い順</option>
              <option value="created-desc">作成が新しい順</option>
              <option value="created-asc">作成が古い順</option>
            </select>
          </label>
        </div>
        <div className="character-grid">
          {sortedCharacters.map((character) => (
            <CharacterCard
              character={character}
              key={`player-${character.id}`}
              selected={playerCharacterId === character.id}
              onSelect={() => setPlayerCharacterId(character.id)}
            />
          ))}
        </div>
      </section>

      <section className="setup-block">
        <h2>CPUのキャラクター</h2>
        <div className="character-grid">
          {cpuOnlyCharacters.map((character) => (
            <CharacterCard
              character={character}
              key={`cpu-only-${character.id}`}
              selected={cpuCharacterId === character.id}
              onSelect={() => setCpuCharacterId(character.id)}
            />
          ))}
          {sortedCharacters.map((character) => (
            <CharacterCard
              character={character}
              key={`cpu-${character.id}`}
              selected={cpuCharacterId === character.id}
              onSelect={() => setCpuCharacterId(character.id)}
            />
          ))}
        </div>
      </section>

      <section className="setup-block setup-block--sticky">
        <h2>CPUの強さ</h2>
        <DifficultySelector value={difficulty} onChange={setDifficulty} />
        <button
          className="primary-button full-width"
          type="button"
          disabled={!canStart}
          onClick={() => onStart({ playerCharacterId, cpuCharacterId, difficulty })}
        >
          バトル開始
        </button>
      </section>
    </main>
  );
}
