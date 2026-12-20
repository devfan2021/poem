// 诗签捉迷藏（§10.4，L6 解锁）：纯观察 / 回忆小游戏。
// 固定三个藏处，单局 20–40 秒；无货币、无抽奖、无复杂随机。
import type { PoemSign } from './petSign';

export type HideSpot = 'desk' | 'cushion' | 'window';

export const HIDE_SPOTS: ReadonlyArray<{ id: HideSpot; label: string }> = [
  { id: 'desk', label: '书桌' },
  { id: 'cushion', label: '坐垫' },
  { id: 'window', label: '窗边' },
];

/** 前两次没找到 → 宠物给出方向提示 */
export const HINT_AFTER_MISSES = 2;

export interface HideSeekRound {
  sign: PoemSign;
  spot: HideSpot;
  misses: number;
  found: boolean;
}

export function pickHideSpot(rng: () => number = Math.random): HideSpot {
  return HIDE_SPOTS[Math.min(Math.floor(rng() * HIDE_SPOTS.length), HIDE_SPOTS.length - 1)].id;
}

export function newHideSeekRound(sign: PoemSign, rng?: () => number): HideSeekRound {
  return { sign, spot: pickHideSpot(rng), misses: 0, found: false };
}

/** 点击一个藏处：命中 → found；未中 → misses + 1 */
export function clickSpot(round: HideSeekRound, spot: HideSpot): HideSeekRound {
  if (round.found) return round;
  if (spot === round.spot) return { ...round, found: true };
  return { ...round, misses: round.misses + 1 };
}

/** 是否该给方向提示（前两次未找到后） */
export function shouldHint(round: HideSeekRound): boolean {
  return !round.found && round.misses >= HINT_AFTER_MISSES;
}
