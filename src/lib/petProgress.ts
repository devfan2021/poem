// 新版宠物进度：有效相伴日去重、一次性宠物数据重置（petDataVersion 1 → 2）、
// 新版设置默认值。这是宠物侧唯一写入口；学习表（sessions/reviews/recordings）
// 永远不在宠物逻辑里读写。
import { db, PET_DATA_VERSION } from '../db/db';
import type { PetDay, Settings } from '../data/types';

/**
 * 旧版宠物设置字段（见设计文档 §12.1 允许清理范围）：
 * petName / petAdoptedAt / lastSeenLevel / repairCards —— 在下方解构时拆掉。
 */

/** 新版默认宠物设置（重置 / 初始化时使用） */
export function newPetSettingsDefaults(now = Date.now()): Partial<Settings> {
  return {
    petDataVersion: PET_DATA_VERSION,
    petName: '小诗鹅',
    petAdoptedAt: now,
    petTemperament: 'curious',
    petAccessoryColor: 'cinnabar',
    petAccessoryPattern: '',
    petDecorPreset: '',
    petMotionEnabled: true,
    petSessionReminderMinutes: 0,
    petLastSeenBondLevel: 1,
  };
}

/**
 * 一次性宠物数据重置（v1 → v2）。
 *
 * - 在 settings + petDays 的同一 Dexie 事务内重新检查版本再执行，
 *   React StrictMode 双调用或并发启动也只产生一次有效重置；
 *   版本标记写入与清理同成功、同失败，不留半完成状态。
 * - 只清理宠物字段与 `db.petDays.clear()`；
 *   sessions / reviews / recordings / 诗库 / 知识进度 / 非宠物设置原样保留。
 * - 禁止删库（db.delete）——升级路径不得整库重建。
 */
export async function ensurePetDataReset(): Promise<void> {
  const settings = await db.settings.get('app');
  if (!settings || settings.petDataVersion === PET_DATA_VERSION) return;

  await db.transaction('rw', [db.settings, db.petDays], async () => {
    // 事务内复查：并发调用时第二个事务能看到第一个已写入的版本
    const current = await db.settings.get('app');
    if (!current || current.petDataVersion === PET_DATA_VERSION) return;

    // 拆掉旧宠物字段，其余设置（学习 / 家长 / 音效 / 密码）原样保留
    const { petName, petAdoptedAt, lastSeenLevel, repairCards, ...rest } = current;
    void petName;
    void petAdoptedAt;
    void lastSeenLevel;
    void repairCards;

    await db.petDays.clear();
    await db.settings.put({ ...rest, ...newPetSettingsDefaults() });
  });
}

/**
 * 是否已完成今日计划（§5.2 / §9.1）：今日新诗额度用完或已无未学诗，且到期复习全部做过。
 * 计划为空的休息日视为已完成（不惩罚）；额外练习不会改变结果。
 */
export function isTodayPlanComplete(args: {
  learnedToday: number;
  newPerDay: number;
  remainingUnseen: number;
  dueIds: readonly string[];
  doneIds: readonly string[];
}): boolean {
  const done = new Set(args.doneIds);
  const freshDone = args.remainingUnseen === 0 || args.learnedToday >= args.newPerDay;
  const dueDone = args.dueIds.every((id) => done.has(id));
  return freshDone && dueDone;
}

