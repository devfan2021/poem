import { db } from '../db/db';
import type { PetDay, Poem, ReviewState, SessionLog, Settings } from '../data/types';
import { todayStr } from './date';

interface BackupPayload {
  version: number;
  exportedAt: string;
  poems: Poem[];
  reviews: ReviewState[];
  sessions: SessionLog[];
  settings: Settings[];
  petDays?: PetDay[];
}

export async function exportBackup(): Promise<Blob> {
  const [poems, reviews, sessions, settings, petDays] = await Promise.all([
    db.poems.toArray(),
    db.reviews.toArray(),
    db.sessions.toArray(),
    db.settings.toArray(),
    db.petDays.toArray(),
  ]);
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    poems,
    reviews,
    sessions,
    settings,
    petDays,
  };
  return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
}

export interface RestoreResult {
  poems: number;
  reviews: number;
  sessions: number;
  petDays: number;
  settings: number;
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

  await db.transaction('rw', db.poems, db.reviews, db.sessions, db.petDays, db.settings, async () => {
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
  });

  return {
    poems: poems.length,
    reviews: reviews.length,
    sessions: sessions.length,
    petDays: petDays.length,
    settings: settings.length,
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
