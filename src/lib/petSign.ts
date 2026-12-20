// 诗签（§10.3）：从「已学过的诗」里取一条短句。
// 严格只读：不调用 nextState / buildTodayPlan，不写 reviews / sessions，
// 不新增复习任务；「点开答案 / 我想起来了」只影响当前展示。

import { db } from '../db/db';
import type { Poem } from '../data/types';

export interface PoemSign {
  poemId: string;
  title: string;
  author: string;
  /** 选中的短句（含标点） */
  sign: string;
}

/** 诗签规则：短句 ≤ 14 个汉字（标点不计） */
export const SIGN_MAX_HANZI = 14;

export function hanziCount(s: string): number {
  return s.replace(/[^\u4e00-\u9fff]/g, '').length;
}

function isUsableLine(line: string): boolean {
  const t = line.trim();
  return t.length > 0 && hanziCount(t) <= SIGN_MAX_HANZI;
}

/**
 * 已学诗 id = reviews.poemId ∪ sessions(mode='learn').poemId，
 * 再与当前诗库取交集（排除已从诗库移除的 id）。
 * 排序：最近学习（learn session 的 createdAt，其次 review 的 learnedAt）在前。
 */
export async function listStudiedPoemIds(): Promise<string[]> {
  const [reviews, sessions, poems] = await Promise.all([
    db.reviews.toArray(),
    db.sessions.toArray(),
    db.poems.toArray(),
  ]);
  const ids = new Set<string>();
  for (const r of reviews) ids.add(r.poemId);
  for (const s of sessions) if (s.mode === 'learn') ids.add(s.poemId);

  const inLibrary = poems.filter((p) => ids.has(p.id));
  if (inLibrary.length === 0) return [];

  const lastLearn = new Map<string, number>();
  for (const s of sessions) {
    if (s.mode !== 'learn') continue;
    lastLearn.set(s.poemId, Math.max(lastLearn.get(s.poemId) ?? 0, s.createdAt));
  }
  const lastReview = new Map(reviews.map((r) => [r.poemId, r.learnedAt] as const));

  return inLibrary
    .map((p) => p.id)
    .sort(
      (a, b) =>
        (lastLearn.get(b) ?? lastReview.get(b) ?? 0) -
        (lastLearn.get(a) ?? lastReview.get(a) ?? 0),
    );
}

/**
 * 从给定诗里取一张签：
 * 只考虑有「可用短句」的诗；短句取全诗最短的一行。
 * 全部不可用时返回 null（调用方展示空状态）。
 */
export function pickPoemSign(poems: Poem[], rng: () => number = Math.random): PoemSign | null {
  const eligible = poems.filter((p) => p.lines.some(isUsableLine));
  if (eligible.length === 0) return null;
  const i = Math.min(Math.floor(rng() * eligible.length), eligible.length - 1);
  const poem = eligible[i];
  const sign = poem.lines
    .filter(isUsableLine)
    .reduce((a, b) => (hanziCount(b) < hanziCount(a) ? b : a));
  return { poemId: poem.id, title: poem.title, author: poem.author, sign };
}

/** 一键取签（只读）。无已学诗 → null */
export async function fetchPoemSign(rng?: () => number): Promise<PoemSign | null> {
  const ids = await listStudiedPoemIds();
  if (ids.length === 0) return null;
  const poems = await db.poems.bulkGet(ids);
  return pickPoemSign(poems.filter((p): p is Poem => p != null), rng);
}
