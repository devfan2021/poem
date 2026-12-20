// 视觉资产单测（T05）：§7.4 预算数量、ID 唯一性、路径可引用、互不相同、
// §7.3 阶段最低轮廓差、§7.2 三性格轮廓独立。
// 资产本身由 Vite 直接引用（src/components/pet/assets/*.svg），清单见 petVisuals.ts。

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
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
  PET_EXPRESSIONS,
  expressionOf,
  outlineOf,
  poseOf,
} from '../../src/data/petVisuals.ts';
import { PET_STAGES, type PetStageId } from '../../src/lib/pet.ts';
import { PET_PERSONALITIES, PET_PERSONALITY_IDS } from '../../src/data/petPersonalities.ts';

const STAGES: PetStageId[] = ['fluff', 'curious', 'study', 'recite', 'elegant', 'ease'];

function pathExtents(d: string): { w: number; h: number } {
  const nums = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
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

function span(l: string, r: string): number {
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

describe('pet 视觉资产 §7.4 预算', () => {
  it('18 组轮廓：6 阶段 × 3 性格 全覆盖，id 唯一', () => {
    assert.equal(PET_OUTLINES.length, 18);
    assert.equal(new Set(PET_OUTLINES.map((o) => o.id)).size, 18);
    const combos = new Set(PET_OUTLINES.map((o) => `${o.stage}|${o.personality}`));
    assert.equal(combos.size, 18);
    for (const stage of STAGES) {
      for (const personality of PET_PERSONALITY_IDS) {
        const o = outlineOf(personality, stage);
        assert.equal(o.stage, stage);
        assert.equal(o.personality, personality);
      }
    }
  });

  it('18 组轮廓互不相同，且组内身体 / 头 / 翅路径不共用', () => {
    const sigs = PET_OUTLINES.map((o) =>
      [o.body, o.head, o.wingL, o.wingR, ...o.extras.map((e) => e.d)].join('|'),
    );
    assert.equal(new Set(sigs).size, 18);
    for (const o of PET_OUTLINES) {
      const parts = [o.body, o.head, o.wingL, o.wingR, ...(o.neck ? [o.neck] : []), ...(o.neckCurve ? [o.neckCurve] : []), ...o.extras.map((e) => e.d)].filter(
        (d) => d.trim().length > 0,
      );
      assert.equal(new Set(parts).size, parts.length, `${o.id} 组内存在复用路径`);
    }
  });

  it('三性格剪影差异：同阶段下身体 / 头 / 翅参数互异', () => {
    for (const stage of STAGES) {
      const group = PET_OUTLINES.filter((o) => o.stage === stage);
      assert.equal(group.length, 3);
      assert.equal(new Set(group.map((o) => o.body)).size, 3, `${stage} 三性格身体路径应互异`);
      assert.equal(new Set(group.map((o) => o.head)).size, 3, `${stage} 三性格头路径应互异`);
    }
  });

  it('§7.3 阶段最低轮廓差：绒绒期无脖颈；自在期展翅 ≥ 1.35 × 身体宽', () => {
    for (const o of PET_OUTLINES) {
      if (o.stage === 'fluff') assert.equal(o.neck, null, `${o.id} 绒绒期必须无脖颈`);
      if (o.stage === 'ease') {
        const bodyW = pathExtents(o.body).w;
        const wingSpan = span(o.wingL, o.wingR);
        assert.ok(wingSpan >= 1.35 * bodyW, `${o.id} 展翅跨度 ${wingSpan.toFixed(0)} < 1.35 × ${bodyW.toFixed(0)}`);
      }
    }
  });

  it('18 组表情：每性格 6 个（含默认 / 开心 / 期待 / 思考 / 困倦 / 得意），id 唯一', () => {
    assert.equal(PET_EXPRESSION_SETS.length, 18);
    assert.equal(new Set(PET_EXPRESSION_SETS.map((e) => e.id)).size, 18);
    assert.deepEqual([...PET_EXPRESSIONS].sort(), ['default', 'expectant', 'happy', 'sleepy', 'smug', 'thinking']);
    for (const personality of PET_PERSONALITY_IDS) {
      const per = PET_EXPRESSION_SETS.filter((e) => e.personality === personality);
      assert.equal(per.length, 6);
      for (const ex of PET_EXPRESSIONS) {
        const face = expressionOf(personality, ex);
        assert.ok(face.paths.length >= 3, `${personality} 的 ${ex} 表情路径过少`);
      }
    }
  });

  it('48 个关键姿态：每性格 16（4 待机 + 3 摸头 + 15 标志动作），id 唯一', () => {
    assert.equal(PET_POSES.length, 48);
    assert.equal(new Set(PET_POSES.map((p) => p.id)).size, 48);
    for (const personality of PET_PERSONALITY_IDS) {
      const per = PET_POSES.filter((p) => p.personality === personality);
      assert.equal(per.length, 16);
      const count = (a: string) => per.filter((p) => p.action === a).length;
      assert.equal(count('idle'), 4);
      assert.equal(count('headpat'), 3);
      assert.equal(count('signature1'), 3);
      assert.equal(count('signature2'), 3);
      assert.equal(count('signature3'), 3);
      for (const a of ['idle', 'headpat', 'signature1', 'signature2', 'signature3'] as const) {
        const pose = poseOf(personality, a, 1);
        assert.ok(pose, `${personality} ${a} 关键帧 1 缺失`);
      }
    }
  });

  it('标志动作 ID 与性格配置一致（signatureMoves 对应 signature1/2/3 的姿态组）', () => {
    for (const personality of PET_PERSONALITY_IDS) {
      const moves = PET_PERSONALITIES[personality].signatureMoves;
      assert.equal(moves.length, 3);
      const actions = new Set(
        PET_POSES.filter((p) => p.personality === personality).map((p) => p.action),
      );
      for (const a of ['signature1', 'signature2', 'signature3'] as const) {
        assert.ok(actions.has(a), `${personality} 缺少 ${a} 姿态`);
      }
    }
  });

  it('5 组进化转场：按阶段顺序连续衔接', () => {
    assert.equal(PET_TRANSITIONS.length, 5);
    for (let i = 0; i < STAGES.length - 1; i++) {
      const t = PET_TRANSITIONS.find((x) => x.from === STAGES[i] && x.to === STAGES[i + 1]);
      assert.ok(t, `缺少 ${STAGES[i]} → ${STAGES[i + 1]} 转场`);
      assert.ok((t!.duration ?? 0) > 0 && (t!.duration ?? 0) <= 1500);
    }
  });

  it('5 件道具与 8 件陈设文件全部存在（Vite 可引用）', () => {
    const dir = join(process.cwd(), 'src', 'components', 'pet', 'assets');
    assert.equal(PET_PROPS.length, 5);
    assert.equal(PET_DECOR.length, 8);
    const all = [...PET_PROPS, ...PET_DECOR];
    const files = new Set(all.map((a) => a.file));
    assert.equal(files.size, 13, '道具 / 陈设文件不得重复');
    for (const a of all) {
      assert.ok(existsSync(join(dir, a.file)), `资产文件缺失: ${a.file}`);
    }
  });

  it('3 套纹样（currentColor 数据）与 3 套配色', () => {
    assert.equal(PET_PATTERNS.length, 3);
    assert.equal(new Set(PET_PATTERNS.map((p) => p.id)).size, 3);
    for (const p of PET_PATTERNS) {
      assert.ok(p.paths.length >= 2, `${p.id} 纹样路径过少`);
    }
    assert.equal(Object.keys(PET_PALETTES).length, 3);
    assert.deepEqual(
      Object.keys(PET_PALETTES).sort(),
      ['cinnabar', 'indigo', 'jade'],
    );
  });

  it('完整清单可引用（PET_VISUAL_MANIFEST 汇总）', () => {
    const m = PET_VISUAL_MANIFEST;
    assert.equal(m.outlines.length, 18);
    assert.equal(m.expressions.length, 18);
    assert.equal(m.poses.length, 48);
    assert.equal(m.transitions.length, 5);
    assert.equal(m.props.length, 5);
    assert.equal(m.decor.length, 8);
    assert.equal(m.patterns.length, 3);
    assert.equal(m.palettes.length, 3);
  });
});

// 形态配置一致性（防止 stage 元数据与资产漂移）
describe('pet 形态与资产一致性', () => {
  it('PET_STAGES 与资产覆盖的 6 阶段一一对应', () => {
    const stageIds = new Set(PET_STAGES.map((s) => s.id));
    const assetStages = new Set(PET_OUTLINES.map((o) => o.stage));
    assert.deepEqual([...assetStages].sort(), [...stageIds].sort());
  });
});
