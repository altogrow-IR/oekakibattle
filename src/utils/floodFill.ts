type RgbaColor = {
  r: number;
  g: number;
  b: number;
  a: number;
};

export type FloodFillResult =
  | { filled: true; pixelCount: number }
  | { filled: false; reason: "blank" | "same-color" | "out-of-bounds" };

const colorPattern = /^#([0-9a-f]{6})$/i;

export function getPixelColor(imageData: ImageData, x: number, y: number): RgbaColor {
  const index = (y * imageData.width + x) * 4;

  return {
    r: imageData.data[index],
    g: imageData.data[index + 1],
    b: imageData.data[index + 2],
    a: imageData.data[index + 3],
  };
}

export function setPixelColor(imageData: ImageData, x: number, y: number, color: RgbaColor) {
  const index = (y * imageData.width + x) * 4;

  imageData.data[index] = color.r;
  imageData.data[index + 1] = color.g;
  imageData.data[index + 2] = color.b;
  imageData.data[index + 3] = color.a;
}

export function isSimilarColor(a: RgbaColor, b: RgbaColor, tolerance: number): boolean {
  return (
    Math.abs(a.r - b.r) <= tolerance &&
    Math.abs(a.g - b.g) <= tolerance &&
    Math.abs(a.b - b.b) <= tolerance &&
    Math.abs(a.a - b.a) <= tolerance
  );
}

function parseHexColor(hexColor: string): RgbaColor {
  const match = hexColor.match(colorPattern);

  if (!match) {
    return { r: 31, g: 41, b: 55, a: 255 };
  }

  const value = Number.parseInt(match[1], 16);

  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
    a: 255,
  };
}

function isBlankCanvas(imageData: ImageData): boolean {
  for (let index = 3; index < imageData.data.length; index += 4) {
    if (imageData.data[index] !== 0) {
      return false;
    }
  }

  return true;
}

export function floodFillImageData(params: {
  imageData: ImageData;
  startX: number;
  startY: number;
  fillColor: string;
  tolerance?: number;
}): FloodFillResult {
  const { imageData, fillColor } = params;
  const startX = Math.floor(params.startX);
  const startY = Math.floor(params.startY);
  const tolerance = params.tolerance ?? 32;

  if (startX < 0 || startY < 0 || startX >= imageData.width || startY >= imageData.height) {
    return { filled: false, reason: "out-of-bounds" };
  }

  if (isBlankCanvas(imageData)) {
    return { filled: false, reason: "blank" };
  }

  const targetColor = getPixelColor(imageData, startX, startY);
  const nextColor = parseHexColor(fillColor);

  if (isSimilarColor(targetColor, nextColor, 0)) {
    return { filled: false, reason: "same-color" };
  }

  const visited = new Uint8Array(imageData.width * imageData.height);
  const stack: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];
  let pixelCount = 0;

  while (stack.length > 0) {
    const point = stack.pop();

    if (!point) {
      continue;
    }

    if (point.x < 0 || point.y < 0 || point.x >= imageData.width || point.y >= imageData.height) {
      continue;
    }

    const visitedIndex = point.y * imageData.width + point.x;

    if (visited[visitedIndex]) {
      continue;
    }

    visited[visitedIndex] = 1;

    if (!isSimilarColor(getPixelColor(imageData, point.x, point.y), targetColor, tolerance)) {
      continue;
    }

    setPixelColor(imageData, point.x, point.y, nextColor);
    pixelCount += 1;

    stack.push(
      { x: point.x + 1, y: point.y },
      { x: point.x - 1, y: point.y },
      { x: point.x, y: point.y + 1 },
      { x: point.x, y: point.y - 1 },
    );
  }

  return { filled: true, pixelCount };
}
