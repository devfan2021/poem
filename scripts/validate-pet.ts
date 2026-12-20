// 校验「小诗鹅」成长数据源（§9 / §12.4）：
// 1) 12 级阈值显式表 [0,1,3,7,14,28,45,70,100,140,190,250]，严格递增、L1 从 0 开始、L12 = 250；
// 2) 12 级奖励非空、奖励 ID 全局唯一、阶段无缝覆盖 L1–L12；
// 3) §9.3 下一奖励口径抽查（0/1/2/3/12/14/250/251 天）；
// 4) 六种形态 ID 唯一，且与等级映射一致。
// 运行：npx tsx scripts/validate-pet.ts（资产校验见 T05 追加部分）

import {
  PET_LEVEL_REWARDS,
  PET_LEVEL_THRESHOLDS,
  PET_MAX_LEVEL,
  PET_STAGES,
  getPetProgress,
  getNextPetReward,
  petLevelFromDays,
} from '../src/lib/pet';
import { PET_PERSONALITIES, PET_PERSONALITY_IDS } from '../src/data/petPersonalities';

const errors: string[] = [];

function fail(message: string) {
  errors.push(message);
}

function assert(condition: unknown, message: string) {
  if (!condition) fail(message);
}

// 1) 阈值表
const expected = [0, 1, 3, 7, 14, 28, 45, 70, 100, 140, 190, 250];
assert(
  JSON.stringify([...PET_LEVEL_THRESHOLDS]) === JSON.stringify(expected),
  `阈值表必须与设计 §9.2 一致，实际 [${[...PET_LEVEL_THRESHOLDS]}]`,
);
assert(PET_LEVEL_THRESHOLDS.length === 12, '必须恰好 12 级');
assert(PET_LEVEL_THRESHOLDS[0] === 0, 'L1 必须从 0 天开始（当天即 L1）');
assert(PET_LEVEL_THRESHOLDS[11] === 250, 'L12 必须为 250 天（§9.4 封顶值）');
for (let i = 1; i < PET_LEVEL_THRESHOLDS.length; i++) {
  assert(
    PET_LEVEL_THRESHOLDS[i] > PET_LEVEL_THRESHOLDS[i - 1],
    `阈值必须严格递增（L${i + 1}）`,
  );
}
assert(PET_MAX_LEVEL === 12, 'PET_MAX_LEVEL 必须为 12');

// 2) 奖励与阶段
const seenIds = new Set<string>();
for (let level = 1; level <= 12; level++) {
  const rewards = PET_LEVEL_REWARDS[level] ?? [];
  assert(rewards.length > 0, `L${level} 奖励不能为空（§9.2 每级有明确解锁）`);
  for (const reward of rewards) {
    assert(!!reward.id, `L${level} 存在无 ID 的奖励`);
    assert(!!reward.label, `L${level} 奖励 ${reward.id} 缺少文案`);
    if (seenIds.has(reward.id)) fail(`奖励 ID 重复：${reward.id}（L${level}）`);
    seenIds.add(reward.id);
  }
}

const coveredLevels = new Set<number>();
const stageIds = new Set<string>();
for (const stage of PET_STAGES) {
  if (stageIds.has(stage.id)) fail(`阶段 ID 重复：${stage.id}`);
  stageIds.add(stage.id);
  assert(stage.range[0] >= 1 && stage.range[1] <= 12, `阶段 ${stage.id} 等级范围越界`);
  assert(stage.range[1] >= stage.range[0], `阶段 ${stage.id} 范围倒挂`);
  for (let level = stage.range[0]; level <= stage.range[1]; level++) {
    coveredLevels.add(level);
  }
}
assert(coveredLevels.size === 12, `六阶段必须无缝覆盖 L1–L12，实际覆盖 ${[...coveredLevels].sort((a, b) => a - b).join(',')}`);
assert(PET_STAGES.length === 6, '必须恰好 6 个形态阶段');

// 3) 等级派生抽查（§9.2 阈值前后各一天 + 特殊值）
const levelCases: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 2],
  [3, 3],
  [6, 3],
  [7, 4],
  [13, 4],
  [14, 5],
  [27, 5],
  [28, 6],
  [44, 6],
  [45, 7],
  [69, 7],
  [70, 8],
  [99, 8],
  [100, 9],
  [139, 9],
  [140, 10],
  [189, 10],
  [190, 11],
  [249, 11],
  [250, 12],
  [251, 12],
  [999, 12],
];
for (const [days, level] of levelCases) {
  assert(
    petLevelFromDays(days) === level,
    `${days} 天应为 L${level}，实际 L${petLevelFromDays(days)}`,
  );
}

// §9.3 下一奖励口径
assert(getNextPetReward(0).level === 2 && getNextPetReward(0).remainingDays === 1, '0 天 → L2 还差 1 天');
assert(getNextPetReward(12).level === 5 && getNextPetReward(12).remainingDays === 2, '12 天 → L5 还差 2 天');
assert(getNextPetReward(14).level === 6 && getNextPetReward(14).remainingDays === 14, '14 天 → L6 还差 14 天');
assert(getNextPetReward(250).level === null, '250 天 → 满级无下一奖励');
assert(getNextPetReward(251).level === null, '251 天 → 仍满级，天数继续累计');
const p250 = getPetProgress(250);
assert(p250.maxed === true && p250.level === 12 && p250.rewards.length >= 18, '250 天应满级且累计全部奖励');

// 4) 性格配置
assert(PET_PERSONALITY_IDS.length === 3, '必须恰好 3 种性格');
for (const id of PET_PERSONALITY_IDS) {
  const p = PET_PERSONALITIES[id];
  assert(p.id === id, `性格条目 id 与键不一致：${id}`);
  assert(!!p.name && p.name.length <= 6, `性格 ${id} 缺少展示名`);
  assert(!!p.tagline, `性格 ${id} 缺少气质描述`);
  assert(p.signatureMoves.length === 3, `性格 ${id} 必须有 3 个标志动作 ID`);
}
const moveIds = PET_PERSONALITY_IDS.flatMap((id) => [...PET_PERSONALITIES[id].signatureMoves]);
assert(new Set(moveIds).size === moveIds.length, '三性格的标志动作 ID 必须互不相同（§7.2 不共用轮廓与动作）');

if (errors.length > 0) {
  console.error(`validate:pet 失败 ${errors.length} 项：`);
  for (const message of errors) console.error(`  ✖ ${message}`);
  process.exit(1);
}
console.log('validate:pet ✓ 12 级阈值 / 奖励 / 阶段 / 性格配置全部通过');
