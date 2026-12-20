// T08 小院：陈设库（固定槽位 / 8 件上限 / 移除）+ 成长展示逻辑（12 级派生）。
import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { db, DEFAULT_SETTINGS } from '../../src/db/db';
import {
  PET_DECOR_MAX,
  PET_DECOR_SLOTS,
  listDecorations,
  placeDecoration,
  removeDecoration,
} from '../../src/lib/petDecor';
import {
  PET_LEVEL_REWARDS,
  PET_MAX_LEVEL,
  getPetProgress,
  isPetRewardUnlocked,
} from '../../src/lib/pet';
import { resetDatabase } from './db-helpers';
import { getSettings } from '../../src/db/db';

test('陈设：放置 / 列出 / 移除', async () => {
  await resetDatabase();
  assert.equal(await placeDecoration('back', 'decor-lantern'), true);
  assert.equal(await placeDecoration('head', 'decor-desk'), true);

  const list = await listDecorations();
  assert.equal(list.length, 2);
  assert.ok(list.some((d) => d.slot === 'back' && d.item === 'decor-lantern'));

  const target = list.find((d) => d.item === 'decor-desk')!;
  await removeDecoration(target.id!);
  const after = await listDecorations();
  assert.equal(after.length, 1);
  assert.ok(after.every((d) => d.slot === 'back'), '槽位随之空出');
});

test('陈设：8 件上限——第 9 件被拒绝且不落库', async () => {
  await resetDatabase();
  const slots = PET_DECOR_SLOTS;
  for (let i = 0; i < PET_DECOR_MAX; i++) {
    assert.equal(await placeDecoration(slots[i % slots.length], `decor-x${i}`), true);
  }
  assert.equal((await listDecorations()).length, PET_DECOR_MAX);

  // 第 9 件（任意槽位）被拒绝
  assert.equal(await placeDecoration('left', 'decor-overflow'), false);
  assert.equal((await listDecorations()).length, PET_DECOR_MAX);

  // 移除一件后再次可放
  const first = (await listDecorations())[0];
  await removeDecoration(first.id!);
  assert.equal(await placeDecoration(first.slot, 'decor-refill'), true);
  assert.equal((await listDecorations()).length, PET_DECOR_MAX);
});

test('陈设：非法槽位被拒绝', async () => {
  await resetDatabase();
  assert.equal(await placeDecoration('middle' as never, 'decor-lantern'), false);
  assert.equal((await listDecorations()).length, 0);
});

test('成长展示：天数 → 等级 / 阶段 / 下一奖励 单调递增', () => {
  const p0 = getPetProgress(0);
  assert.equal(p0.level, 1);
  assert.equal(p0.stage.id, 'fluff');
  assert.ok(p0.nextLevel !== null, '非满级必有下一奖励信息');

  const pEase = getPetProgress(190);
  assert.equal(pEase.stage.id, 'ease');
  assert.equal(pEase.maxed, false);

  const pMax = getPetProgress(10000);
  assert.equal(pMax.level, PET_MAX_LEVEL);
  assert.equal(pMax.maxed, true);
  assert.equal(pMax.nextReward, null, '满级无下一奖励');

  // 奖励解锁随天数单调不减（按稳定 ID 判定）
  const allIds = Object.values(PET_LEVEL_REWARDS).flat().map((r) => r.id);
  assert.ok(allIds.length > 0);
  assert.equal(new Set(allIds).size, allIds.length, '奖励 ID 全局唯一');
  let unlockedAt0 = 0;
  let unlockedAt100 = 0;
  let unlockedAt250 = 0;
  for (const id of allIds) {
    unlockedAt0 += isPetRewardUnlocked(id, 0) ? 1 : 0;
    unlockedAt100 += isPetRewardUnlocked(id, 100) ? 1 : 0;
    unlockedAt250 += isPetRewardUnlocked(id, 250) ? 1 : 0;
  }
  assert.ok(unlockedAt0 < unlockedAt100, '100 天应解锁更多');
  assert.ok(unlockedAt100 < unlockedAt250, '满级后应解锁更多');
});

test('个性化：五个字段经 Settings 落库并可读回（§12.2 唯一配置源）', async () => {
  await resetDatabase();
  await db.settings.put({ ...DEFAULT_SETTINGS });
  const base = await getSettings();
  const draft = {
    petTemperament: 'lively' as const,
    petAccessoryColor: 'jade' as const,
    petAccessoryPattern: 'pattern-wave',
    petSessionReminderMinutes: 5 as const,
    petMotionEnabled: false,
  };
  await db.settings.put({ ...base, ...draft, petDataVersion: 2 });

  const back = await getSettings();
  assert.equal(back.petTemperament, 'lively');
  assert.equal(back.petAccessoryColor, 'jade');
  assert.equal(back.petAccessoryPattern, 'pattern-wave');
  assert.equal(back.petSessionReminderMinutes, 5);
  assert.equal(back.petMotionEnabled, false);
  // 学习相关字段不受影响
  assert.equal(back.newPerDay, DEFAULT_SETTINGS.newPerDay);
});
