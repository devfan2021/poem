// 诗词素养（诗词小课堂）的数据查询、独立进度调度与推荐逻辑。
// 重要边界：这里只读写 knowledgeProgress 表，绝不读写 reviews / sessions / petDays / settings，
// 避免「看知识卡 / 做回想自评」影响背诵 SRS、每日任务或宠物成长。

import { db } from '../db/db';
import { knowledgeByPoemId, poemKnowledge } from '../data/poemKnowledge';
import type {
  KnowledgeCategory,
  KnowledgeProgress,
  KnowledgeRecallResult,
  KnowledgeStatementKind,
  Poem,
  PoemKnowledge,
  ReviewState,
} from '../data/types';
import { addDaysStr, todayStr } from './date';

export const KNOWLEDGE_CATEGORIES: KnowledgeCategory[] = [
  'word',
  'image',
  'poet',
  'context',
  'craft',
  'connection',
];

export const KNOWLEDGE_CATEGORY_LABEL: Record<KnowledgeCategory, string> = {
  word: '字词',
  image: '画面',
  poet: '诗人',
  context: '情境',
  craft: '写法',
  connection: '关联',
};

export const KNOWLEDGE_CATEGORY_ICON: Record<KnowledgeCategory, string> = {
  word: '🔤',
  image: '🖼️',
  poet: '🖋️',
  context: '📜',
  craft: '🎨',
  connection: '🔗',
};

export const KNOWLEDGE_KIND_LABEL: Record<KnowledgeStatementKind, string> = {
  fact: '小事实',
  interpretation: '一种解读',
};

/** 首次读完（打开）后，约 3 天后可以再做一次轻回想 */
export const EXPLORE_RECALL_DAYS = 3;
/** 回想时选「我想起来了」后，7 天后再看 */
export const REMEMBERED_RECALL_DAYS = 7;
/** 回想时选「再看一次」后，隔 1 天再看 */
export const REVISIT_RECALL_DAYS = 1;

/* ===== 静态内容查询 ===== */

export function listKnowledge(): PoemKnowledge[] {
  return poemKnowledge;
}

export function getPoemKnowledge(poemId: string): PoemKnowledge | undefined {
  return knowledgeByPoemId.get(poemId);
}

export function hasKnowledge(poemId: string): boolean {
  return knowledgeByPoemId.has(poemId);
}

/* ===== 独立进度纯函数（便于校验与复用） ===== */

export function createKnowledgeProgress(poemId: string, now: Date = new Date()): KnowledgeProgress {
  const ts = now.getTime();
  return {
    poemId,
    firstExploredAt: ts,
    lastExploredAt: ts,
    nextRecallDate: addDaysStr(EXPLORE_RECALL_DAYS, now),
    recallCount: 0,
  };
}

export function touchKnowledgeProgress(
  progress: KnowledgeProgress,
  now: Date = new Date(),
): KnowledgeProgress {
  return { ...progress, lastExploredAt: Math.max(progress.lastExploredAt, now.getTime()) };
}

export function applyKnowledgeRecall(
  progress: KnowledgeProgress,
  result: KnowledgeRecallResult,
  now: Date = new Date(),
): KnowledgeProgress {
  const ts = now.getTime();
  const days = result === 'remembered' ? REMEMBERED_RECALL_DAYS : REVISIT_RECALL_DAYS;
  return {
    ...progress,
    lastExploredAt: Math.max(progress.lastExploredAt, ts),
    lastRecalledAt: ts,
    lastRecallResult: result,
    recallCount: progress.recallCount + 1,
    nextRecallDate: addDaysStr(days, now),
  };
}

export function isRecallDue(progress: KnowledgeProgress | undefined, today = todayStr()): boolean {
  return !!progress && progress.nextRecallDate <= today;
}

/**
 * 恢复备份时合并本地与备份里的知识进度：
 * - 不删除本地已有、备份里没有的进度；
 * - 首次探索取更早时间，最近阅读取更晚时间；
 * - 回想结果与下次回想日期以回想时间更近的一份为准；回想次数取较大值。
 */
export function mergeKnowledgeProgress(
  local: KnowledgeProgress | undefined,
  incoming: KnowledgeProgress,
): KnowledgeProgress {
  if (!local) return { ...incoming };
  const localRecall = local.lastRecalledAt ?? -1;
  const incomingRecall = incoming.lastRecalledAt ?? -1;
  const mergeNewer =
    incomingRecall > localRecall ||
    (incomingRecall === localRecall && incoming.recallCount >= local.recallCount);
  const newer = mergeNewer ? incoming : local;
  const merged: KnowledgeProgress = {
    poemId: local.poemId,
    firstExploredAt: Math.min(local.firstExploredAt, incoming.firstExploredAt),
    lastExploredAt: Math.max(local.lastExploredAt, incoming.lastExploredAt),
    nextRecallDate: newer.nextRecallDate,
    recallCount: Math.max(local.recallCount, incoming.recallCount),
  };
  if (newer.lastRecalledAt !== undefined) merged.lastRecalledAt = newer.lastRecalledAt;
  if (newer.lastRecallResult !== undefined) merged.lastRecallResult = newer.lastRecallResult;
  return merged;
}

