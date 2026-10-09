export type CharacterStats = {
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  critical: number;
};

export type CharacterPersonality =
  | "power"
  | "tank"
  | "speed"
  | "critical"
  | "balanced"
  | "tricky";

export type Character = {
  id: string;
  name: string;
  imageDataUrl: string;
  level: number;
  exp: number;
  stats: CharacterStats;
  personality?: CharacterPersonality;
  createdAt?: string;
  updatedAt?: string;
  hpScaleVersion?: number;
  defeatedCpuIds?: string[];
};
