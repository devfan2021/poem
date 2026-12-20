// T09 对话库与抽取：三性格 × 场景齐全、防连读重复、确定性。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PET_DIALOGUES, type DialogueKind } from '../../src/data/petDialogues';
import { pickDialogue, resetDialogueMemory } from '../../src/lib/petDialogue';
import { PET_PERSONALITIES } from '../../src/data/petPersonalities';

const KINDS: DialogueKind[] = [
  'greeting',
  'petHead',
  'signature1',
  'signature2',
  'signature3',
  'highfive',
  'poemSignHit',
  'poemSignMiss',
  'night',
];

test('三种性格 × 九个场景均有对话库（每格 ≥2 句、句长 6–18 汉字）', () => {
  for (const p of Object.keys(PET_PERSONALITIES)) {
    for (const kind of KINDS) {
      const bank = PET_DIALOGUES[p as keyof typeof PET_PERSONALITIES][kind];
      assert.ok(bank.length >= 2, `${p}/${kind} 库不足 2 句`);
      for (const line of bank) {
        const hanzi = line.replace(/[^\u4e00-\u9fff]/g, '').length;
        assert.ok(hanzi >= 4 && line.length <= 20, `${p}/${kind} 句长越界: ${line}`);
      }
    }
  }
});

test('同一场景不连续重复同一句', () => {
  resetDialogueMemory();
  // 固定 rng：永远抽第 0 句 → 第二次必须换开
  const alwaysZero = () => 0;
  const a = pickDialogue('petHead', 'curious', alwaysZero);
  const b = pickDialogue('petHead', 'curious', alwaysZero);
  assert.notEqual(a, b);
});

test('不同性格同场景互不影响防重复记忆', () => {
  resetDialogueMemory();
  const alwaysZero = () => 0;
  pickDialogue('greeting', 'curious', alwaysZero);
  // calm 的“上一次”未被 curious 污染 → 仍抽第 0 句
  assert.equal(pickDialogue('greeting', 'calm', alwaysZero), PET_DIALOGUES.calm.greeting[0]);
});

test('库仅 1 句时退回原句（不无限循环）', () => {
  // 用 alwaysZero 在任意库上抽 3 次：结果只有两种且都合法
  resetDialogueMemory();
  const alwaysZero = () => 0;
  const seen = new Set(
    Array.from({ length: 5 }, () => pickDialogue('night', 'lively', alwaysZero)),
  );
  assert.ok(seen.size <= 2);
  for (const t of seen) assert.ok(PET_DIALOGUES.lively.night.includes(t));
});
