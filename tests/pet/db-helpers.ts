// 宠物测试基座：fake-indexeddb + 快照工具。
// 本文件必须在任何 app 模块之前被导入（fake-indexeddb/auto 先执行），
// 这样 src/db/db 里的 Dexie 实例才会拿到伪造的 indexedDB。
import 'fake-indexeddb/auto';
import { db } from '../../src/db/db';

/**
 * 清空整个数据库（仅测试可用）：单事务清空全部表，保持连接。
 * 不用 db.delete()：fake-indexeddb 下删除后同一 Dexie 实例不会自动重开。
 * 生产升级路径同样禁止删库（见 README 数据与升级规范）。
 * 清空后的「干净状态」与「旧用户数据」都通过它 + 夹具重填构造。
 */
export async function resetDatabase(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
  });
}

/** 学习数据快照：排序 + 去引用化，供前后对比断言。录音只比计数与 poemId。 */
export interface LearningSnapshot {
  poems: string[];
  reviews: Array<{ poemId: string; stage: number; dueDate: string; lapses: number }>;
  sessions: Array<{ poemId: string; mode: string; date: string; rating: string }>;
  recordings: Array<{ poemId: string }>;
  settings: Record<string, unknown> | null;
  petDays: Array<{ date: string; completed: boolean; source: string }>;
  knowledgeProgress: Array<{ poemId: string; nextRecallDate: string }>;
}

export async function takeSnapshot(): Promise<LearningSnapshot> {
  const [poems, reviews, sessions, recordings, settings, petDays, knowledgeProgress] =
    await Promise.all([
      db.poems.toArray(),
      db.reviews.toArray(),
      db.sessions.toArray(),
      db.recordings.toArray(),
      db.settings.get('app'),
      db.petDays.toArray(),
      db.knowledgeProgress.toArray(),
    ]);

  const byStr = <T>(arr: T[], key: (t: T) => string) =>
    [...arr].sort((a, b) => key(a).localeCompare(key(b)));

  return {
    poems: byStr(poems, (p) => p.id).map((p) => p.id),
    reviews: byStr(reviews, (r) => r.poemId).map((r) => ({
      poemId: r.poemId,
      stage: r.stage,
      dueDate: r.dueDate,
      lapses: r.lapses,
    })),
    sessions: byStr(
      sessions.map((s) => ({ poemId: s.poemId, mode: s.mode, date: s.date, rating: s.rating })),
      (s) => `${s.poemId}|${s.date}`,
    ),
    recordings: byStr(recordings, (r) => r.poemId).map((r) => ({ poemId: r.poemId })),
    settings: settings ? (structuredClone(settings) as unknown as Record<string, unknown>) : null,
    petDays: byStr(
      petDays.map((d) => ({ date: d.date, completed: d.completed, source: d.source })),
      (d) => d.date,
    ),
    knowledgeProgress: byStr(knowledgeProgress, (k) => k.poemId).map((k) => ({
      poemId: k.poemId,
      nextRecallDate: k.nextRecallDate,
    })),
  };
}

/** 两份快照逐项相等（用于「互动前后学习表不变」类断言） */
export function snapshotsEqual(a: LearningSnapshot, b: LearningSnapshot): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** 各表行数，便于复核记录里的「升级前 / 升级后」摘要表 */
export async function tableCounts() {
  const [poems, reviews, sessions, recordings, settings, petDays, knowledgeProgress] =
    await Promise.all([
      db.poems.count(),
      db.reviews.count(),
      db.sessions.count(),
      db.recordings.count(),
      db.settings.count(),
      db.petDays.count(),
      db.knowledgeProgress.count(),
    ]);
  return { poems, reviews, sessions, recordings, settings, petDays, knowledgeProgress };
}
