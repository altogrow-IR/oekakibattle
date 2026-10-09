import { battleRules } from '../utils/battle';

export type CpuMove = {
  name: string;
  normalAttacks: number;
  chargeMs: number;
  hitMultipliers: readonly number[];
  hitGapMs: number;
};

export type CpuBattleStyle = {
  label: string;
  hint: string;
  intervalMultiplier: number;
  normalMultiplier: number;
  moves: readonly CpuMove[];
};

const standard: CpuBattleStyle = {
  label: '基本スタイル', hint: '大技の予告を見て、必殺技か防御を選ぼう。',
  intervalMultiplier: 1, normalMultiplier: 1,
  moves: [{ name: 'チャージアタック', normalAttacks: battleRules.cpuAttacksBeforeCharge,
    chargeMs: battleRules.cpuChargeMs, hitMultipliers: [battleRules.cpuSpecialMultiplier], hitGapMs: 0 }],
};

const styles: Record<string, CpuBattleStyle> = {
  'cpu-lv-5': {
    label: 'ゆっくり練習型', hint: '長い予告で練習。ゲージがいっぱいになる直前にまもろう。',
    intervalMultiplier: 1.1, normalMultiplier: 0.9,
    moves: [{ name: 'ぷるぷるジャンプ', normalAttacks: 4, chargeMs: 2400, hitMultipliers: [1.5], hitGapMs: 0 }],
  },
  'cpu-lv-10': {
    label: '炎の二連撃型', hint: '炎は2回飛んでくる。まもりを後半まで残そう。',
    intervalMultiplier: 1, normalMultiplier: 0.95,
    moves: [{ name: 'ダブルフレイム', normalAttacks: 2, chargeMs: 1600, hitMultipliers: [1.05, 1.05], hitGapMs: 350 }],
  },
  'cpu-lv-20': {
    label: 'どっしり重撃型', hint: '長くためて強烈な一撃。防御を早く使いすぎないで！',
    intervalMultiplier: 1.25, normalMultiplier: 1.05,
    moves: [{ name: '岩山クラッシュ', normalAttacks: 2, chargeMs: 2600, hitMultipliers: [3], hitGapMs: 0 }],
  },
  'cpu-lv-30': {
    label: '高速三連撃型', hint: '小さな攻撃が速い！ 短い予告のあと3連撃。',
    intervalMultiplier: 0.8, normalMultiplier: 0.7,
    moves: [{ name: 'ライトニングラッシュ', normalAttacks: 4, chargeMs: 1100, hitMultipliers: [0.65, 0.65, 0.65], hitGapMs: 260 }],
  },
  'cpu-lv-40': {
    label: '緩急パワー型', hint: '重い一撃と短い予告を交互に使う。次の技名を見よう。',
    intervalMultiplier: 1, normalMultiplier: 1,
    moves: [
      { name: 'ヘルアックス', normalAttacks: 2, chargeMs: 1800, hitMultipliers: [2.5], hitGapMs: 0 },
      { name: '猛牛タックル', normalAttacks: 3, chargeMs: 1100, hitMultipliers: [1.7], hitGapMs: 0 },
    ],
  },
  'cpu-lv-50': {
    label: '三つの奥義型', hint: '一撃 → 連撃 → 重撃の順番。予告ゲージでタイミングを変えよう。',
    intervalMultiplier: 1, normalMultiplier: 1,
    moves: [
      { name: 'ルミナブレス', normalAttacks: 3, chargeMs: 1600, hitMultipliers: [2], hitGapMs: 0 },
      { name: '双翼ラッシュ', normalAttacks: 2, chargeMs: 1200, hitMultipliers: [0.9, 0.9], hitGapMs: 400 },
      { name: '星光メテオ', normalAttacks: 4, chargeMs: 2200, hitMultipliers: [2.8], hitGapMs: 0 },
    ],
  },
};

// Player-created opponents keep a predictable pattern without changing save data.
export function getCpuBattleStyle(id: string): CpuBattleStyle {
  return styles[id] ?? standard;
}

export function getCpuMove(style: CpuBattleStyle, cycle: number): CpuMove {
  return style.moves[cycle % style.moves.length];
}
