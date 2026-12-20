// 花园陈设（T08）：固定槽位 + 自由组合，不可拖拽，最多 8 件。
// 放置 / 移除 = 一次宠物动作（调用方触发）；「重定位」= 移除 + 放置 = 两次动作。
import { db } from '../db/db';
import type { Decoration, PetDecorSlot } from '../data/types';

/** 固定槽位（§7.6）：左 / 右 / 身后 / 头顶 / 脚下 */
export const PET_DECOR_SLOTS: PetDecorSlot[] = ['left', 'right', 'back', 'head', 'bottom'];

/** 同时最多陈设件数（§7.6） */
export const PET_DECOR_MAX = 8;

export async function listDecorations(): Promise<Decoration[]> {
  return db.decoration.toArray();
}

export async function decorationCount(): Promise<number> {
  return db.decoration.count();
}

/** 放置一件；槽位与件数超限返回 false（不落库） */
export async function placeDecoration(slot: PetDecorSlot, item: string): Promise<boolean> {
  if (!PET_DECOR_SLOTS.includes(slot)) return false;
  const count = await db.decoration.count();
  if (count >= PET_DECOR_MAX) return false;
  await db.decoration.add({ slot, item });
  return true;
}

/** 移除一件（槽位随之空出） */
export async function removeDecoration(id: number): Promise<void> {
  await db.decoration.delete(id);
}
