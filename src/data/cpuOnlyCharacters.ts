import type { CpuOnlyCharacter } from "../types/cpuCharacter";

const baseUrl = import.meta.env.BASE_URL.endsWith("/")
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

function getCpuImageUrl(level: number): string {
  return `${baseUrl}cpu-characters/level-${level}/character.png`;
}

export const cpuOnlyCharacters: CpuOnlyCharacter[] = [
  {
    id: "cpu-lv-5",
    name: "わかばスライム",
    imageUrl: getCpuImageUrl(5),
    level: 5,
    exp: 0,
    stats: { hp: 330, attack: 55, defense: 45, speed: 45, critical: 8 },
    isCpuOnly: true,
  },
  {
    id: "cpu-lv-10",
    name: "フレイムコボ",
    imageUrl: getCpuImageUrl(10),
    level: 10,
    exp: 0,
    stats: { hp: 390, attack: 70, defense: 60, speed: 60, critical: 12 },
    isCpuOnly: true,
  },
  {
    id: "cpu-lv-20",
    name: "ゴツゴロン",
    imageUrl: getCpuImageUrl(20),
    level: 20,
    exp: 0,
    stats: { hp: 480, attack: 100, defense: 85, speed: 85, critical: 18 },
    isCpuOnly: true,
  },
  {
    id: "cpu-lv-30",
    name: "ピカグリフォン",
    imageUrl: getCpuImageUrl(30),
    level: 30,
    exp: 0,
    stats: { hp: 570, attack: 130, defense: 110, speed: 110, critical: 24 },
    isCpuOnly: true,
  },
  {
    id: "cpu-lv-40",
    name: "ヘルミノス",
    imageUrl: getCpuImageUrl(40),
    level: 40,
    exp: 0,
    stats: { hp: 660, attack: 160, defense: 135, speed: 135, critical: 30 },
    isCpuOnly: true,
  },
  {
    id: "cpu-lv-50",
    name: "ルミナドラグーン",
    imageUrl: getCpuImageUrl(50),
    level: 50,
    exp: 0,
    stats: { hp: 765, attack: 195, defense: 165, speed: 165, critical: 36 },
    isCpuOnly: true,
  },
];
