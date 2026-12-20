// 校验「小诗鹅」成长数据源（§9 / §12.4）：
// 1) 12 级阈值显式表 [0,1,3,7,14,28,45,70,100,140,190,250]，严格递增、L1 从 0 开始、L12 = 250；
// 2) 12 级奖励非空、奖励 ID 全局唯一、阶段无缝覆盖 L1–L12；
// 3) §9.3 下一奖励口径抽查（0/1/2/3/12/14/250/251 天）；
// 4) 六种形态 ID 唯一，且与等级映射一致；
// 5) §7.4 视觉资产预算：18 轮廓 / 18 表情 / 48 姿态 / 5 转场 / 5 道具 / 8 陈设 / 3 纹样 / 3 配色。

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
import {
  PET_OUTLINES,
  PET_EXPRESSION_SETS,
  PET_POSES,
  PET_TRANSITIONS,
  PET_PROPS,
  PET_DECOR,
  PET_PATTERNS,
  PET_PALETTES,
  PET_VISUAL_MANIFEST,
} from '../src/data/petVisuals';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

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

// 5) §7.4 视觉资产预算
const PERSONALITY_IDS = PET_PERSONALITY_IDS;
const STAGE_IDS = PET_STAGES.map((s) => s.id);

// 5a. 18 组轮廓：数量 / 覆盖 / 内部不共用路径 / 18 组互不相同
//     + 阶段最低轮廓差（§7.3）：自在期展翅跨度 ≥ 1.35 × 身体宽；绒绒期无脖颈
{
  const ids = PET_OUTLINES.map((o) => o.id);
  assert(new Set(ids).size === ids.length, 'outline id 重复');
  assert(PET_OUTLINES.length === 18, `outline 数量应为 18，实际 ${PET_OUTLINES.length}`);
  const combos = new Set(PET_OUTLINES.map((o) => `${o.stage}|${o.personality}`));
  assert(combos.size === 18, `outline 组合覆盖应为 6 阶段 × 3 性格 = 18，实际 ${combos.size}`);
  for (const o of PET_OUTLINES) {
    const parts = [
      o.body, o.wingL, o.wingR, o.head,
      ...(o.neck ? [o.neck] : []),
      ...(o.neckCurve ? [o.neckCurve] : []),
      ...o.extras.map((e) => e.d),
    ].filter((d) => d.trim().length > 0);
    assert(new Set(parts).size === parts.length, `outline ${o.id} 内部存在复用路径`);
  }
  const groupSignatures = PET_OUTLINES.map((o) =>
    [o.body, o.head, o.wingL, o.wingR, ...o.extras.map((e) => e.d)].join('|'),
  );
  assert(
    new Set(groupSignatures).size === groupSignatures.length,
    '18 组轮廓存在完全相同的一组（§7.2 三性格轮廓必须互不相同）',
  );
  for (const o of PET_OUTLINES) {
    const bodyW = pathExtents(o.body).w;
    if (o.stage === 'ease') {
      const span = wingSpan(o.wingL, o.wingR);
      assert(span >= 1.35 * bodyW, `outline ${o.id}: 自在期展翅跨度 ${span.toFixed(0)} 应 ≥ 1.35 × 身体宽 ${bodyW.toFixed(0)}（§7.3）`);
    }
    if (o.stage === 'fluff') {
      assert(o.neck === null, `outline ${o.id}: 绒绒期必须无脖颈（§7.3）`);
    }
  }
}

// 5b. 18 组表情（每性格 6 个，跨阶段复用）
{
  const ids = PET_EXPRESSION_SETS.map((e) => e.id);
  assert(new Set(ids).size === ids.length, 'expression id 重复');
  assert(PET_EXPRESSION_SETS.length === 18, `expression 数量应为 18，实际 ${PET_EXPRESSION_SETS.length}`);
  const per = new Map<string, Set<string>>();
  for (const e of PET_EXPRESSION_SETS) {
    const s = per.get(e.personality) ?? new Set<string>();
    s.add(e.expression);
    per.set(e.personality, s);
    assert(e.paths.length >= 3, `expression ${e.id} 路径数过少`);
  }
  for (const p of PERSONALITY_IDS) {
    assert(per.get(p)?.size === 6, `性格 ${p} 表情应为 6 种，实际 ${per.get(p)?.size}`);
  }
}

