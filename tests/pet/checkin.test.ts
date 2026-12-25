// 相伴日判定（§5.2 / §9.1）：完成今日计划才记一天；休息日不惩罚；额外练习不多记。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isTodayPlanComplete } from '../../src/lib/petProgress';

const base = { learnedToday: 0, newPerDay: 2, remainingUnseen: 5, dueIds: ['a', 'b'], doneIds: [] };

test('休息日（无新诗、无到期）：直接算完成，不惩罚', () => {
  assert.equal(
    isTodayPlanComplete({ ...base, newPerDay: 0, remainingUnseen: 0, dueIds: [] }),
    true,
  );
});

test('只做了一首复习 → 未完成', () => {
  assert.equal(isTodayPlanComplete({ ...base, doneIds: ['a'] }), false);
});

test('新诗额度用完但到期复习没做完 → 未完成', () => {
  assert.equal(
    isTodayPlanComplete({ ...base, learnedToday: 2, remainingUnseen: 3, doneIds: [] }),
    false,
  );
});

test('新诗与到期复习都完成 → 完成', () => {
  assert.equal(
    isTodayPlanComplete({ ...base, learnedToday: 2, remainingUnseen: 3, doneIds: ['b', 'a'] }),
    true,
  );
});

test('已无未学诗时，不需要额外新诗也算完成', () => {
  assert.equal(
    isTodayPlanComplete({ ...base, remainingUnseen: 0, doneIds: ['a', 'b'] }),
    true,
  );
});

test('额外练习不改变判定（同一天多背几首仍是同一个结果）', () => {
  const once = isTodayPlanComplete({ ...base, learnedToday: 2, doneIds: ['a', 'b'] });
  const extra = isTodayPlanComplete({
    ...base,
    learnedToday: 9,
    remainingUnseen: 0,
    doneIds: ['a', 'b', 'c', 'd'],
  });
  assert.equal(once, true);
  assert.equal(extra, true);
});
