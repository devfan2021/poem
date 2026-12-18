import { db } from '../db/db';
import type {
  KnowledgeProgress,
  PetDay,
  Poem,
  ReviewState,
  SessionLog,
  Settings,
} from '../data/types';
import { todayStr } from './date';
import { mergeKnowledgeProgress } from './knowledge';

interface BackupPayload {
  version: number;
  exportedAt: string;
  poems: Poem[];
  reviews: ReviewState[];
  sessions: SessionLog[];
  settings: Settings[];
  petDays?: PetDay[];
  /** v3 新增：诗词小课堂独立进度；旧备份没有该字段也能正常恢复 */
  knowledgeProgress?: KnowledgeProgress[];
}

export async function exportBackup(): Promise<Blob> {
  const [poems, reviews, sessions, settings, petDays, knowledgeProgress] = await Promise.all([
    db.poems.toArray(),
    db.reviews.toArray(),
    db.sessions.toArray(),
    db.settings.toArray(),
    db.petDays.toArray(),
    db.knowledgeProgress.toArray(),
  ]);
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    poems,
    reviews,
    sessions,
    settings,
    petDays,
    knowledgeProgress,
  };
  return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
}

export interface RestoreResult {
  poems: number;
  reviews: number;
  sessions: number;
  petDays: number;
  settings: number;
  knowledgeProgress: number;
}

function isKnowledgeProgressRow(row: unknown): row is KnowledgeProgress {
  if (!row || typeof row !== 'object') return false;
  const item = row as Partial<KnowledgeProgress>;
  return (
    typeof item.poemId === 'string' &&
    item.poemId.length > 0 &&
    typeof item.nextRecallDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(item.nextRecallDate) &&
    typeof item.firstExploredAt === 'number' &&
    Number.isFinite(item.firstExploredAt) &&
    typeof item.lastExploredAt === 'number' &&
    Number.isFinite(item.lastExploredAt) &&
    typeof item.recallCount === 'number' &&
    Number.isFinite(item.recallCount) &&
    item.recallCount >= 0
  );
}

export async function restoreBackup(text: string): Promise<RestoreResult> {
  let payload: Partial<BackupPayload>;
  try {
    payload = JSON.parse(text) as Partial<BackupPayload>;
  } catch {
    throw new Error('文件不是有效的 JSON');
  }
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.reviews)) {
    throw new Error('不是本应用导出的备份文件');
  }

  const poems = (payload.poems ?? []).filter((p): p is Poem => !!p && !!p.id && Array.isArray(p.lines));
  const reviews = payload.reviews.filter((r): r is ReviewState => !!r && !!r.poemId);
  const sessions = (payload.sessions ?? []).filter((s): s is SessionLog => !!s && !!s.poemId);
  const petDays = (payload.petDays ?? []).filter((d): d is PetDay => !!d && !!d.date);
  const settings = (payload.settings ?? []).filter((s): s is Settings => !!s && typeof s.key === 'string');
  const knowledgeProgress = (payload.knowledgeProgress ?? []).filter(isKnowledgeProgressRow);

  await db.transaction(
    'rw',
    [db.poems, db.reviews, db.sessions, db.petDays, db.settings, db.knowledgeProgress],
    async () => {
      if (poems.length) await db.poems.bulkPut(poems);
      if (reviews.length) await db.reviews.bulkPut(reviews);
      if (sessions.length) await db.sessions.bulkPut(sessions);
      if (petDays.length) await db.petDays.bulkPut(petDays);
      if (settings.length) {
        // 旧备份可能缺少后来新增的设置字段，合并而不是整条覆盖
        const merged = await Promise.all(
          settings.map(async (incoming) => ({
            ...(await db.settings.get(incoming.key)),
            ...incoming,
          })),
        );
        await db.settings.bulkPut(merged);
      }
      if (knowledgeProgress.length) {
        // 知识进度采用合并而非覆盖：本地已有但备份没有的记录保留，同一首取更完整的一份
        const mergedProgress = await Promise.all(
          knowledgeProgress.map(async (incoming) =>
            mergeKnowledgeProgress(await db.knowledgeProgress.get(incoming.poemId), incoming),
          ),
        );
        await db.knowledgeProgress.bulkPut(mergedProgress);
      }
    },
  );

  return {
    poems: poems.length,
    reviews: reviews.length,
    sessions: sessions.length,
    petDays: petDays.length,
    settings: settings.length,
    knowledgeProgress: knowledgeProgress.length,
  };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function backupFilename(): string {
  return `poem-study-backup-${todayStr()}.json`;
}
