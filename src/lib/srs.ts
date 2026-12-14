import type { Rating, ReviewState } from '../data/types';
import { addDaysStr, todayStr } from './date';

/** stage 0..6 对应的复习间隔（天） */
export const INTERVALS = [1, 3, 7, 15, 30, 60, 120];

/** 间隔达到 60 天以上才计入「已掌握」 */
export const MASTERED_STAGE = 5;

export function isMastered(state?: ReviewState): boolean {
  return !!state && state.stage >= MASTERED_STAGE;
}

/**
 * 简化版 SM-2：
 * - 脱口而出（easy）：升一档
 * - 想一下（ok）：保持当前档
 * - 卡住（hard）：回退两档，当天重来
 * 新诗第一次自评直接从 stage 1 / 0 起步。
 */
export function nextState(poemId: string, prev: ReviewState | undefined, rating: Rating): ReviewState {
  const now = Date.now();
  const isLearn = !prev;
  let stage = prev?.stage ?? 0;
  let lapses = prev?.lapses ?? 0;

  if (isLearn) {
    stage = rating === 'easy' ? 1 : 0;
  } else if (rating === 'easy') {
    stage = Math.min(stage + 1, INTERVALS.length - 1);
  } else if (rating === 'hard') {
    lapses += 1;
    stage = Math.max(stage - 2, 0);
  }

  const dueDate = rating === 'hard' ? todayStr() : addDaysStr(INTERVALS[stage]);

  return {
    poemId,
    stage,
    dueDate,
    learnedAt: prev?.learnedAt ?? now,
    lastReviewedAt: now,
    lapses,
    lastRating: rating,
  };
}

export function stageText(stage: number): string {
  return `第 ${stage + 1} 档 · ${INTERVALS[stage]} 天`;
}

export const RATING_LABELS: Record<Rating, { label: string; sub: string }> = {
  easy: { label: '脱口而出', sub: '很熟，直接升档' },
  ok: { label: '想了一下', sub: '有点停顿，保持间隔' },
  hard: { label: '卡住了', sub: '回到前面，今天再练' },
};
