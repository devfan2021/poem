// 宠物成长（v2 单一数据源）：有效相伴天数 → 12 级亲密等级 → 6 形态 → 奖励。
// 所有等级、阶段、进度与“下一奖励”文案都从这里派生（§9 / §12.4）。
// 有效相伴天数 = 重置后 completed = true 的 petDays 去重计数（petProgress.countCompanionDays）。

/** 每级所需的最低累计相伴天数；下标 = 等级 - 1（L1 从 0 天开始） */
export const PET_LEVEL_THRESHOLDS = [0, 1, 3, 7, 14, 28, 45, 70, 100, 140, 190, 250] as const;

/** 最高等级（12 级）；封顶后相伴天数只继续累计，不再产生新奖励 */
export const PET_MAX_LEVEL = PET_LEVEL_THRESHOLDS.length;

export type PetStageId =
  | 'fluff'
  | 'curious'
  | 'study'
  | 'recite'
  | 'elegant'
  | 'ease';

export interface PetStage {
  id: PetStageId;
  name: string;
  /** 等级范围（含两端） */
  range: [number, number];
}

/** §9.1 六阶段：每阶段对应一组独立轮廓（资产在 src/data/petVisuals 清单） */
export const PET_STAGES: PetStage[] = [
  { id: 'fluff', name: '绒绒期', range: [1, 2] },
  { id: 'curious', name: '好奇期', range: [3, 4] },
  { id: 'study', name: '学伴期', range: [5, 6] },
  { id: 'recite', name: '吟诗期', range: [7, 8] },
  { id: 'elegant', name: '风雅期', range: [9, 10] },
  { id: 'ease', name: '自在期', range: [11, 12] },
];

export type PetRewardKind =
  | 'capability'
  | 'evolution'
  | 'interaction'
  | 'game'
  | 'decor'
  | 'expression'
  | 'scene'
  | 'commemoration';

export interface PetReward {
  /** 稳定奖励 ID：解锁判断、纪念页与迁移只认 ID，不认文案（§9.4） */
  id: string;
  label: string;
  kind: PetRewardKind;
}

/** §9.2 等级 → 奖励 的唯一正式映射（12 级，非空） */
export const PET_LEVEL_REWARDS: Record<number, PetReward[]> = {
  1: [{ id: 'baseline', label: '摸头与基础表情', kind: 'capability' }],
  2: [
    { id: 'highfive', label: '“今日击掌”反馈', kind: 'interaction' },
    { id: 'first-companion', label: '首次相伴纪念', kind: 'commemoration' },
  ],
  3: [
    { id: 'evolution-curious', label: '第一次形态进化', kind: 'evolution' },
    { id: 'signature-move-1', label: '性格标志动作 I', kind: 'capability' },
    { id: 'poem-pouch', label: '诗囊', kind: 'decor' },
  ],
  4: [
    { id: 'cushion', label: '小院坐垫', kind: 'decor' },
    { id: 'expression-set-2', label: '第二套表情组合', kind: 'expression' },
  ],
  5: [
    { id: 'evolution-study', label: '第二次形态进化', kind: 'evolution' },
    { id: 'poem-sign', label: '“诗签”互动', kind: 'interaction' },
  ],
  6: [
    { id: 'hide-seek', label: '“诗签捉迷藏”', kind: 'game' },
    { id: 'desk', label: '小书桌', kind: 'decor' },
  ],
  7: [
    { id: 'evolution-recite', label: '第三次形态进化', kind: 'evolution' },
    { id: 'signature-move-2', label: '性格标志动作 II', kind: 'capability' },
  ],
  8: [
    { id: 'window', label: '四季窗景', kind: 'scene' },
    { id: 'garden-corner', label: '小院一角', kind: 'decor' },
  ],
  9: [
    { id: 'evolution-elegant', label: '第四次形态进化', kind: 'evolution' },
    { id: 'pattern', label: '配饰纹样', kind: 'decor' },
  ],
  10: [
    { id: 'signature-move-3', label: '性格标志动作 III', kind: 'capability' },
    { id: 'lantern', label: '纸灯', kind: 'decor' },
  ],
  11: [
    { id: 'evolution-ease', label: '第五次形态进化', kind: 'evolution' },
    { id: 'reading-pose', label: '专属读书姿势', kind: 'decor' },
  ],
  12: [
    { id: 'commemoration', label: '成长纪念页', kind: 'commemoration' },
    { id: 'free-combine', label: '全部已解锁内容自由组合', kind: 'capability' },
  ],
};

