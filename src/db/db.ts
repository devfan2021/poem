import Dexie, { type Table } from 'dexie';
import { seedPoems } from '../data/seedPoems';
import type {
  KnowledgeProgress,
  Decoration,
  PetDay,
  Poem,
  Recording,
  ReviewState,
  SessionLog,
  Settings,
} from '../data/types';

// 开发演示站 /poem-exam/ 与正式站 /poem/ 同源部署，必须隔离 IndexedDB 与本地标记，
// 否则开发分支的 v4 表结构/一次性宠物重置会影响正式站已有数据。
const IS_EXAM_SITE =
  typeof window !== 'undefined' && window.location.pathname.startsWith('/poem-exam');

export const DB_NAME = IS_EXAM_SITE ? 'poem-study-exam' : 'poem-study';
export const LOCAL_KEY_PREFIX = IS_EXAM_SITE ? 'poem-exam:' : '';

class PoemDB extends Dexie {
  poems!: Table<Poem, string>;
  reviews!: Table<ReviewState, string>;
  sessions!: Table<SessionLog, number>;
  recordings!: Table<Recording, number>;
  settings!: Table<Settings, string>;
  petDays!: Table<PetDay, string>;
  knowledgeProgress!: Table<KnowledgeProgress, string>;
  decoration!: Table<Decoration, number>;

  constructor() {
    super(DB_NAME);
    this.version(1).stores({
      poems: 'id, level, grade, source, title',
      reviews: 'poemId, dueDate, stage',
      sessions: '++id, poemId, date, mode',
      recordings: '++id, poemId, createdAt',
      settings: 'key',
    });
    // v2：宠物打卡记录
    this.version(2).stores({
      petDays: 'date',
    });
    // v3：诗词素养独立进度表（只新增表，不改动任何已有表）
    this.version(3).stores({
      knowledgeProgress: 'poemId, nextRecallDate',
    });
    // v4：花园陈设（T08；只新增表）
    this.version(4).stores({
      decoration: '++id, slot',
    });
  }
}

export const db = new PoemDB();

export const DEFAULT_SETTINGS: Settings = {
  key: 'app',
  newPerDay: 2,
  reviewPerDay: 30,
  showPinyin: true,
  soundOn: true,
  quizOn: true,
};

export const SEED_VERSION = 10;

/**
 * 宠物数据大版本。v1 = 旧 30 级 / 五阶段 / 技能体系；v2 = 12 级默契体系。
 * 缺失或 ≠ 2 时启动执行一次性宠物重置（见 petProgress.ensurePetDataReset）。
 * 只影响宠物字段与 petDays 表；只增版本位，不加表不改 SEED_VERSION。
 */
export const PET_DATA_VERSION = 2;

export async function ensureSeeded(): Promise<void> {
  if ((await db.poems.count()) === 0) {
    await db.poems.bulkPut(seedPoems);
  }

  const settings = await db.settings.get('app');
  if (!settings) {
    await db.settings.put({ ...DEFAULT_SETTINGS, seedVersion: SEED_VERSION });
    return;
  }

  // 诗库有更新时增量补入，不改动已有复习记录或其它用户数据
  if ((settings.seedVersion ?? 1) < SEED_VERSION) {
    await db.poems.bulkPut(seedPoems);
    await db.settings.put({ ...settings, seedVersion: SEED_VERSION });
  }
}

export async function getSettings(): Promise<Settings> {
  return (await db.settings.get('app')) ?? DEFAULT_SETTINGS;
}