// 5c. 48 个关键姿态（每性格 16：4 待机 + 3 摸头 + 3×3 标志动作）
{
  const ids = PET_POSES.map((p) => p.id);
  assert(new Set(ids).size === ids.length, 'pose id 重复');
  assert(PET_POSES.length === 48, `pose 数量应为 48，实际 ${PET_POSES.length}`);
  const per = new Map<string, Map<string, number>>();
  for (const p of PET_POSES) {
    const actions = per.get(p.personality) ?? new Map<string, number>();
    actions.set(p.action, (actions.get(p.action) ?? 0) + 1);
    per.set(p.personality, actions);
  }
  for (const p of PERSONALITY_IDS) {
    const a = per.get(p)!;
    assert(a.get('idle') === 4, `性格 ${p} 待机姿态应为 4，实际 ${a.get('idle')}`);
    assert(a.get('headpat') === 3, `性格 ${p} 摸头姿态应为 3，实际 ${a.get('headpat')}`);
    for (const sig of ['signature1', 'signature2', 'signature3'] as const) {
      assert(a.get(sig) === 3, `性格 ${p} ${sig} 应为 3，实际 ${a.get(sig)}`);
    }
  }
}

// 5d. 转场 / 道具 / 陈设 / 纹样 / 配色
{
  assert(PET_TRANSITIONS.length === 5, `transition 数量应为 5，实际 ${PET_TRANSITIONS.length}`);
  for (let i = 0; i < STAGE_IDS.length - 1; i++) {
    const from = STAGE_IDS[i]!;
    const to = STAGE_IDS[i + 1]!;
    const t = PET_TRANSITIONS.find((x) => x.from === from && x.to === to);
    assert(t !== undefined, `transition ${from} → ${to} 缺失`);
  }
  const assetsDir = join(process.cwd(), 'src', 'components', 'pet', 'assets');
  for (const a of PET_PROPS) assert(existsSync(join(assetsDir, a.file)), `道具文件缺失: ${a.file}`);
  for (const a of PET_DECOR) assert(existsSync(join(assetsDir, a.file)), `陈设文件缺失: ${a.file}`);
  assert(PET_PROPS.length === 5, `props 应为 5 件，实际 ${PET_PROPS.length}`);
  assert(PET_DECOR.length === 8, `decor 应为 8 件，实际 ${PET_DECOR.length}`);
  for (const p of PET_PATTERNS) {
    assert(p.paths.length > 0 && p.paths.every((d) => d.trim().length > 0), `纹样 ${p.id} 为空`);
  }
  assert(PET_PATTERNS.length === 3, `patterns 应为 3 套，实际 ${PET_PATTERNS.length}`);
  assert(Object.keys(PET_PALETTES).length === 3, `palettes 应为 3 套，实际 ${Object.keys(PET_PALETTES).length}`);
}

/** 从 path 字符串提取包围盒（粗略：顺序解析坐标对） */
function pathExtents(d: string): { w: number; h: number } {
  const nums = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = nums[i]!;
    const y = nums[i + 1]!;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { w: maxX - minX, h: maxY - minY };
}

/** 双翅展开总跨度（左右翅所有 x 最值） */
function wingSpan(l: string, r: string): number {
  const xs = [l, r].join(' ').match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  let minX = 0;
  let maxX = 0;
  for (let i = 0; i + 1 < xs.length; i += 2) {
    const x = xs[i]!;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
  }
  return maxX - minX;
}

if (errors.length > 0) {
  console.error(`validate:pet 失败 ${errors.length} 项：`);
  for (const message of errors) console.error(`  ✖ ${message}`);
  process.exit(1);
}
const m = PET_VISUAL_MANIFEST;
console.log(
  `validate:pet ✓ 12 级 / 奖励 / 阶段 / 性格 / ${m.outlines.length} 轮廓 / ${m.expressions.length} 表情 / ${m.poses.length} 姿态 / ${m.transitions.length} 转场 / ${m.props.length} 道具 / ${m.decor.length} 陈设 / ${m.patterns.length} 纹样 / ${m.palettes.length} 配色`,
);
