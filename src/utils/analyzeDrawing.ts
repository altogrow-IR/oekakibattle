import type { CharacterStats } from "../types/character";
import type { CharacterPersonality } from "../types/character";
import { determinePersonality, generateStatsFromPersonality } from "./statPersonality";

export type DrawingAnalysis = {
  drawnPixelCount: number;
  boundingBoxWidth: number;
  boundingBoxHeight: number;
  density: number;
  aspectRatio: number;
  colorCount: number;
  edgeComplexity: number;
  symmetryScore: number;
  fillRatio: number;
  sharpnessScore: number;
  verticalityScore: number;
  horizontalityScore: number;
  centerMassY: number;
  centerMassX: number;
};

export type DrawingAnalysisResult = {
  stats: CharacterStats;
  personality: CharacterPersonality;
  analysis: DrawingAnalysis;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function analyzeDrawing(imageData: ImageData): DrawingAnalysisResult | null {
  const { width, height, data } = imageData;
  const drawn = new Uint8Array(width * height);
  const colors = new Set<string>();
  let pixelCount = 0;
  let sumX = 0;
  let sumY = 0;
  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      const alpha = data[index + 3];

      if (alpha > 16) {
        drawn[y * width + x] = 1;
        pixelCount += 1;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
        sumX += x;
        sumY += y;

        const r = Math.floor(data[index] / 32);
        const g = Math.floor(data[index + 1] / 32);
        const b = Math.floor(data[index + 2] / 32);
        colors.add(`${r}-${g}-${b}`);
      }
    }
  }

  if (pixelCount === 0) {
    return null;
  }

  const boxWidth = maxX - minX + 1;
  const boxHeight = maxY - minY + 1;
  const boxArea = boxWidth * boxHeight;
  const totalArea = width * height;
  const density = pixelCount / boxArea;
  const aspectRatio = boxWidth / Math.max(1, boxHeight);

  let mirrorHits = 0;
  let mirrorChecks = 0;
  let perimeter = 0;
  let directionChanges = 0;
  let horizontalEdges = 0;
  let verticalEdges = 0;

  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      if (drawn[y * width + x] !== 1) {
        continue;
      }

      const mirroredX = minX + maxX - x;
      mirrorChecks += 1;
      if (drawn[y * width + mirroredX] === 1) {
        mirrorHits += 1;
      }

      const neighbors = [
        y === 0 ? 0 : drawn[(y - 1) * width + x],
        y === height - 1 ? 0 : drawn[(y + 1) * width + x],
        x === 0 ? 0 : drawn[y * width + x - 1],
        x === width - 1 ? 0 : drawn[y * width + x + 1],
      ];

      perimeter += neighbors.filter((neighbor) => neighbor === 0).length;
      horizontalEdges += (neighbors[2] === 0 ? 1 : 0) + (neighbors[3] === 0 ? 1 : 0);
      verticalEdges += (neighbors[0] === 0 ? 1 : 0) + (neighbors[1] === 0 ? 1 : 0);

      const diagonalNeighbors = [
        y === 0 || x === 0 ? 0 : drawn[(y - 1) * width + x - 1],
        y === 0 || x === width - 1 ? 0 : drawn[(y - 1) * width + x + 1],
        y === height - 1 || x === 0 ? 0 : drawn[(y + 1) * width + x - 1],
        y === height - 1 || x === width - 1 ? 0 : drawn[(y + 1) * width + x + 1],
      ];
      directionChanges += diagonalNeighbors.filter((neighbor) => neighbor === 0).length;
    }
  }

  const symmetry = mirrorChecks === 0 ? 0 : mirrorHits / mirrorChecks;
  const edgeComplexity = clamp(perimeter / Math.max(1, pixelCount * 1.8), 0, 1);
  const sharpnessScore = clamp(
    (perimeter + directionChanges * 0.35) / Math.max(1, pixelCount * 2.35),
    0,
    1,
  );
  const analysis: DrawingAnalysis = {
    drawnPixelCount: pixelCount,
    boundingBoxWidth: boxWidth,
    boundingBoxHeight: boxHeight,
    density,
    aspectRatio,
    colorCount: colors.size,
    edgeComplexity,
    symmetryScore: symmetry,
    fillRatio: pixelCount / totalArea,
    sharpnessScore,
    verticalityScore: clamp(boxHeight / Math.max(1, boxWidth) - 0.75, 0, 1),
    horizontalityScore: clamp(boxWidth / Math.max(1, boxHeight) - 0.75, 0, 1),
    centerMassY: sumY / pixelCount / height,
    centerMassX: sumX / pixelCount / width,
  };

  if (verticalEdges + horizontalEdges > 0) {
    analysis.verticalityScore = clamp(
      analysis.verticalityScore + verticalEdges / (verticalEdges + horizontalEdges) * 0.35,
      0,
      1,
    );
    analysis.horizontalityScore = clamp(
      analysis.horizontalityScore + horizontalEdges / (verticalEdges + horizontalEdges) * 0.35,
      0,
      1,
    );
  }

  const personality = determinePersonality(analysis);
  return {
    stats: generateStatsFromPersonality(analysis, personality),
    personality,
    analysis,
  };
}