export function isValidPetDayDate(date: unknown): date is string {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/** 合法相伴日：日期可构造 + completed = true + source 合法 + 按日期去重（只保留第一条） */
export function validCompanionDays(rows: readonly PetDay[]): PetDay[] {
  const seen = new Set<string>();
  const out: PetDay[] = [];
  for (const row of rows) {
    if (!row || row.completed !== true || !isValidPetDayDate(row.date) || seen.has(row.date)) continue;
    seen.add(row.date);
    const source = row.source === 'repaired' ? 'repaired' : 'auto';
    out.push({ date: row.date, completed: true, source });
  }
  return out;
}

/** 新版宠物设置的合法值域（备份校验用） */
export const PET_TEMPERAMENTS = ['curious', 'calm', 'lively'] as const;
export const PET_ACCESSORY_COLORS = ['cinnabar', 'jade', 'indigo'] as const;
export const PET_REMINDER_MINUTES = [0, 3, 5, 10] as const;

/**
 * 家长可选的小院时长提醒（§12.2）：连续待满 N 分钟后提示一次。
 * 纯函数：minutes <= 0 关闭；已点「知道了」当次不再提示。
 */
export function shouldShowPetReminder(args: {
  elapsedMs: number;
  minutes: number;
  dismissed: boolean;
}): boolean {
  const { elapsedMs, minutes, dismissed } = args;
  if (minutes <= 0 || dismissed || elapsedMs <= 0) return false;
  return elapsedMs >= minutes * 60_000;
}

/**
 * 前台计时 / 后台暂停（§12.3）：纯函数累计可见时长。
 * 页面不可见的 tick 不累计，且推进基准时间（后台时段丢弃）。
 */
export function addVisibleTime(
  state: { visibleMs: number; lastTickMs: number },
  nowMs: number,
  visible: boolean,
): { visibleMs: number; lastTickMs: number } {
  const delta = Math.max(0, nowMs - state.lastTickMs);
  return {
    visibleMs: state.visibleMs + (visible ? delta : 0),
    lastTickMs: nowMs,
  };
}

function isOneOf<T extends string | number>(value: unknown, options: readonly T[]): value is T {
  return options.includes(value as T);
}

/**
 * 净化备份里的宠物设置字段（§12.3）：
 * - 旧版备份（未同时带 version=2 与 petDataVersion=2）：宠物字段全部丢弃，写回新版默认；
 * - 新版备份：逐字段校验，非法值回退对应默认项，不污染本地数据。
 * 非宠物字段原样返回（由调用方按现有规则与本地合并）。
 */
export function sanitizeBackupPetSettings(
  incoming: Settings,
  isNewPetBackup: boolean,
): Settings {
  const name = incoming.petName;
  const base: Settings = { ...incoming };
  // 旧版宠物字段在任何备份里都不恢复
  delete base.petName;
  delete base.petAdoptedAt;
  delete base.lastSeenLevel;
  delete base.repairCards;

  if (!isNewPetBackup) {
    delete base.petDataVersion;
    delete base.petTemperament;
    delete base.petAccessoryColor;
    delete base.petAccessoryPattern;
    delete base.petDecorPreset;
    delete base.petMotionEnabled;
    delete base.petSessionReminderMinutes;
    delete base.petLastSeenBondLevel;
    delete base.petLastCelebratedDate;
    return { ...base, ...newPetSettingsDefaults() };
  }

  const defaults = newPetSettingsDefaults();
  base.petDataVersion = PET_DATA_VERSION;
  base.petName =
    typeof name === 'string' && name.trim().length > 0 && [...name.trim()].length <= 8
      ? name.trim()
      : defaults.petName!;
  base.petAdoptedAt =
    typeof base.petAdoptedAt === 'number' && Number.isFinite(base.petAdoptedAt)
      ? base.petAdoptedAt
      : newPetSettingsDefaults().petAdoptedAt!;
  base.petTemperament = isOneOf(base.petTemperament, PET_TEMPERAMENTS)
    ? base.petTemperament
    : 'curious';
  base.petAccessoryColor = isOneOf(base.petAccessoryColor, PET_ACCESSORY_COLORS)
    ? base.petAccessoryColor
    : 'cinnabar';
  base.petAccessoryPattern = typeof base.petAccessoryPattern === 'string' ? base.petAccessoryPattern : '';
  base.petDecorPreset = typeof base.petDecorPreset === 'string' ? base.petDecorPreset : '';
  base.petMotionEnabled = typeof base.petMotionEnabled === 'boolean' ? base.petMotionEnabled : true;
  base.petSessionReminderMinutes = isOneOf(base.petSessionReminderMinutes, PET_REMINDER_MINUTES)
    ? base.petSessionReminderMinutes
    : 0;
  base.petLastSeenBondLevel =
    typeof base.petLastSeenBondLevel === 'number' &&
    Number.isInteger(base.petLastSeenBondLevel) &&
    base.petLastSeenBondLevel >= 1 &&
    base.petLastSeenBondLevel <= 12
      ? base.petLastSeenBondLevel
      : 1;
  base.petLastCelebratedDate = isValidPetDayDate(base.petLastCelebratedDate)
    ? (base.petLastCelebratedDate as string)
    : '';
  return base;
}


/**
 * 有效相伴天数：重置后 `completed = true` 的 petDays 日期去重计数。
 * 同一天练习多少次都不额外增加；等级 / 阶段 / 奖励只由它派生。
 */
export async function countCompanionDays(): Promise<number> {
  const days = await db.petDays.toArray();
  return new Set(days.filter((d): d is PetDay => d.completed).map((d) => d.date)).size;
}
