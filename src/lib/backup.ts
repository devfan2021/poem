import { db, PET_DATA_VERSION } from '../db/db';
import { sanitizeBackupPetSettings, validCompanionDays } from './petProgress';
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
  /** 备份格式版本；v2 起宠物备份必须同时带 petDataVersion = 2（双标记，§12.3） */
  version: number;
  /** 新版宠物备份第二标记：仅当 version = 2 且本字段 = 2 时按新版宠物恢复 */
  petDataVersion?: number;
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
    version: 2,
    petDataVersion: PET_DATA_VERSION,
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
  /** 实际写回本地的相伴日数量：旧版备份恒为 0（本地宠物同步重置），新版为去重后的有效日期数 */
  petDays: number;
  settings: number;
  knowledgeProgress: number;
  /** new = 按新版宠物恢复；legacy = 备份无宠物双标记，本地宠物已重置为新版默认 */
  petStatus: 'new' | 'legacy';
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
  const settings = (payload.settings ?? []).filter((s): s is Settings => !!s && typeof s.key === 'string');
  const knowledgeProgress = (payload.knowledgeProgress ?? []).filter(isKnowledgeProgressRow);

  // 宠物双标记（§12.3）：version = 2 且 petDataVersion = 2 才是新版宠物备份，
  // 不能仅凭 settings.petDataVersion 判断；否则备份里的宠物一律不恢复
  const isNewPetBackup = (payload.version ?? 0) === 2 && payload.petDataVersion === PET_DATA_VERSION;

  await db.transaction(
    'rw',
    [db.poems, db.reviews, db.sessions, db.petDays, db.settings, db.knowledgeProgress],
    async () => {
      if (poems.length) await db.poems.bulkPut(poems);
      if (reviews.length) await db.reviews.bulkPut(reviews);
      if (sessions.length) await db.sessions.bulkPut(sessions);

      if (isNewPetBackup) {
        // 新版：只接受合法日期 + completed 的去重 petDays，事务内替换（不与本地累加）
        const days = validCompanionDays((payload.petDays ?? []) as PetDay[]);
        await db.petDays.clear();
        if (days.length) await db.petDays.bulkPut(days);
      } else {
        // 旧版备份：petDays 全部忽略，本地同步清空（学习数据不受影响）
        await db.petDays.clear();
      }

      if (settings.length) {
        // 宠物字段先净化再合并：非法值回退默认；非宠物字段沿用现有合并规则
        const merged = await Promise.all(
          settings.map(async (incoming) => ({
            ...(await db.settings.get(incoming.key)),
            ...sanitizeBackupPetSettings(incoming, isNewPetBackup),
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

  const restoredPetDays = isNewPetBackup
    ? validCompanionDays((payload.petDays ?? []) as PetDay[]).length
    : 0;

  return {
    poems: poems.length,
    reviews: reviews.length,
    sessions: sessions.length,
    petDays: restoredPetDays,
    settings: settings.length,
    knowledgeProgress: knowledgeProgress.length,
    petStatus: isNewPetBackup ? 'new' : 'legacy',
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
