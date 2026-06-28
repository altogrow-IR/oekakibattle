import CharacterCard from "../components/CharacterCard";
import type { Character } from "../types/character";
import { deleteCharacter } from "../utils/characterStorage";

type CharacterListPageProps = {
  characters: Character[];
  onCharactersChanged: (characters: Character[]) => void;
  onNavigate: (screen: "home" | "draw" | "battleSetup") => void;
};

export default function CharacterListPage({
  characters,
  onCharactersChanged,
  onNavigate,
}: CharacterListPageProps) {
  const removeCharacter = (character: Character) => {
    if (!window.confirm(`${character.name}を削除しますか？`)) {
      return;
    }

    onCharactersChanged(deleteCharacter(character.id));
  };

  return (
    <main className="page">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Roster</p>
          <h1>キャラクター一覧</h1>
        </div>
        <button className="ghost-button" type="button" onClick={() => onNavigate("home")}>
          ホームへ
        </button>
      </div>

      {characters.length === 0 ? (
        <section className="empty-state">
          <h2>まだキャラクターがいません</h2>
          <p>まずは絵を描いて登録しましょう。</p>
          <button className="primary-button" type="button" onClick={() => onNavigate("draw")}>
            キャラクターを描く
          </button>
        </section>
      ) : (
        <>
          <div className="list-actions">
            <button className="primary-button" type="button" onClick={() => onNavigate("draw")}>
              新しく描く
            </button>
            <button className="secondary-button" type="button" onClick={() => onNavigate("battleSetup")}>
              CPUと対戦
            </button>
          </div>
          <section className="character-grid">
            {characters.map((character) => (
              <CharacterCard
                character={character}
                key={character.id}
                onDelete={removeCharacter}
              />
            ))}
          </section>
        </>
      )}
    </main>
  );
}
