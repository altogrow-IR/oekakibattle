import { useRef, useState } from "react";
import DrawingCanvas, { type DrawingCanvasHandle } from "../components/DrawingCanvas";
import StatPanel from "../components/StatPanel";
import type { Character, CharacterPersonality, CharacterStats } from "../types/character";
import { analyzeDrawing } from "../utils/analyzeDrawing";
import { createCharacterId, saveNewCharacter } from "../utils/characterStorage";
import { loadDraft, saveDraft, clearDraft } from '../utils/draftStorage';
import type { DrawingAnalysis } from '../utils/analyzeDrawing';

type DrawPageProps = {
  onCharactersChanged: (characters: Character[]) => void;
  onNavigate: (screen: "home" | "list") => void;
};

export default function DrawPage({ onCharactersChanged, onNavigate }: DrawPageProps) {
  const canvasRef = useRef<DrawingCanvasHandle | null>(null);
  const [draft] = useState(loadDraft);
  const draftImageRef = useRef(draft?.image ?? '');
  const [name, setName] = useState(draft?.name ?? '');
  const [draftMessage, setDraftMessage] = useState(draft ? '保存した下書きを復元しました。' : '描きかけはこのブラウザに自動保存されます。');
  const [analysis, setAnalysis] = useState<DrawingAnalysis | null>(null);
  const [stats, setStats] = useState<CharacterStats | null>(null);
  const [personality, setPersonality] = useState<CharacterPersonality | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const resetAnalysis = () => {
    setStats(null);
    setPersonality(null);
    setPreviewUrl(null);
    setAnalysis(null);
    draftImageRef.current = canvasRef.current?.getDraftDataUrl() ?? draftImageRef.current;
    persistDraft(name);
  };

  const persistDraft = (nextName: string) => {
    const image = draftImageRef.current || canvasRef.current?.getDraftDataUrl();
    if (!image) return;
    setDraftMessage(saveDraft({ name: nextName, image }) ? '下書き保存済み' : '下書きを保存できません。この画面を閉じずに登録してください。');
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
    setAnalysis(result.analysis);
    setPreviewUrl(dataUrl);
    setMessage("");
    requestAnimationFrame(() => document.getElementById('drawing-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const registerCharacter = () => {
    if (!name.trim()) { setMessage('キャラクター名を入力してください。'); return; }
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
    if (!clearDraft()) setDraftMessage('登録できましたが下書きの削除に失敗しました。');
    onNavigate("list");
  };

  return (
    <main className="page draw-page">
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
              onChange={(event) => { setName(event.target.value); persistDraft(event.target.value); }}
            />
          </label>
          <DrawingCanvas ref={canvasRef} initialImage={draft?.image} onCanvasChange={resetAnalysis} onRestoreError={() => setDraftMessage('下書き画像を復元できませんでした。もう一度描いてください。')} />
          <p className="draft-status" role="status">{draftMessage}</p>
        </div>

        <aside className="confirm-panel" id="drawing-result">
          <h2>ステータス確認</h2>
          {previewUrl ? <img className="preview-image" src={previewUrl} alt="登録前プレビュー" /> : null}
          {stats ? (
            <>
              <StatPanel stats={stats} personality={personality ?? undefined} showPersonalityDetails />
              {analysis ? <div className="analysis-reasons"><h3>この絵の特徴</h3><ul><li>{analysis.aspectRatio < 0.8 ? '縦に長い形' : analysis.aspectRatio > 1.2 ? '横に広い形' : '縦横の大きさが近い形'}（縦横比 {analysis.aspectRatio.toFixed(2)}）</li><li>塗られた面積はキャンバスの {Math.round(analysis.fillRatio * 100)}% ・形の中の密度 {Math.round(analysis.density * 100)}%</li><li>解析した色の種類 {analysis.colorCount} ・左右対称度 {Math.round(analysis.symmetryScore * 100)}%</li></ul><p>形・密度・色・輪郭・重心を合わせて個性を決めています。細長い形はすばやさ、大きく密な形はHPやしゅび、多彩な色や細かい輪郭は会心の個性につながります。</p></div> : null}
              <p className="confirm-text">このキャラクターを登録しますか？</p>
              <button className="primary-button register-button" type="button" onClick={registerCharacter}>
                キャラクター登録
              </button>
            </>
          ) : (
            <p className="empty-message">名前を入れて絵を描いたら、ステータス解析を押してください。</p>
          )}
          {message ? <p className="notice">{message}</p> : null}
          <button className={stats ? 'secondary-button full-width' : 'secondary-button full-width analyze-button'} type="button" onClick={analyze}>
            {stats ? 'もう一度解析' : 'ステータス解析'}
          </button>
        </aside>
      </section>
    </main>
  );
}
