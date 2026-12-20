// 新旧备份识别与安全恢复（§12.3 / T03）：
// 旧备份忽略宠物、新版双标记往返、伪造标记、非法日期、本地多出、非法设置、异常回滚。
import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { db, PET_DATA_VERSION } from '../../src/db/db';
import { exportBackup, restoreBackup } from '../../src/lib/backup';
import { ensurePetDataReset, validCompanionDays, sanitizeBackupPetSettings } from '../../src/lib/petProgress';
import {
  PET_ACCESSORY_COLORS,
  PET_REMINDER_MINUTES,
  PET_TEMPERAMENTS,
} from '../../src/lib/petProgress';
import type { PetDay, Settings } from '../../src/data/types';
import { resetDatabase, takeSnapshot, snapshotsEqual, tableCounts } from './db-helpers';
import { makeOldSettings, makePetDay, populateOldUser } from './fixtures';

/** 组一份指定版本的备份 JSON（可注入任意字段） */
function backupJson(over: Record<string, unknown> = {}): string {
  return JSON.stringify({
    version: 2,
    petDataVersion: PET_DATA_VERSION,
    exportedAt: '2026-01-02T10:00:00.000Z',
    poems: [],
    reviews: [],
    sessions: [],
    settings: [],
    petDays: [],
    knowledgeProgress: [],
    ...over,
  });
}

test('导出：顶层同时写 version=2 与 petDataVersion=2', async () => {
  await populateOldUser();
  await ensurePetDataReset();
  await db.petDays.put(makePetDay('2026-01-02'));

  const text = await (await exportBackup()).text();
  const payload = JSON.parse(text) as Record<string, unknown>;
  assert.equal(payload.version, 2);
  assert.equal(payload.petDataVersion, PET_DATA_VERSION);
  assert.equal((payload.petDays as unknown[]).length, 1);
});

test('旧版备份（含宠物字段与 petDays）：宠物全部忽略并重置，学习数据正常恢复', async () => {
  // 本地：一个已经有新版宠物数据的用户
  await resetDatabase();
  await db.settings.put(makeOldSettings());
  await ensurePetDataReset();
  await db.petDays.put(makePetDay('2026-01-05'));
  const before = await takeSnapshot();

  // 旧备份：version 1，带旧宠物字段与 petDays
  const result = await restoreBackup(
    backupJson({
      version: 1,
      petDays: [makePetDay('2020-01-01'), makePetDay('2020-01-02')],
      settings: [
        {
          ...makeOldSettings(),
          petName: '旧版名字',
          lastSeenLevel: 30,
          repairCards: 3,
        },
      ],
      reviews: [{ poemId: 'old-review', stage: 2, dueDate: '2026-01-03', learnedAt: 1, lapses: 0 }],
    }),
  );

  assert.equal(result.petStatus, 'legacy');
  assert.equal(result.petDays, 0, '旧备份 petDays 恢复数为 0');
  assert.equal(await db.petDays.count(), 0, '本地新版 petDays 被清空（§12.3）');
  assert.equal(result.reviews, 1, '学习数据正常恢复');

  const settings = (await db.settings.get('app'))!;
  assert.equal(settings.petDataVersion, PET_DATA_VERSION);
  assert.equal(settings.petName, '小诗鹅', '旧版名字不恢复');
  assert.equal(settings.lastSeenLevel, undefined);
  assert.equal(settings.repairCards, undefined);

  // 学习表：只有备份里的 review 被并入，其余保持
  const after = await takeSnapshot();
  assert.ok(after.reviews.some((r) => r.poemId === 'old-review'));
  assert.equal(after.petDays.length, 0);
  void before;
});