/* ===== 数据库读写（只触碰 knowledgeProgress 表） ===== */

export async function markKnowledgeExplored(
  poemId: string,
  now: Date = new Date(),
): Promise<KnowledgeProgress | undefined> {
  if (!knowledgeByPoemId.has(poemId)) return undefined;
  return db.transaction('rw', db.knowledgeProgress, async () => {
    const existing = await db.knowledgeProgress.get(poemId);
    const next = existing
      ? touchKnowledgeProgress(existing, now)
      : createKnowledgeProgress(poemId, now);
    await db.knowledgeProgress.put(next);
    return next;
  });
}

export async function recordKnowledgeRecall(
  poemId: string,
  result: KnowledgeRecallResult,
  now: Date = new Date(),
): Promise<KnowledgeProgress | undefined> {
  if (!knowledgeByPoemId.has(poemId)) return undefined;
  return db.transaction('rw', db.knowledgeProgress, async () => {
    const existing =
      (await db.knowledgeProgress.get(poemId)) ?? createKnowledgeProgress(poemId, now);
    const next = applyKnowledgeRecall(existing, result, now);
    await db.knowledgeProgress.put(next);
    return next;
  });
}

/* ===== 首页每日推荐（每天最多主动推荐一首，不涉及背诵任务） ===== */

export interface KnowledgePick {
  poem: Poem;
  /** 是否到了回想日期 */
  due: boolean;
  progress?: KnowledgeProgress;
}

export interface KnowledgeTodaySummary {
  /** 今日最多主动推荐一首；空表示没有可推荐的（今天已探索、没有已会诗或都探索完了） */
  pick: KnowledgePick | null;
  /** 已探索过小课堂的诗数 */
  exploredCount: number;
  /** 已探索且到了回想日期的诗数 */
  dueCount: number;
  /** 已录入学习记录（入学摸底 / 学过）且有小课堂内容的诗数 */
  learnedCoveredCount: number;
  /** 是否有任何已学记录（用于新旧用户空状态） */
  hasLearned: boolean;
  /** 今天是否已经探索过一首（保证每天最多主动推荐一首） */
  exploredToday: boolean;
  /** 今天之后最近的回想日期（YYYY-MM-DD） */
  nextRecallDate?: string;
}

function dayIndexFromDate(today: string): number {
  const [y, m, d] = today.split('-').map(Number);
  if (!y || !m || !d) return 0;
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

export function buildKnowledgeToday(
  poems: Poem[],
  reviews: ReviewState[],
  progressList: KnowledgeProgress[],
  today: string = todayStr(),
): KnowledgeTodaySummary {
  const learnedIds = new Set(reviews.map((r) => r.poemId));
  const progressMap = new Map(
    progressList.filter((p) => knowledgeByPoemId.has(p.poemId)).map((p) => [p.poemId, p]),
  );
  const coveredPoems = poems.filter((p) => knowledgeByPoemId.has(p.id));
  const learnedCovered = coveredPoems.filter((p) => learnedIds.has(p.id));

  const exploredCount = progressMap.size;
  const dueList = [...progressMap.values()]
    .filter((p) => p.nextRecallDate <= today)
    .sort((a, b) => a.nextRecallDate.localeCompare(b.nextRecallDate));
  const dueCount = dueList.length;
  const exploredToday = [...progressMap.values()].some(
    (p) => todayStr(new Date(p.lastExploredAt)) === today,
  );
  const hasLearned = reviews.length > 0;

  const futureDates = [...progressMap.values()]
    .map((p) => p.nextRecallDate)
    .filter((d) => d > today)
    .sort();
  const nextRecallDate = futureDates[0];

  let pick: KnowledgePick | null = null;
  if (!exploredToday && learnedCovered.length > 0) {
    const duePoems = learnedCovered
      .filter((poem) => {
        const progress = progressMap.get(poem.id);
        return !!progress && progress.nextRecallDate <= today;
      })
      .sort((a, b) => {
        const da = progressMap.get(a.id)?.nextRecallDate ?? '';
        const db = progressMap.get(b.id)?.nextRecallDate ?? '';
        return da.localeCompare(db);
      });
    if (duePoems.length > 0) {
      const poem = duePoems[0];
      pick = { poem, due: true, progress: progressMap.get(poem.id) };
    } else {
      const unexplored = learnedCovered.filter((poem) => !progressMap.has(poem.id));
      if (unexplored.length > 0) {
        const index = Math.abs(dayIndexFromDate(today)) % unexplored.length;
        pick = { poem: unexplored[index], due: false };
      }
    }
  }

  return {
    pick,
    exploredCount,
    dueCount,
    learnedCoveredCount: learnedCovered.length,
    hasLearned,
    exploredToday,
    nextRecallDate,
  };
}

/** 仅用于调试或测试：返回知识卡数据的只读副本 */
export function allKnowledgeCategories(): KnowledgeCategory[] {
  return [...KNOWLEDGE_CATEGORIES];
}
