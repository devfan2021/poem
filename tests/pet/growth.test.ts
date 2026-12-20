// 12 级成长单一数据源（§9 / T04）：
// 全阈值边界、0/12/14/250/251、重复与未完成 petDay、同日重复、无 petDay 只有 sessions、漏学不回退。
import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../../src/db/db';
import {
  PET_LEVEL_REWARDS,
  PET_LEVEL_THRESHOLDS,
  PET_MAX_LEVEL,
  PET_STAGES,
  getPetProgress,
  getNextPetReward,
  petLevelFromDays,
  petStageFromDays,
  isPetRewardUnlocked,
  petRewardLevel,
} from '../../src/lib/pet';
import { countCompanionDays } from '../../src/lib/petProgress';
import { makeOldSettings, makePetDay, makeSession } from './fixtures';
import { resetDatabase, takeSnapshot } from './db-helpers';

test('等级边界：全部阈值当天与前后一天（§9.2 显式表）', () => {
  const cases: Array<[number, number]> = [
    [0, 1], [1, 2], [2, 2], [3, 3], [6, 3], [7, 4], [13, 4], [14, 5], [27, 5],
    [28, 6], [44, 6], [45, 7], [69, 7], [70, 8], [99, 8], [100, 9], [139, 9],
    [140, 10], [189, 10], [190, 11], [249, 11], [250, 12], [251, 12], [10000, 12],
  ];
  for (const [days, level] of cases) {
    assert.equal(petLevelFromDays(days), level, `${days} 天应为 L${level}`);
  }
});

test('§9.3 下一奖励口径：0 / 12 / 14 / 250 / 251 天', () => {
  assert.deepEqual(getNextPetReward(0), { level: 2, remainingDays: 1, rewardLabel: '“今日击掌”反馈' });
  assert.deepEqual(getNextPetReward(12), { level: 5, remainingDays: 2, rewardLabel: '第二次形态进化' });
  assert.deepEqual(getNextPetReward(14), { level: 6, remainingDays: 14, rewardLabel: '“诗签捉迷藏”' });
  assert.equal(getNextPetReward(250).level, null);
  assert.equal(getNextPetReward(251).level, null);
  assert.equal(getNextPetReward(251).remainingDays, 0);
});

test('getPetProgress：等级、阶段、奖励累计、满级状态', () => {
  const p0 = getPetProgress(0);
  assert.equal(p0.level, 1);
  assert.equal(p0.stage.id, 'fluff');
  assert.equal(p0.rewards.length, 1);
  assert.equal(p0.maxed, false);

  const p13 = getPetProgress(13);
  assert.equal(p13.level, 4);
  assert.equal(p13.stage.id, 'curious');
  assert.equal(p13.nextLevel, 5);
  assert.equal(p13.remainingDays, 1);

  const p250 = getPetProgress(250);
  assert.equal(p250.level, 12);
  assert.equal(p250.stage.id, 'ease');
  assert.equal(p250.maxed, true);
  assert.equal(p250.nextLevel, null);
  assert.equal(p250.nextReward, null);
  assert.ok(p250.rewards.length >= 18, '满级应累计全部 20+ 奖励');
});

test('奖励按稳定 ID 解锁，不比对文案', () => {
  assert.equal(petRewardLevel('poem-sign'), 5);
  assert.equal(isPetRewardUnlocked('poem-sign', 13), false, '13 天 = L4，诗签未解锁');
  assert.equal(isPetRewardUnlocked('poem-sign', 14), true, '14 天 = L5，诗签解锁');
  assert.equal(isPetRewardUnlocked('poem-sign', 250), true);
  assert.equal(petRewardLevel('不存在的奖励'), null);
  assert.equal(isPetRewardUnlocked('不存在的奖励', 250), false);
});

