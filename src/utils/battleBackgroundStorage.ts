export const BATTLE_BACKGROUND_STORAGE_KEY = "drawing-battle-arena.battle-background.v1";

export const DEFAULT_BATTLE_BACKGROUND_URL = `${import.meta.env.BASE_URL}images/default-battle-bg.png`;

const allowedTypes = new Set(["image/png", "image/jpeg", "image/webp"]);
const maxWidth = 1600;
const maxHeight = 900;

export function getBattleBackground(): string {
  try {
    return window.localStorage.getItem(BATTLE_BACKGROUND_STORAGE_KEY) || DEFAULT_BATTLE_BACKGROUND_URL;
  } catch {
    return DEFAULT_BATTLE_BACKGROUND_URL;
  }
}

export function saveBattleBackground(dataUrl: string): boolean {
  try {
    window.localStorage.setItem(BATTLE_BACKGROUND_STORAGE_KEY, dataUrl);
    return true;
  } catch {
    return false;
  }
}

export function resetBattleBackground(): void {
  try {
    window.localStorage.removeItem(BATTLE_BACKGROUND_STORAGE_KEY);
  } catch {
    // localStorageが使えない環境でも、初期背景表示へ戻せるようにします。
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("画像の読み込みに失敗しました。"));
      }
    });
    reader.addEventListener("error", () => reject(new Error("画像の読み込みに失敗しました。")));
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", () => reject(new Error("画像を表示できませんでした。")));
    image.src = dataUrl;
  });
}

export async function resizeBackgroundImage(file: File): Promise<string> {
  if (!allowedTypes.has(file.type)) {
    throw new Error("png / jpg / jpeg / webp の画像を選んでください。");
  }

  const dataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(dataUrl);
  const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("画像の縮小処理を開始できませんでした。");
  }

  canvas.width = width;
  canvas.height = height;
  context.drawImage(image, 0, 0, width, height);

  return canvas.toDataURL("image/webp", 0.85);
}
