type HomePageProps = {
  onNavigate: (screen: "draw" | "list" | "battleSetup" | "settings") => void;
};

export default function HomePage({ onNavigate }: HomePageProps) {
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
