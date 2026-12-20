// 一次性宠物重置（petDataVersion 1 → 2）：重置、幂等、并发、回滚与学习表不变。
// 注意：第一个 import 必须是 fake-indexeddb/auto（经由 db-helpers 先行执行）。
import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { db, PET_DATA_VERSION, DEFAULT_SETTINGS } from '../../src/db/db';
import { ensurePetDataReset, newPetSettingsDefaults, countCompanionDays } from '../../src/lib/petProgress';
import { resetDatabase, takeSnapshot, tableCounts } from './db-helpers';
import { makePetDay, populateOldUser, realPoem, makeSession } from './fixtures';

test('升级：完整旧数据 → 宠物重置，学习表逐项不变', async () => {
  await populateOldUser();
  const before = await takeSnapshot();
  const beforeCounts = await tableCounts();

  await ensurePetDataReset();

  const after = await takeSnapshot();
  const afterCounts = await tableCounts();

  // 宠物侧：全部清零 + 新版默认
  assert.equal(after.petDays.length, 0);
  const settings = await db.settings.get('app');
  assert.ok(settings, '设置行仍在');
  assert.equal(settings!.petDataVersion, PET_DATA_VERSION);
  assert.equal(settings!.petName, '小诗鹅');
  assert.equal(settings!.petTemperament, 'curious');
  assert.equal(settings!.petAccessoryColor, 'cinnabar');
  assert.equal(settings!.petSessionReminderMinutes, 0);
  assert.equal(settings!.petMotionEnabled, true);
  assert.equal(settings!.petLastSeenBondLevel, 1);
  assert.equal(settings!.lastSeenLevel, undefined, '旧等级字段已移除');
  assert.equal(settings!.repairCards, undefined, '补签卡字段已移除');

  // 学习侧：逐表逐项不变
  assert.equal(afterCounts.poems, beforeCounts.poems);
  assert.equal(afterCounts.reviews, beforeCounts.reviews);
  assert.equal(afterCounts.sessions, beforeCounts.sessions);
  assert.equal(afterCounts.recordings, beforeCounts.recordings);
  assert.equal(afterCounts.knowledgeProgress, beforeCounts.knowledgeProgress);
  assert.deepEqual(after.poems, before.poems);
  assert.deepEqual(after.reviews, before.reviews);
  assert.deepEqual(after.sessions, before.sessions);
  assert.deepEqual(after.recordings, before.recordings);
  assert.deepEqual(after.knowledgeProgress, before.knowledgeProgress);

  // 非宠物设置保留（populateOldUser 经 DEFAULT_SETTINGS 派生）
  assert.equal(settings!.pinHash, undefined);
  assert.equal(settings!.soundOn, true);
  assert.equal(settings!.newPerDay, 2);
  assert.equal(settings!.quizOn, true);
  assert.equal(settings!.seedVersion, 10);
});

test('幂等：连续启动两次，第二次不清除新版数据', async () => {
  await populateOldUser();
  await ensurePetDataReset();
  const firstAdoptedAt = (await db.settings.get('app'))!.petAdoptedAt;

  // 第一次重置后，新版正常产生一条相伴日与新装扮
  await db.petDays.put(makePetDay('2026-01-02'));
  await db.settings.put({ ...((await db.settings.get('app'))!), petAccessoryColor: 'jade' });

  await ensurePetDataReset();

  const settings = (await db.settings.get('app'))!;
  assert.equal(settings.petAdoptedAt, firstAdoptedAt, '第二次不重新初始化');
  assert.equal((await db.petDays.count()), 1, '新版相伴日保留');
  assert.equal(settings.petAccessoryColor, 'jade', '新版装扮保留');
});

test('并发：StrictMode 双调用只产生一次有效重置', async () => {
  await populateOldUser();
  await Promise.all([ensurePetDataReset(), ensurePetDataReset()]);

  const settings = (await db.settings.get('app'))!;
  assert.equal(settings.petDataVersion, PET_DATA_VERSION);
  assert.equal(await db.petDays.count(), 0);
  // 学习表仍在
  assert.equal(await db.sessions.count(), 4);
  assert.equal(await db.reviews.count(), 2);
});

test('回滚：事务中途失败时，不留“已清理未写版本”的半完成状态', async () => {
  await populateOldUser();
  const petDayCountBefore = await db.petDays.count();

  const originalPut = db.settings.put.bind(db.settings);
  (db.settings as { put: unknown }).put = async () => {
    throw new Error('injected-failure');
  };
  try {
    await assert.rejects(ensurePetDataReset(), /injected-failure/);
  } finally {
    (db.settings as { put: unknown }).put = originalPut;
  }

  // 回滚后：版本未写（下一次启动会重试），宠物数据一个都没少
  const settings = (await db.settings.get('app'))!;
  assert.equal(settings.petDataVersion, undefined);
  assert.equal(await db.petDays.count(), petDayCountBefore, 'petDays 完整回滚');

  // 恢复后可正常完成重置
  await ensurePetDataReset();
  assert.equal((await db.settings.get('app'))!.petDataVersion, PET_DATA_VERSION);
  assert.equal(await db.petDays.count(), 0);
});

test('新用户：没有设置行也能走到新版默认（ensureSeeded 先建行）', async () => {
  await resetDatabase();
  // 模拟 ensureSeeded 建行（无旧宠物字段）
  await db.settings.put({ ...DEFAULT_SETTINGS, seedVersion: 10 });

  await ensurePetDataReset();

  const settings = (await db.settings.get('app'))!;
  assert.equal(settings.petDataVersion, PET_DATA_VERSION);
  assert.equal(settings.petName, '小诗鹅');
  assert.equal(await db.petDays.count(), 0);
  // 版本号已写：再次调用直接跳过
  const adoptedAt = settings.petAdoptedAt;
  await new Promise((r) => setTimeout(r, 5));
  await ensurePetDataReset();
  assert.equal((await db.settings.get('app'))!.petAdoptedAt, adoptedAt);
});

test('countCompanionDays：只统计重置后 completed 的去重日期', async () => {
  await populateOldUser();
  await ensurePetDataReset();
  assert.equal(await countCompanionDays(), 0);

  const poem = realPoem('静夜思');
  await db.sessions.add(makeSession({ poemId: poem.id, date: '2026-01-02' }));
  await db.sessions.add(makeSession({ poemId: poem.id, date: '2026-01-02' })); // 同日第二次
  await db.petDays.put(makePetDay('2026-01-02'));
  await db.petDays.put(makePetDay('2026-01-02')); // 重复写入
  await db.petDays.put(makePetDay('2026-01-03', false)); // 未完成不计
  await db.petDays.put(makePetDay('2026-01-04'));

  assert.equal(await countCompanionDays(), 2);
});

test('默认值契约：newPetSettingsDefaults 覆盖 §12.2 全部新字段', () => {
  const defaults = newPetSettingsDefaults(1234);
  assert.deepEqual(Object.keys(defaults).sort(), [
    'petAccessoryColor',
    'petAccessoryPattern',
    'petAdoptedAt',
    'petDataVersion',
    'petDecorPreset',
    'petLastSeenBondLevel',
    'petMotionEnabled',
    'petName',
    'petSessionReminderMinutes',
    'petTemperament',
  ]);
  assert.equal(defaults.petAdoptedAt, 1234);
  assert.equal(defaults.petDataVersion, PET_DATA_VERSION);
});