/** 有效相伴天数 → 等级（1..12，封顶；小数向下取整） */
export function petLevelFromDays(days: number): number {
  const d = Math.max(0, Math.floor(days));
  for (let level = PET_LEVEL_THRESHOLDS.length; level >= 1; level--) {
    if (d >= PET_LEVEL_THRESHOLDS[level - 1]) return level;
  }
  return 1;
}

export function petStageOfLevel(level: number): PetStage {
  const clamped = Math.min(Math.max(1, Math.floor(level)), PET_MAX_LEVEL);
  return PET_STAGES.find((s) => clamped >= s.range[0] && clamped <= s.range[1]) ?? PET_STAGES[0];
}

export function petStageFromDays(days: number): PetStage {
  return petStageOfLevel(petLevelFromDays(days));
}

export interface PetProgress {
  days: number;
  level: number;
  stage: PetStage;
  /** 下一级；满级为 null */
  nextLevel: number | null;
  /** 下一级的总门槛天数；满级为 null */
  nextLevelAt: number | null;
  /** 距下一级还差多少天；满级为 0 */
  remainingDays: number;
  /** 已获得的全部奖励（含当前级） */
  rewards: PetReward[];
  /** 下一级的第一个奖励（小院预览用）；满级为 null */
  nextReward: PetReward | null;
  maxed: boolean;
}

/** 完整成长进度：等级、阶段、门槛、奖励一览 */
export function getPetProgress(days: number): PetProgress {
  const d = Math.max(0, Math.floor(days));
  const level = petLevelFromDays(d);
  const maxed = level >= PET_MAX_LEVEL;
  const nextLevel = maxed ? null : level + 1;
  const nextLevelAt = maxed ? null : PET_LEVEL_THRESHOLDS[nextLevel! - 1];
  const rewards: PetReward[] = [];
  for (let l = 1; l <= level; l++) rewards.push(...(PET_LEVEL_REWARDS[l] ?? []));
  const nextRewards = nextLevel ? (PET_LEVEL_REWARDS[nextLevel] ?? []) : [];
  return {
    days: d,
    level,
    stage: petStageOfLevel(level),
    nextLevel,
    nextLevelAt,
    remainingDays: maxed ? 0 : Math.max(0, nextLevelAt! - d),
    rewards,
    nextReward: maxed ? null : (nextRewards[0] ?? null),
    maxed,
  };
}

/**
 * T13 升级反馈：尚未查看的等级变化（§14.3）。
 * - lastSeen 为 null（首次建档）→ 不追溯补播，返回 []；
 * - 跨级只返回一个待合并列表（[lastSeen+1 .. level]），展示时合并为一张卡；
 * - 同级 / 降级（天数回退）→ 无变化。
 */
export function unseenBondChanges(
  lastSeen: number | null,
  level: number,
): number[] {
  const from = lastSeen ?? level;
  if (level <= from) return [];
  const out: number[] = [];
  for (let l = from + 1; l <= level; l += 1) out.push(l);
  return out;
}

/**
 * §9.3 首页 / 小院“下一奖励”文案的唯一来源：
 * 0 天 → L2 还差 1 天；12 天 → L5 还差 2 天；14 天 → L6 还差 14 天；250/251 天 → 满级无下一奖励。
 */
export function getNextPetReward(days: number): {
  level: number | null;
  remainingDays: number;
  rewardLabel: string | null;
} {
  const progress = getPetProgress(days);
  if (progress.maxed) return { level: null, remainingDays: 0, rewardLabel: null };
  return {
    level: progress.nextLevel,
    remainingDays: progress.remainingDays,
    rewardLabel: progress.nextReward?.label ?? null,
  };
}

/** 奖励 ID 首次解锁的等级；未注册返回 null */
export function petRewardLevel(rewardId: string): number | null {
  for (const [level, rewards] of Object.entries(PET_LEVEL_REWARDS)) {
    if (rewards.some((r) => r.id === rewardId)) return Number(level);
  }
  return null;
}

/** 按稳定 ID 判断奖励是否已解锁（不比对文案） */
export function isPetRewardUnlocked(rewardId: string, days: number): boolean {
  const level = petLevelFromDays(days);
  const unlockAt = petRewardLevel(rewardId);
  return unlockAt !== null && level >= unlockAt;
}
