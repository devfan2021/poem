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
 * 有效相伴天数：重置后 `completed = true` 的 petDays 日期去重计数。
 * 同一天练习多少次都不额外增加；等级 / 阶段 / 奖励只由它派生。
 */
export async function countCompanionDays(): Promise<number> {
  const days = await db.petDays.toArray();
  return new Set(days.filter((d): d is PetDay => d.completed).map((d) => d.date)).size;
}
