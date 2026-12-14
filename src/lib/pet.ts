// 宠物成长规则：打卡天数 → 等级 → 阶段/技能。
// 所有数值集中在这里，改平衡只动这一个文件。

export type PetSkill =
  | 'talk'
  | 'blink'
  | 'wave'
  | 'hop'
  | 'spin'
  | 'bubble'
  | 'heart'
  | 'sleep'
  | 'star'
  | 'firework';

export const MAX_LEVEL = 30;

/** 从 level 升到 level+1 需要多少天打卡 */
export function daysNeededFor(level: number): number {
  return 2 + Math.floor(level / 4);
}

/** 达到某等级累计需要的打卡天数（L1 为 0） */
export function daysForLevel(level: number): number {
  let sum = 0;
  for (let l = 1; l < level; l += 1) sum += daysNeededFor(l);
  return sum;
}

/** 根据累计打卡天数算等级（封顶 MAX_LEVEL） */
export function levelFromDays(days: number): number {
  let level = 1;
  while (level < MAX_LEVEL && days >= daysForLevel(level + 1)) level += 1;
  return level;
}

export interface PetStage {
  name: string;
  min: number;
  max: number;
}

/** 五个成长阶段，对应四次造型进化 */
export const STAGES: PetStage[] = [
  { name: '雏鹅', min: 1, max: 4 },
  { name: '少年鹅', min: 5, max: 9 },
  { name: '学士鹅', min: 10, max: 16 },
  { name: '诗童鹅', min: 17, max: 24 },
  { name: '诗仙鹅', min: 25, max: 30 },
];

export function stageOf(level: number): PetStage {
  return STAGES.find((s) => level >= s.min && level <= s.max) ?? STAGES[STAGES.length - 1];
}

/** 各技能解锁等级 */
export const SKILL_UNLOCK: Record<PetSkill, number> = {
  talk: 1,
  blink: 1,
  wave: 2,
  hop: 3,
  spin: 5,
  bubble: 6,
  heart: 8,
  sleep: 10,
  star: 12,
  firework: 18,
};

export const SKILL_LABEL: Record<PetSkill, string> = {
  talk: '说话',
  blink: '眨眼',
  wave: '挥手',
  hop: '蹦跳',
  spin: '转圈',
  bubble: '吐泡泡',
  heart: '冒爱心',
  sleep: '打盹',
  star: '变星星',
  firework: '放小烟花',
};

export function unlockedSkills(level: number): PetSkill[] {
  return (Object.keys(SKILL_UNLOCK) as PetSkill[]).filter((s) => level >= SKILL_UNLOCK[s]);
}

/** 刚好在这一级解锁的技能（用于升级卡文案） */
export function skillsUnlockedAt(level: number): PetSkill[] {
  return (Object.keys(SKILL_UNLOCK) as PetSkill[]).filter((s) => SKILL_UNLOCK[s] === level);
}

/** 这一级的变化描述；没有新东西时返回 null */
export function levelRewardText(level: number): string | null {
  if (level === MAX_LEVEL) return '满级：解锁专属称号「小诗仙」';
  const skills = skillsUnlockedAt(level);
  if (skills.length > 0) {
    return `学会新技能：${skills.map((s) => SKILL_LABEL[s]).join('、')}`;
  }
  const stage = STAGES.find((s) => s.min === level);
  if (stage) return `进化成「${stage.name}」`;
  return null;
}

/** 当前等级内的进度信息，供进度条使用 */
export function levelProgress(days: number) {
  const level = levelFromDays(days);
  const start = daysForLevel(level);
  const next = level < MAX_LEVEL ? daysForLevel(level + 1) : start;
  const need = Math.max(next - start, 1);
  const done = Math.min(days - start, need);
  return {
    level,
    days,
    start,
    next,
    done,
    need,
    ratio: level >= MAX_LEVEL ? 1 : Math.min(done / need, 1),
  };
}
