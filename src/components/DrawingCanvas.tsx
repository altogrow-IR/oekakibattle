import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { floodFillImageData } from "../utils/floodFill";

export type DrawingCanvasHandle = {
  getImageData: () => ImageData | null;
  getResizedDataUrl: () => string | null;
  clear: () => void;
  getDraftDataUrl: () => string | null;
};

const CANVAS_SIZE = 512;
const SAVE_SIZE = 256;
const FILL_TOLERANCE = 32;
const MAX_UNDO_HISTORY = 30;
const colors = [
  { label: "黒", value: "#1f2937" },
  { label: "白", value: "#ffffff" },
  { label: "グレー", value: "#9ca3af" },
  { label: "赤", value: "#e11d48" },
  { label: "濃い赤", value: "#991b1b" },
  { label: "ピンク", value: "#f472b6" },
  { label: "薄ピンク", value: "#fbcfe8" },
  { label: "オレンジ", value: "#f97316" },
  { label: "黄色", value: "#facc15" },
  { label: "薄黄色", value: "#fef08a" },
  { label: "黄緑", value: "#a3e635" },
  { label: "緑", value: "#22c55e" },
  { label: "エメラルド", value: "#10b981" },
  { label: "水色", value: "#38bdf8" },
  { label: "青", value: "#2563eb" },
  { label: "紺色", value: "#1e3a8a" },
  { label: "紫", value: "#8b5cf6" },
  { label: "ラベンダー", value: "#c4b5fd" },
  { label: "茶色", value: "#92400e" },
  { label: "こげ茶", value: "#4a2c16" },
  { label: "肌色", value: "#fdba74" },
  { label: "金色", value: "#d4af37" },
  { label: "銀色", value: "#c0c0c0" },
  { label: "クリーム色", value: "#fff7c2" },
] as const;
type DrawingTool = "pen" | "eraser" | "fill";

type DrawingCanvasProps = {
  onCanvasChange?: () => void;
  initialImage?: string;
  onRestoreError?: () => void;
};

const getCanvasPoint = (canvas: HTMLCanvasElement, event: React.PointerEvent<HTMLCanvasElement>) => {
  const rect = canvas.getBoundingClientRect();

  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
};

const prepareContext = (
  context: CanvasRenderingContext2D,
  color: string,
  brushSize: number,
  tool: DrawingTool,
) => {
  context.lineCap = "round";
  context.lineJoin = "round";
  context.lineWidth = brushSize;
  context.strokeStyle = color;
  context.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
};

const isTypingTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return Boolean(
    target.closest("input, textarea, select") ||
      target.isContentEditable ||
      target.closest("[contenteditable='true']"),
  );
};

const cloneImageData = (imageData: ImageData) =>
  new ImageData(new Uint8ClampedArray(imageData.data), imageData.width, imageData.height);

