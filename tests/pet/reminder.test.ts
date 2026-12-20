// T12 时长提醒：纯函数判定。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PET_REMINDER_MINUTES,
  addVisibleTime,
  shouldShowPetReminder,
} from '../../src/lib/petProgress';

test('可选值域：0（关）/ 3 / 5 / 10 分钟', () => {
  assert.deepEqual([...PET_REMINDER_MINUTES], [0, 3, 5, 10]);
});

test('关闭（0 分钟）永不提示', () => {
  for (const ms of [0, 60_000, 3_600_000]) {
    assert.equal(shouldShowPetReminder({ elapsedMs: ms, minutes: 0, dismissed: false }), false);
  }
});

test('到点才提示：3 分钟 = 180s', () => {
  assert.equal(
    shouldShowPetReminder({ elapsedMs: 179_999, minutes: 3, dismissed: false }),
    false,
  );
  assert.equal(shouldShowPetReminder({ elapsedMs: 180_000, minutes: 3, dismissed: false }), true);
  assert.equal(shouldShowPetReminder({ elapsedMs: 600_000, minutes: 3, dismissed: false }), true);
});

test('点「知道了」后当次不再提示', () => {
  assert.equal(
    shouldShowPetReminder({ elapsedMs: 300_000, minutes: 3, dismissed: true }),
    false,
  );
});

test('异常输入（负数/NaN）不提示', () => {
  assert.equal(
    shouldShowPetReminder({ elapsedMs: -5, minutes: 3, dismissed: false }),
    false,
  );
  assert.equal(
    shouldShowPetReminder({ elapsedMs: Number.NaN, minutes: 3, dismissed: false }),
    false,
  );
  assert.equal(
    shouldShowPetReminder({ elapsedMs: 600_000, minutes: -1, dismissed: false }),
    false,
  );
});

test('后台暂停：不可见的时段不累计，可见时段正常累计', () => {
  let st = { visibleMs: 0, lastTickMs: 0 };
  st = addVisibleTime(st, 10_000, true); // 10s 可见
  assert.equal(st.visibleMs, 10_000);
  st = addVisibleTime(st, 100_000, false); // 后台 90s 丢弃
  assert.equal(st.visibleMs, 10_000);
  assert.equal(st.lastTickMs, 100_000);
  st = addVisibleTime(st, 130_000, true); // 回来后又 30s
  assert.equal(st.visibleMs, 40_000);
});

test('后台暂停 + 到点判定：后台 10 分钟不算，前台 3 分钟才提示', () => {
  let st = { visibleMs: 0, lastTickMs: 0 };
  st = addVisibleTime(st, 600_000, false); // 后台 10 分钟
  st = addVisibleTime(st, 600_000 + 179_000, true); // 前台 179s
  assert.equal(
    shouldShowPetReminder({ elapsedMs: st.visibleMs, minutes: 3, dismissed: false }),
    false,
  );
  st = addVisibleTime(st, 600_000 + 180_000, true);
  assert.equal(
    shouldShowPetReminder({ elapsedMs: st.visibleMs, minutes: 3, dismissed: false }),
    true,
  );
});
