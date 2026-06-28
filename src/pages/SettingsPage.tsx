import { useEffect, useState } from "react";
import {
  getBattleBackground,
  resetBattleBackground,
  resizeBackgroundImage,
  saveBattleBackground,
} from "../utils/battleBackgroundStorage";

type SettingsPageProps = {
  onNavigate: (screen: "home") => void;
};

export default function SettingsPage({ onNavigate }: SettingsPageProps) {
  const [previewUrl, setPreviewUrl] = useState("");
  const [pendingDataUrl, setPendingDataUrl] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    setPreviewUrl(getBattleBackground());
  }, []);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    setMessage("");
    setError("");

    if (!file) {
      return;
    }

    setIsProcessing(true);

    try {
      const resized = await resizeBackgroundImage(file);
      setPendingDataUrl(resized);
      setPreviewUrl(resized);
      setMessage("保存前のプレビューを表示しています。");
    } catch (resizeError) {
      setError(resizeError instanceof Error ? resizeError.message : "画像を読み込めませんでした。");
      setPendingDataUrl(null);
    } finally {
      setIsProcessing(false);
      event.target.value = "";
    }
  };

  const handleSave = () => {
    if (!pendingDataUrl) {
      setError("保存する画像を選んでください。");
      setMessage("");
      return;
    }

    if (saveBattleBackground(pendingDataUrl)) {
      setMessage("背景を保存しました。");
      setError("");
      setPendingDataUrl(null);
    } else {
      setError("背景の保存に失敗しました。画像を小さくして再度お試しください。");
      setMessage("");
    }
  };

  const handleReset = () => {
    if (!window.confirm("バトル背景を初期背景に戻しますか？")) {
      return;
    }

    resetBattleBackground();
    setPreviewUrl(getBattleBackground());
    setPendingDataUrl(null);
    setMessage("初期背景に戻しました。");
    setError("");
  };

  return (
    <main className="page settings-page">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Stage Settings</p>
          <h1>設定</h1>
        </div>
        <button className="ghost-button" type="button" onClick={() => onNavigate("home")}>
          ホームへ戻る
        </button>
      </div>

      <section className="settings-panel">
        <div>
          <h2>バトル背景</h2>
          <p className="confirm-text">
            CPU戦のステージ背景を変更できます。画像は保存前に最大1600×900pxへ縮小されます。
          </p>
        </div>

        <div
          className="background-preview"
          style={{ backgroundImage: `url("${previewUrl}")` }}
          aria-label="現在のバトル背景プレビュー"
        />

        <label className="file-picker">
          <span>画像を選ぶ</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            disabled={isProcessing}
          />
        </label>

        {message ? <p className="success-message">{message}</p> : null}
        {error ? <p className="notice">{error}</p> : null}

        <div className="tool-actions">
          <button
            className="primary-button"
            type="button"
            onClick={handleSave}
            disabled={!pendingDataUrl || isProcessing}
          >
            保存
          </button>
          <button className="secondary-button" type="button" onClick={handleReset}>
            初期背景に戻す
          </button>
        </div>
      </section>
    </main>
  );
}