test('配置约束：阈值严格递增、奖励非空且 ID 唯一、六阶段无缝覆盖 L1–L12', () => {
  assert.equal(PET_LEVEL_THRESHOLDS.length, 12);
  assert.equal(PET_MAX_LEVEL, 12);
  assert.equal(PET_LEVEL_THRESHOLDS[0], 0);
  assert.equal(PET_LEVEL_THRESHOLDS[11], 250);
  for (let i = 1; i < PET_LEVEL_THRESHOLDS.length; i++) {
    assert.ok(PET_LEVEL_THRESHOLDS[i] > PET_LEVEL_THRESHOLDS[i - 1], `阈值 L${i + 1} 必须严格递增`);
  }

  const seen = new Set<string>();
  for (let level = 1; level <= 12; level++) {
    const rewards = PET_LEVEL_REWARDS[level] ?? [];
    assert.ok(rewards.length > 0, `L${level} 奖励非空`);
    for (const r of rewards) {
      assert.ok(!seen.has(r.id), `奖励 ID 唯一：${r.id}`);
      seen.add(r.id);
    }
  }

  const covered = new Set<number>();
  for (const stage of PET_STAGES) {
    for (let level = stage.range[0]; level <= stage.range[1]; level++) covered.add(level);
  }
  assert.equal(covered.size, 12, '六阶段无缝覆盖 L1–L12');
  for (let level = 1; level <= 12; level++) assert.ok(covered.has(level), `L${level} 必须有阶段`);

  // 每个等级都属于其声明的阶段（§9.1 映射表）
  const stageByLevel: Record<number, string> = {
    1: 'fluff', 2: 'fluff', 3: 'curious', 4: 'curious',
    5: 'study', 6: 'study', 7: 'recite', 8: 'recite',
    9: 'elegant', 10: 'elegant', 11: 'ease', 12: 'ease',
  };
  for (let level = 1; level <= 12; level++) {
    assert.equal(petStageFromDays(PET_LEVEL_THRESHOLDS[level - 1]).id, stageByLevel[level]);
  }
});

async function seedPetDays(...dates: Array<[string, boolean]>) {
  for (const [date, completed] of dates) await db.petDays.put(makePetDay(date, completed));
}

test('相伴日去重：重复日期与同日重复写入只算一天', async () => {
  await resetDatabase();
  await db.settings.put(makeOldSettings());
  // 重置前旧数据应被清掉（模拟升级）
  await seedPetDays(['2020-01-01', true]);
  const { ensurePetDataReset } = await import('../../src/lib/petProgress');
  await ensurePetDataReset();

  await seedPetDays(
    ['2026-01-01', true],
    ['2026-01-01', true], // 同日重复写入（bulkPut 覆盖）
    ['2026-01-01', true],
    ['2026-01-02', false], // 未完成不算
    ['2026-01-03', true],
  );
  assert.equal(await countCompanionDays(), 2, '只有 01-01 与 01-03 两个去重有效日');
  assert.equal(petLevelFromDays(await countCompanionDays()), 2, '2 天 = L2（L3 从 3 天开始）');
});

test('大量 sessions 但没有新版 petDay：相伴日为 0（不能由练习反推）', async () => {
  await resetDatabase();
  await db.settings.put(makeOldSettings());
  // 大量历史练习记录
  for (let i = 0; i < 50; i++) {
    await db.sessions.put(makeSession({ createdAt: 1000 + i }));
  }
  assert.equal(await db.sessions.count(), 50);
  assert.equal(await db.petDays.count(), 0, '没有任何新版 petDay');
  assert.equal(await countCompanionDays(), 0);
  assert.equal(petLevelFromDays(await countCompanionDays()), 1, '只有 0 相伴日 = L1');
});

test('漏学不回退：天数只增不减，等级单调不降', async () => {
  await resetDatabase();
  await db.settings.put(makeOldSettings());

  const days = ['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04', '2026-01-05'];
  for (const d of days) await db.petDays.put(makePetDay(d));
  const before = await countCompanionDays();
  const levelBefore = petLevelFromDays(before);

  // 之后漏学多天：没有新的 petDay 写入，历史也不会消失
  const after = await countCompanionDays();
  assert.equal(after, before, '漏学不产生新的相伴日，也不丢历史');
  assert.equal(petLevelFromDays(after), levelBefore, '等级不因漏学回退');
});

test('升级不写任何学习表：成长完全由 petDays 派生', async () => {
  await resetDatabase();
  await db.settings.put(makeOldSettings());
  const before = await takeSnapshot();

  // 跨越多个等级（L1 → L5）只靠 petDay 写入
  for (let i = 1; i <= 14; i += 1) {
    await db.petDays.put(makePetDay(`2026-01-${String(i).padStart(2, '0')}`));
  }
  assert.equal(await countCompanionDays(), 14);
  assert.equal(petLevelFromDays(await countCompanionDays()), 5, '14 天 = L5');

  const after = await takeSnapshot();
  // 成长完全由 petDays 派生：除 petDays 外所有表（含设置行）逐项不变
  assert.deepEqual(after.sessions, before.sessions);
  assert.deepEqual(after.reviews, before.reviews);
  assert.deepEqual(after.recordings, before.recordings);
  assert.deepEqual(after.knowledgeProgress, before.knowledgeProgress);
  assert.deepEqual(after.poems, before.poems);
  assert.deepEqual(after.settings, before.settings);
});
