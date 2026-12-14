/** 已掌握首数的庆祝里程碑，逐级放大目标 */
export const MILESTONES = [10, 25, 50, 75, 100, 150, 200, 300, 500, 1000] as const;

/** 下一个还没达到的里程碑 */
export function nextMilestone(count: number): number | null {
  return MILESTONES.find((m) => m > count) ?? null;
}

/**
 * 本次新跨过的最高里程碑。
 * lastMilestone 是上次庆祝过的值；只有 count ≥ m 且 m > lastMilestone 才算新达成。
 */
export function reachedMilestone(count: number, lastMilestone: number): number | null {
  const crossed = MILESTONES.filter((m) => count >= m && m > lastMilestone);
  return crossed.length > 0 ? crossed[crossed.length - 1] : null;
}
