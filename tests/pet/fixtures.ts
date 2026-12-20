// 宠物测试夹具：构造旧版 / 新版设置、指定日期的 petDays、学习 session、
// 复习状态、录音 Blob 与诗库种子。
// 注意：本文件依赖 db-helpers 里的 fake-indexeddb/auto 先执行，
// 任何测试文件的第一个 import 应为 'fake-indexeddb/auto' 或 './db-helpers'。
import { db, DEFAULT_SETTINGS } from '../../src/db/db';
import { seedPoems } from '../../src/data/seedPoems';
import type {
  Comprehension,
  Genre,
  PetDay,
  Poem,
  Rating,
  Recording,
  ReviewState,
  Season,
  SessionLog,
  Settings,
} from '../../src/data/types';
import { todayStr, addDaysStr } from '../../src/lib/date';
import { resetDatabase } from './db-helpers';

let seq = 0;

/** 固定基准时刻：夹具里所有时间戳都从这里推导，保证快照可复现 */
export const FIXED_NOW = Date.parse('2026-01-02T10:00:00');
const DAY = 86400_000;

/** 一首可直接入库的测试诗；poemId 关联诗库，默认短句方便诗签 14 字规则 */
export function makePoem(over: Partial<Poem> = {}): Poem {
  seq += 1;
  const title = over.title ?? `测试诗${seq}`;
  return {
    id: over.id ?? `test-poem-${seq}`,
    title,
    author: over.author ?? '测试诗人',
    dynasty: over.dynasty ?? '唐',
    level: over.level ?? 1,
    source: over.source ?? '拓展',
    grade: over.grade ?? '',
    schoolGrade: over.schoolGrade ?? null,
    themes: over.themes ?? ['童趣生活'],
    season: (over.season ?? null) as Season | null,
    genre: (over.genre ?? '童趣生活') as Genre,
    comprehension: (over.comprehension ?? 'easy') as Comprehension,
    lines: over.lines ?? ['白日依山尽', '黄河入海流', '欲穷千里目', '更上一层楼'],
    translation: over.translation ?? '白话译文一句',
    hint: over.hint ?? '登高望远',
  };
}

/** 内置诗库中的真实诗（按标题取，找不到会抛出，避免夹具悄悄引用不存在的 id） */
export function realPoem(title: string): Poem {
  const poem = seedPoems.find((p) => p.title === title);
  if (!poem) throw new Error(`seedPoems 中找不到《${title}》`);
  return poem;
}

export function makeSession(over: Partial<SessionLog> = {}): SessionLog {
  const date = over.date ?? todayStr();
  return {
    poemId: over.poemId ?? 'test-poem-1',
    mode: over.mode ?? 'learn',
    rating: (over.rating ?? 'easy') as Rating,
    date,
    createdAt: over.createdAt ?? Date.parse(`${date}T10:00:00`),
    verification: over.verification,
  };
}

export function makePetDay(
  date: string,
  completed = true,
  source: PetDay['source'] = 'auto',
): PetDay {
  return { date, completed, source };
}

export function makeRecording(poemId: string, at = Date.now()): Recording {
  return {
    poemId,
    blob: new Blob(['test-audio'], { type: 'audio/webm' }),
    mime: 'audio/webm',
    createdAt: at,
  };
}

/** 旧版宠物设置：有领养、等级、补签卡，没有 petDataVersion */
export function makeOldSettings(over: Partial<Settings> = {}): Settings {
  return {
    ...DEFAULT_SETTINGS,
    petName: '小诗鹅',
    petAdoptedAt: FIXED_NOW - 45 * DAY,
    lastSeenLevel: 12,
    repairCards: 2,
    ...over,
  };
}

/** 模拟一个学习了几周的老用户：诗库 + 复习 + 练习 + 录音 + 旧宠物 + 打卡 */
export async function populateOldUser(): Promise<void> {
  await resetDatabase();
  const poems = [
    realPoem('静夜思'),
    realPoem('春晓'),
    realPoem('登鹳雀楼'),
    realPoem('清明'),
    realPoem('梅花'),
  ];
  await db.poems.bulkPut(poems);
  const ids = poems.map((p) => p.id);

  await db.settings.put(makeOldSettings({ seedVersion: 10 }));

  await db.reviews.bulkPut([
    { poemId: ids[0], stage: 3, dueDate: addDaysStr(2), learnedAt: FIXED_NOW - 20 * DAY, lapses: 0 },
    { poemId: ids[1], stage: 1, dueDate: addDaysStr(-1), learnedAt: FIXED_NOW - 8 * DAY, lapses: 1, lastRating: 'hard' },
  ] as ReviewState[]);

  await db.sessions.bulkAdd([
    makeSession({ poemId: ids[0], mode: 'learn', date: addDaysStr(-5) }),
    makeSession({ poemId: ids[1], mode: 'review', date: addDaysStr(-2) }),
    makeSession({ poemId: ids[2], mode: 'learn', date: addDaysStr(-2) }),
    makeSession({ poemId: ids[0], mode: 'review', date: todayStr() }),
  ]);

  await db.recordings.bulkAdd([
    makeRecording(ids[0], FIXED_NOW - 5 * DAY),
    makeRecording(ids[1], FIXED_NOW - 3 * DAY),
  ]);

  // 旧的 10 个打卡日（连续两周里的 10 天）
  const petDayDates: string[] = [];
  for (let i = 13; i >= 4; i -= 1) {
    petDayDates.push(addDaysStr(-i));
  }
  await db.petDays.bulkPut(petDayDates.map((d) => makePetDay(d)));

  await db.knowledgeProgress.bulkPut([
    {
      poemId: ids[0],
      firstExploredAt: FIXED_NOW - 6 * DAY,
      lastExploredAt: FIXED_NOW - 5 * DAY,
      nextRecallDate: addDaysStr(1),
      recallCount: 1,
    },
  ]);
}
