import { useState } from 'react';
import type { BattleCharacter } from '../types/cpuCharacter';
import { getBattleCharacterImage } from '../types/cpuCharacter';
import StatPanel from './StatPanel';

function Portrait({ character }: { character: BattleCharacter }) {
  const [failed, setFailed] = useState(false);
  return failed ? <span aria-hidden="true">🎨</span> : <img src={getBattleCharacterImage(character)} alt="" onError={() => setFailed(true)} />;
}

export default function CharacterPicker({ characters, value, onChange, medals = [] }: { characters: BattleCharacter[]; value: string; onChange: (id: string) => void; medals?: string[] }) {
  const [query, setQuery] = useState('');
  const selected = characters.find(c => c.id === value);
  const filtered = characters.filter(c => c.name.includes(query.trim()));
  return <div className="character-picker">
    {characters.length > 8 ? <label>名前で探す<input value={query} onChange={e => setQuery(e.target.value)} placeholder="キャラクター名" /></label> : null}
    <div className="picker-list" aria-label="キャラクター選択">
      {filtered.map(character => <button type="button" key={character.id} aria-pressed={value === character.id} className={value === character.id ? 'picker-item is-selected' : 'picker-item'} onClick={() => onChange(character.id)}>
        <Portrait character={character} /><span><strong>{character.name}</strong><small>Lv.{character.level} {medals.includes(character.id) ? '🏅 初勝利済み' : ''}</small></span>
      </button>)}
      {!filtered.length ? <p>見つかりません。検索する名前を変えてください。</p> : null}
    </div>
    {selected ? <details className="picker-detail"><summary>{selected.name} の能力を見る</summary><StatPanel stats={selected.stats} personality={'personality' in selected ? selected.personality : undefined} compact /></details> : null}
  </div>;
}
