import { useRef, useState } from "react";
import DrawingCanvas, { type DrawingCanvasHandle } from "../components/DrawingCanvas";
import StatPanel from "../components/StatPanel";
import type { Character, CharacterPersonality, CharacterStats } from "../types/character";
import { analyzeDrawing } from "../utils/analyzeDrawing";
import { createCharacterId, saveNewCharacter } from "../utils/characterStorage";

type DrawPageProps = {
  onCharactersChanged: (characters: Character[]) => void;
  onNavigate: (screen: "home" | "list") => void;
};

export default function DrawPage({ onCharactersChanged, onNavigate }: DrawPageProps) {
  const canvasRef = useRef<DrawingCanvasHandle | null>(null);
  const [name, setName] = useState("");
  const [stats, setStats] = useState<CharacterStats | null>(null);
  const [personality, setPersonality] = useState<CharacterPersonality | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const resetAnalysis = () => {
    setStats(null);
    setPersonality(null);
    setPreviewUrl(null);
  };

  const analyze = () => {
    const trimmedName = name.trim();

    if (!trimmedName) {
      setMessage("キャラクター名を入力してください。");
      return;
    }

    const imageData = canvasRef.current?.getImageData();
    const dataUrl = canvasRef.current?.getResizedDataUrl();

    if (!imageData || !dataUrl) {
      setMessage("キャンバスの読み取りに失敗しました。もう一度お試しください。");
      return;
    }

    const result = analyzeDrawing(imageData);

    if (!result) {
      setMessage("まだ何も描かれていません。キャラクターを描いてから解析してください。");
      return;
    }

    setStats(result.stats);
    setPersonality(result.personality);
    setPreviewUrl(dataUrl);
    setMessage("");
  };

  const registerCharacter = () => {
    if (!stats || !previewUrl) {
      setMessage("先にステータス解析をしてください。");
      return;
    }

    const now = new Date().toISOString();
    const character: Character = {
      id: createCharacterId(),
      name: name.trim(),
      imageDataUrl: previewUrl,
      level: 1,
      exp: 0,
      stats,
      personality: personality ?? undefined,
      createdAt: now,
      updatedAt: now,
      hpScaleVersion: 2,
    };

    const result = saveNewCharacter(character);

    if (!result.ok) {
      setMessage(result.message);
      return;
    }

    onCharactersChanged(result.characters);
    onNavigate("list");
  };

  return (
    <main className="page">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">New Character</p>
          <h1>キャラクターを描く</h1>
        </div>
        <button className="ghost-button" type="button" onClick={() => onNavigate("home")}>
          ホームへ
        </button>
      </div>

      <section className="draw-layout">
        <div>
          <label className="name-field">
            キャラクター名
            <input
              type="text"
              value={name}
              maxLength={20}
              placeholder="例：アルトナイト"
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <DrawingCanvas ref={canvasRef} onCanvasChange={resetAnalysis} />
        </div>

        <aside className="confirm-panel">
          <h2>ステータス確認</h2>
          {previewUrl ? <img className="preview-image" src={previewUrl} alt="登録前プレビュー" /> : null}
          {stats ? (
            <>
              <StatPanel stats={stats} personality={personality ?? undefined} showPersonalityDetails />
              <p className="confirm-text">このキャラクターを登録しますか？</p>
              <button className="primary-button" type="button" onClick={registerCharacter}>
                キャラクター登録
              </button>
            </>
          ) : (
            <p className="empty-message">名前を入れて絵を描いたら、ステータス解析を押してください。</p>
          )}
          {message ? <p className="notice">{message}</p> : null}
          <button className="secondary-button full-width" type="button" onClick={analyze}>
            ステータス解析
          </button>
        </aside>
      </section>
    </main>
  );
}
