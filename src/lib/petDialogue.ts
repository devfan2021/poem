// 对话抽取（§11.1）：由状态 + 性格决定候选集；同一场景不连续重复同一句。
import { PET_DIALOGUES, type DialogueKind } from '../data/petDialogues';
import type { PetTemperament } from '../data/types';

/** 上一句记录（模块级，仅防连读重复，不持久化） */
const lastPick = new Map<string, string>();

/**
 * 抽一句对话。rng 可注入以便测试；
 * 若抽到与上一次相同，则在库内换一句（库 < 2 句时退回原句）。
 */
export function pickDialogue(
  kind: DialogueKind,
  personality: PetTemperament,
  rng: () => number = Math.random,
): string {
  const bank = PET_DIALOGUES[personality][kind];
  const i = Math.min(Math.floor(rng() * bank.length), bank.length - 1);
  let text = bank[i];
  const key = `${personality}:${kind}`;
  const last = lastPick.get(key);
  if (last !== undefined && text === last && bank.length > 1) {
    let j = i;
    for (let guard = 0; guard < bank.length && bank[j] === last; guard += 1) {
      j = (j + 1) % bank.length;
    }
    text = bank[j];
  }
  lastPick.set(key, text);
  return text;
}

/** 测试用：清空上一句记录 */
export function resetDialogueMemory(): void {
  lastPick.clear();
}