test('伪造标记：version=2 但缺 petDataVersion → 按旧版处理', async () => {
  await resetDatabase();
  await db.settings.put(makeOldSettings());
  await ensurePetDataReset();
  await db.petDays.put(makePetDay('2026-01-05'));

  const result = await restoreBackup(
    backupJson({
      version: 2,
      petDataVersion: undefined,
      petDays: [makePetDay('2020-01-01')],
    }),
  );

  assert.equal(result.petStatus, 'legacy');
  assert.equal(await db.petDays.count(), 0);
  assert.equal((await db.settings.get('app'))!.petDataVersion, PET_DATA_VERSION);
});

test('伪造标记：version=1 但带 petDataVersion=2 → 仍按旧版处理（必须双标记同时满足）', async () => {
  await resetDatabase();
  await db.settings.put(makeOldSettings());
  await ensurePetDataReset();

  const result = await restoreBackup(
    backupJson({
      version: 1,
      petDataVersion: 2,
      petDays: [makePetDay('2020-01-01')],
    }),
  );

  assert.equal(result.petStatus, 'legacy');
  assert.equal(result.petDays, 0);
  assert.equal(await db.petDays.count(), 0);
});

test('新版往返：导出再恢复，宠物设置与相伴日逐项一致（去重后数量）', async () => {
  await resetDatabase();
  await db.settings.put(makeOldSettings());
  await ensurePetDataReset();
  // 制造个性化 + 5 天相伴（含重复与未完成写入）
  await db.settings.put({
    ...((await db.settings.get('app'))!),
    petName: '小诗鹅',
    petTemperament: 'calm',
    petAccessoryColor: 'indigo',
  });
  for (const d of ['2026-01-01', '2026-01-02', '2026-01-02', '2026-01-03', '2026-01-04', '2026-01-05']) {
    await db.petDays.put(makePetDay(d));
  }
  await db.petDays.put(makePetDay('2026-01-06', false));

  const text = await (await exportBackup()).text();

  // 本地清空模拟换设备
  await resetDatabase();
  await db.settings.put(makeOldSettings());
  await ensurePetDataReset();
  await db.petDays.put(makePetDay('2026-01-09')); // 本地多出的相伴日

  const result = await restoreBackup(text);

  assert.equal(result.petStatus, 'new');
  assert.equal(result.petDays, 5, '恢复去重后的有效日期数');
  assert.equal(await db.petDays.count(), 5, '事务内替换：本地多出的日期不累加');
  const settings = (await db.settings.get('app'))!;
  assert.equal(settings.petTemperament, 'calm');
  assert.equal(settings.petAccessoryColor, 'indigo');
});

test('非法数据：坏日期 / 重复 / completed=false 不进本地', async () => {
  await resetDatabase();
  await db.settings.put(makeOldSettings());
  await ensurePetDataReset();

  const result = await restoreBackup(
    backupJson({
      petDays: [
        makePetDay('2026-02-30'), // 不存在的日期
        makePetDay('2026-13-01'),
        makePetDay('2026-01-01'),
        makePetDay('2026-01-01'), // 重复
        makePetDay('2026-01-02', false), // 未完成
        { date: '2026-01-03', completed: true, source: 'weird' } as never, // 非法 source → 归一为 auto
        { date: '昨天', completed: true, source: 'auto' } as never, // 格式非法
      ],
    }),
  );

  assert.equal(result.petDays, 2, '只有两个合法去重日期（2026-01-01、2026-01-03）');
  const days = await db.petDays.toArray();
  assert.deepEqual(
    days.map((d) => d.date),
    ['2026-01-01', '2026-01-03'],
  );
  assert.equal(days[0].source, 'auto');
  assert.equal(days[1].source, 'auto', '非法 source 归一为 auto，不污染类型');
});

