// 宠物性格（静态配置，§12.4）：三种性格是三个独立角色，不是三套换色（§7.2）。
// 每种性格拥有独立的 body / head / wing 轮廓、默认姿态、标志动作与节奏；
// 资产 ID 在 src/data/petVisuals 的清单中解析，本文件只描述“这个性格是谁”。

import type { PetAccessoryColor, PetTemperament } from './types';

export interface PetPersonality {
  id: PetTemperament;
  /** 界面显示的中文名 */
  name: string;
  /** 选择页的一句话气质描述（面向孩子，不评判好坏） */
  tagline: string;
  /** 默认配饰色（可在装扮页改） */
  accessoryColor: PetAccessoryColor;
  /** L3 / L7 / L10 三级标志动作的稳定 ID（动作实现与关键姿态在 petVisuals 清单） */
  signatureMoves: [string, string, string];
}

export const PET_PERSONALITIES: Record<PetTemperament, PetPersonality> = {
  curious: {
    id: 'curious',
    name: '好奇派',
    tagline: '总想看看这一句里藏着什么',
    accessoryColor: 'cinnabar',
    signatureMoves: ['move-curious-1', 'move-curious-2', 'move-curious-3'],
  },
  calm: {
    id: 'calm',
    name: '沉静派',
    tagline: '慢慢读，稳稳陪',
    accessoryColor: 'jade',
    signatureMoves: ['move-calm-1', 'move-calm-2', 'move-calm-3'],
  },
  lively: {
    id: 'lively',
    name: '活泼派',
    tagline: '读起来真有节奏，想一起跳一跳',
    accessoryColor: 'indigo',
    signatureMoves: ['move-lively-1', 'move-lively-2', 'move-lively-3'],
  },
};

export const PET_PERSONALITY_IDS: PetTemperament[] = ['curious', 'calm', 'lively'];

export function personalityOf(id: PetTemperament | undefined | null): PetPersonality {
  return (id && PET_PERSONALITIES[id]) || PET_PERSONALITIES.curious;
}
