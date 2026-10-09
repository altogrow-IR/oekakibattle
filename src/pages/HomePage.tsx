import { useState } from 'react';
import type { Character } from '../types/character';
import ExperienceBar from '../components/ExperienceBar';
import { nextChallenge } from '../utils/progression';

type HomePageProps = {
  characters: Character[];
  onContinue: (character: Character) => void;
  onNavigate: (screen: "draw" | "list" | "battleSetup" | "settings") => void;
};

export default function HomePage({ characters, onNavigate, onContinue }: HomePageProps) {
  const [favoriteId, setFavoriteId] = useState(() => { try { return localStorage.getItem('drawing-battle-arena.favorite.v1') ?? ''; } catch { return ''; } });
  const favorite = characters.find(c => c.id === favoriteId) ?? characters[0];
  const challenge = favorite ? nextChallenge(favorite) : undefined;
  return (
    <main className="page home-page">
      <section className="hero">
        <div className="hero__content">
          <p className="eyebrow">描いた絵がそのまま戦士になる</p>
          <h1>ラクガキバトルアリーナ</h1>
          <p className="hero__lead">
            キャンバスに生まれたラクガキを登録して、CPUとのアリーナバトルへ挑みましょう。
          </p>
          <div className="hero__actions">
            <button className="primary-button" type="button" onClick={() => onNavigate("draw")}>
              キャラクターを描く
            </button>
            <button className="secondary-button" type="button" onClick={() => onNavigate("list")}>
              キャラクター一覧
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={() => onNavigate("battleSetup")}
            >
              CPUと対戦
            </button>
            <button className="ghost-button" type="button" onClick={() => onNavigate("settings")}>
              設定
            </button>
          </div>
          {favorite ? <section className="home-growth">
            <div className="home-growth__heading"><img src={favorite.imageDataUrl} alt={favorite.name} /><div><strong>{favorite.name} · Lv.{favorite.level}</strong><p>🏅 初勝利メダル {favorite.defeatedCpuIds?.length ?? 0} / 6</p></div></div>
            <label>ホームに表示するキャラ<select aria-label="お気に入りキャラクター" value={favorite.id} onChange={event => { setFavoriteId(event.target.value); try { localStorage.setItem('drawing-battle-arena.favorite.v1', event.target.value); } catch { /* The selection still works for this visit. */ } }}>{characters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <ExperienceBar character={favorite} />
            <p>{challenge ? `次の目標：${challenge.name}への初勝利！` : '全メダル獲得！ 難易度「つよい」に挑戦しよう'}</p>
            <button type="button" className="primary-button" onClick={() => onContinue(favorite)}>続きを遊ぶ</button>
          </section> : null}
        </div>
        <div className="arena-badge" aria-hidden="true">
          <span>DRAW</span>
          <strong>VS</strong>
          <span>BATTLE</span>
        </div>
      </section>

      <section className="how-to">
        <h2>遊び方</h2>
        <ul>
          <li>絵を描くとキャラクターになります</li>
          <li>絵の形からステータスが決まります</li>
          <li>キャラクターを選んでCPUと戦えます</li>
          <li>勝つと経験値がもらえてレベルアップします</li>
          <li>バトル中は「こうげき」ボタンを連打して戦います</li>
        </ul>
      </section>
    </main>
  );
}