test('非法宠物设置回退默认，不污染本地', async () => {
  const dirty: Settings = {
    ...makeOldSettings(),
    petTemperament: 'evil' as never,
    petAccessoryColor: 'neon' as never,
    petSessionReminderMinutes: 99 as never,
    petMotionEnabled: 'yes' as never,
    petName: '一二三四五六七八九', // 超过 8 字
    petLastSeenBondLevel: 30,
    petLastCelebratedDate: '不是日期',
    petAdoptedAt: '昨天' as never,
  };

  const sanitized = sanitizeBackupPetSettings(dirty, true);
  assert.equal(sanitized.petTemperament, 'curious');
  assert.equal(sanitized.petAccessoryColor, 'cinnabar');
  assert.equal(sanitized.petSessionReminderMinutes, 0);
  assert.equal(sanitized.petMotionEnabled, true);
  assert.equal(sanitized.petName, '小诗鹅');
  assert.equal(sanitized.petLastSeenBondLevel, 1);
  assert.equal(sanitized.petLastCelebratedDate, '');
  assert.equal(typeof sanitized.petAdoptedAt, 'number');
});

test('合法值域：三性格 / 三配色 / 四提醒档位全部可校验', async () => {
  const ok = sanitizeBackupPetSettings(
    {
      ...makeOldSettings(),
      petTemperament: 'lively',
      petAccessoryColor: 'jade',
      petSessionReminderMinutes: 10,
      petName: '小鹅',
      petLastSeenBondLevel: 12,
    },
    true,
  );
  assert.equal(ok.petTemperament, 'lively');
  assert.equal(ok.petAccessoryColor, 'jade');
  assert.equal(ok.petSessionReminderMinutes, 10);
  assert.equal(ok.petName, '小鹅');
  assert.equal(ok.petLastSeenBondLevel, 12);

  // 值域常量与设计一致
  assert.deepEqual([...PET_TEMPERAMENTS].sort(), ['calm', 'curious', 'lively']);
  assert.deepEqual([...PET_ACCESSORY_COLORS].sort(), ['cinnabar', 'indigo', 'jade']);
  assert.deepEqual([...PET_REMINDER_MINUTES].sort((a, b) => a - b), [0, 3, 5, 10]);
});

test('validCompanionDays：纯函数去重与校验', () => {
  const rows: PetDay[] = [
    makePetDay('2026-01-01'),
    makePetDay('2026-01-01'),
    makePetDay('2026-01-02', false),
    { date: '2026-04-31', completed: true, source: 'auto' },
  ];
  assert.deepEqual(
    validCompanionDays(rows).map((d) => `${d.date}:${d.source}`),
    ['2026-01-01:auto'],
  );
});

test('回滚：恢复中途失败时，事务内已写入的表全部回滚', async () => {
  // 本地有一个用户
  await populateOldUser();
  await ensurePetDataReset();
  await db.petDays.put(makePetDay('2026-01-05'));
  const before = await takeSnapshot();
  const beforeCounts = await tableCounts();

  // 注入 sessions 写入失败（transactions 内 poems/reviews 先写 → 都应回滚）
  const originalBulkPut = db.sessions.bulkPut.bind(db.sessions);
  (db.sessions as { bulkPut: unknown }).bulkPut = async () => {
    throw new Error('injected-failure');
  };
  try {
    await assert.rejects(
      restoreBackup(
        backupJson({
          reviews: [{ poemId: 'x1', stage: 0, dueDate: '2026-01-01', learnedAt: 1, lapses: 0 }],
          sessions: [
            { poemId: 'x1', mode: 'learn', rating: 'easy', date: '2026-01-01', createdAt: 1 },
          ],
          petDays: [makePetDay('2026-01-01')],
        }),
      ),
      /injected-failure/,
    );
  } finally {
    (db.sessions as { bulkPut: unknown }).bulkPut = originalBulkPut;
  }

  const after = await takeSnapshot();
  assert.ok(snapshotsEqual(before, after), '事务回滚后各表与恢复前一致');
  const afterCounts = await tableCounts();
  assert.deepEqual(afterCounts, beforeCounts);
  assert.equal(await db.petDays.count(), 1, 'petDays 替换也回滚');
});
