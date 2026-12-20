// T13 升级反馈：未查看等级变化的纯逻辑。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unseenBondChanges } from '../../src/lib/pet';

test('首次建档（lastSeen=null）：不追溯补播', () => {
  assert.deepEqual(unseenBondChanges(null, 1), []);
  assert.deepEqual(unseenBondChanges(null, 12), []);
});

test('同级 / 降级：无变化', () => {
  assert.deepEqual(unseenBondChanges(5, 5), []);
  assert.deepEqual(unseenBondChanges(5, 3), []);
});

test('单级升级：一个待查看等级', () => {
  assert.deepEqual(unseenBondChanges(2, 3), [3]);
  assert.deepEqual(unseenBondChanges(11, 12), [12]);
});

test('跨级（L3→L7）：合并成一个列表，不连播多张', () => {
  assert.deepEqual(unseenBondChanges(3, 7), [4, 5, 6, 7]);
});

test('满级前跨级：全部列出且不越界', () => {
  assert.deepEqual(unseenBondChanges(1, 12), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(unseenBondChanges(12, 12), []);
});

test('恢复跨级（备份合并后）：同样合并为一个列表', () => {
  // 与跨级同一函数路径：从 L4 恢复到 L9 的设备
  assert.deepEqual(unseenBondChanges(4, 9), [5, 6, 7, 8, 9]);
});
