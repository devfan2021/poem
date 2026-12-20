// 夹具自测：构造、幂等、隔离、快照稳定性。
import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../../src/db/db';
import { resetDatabase, takeSnapshot, snapshotsEqual, tableCounts } from './db-helpers';
import { makePoem, makeSession, makePetDay, makeRecording, makeOldSettings, populateOldUser } from './fixtures';

test('夹具：各类实体都能构造并写入 IndexedDB', async () => {
  await resetDatabase();
  const poem = makePoem({ id: 'fixture-p1' });
  await db.poems.put(poem);
  await db.settings.put(makeOldSettings());
  await db.sessions.add(makeSession({ poemId: 'fixture-p1' }));
  await db.recordings.add(makeRecording('fixture-p1'));
  await db.petDays.put(makePetDay('2026-01-01'));

  const snap = await takeSnapshot();
  assert.equal(snap.poems.length, 1);
  assert.equal(snap.sessions.length, 1);
  assert.equal(snap.recordings.length, 1);
  assert.equal(snap.petDays.length, 1);
  assert.equal(snap.settings?.petName, '小诗鹅');
  assert.equal(snap.settings?.petDataVersion, undefined, '旧版设置不应带 petDataVersion');
});

test('夹具：连续构造两次旧用户，快照逐项一致', async () => {
  await populateOldUser();
  const first = await takeSnapshot();
  await populateOldUser();
  const second = await takeSnapshot();
  assert.ok(snapshotsEqual(first, second), '两次构造的旧用户数据必须一致');
  // 内容健全性抽查
  assert.equal(first.poems.length, 5);
  assert.equal(first.reviews.length, 2);
  assert.equal(first.sessions.length, 4);
  assert.equal(first.petDays.length, 10);
  assert.equal(first.knowledgeProgress.length, 1);
});

test('夹具：清理后数据库为空，下一次构造读不到上一次数据', async () => {
  await populateOldUser();
  await resetDatabase();
  const counts = await tableCounts();
  assert.deepEqual(counts, {
    poems: 0,
    reviews: 0,
    sessions: 0,
    recordings: 0,
    settings: 0,
    petDays: 0,
    knowledgeProgress: 0,
  });
});
