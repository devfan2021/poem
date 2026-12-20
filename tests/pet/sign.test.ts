// T10 诗签：候选并集、14 字短句规则、严格只读、空状态。
import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../../src/db/db';
import { makePoem, makeSession } from './fixtures';
import { resetDatabase, takeSnapshot } from './db-helpers';
import {
  fetchPoemSign,
  listStudiedPoemIds,
  pickPoemSign,
  hanziCount,
  SIGN_MAX_HANZI,
} from '../../src/lib/petSign';
import type { Poem } from '../../src/data/types';

test('候选 = reviews ∪ sessions(learn) ∩ 诗库，排除未学与已移除', async () => {
  await resetDatabase();
  const p1 = makePoem({ id: 'p1', lines: ['短句一行'] });
  const p2 = makePoem({ id: 'p2' });
  const p3 = makePoem({ id: 'p3' });
  await db.poems.bulkPut([p1, p2, p3]);

  await db.reviews.put({ poemId: 'p1', stage: 0, dueDate: '2026-01-05', learnedAt: 1, lapses: 0 });
  await db.reviews.put({ poemId: 'p2', stage: 1, dueDate: '2026-01-06', learnedAt: 2, lapses: 0 });
  await db.reviews.put({ poemId: 'gone', stage: 0, dueDate: '2026-01-07', learnedAt: 3, lapses: 0 }); // 已移除
  await db.sessions.bulkAdd([
    makeSession({ poemId: 'p3', mode: 'learn' }),
    makeSession({ poemId: 'p2', mode: 'review' }), // review 不算“学过”，但 p2 已在 reviews
  ]);

  const ids = await listStudiedPoemIds();
  // p1(reviews) + p2(reviews) + p3(learn session)；'gone' 不在诗库
  assert.deepEqual(new Set(ids), new Set(['p1', 'p2', 'p3']));
  // 最近学习的在前：p3 的 learn 更新
  assert.equal(ids[0], 'p3');
});

test('pickPoemSign：取 ≤14 汉字最短句；无可用短句返回 null', () => {
  const a: Poem = {
    ...makePoem({ id: 'a' }),
    lines: ['床前明月光，', '疑是地上霜。', '举头望明月，', '低头思故乡。'],
  };
  const long: Poem = {
    ...makePoem({ id: 'long' }),
    lines: [
      '这是一句超过十四个字用来验证规则边界的长句',
      '这一句也超过了十四个汉字的限制哦',
    ],
  };
  const empty: Poem = { ...makePoem({ id: 'e' }), lines: ['   ', ''] };

  const sig = pickPoemSign([a, long, empty], () => 0);
  assert.ok(sig);
  assert.equal(sig!.poemId, 'a');
  assert.equal(sig!.sign, '床前明月光，'); // 平手时保留第一句
  assert.ok(hanziCount(sig!.sign) <= SIGN_MAX_HANZI);

  assert.equal(pickPoemSign([long, empty]), null);
});

test('fetchPoemSign 严格只读：学习数据快照前后一致', async () => {
  await resetDatabase();
  const p1 = makePoem({ id: 'p1' });
  const p2 = makePoem({ id: 'p2' });
  await db.poems.bulkPut([p1, p2]);
  await db.reviews.put({ poemId: 'p1', stage: 2, dueDate: '2026-01-10', learnedAt: 5, lapses: 1 });
  await db.sessions.add(makeSession({ poemId: 'p2', mode: 'learn' }));

  const before = await takeSnapshot();
  for (let i = 0; i < 6; i += 1) {
    await fetchPoemSign();
  }
  const after = await takeSnapshot();
  assert.deepEqual(after, before);
});

test('无已学诗 → null（空状态）', async () => {
  await resetDatabase();
  await db.poems.add(makePoem({ id: 'p1' })); // 诗库有，但没学过
  assert.equal(await fetchPoemSign(), null);
});

test('不连读同一首：rng 恒 0 时仍可在多次 fetch 间变化或库不足', async () => {
  await resetDatabase();
  const a = makePoem({ id: 'a', title: '甲' });
  const b = makePoem({ id: 'b', title: '乙' });
  await db.poems.bulkPut([a, b]);
  await db.sessions.bulkAdd([
    makeSession({ poemId: 'a' }),
    makeSession({ poemId: 'b' }),
  ]);
  const s1 = await fetchPoemSign(() => 0);
  const s2 = await fetchPoemSign(() => 0.99);
  assert.ok(s1 && s2);
  expectDifferentEnds(a, b);
  function expectDifferentEnds(pa: Poem, pb: Poem) {
    const lo = pickPoemSign([pa, pb], () => 0);
    const hi = pickPoemSign([pa, pb], () => 0.999);
    assert.ok(lo && hi);
    assert.notEqual(lo.poemId, hi.poemId);
  }
});
