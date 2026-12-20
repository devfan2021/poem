// T11 捉迷藏纯逻辑：藏处、点击判定、提示时机、重玩。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HIDE_SPOTS,
  HINT_AFTER_MISSES,
  clickSpot,
  newHideSeekRound,
  pickHideSpot,
  shouldHint,
  type HideSpot,
} from '../../src/lib/petHideSeek';
import type { PoemSign } from '../../src/lib/petSign';

const SIGN: PoemSign = {
  poemId: 'p1',
  title: '静夜思',
  author: '李白',
  sign: '床前明月光',
};

const SPOTS: HideSpot[] = HIDE_SPOTS.map((s) => s.id);

test('三个固定藏处，无更多', () => {
  assert.deepEqual(SPOTS, ['desk', 'cushion', 'window']);
  for (let i = 0; i < 50; i += 1) {
    assert.ok(SPOTS.includes(pickHideSpot()));
  }
});

test('rng 端点覆盖三个藏处', () => {
  const lo = pickHideSpot(() => 0);
  const mid = pickHideSpot(() => 0.5);
  const hi = pickHideSpot(() => 0.999);
  assert.equal(lo, SPOTS[0]);
  assert.equal(hi, SPOTS[SPOTS.length - 1]);
  assert.ok(SPOTS.includes(mid));
  assert.notEqual(lo, hi);
});

test('点击：命中置 found；未中累计；found 后点击无效', () => {
  let r = newHideSeekRound(SIGN, () => 0); // desk
  assert.equal(r.spot, 'desk');
  assert.equal(r.found, false);

  r = clickSpot(r, 'window'); // 未中
  assert.equal(r.found, false);
  assert.equal(r.misses, 1);

  r = clickSpot(r, 'cushion'); // 未中
  assert.equal(r.misses, HINT_AFTER_MISSES);

  r = clickSpot(r, 'desk'); // 命中
  assert.equal(r.found, true);
  assert.equal(r.misses, HINT_AFTER_MISSES); // 不再累加

  const after = clickSpot(r, 'window');
  assert.equal(after, r); // found 后不变
});

test('提示时机：前两次未找到后给，找到后不再给', () => {
  let r = newHideSeekRound(SIGN, () => 0); // desk
  assert.equal(shouldHint(r), false);
  r = clickSpot(r, 'window');
  assert.equal(shouldHint(r), false); // 1 次未找
  r = clickSpot(r, 'cushion');
  assert.equal(shouldHint(r), true); // 2 次未找
  r = clickSpot(r, 'desk');
  assert.equal(shouldHint(r), false); // 已找到
});

test('重玩：新一轮保留诗签能力、重置计数与藏处', () => {
  const a = newHideSeekRound(SIGN, () => 0);
  const b = newHideSeekRound(SIGN, () => 0.9);
  assert.equal(a.sign, SIGN);
  assert.equal(b.sign, SIGN);
  assert.notEqual(a.spot, b.spot);
  assert.equal(b.misses, 0);
  assert.equal(b.found, false);
});