const DrawingCanvas = forwardRef<DrawingCanvasHandle, DrawingCanvasProps>(function DrawingCanvas(
  { onCanvasChange, initialImage, onRestoreError },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const [color, setColor] = useState<string>(colors[0].value);
  const [brushSize, setBrushSize] = useState(18);
  const [tool, setTool] = useState<DrawingTool>("pen");
  const [toolMessage, setToolMessage] = useState("");
  const [canUndo, setCanUndo] = useState(false);
  const [expandedColors, setExpandedColors] = useState(false);
  const readyRef = useRef(!initialImage);

  useEffect(() => {
    if (!initialImage) return;
    let active = true;
    const image = new Image();
    image.onload = () => {
      if (!active) return;
      const context = canvasRef.current?.getContext('2d');
      if (context) { context.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE); context.drawImage(image, 0, 0, CANVAS_SIZE, CANVAS_SIZE); }
      readyRef.current = true;
    };
    image.onerror = () => { if (active) { readyRef.current = true; onRestoreError?.(); } };
    image.src = initialImage;
    return () => { active = false; };
  }, [initialImage]);

  const updateCanUndo = () => {
    setCanUndo(historyRef.current.length > 0);
  };

  const pushSnapshot = (snapshot: ImageData) => {
    historyRef.current.push(snapshot);

    if (historyRef.current.length > MAX_UNDO_HISTORY) {
      historyRef.current.shift();
    }

    updateCanUndo();
  };

  const saveSnapshot = () => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });

    if (!canvas || !context) {
      return;
    }

    pushSnapshot(context.getImageData(0, 0, canvas.width, canvas.height));
  };

  const undo = () => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    const previous = historyRef.current.pop();

    if (!canvas || !context || !previous) {
      updateCanUndo();
      return;
    }

    context.putImageData(previous, 0, 0);
    updateCanUndo();
    setToolMessage("");
    onCanvasChange?.();
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!canUndo || event.key.toLowerCase() !== "z" || (!event.ctrlKey && !event.metaKey)) {
        return;
      }

      if (event.shiftKey || event.altKey || isTypingTarget(event.target)) {
        return;
      }

      event.preventDefault();
      undo();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canUndo, onCanvasChange]);

  useImperativeHandle(ref, () => ({
    getDraftDataUrl: () => readyRef.current ? canvasRef.current?.toDataURL('image/png') ?? null : null,
    getImageData: () => {
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d", { willReadFrequently: true });
      return canvas && context ? context.getImageData(0, 0, canvas.width, canvas.height) : null;
    },
    getResizedDataUrl: () => {
      const canvas = canvasRef.current;

      if (!canvas) {
        return null;
      }

      const exportCanvas = document.createElement("canvas");
      exportCanvas.width = SAVE_SIZE;
      exportCanvas.height = SAVE_SIZE;
      const exportContext = exportCanvas.getContext("2d");

      if (!exportContext) {
        return null;
      }

      exportContext.clearRect(0, 0, SAVE_SIZE, SAVE_SIZE);
      exportContext.drawImage(canvas, 0, 0, SAVE_SIZE, SAVE_SIZE);
      return exportCanvas.toDataURL("image/png");
    },
    clear: () => {
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d");
      if (canvas && context) {
        context.clearRect(0, 0, canvas.width, canvas.height);
      }
    },
  }));

  const startDrawing = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });

    if (!canvas || !context || !readyRef.current || isDrawingRef.current) {
      return;
    }

    event.preventDefault();
    const point = getCanvasPoint(canvas, event);

    if (tool === "fill") {
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const beforeFill = cloneImageData(imageData);
      const result = floodFillImageData({
        imageData,
        startX: point.x,
        startY: point.y,
        fillColor: color,
        tolerance: FILL_TOLERANCE,
      });

      if (result.filled) {
        pushSnapshot(beforeFill);
        context.putImageData(imageData, 0, 0);
        setToolMessage("");
        onCanvasChange?.();
      } else if (result.reason === "blank") {
        setToolMessage("まだ線が描かれていません。先に絵を描いてください。");
      }

      return;
    }

    canvas.setPointerCapture(event.pointerId);
    saveSnapshot();
    prepareContext(context, color, brushSize, tool);
    context.beginPath();
    context.moveTo(point.x, point.y);
    context.lineTo(point.x, point.y);
    context.stroke();
    lastPointRef.current = point;
    isDrawingRef.current = true;
  };

  const draw = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context || !isDrawingRef.current) {
      return;
    }

    event.preventDefault();
    const point = getCanvasPoint(canvas, event);
    const lastPoint = lastPointRef.current ?? point;
    prepareContext(context, color, brushSize, tool);
    context.beginPath();
    context.moveTo(lastPoint.x, lastPoint.y);
    context.lineTo(point.x, point.y);
    context.stroke();
    lastPointRef.current = point;
  };

  const stopDrawing = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (canvas?.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }

    isDrawingRef.current = false;
    lastPointRef.current = null;
    onCanvasChange?.();
  };

  const clearCanvas = () => {
    if (!window.confirm("キャンバスを全消ししますか？")) {
      return;
    }

    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (canvas && context) {
      saveSnapshot();
      context.clearRect(0, 0, canvas.width, canvas.height);
      onCanvasChange?.();
    }
  };

  return (
    <div className="drawing-tool">
      <div className="canvas-shell">
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="drawing-canvas"
          aria-label="キャラクターを描くキャンバス"
          onPointerDown={startDrawing}
          onPointerMove={draw}
          onPointerUp={stopDrawing}
          onPointerCancel={stopDrawing}
          onPointerLeave={(event) => {
            if (isDrawingRef.current) {
              stopDrawing(event);
            }
          }}
        />
      </div>

      <div className="tool-panel">
        <div className="color-row" aria-label="色変更">
          {(expandedColors ? colors : [colors[0], colors[1], colors[3], colors[5], colors[7], colors[8], colors[11], colors[14]]).map((item) => (
            <button
              className={[
                "color-swatch",
                color === item.value && tool !== "eraser" ? "is-active" : "",
                item.value === "#ffffff" ? "color-swatch--white" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              key={item.value}
              type="button"
              title={item.label}
              style={{ backgroundColor: item.value }}
              onClick={() => {
                setColor(item.value);
                if (tool === 'eraser') setTool("pen");
              }}
              aria-label={`${item.label}を選択`}
              aria-pressed={color === item.value && tool !== 'eraser'}
            />
          ))}
        </div>
        <button type="button" className="ghost-button palette-toggle" aria-expanded={expandedColors} onClick={() => setExpandedColors(value => !value)}>{expandedColors ? '色をたたむ' : 'すべての色を見る'}</button>

        <div className="tool-mode-row" aria-label="ツール切り替え">
          <button
            className={tool === "pen" ? "secondary-button is-active" : "secondary-button"}
            type="button"
            onClick={() => setTool("pen")}
          >
            ペン
          </button>
          <button
            className={tool === "eraser" ? "secondary-button is-active" : "secondary-button"}
            type="button"
            onClick={() => setTool("eraser")}
          >
            消しゴム
          </button>
          <button
            className={tool === "fill" ? "secondary-button is-active" : "secondary-button"}
            type="button"
            onClick={() => setTool("fill")}
          >
            塗りつぶし
          </button>
        </div>

        <details className="tool-hint"><summary>塗りつぶしのコツ</summary><p>線で囲ってから塗りつぶすときれいにぬれます。</p></details>
        {toolMessage ? <p className="notice">{toolMessage}</p> : null}

        <label className="range-control">
          線の太さ
          <input
            type="range"
            min="4"
            max="48"
            value={brushSize}
            onChange={(event) => setBrushSize(Number(event.target.value))}
          />
          <span>{brushSize}px</span>
        </label>

        <div className="tool-actions">
          <button className="secondary-button" type="button" onClick={undo} disabled={!canUndo}>
            ↶ 戻す
          </button>
          <button className="danger-button" type="button" onClick={clearCanvas}>
            全消し
          </button>
        </div>
      </div>
    </div>
  );
});

export default DrawingCanvas;
