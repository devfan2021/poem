// 小诗鹅动作状态机（纯逻辑，无 DOM / 无定时器依赖，可用注入时钟单测）。
// 规则（设计稿 §8.2 / §8.3）：
// - 同一时刻只有一个主动作，不排队：主动作进行中请求不同动作 → 忽略；
//   请求相同动作 → 先清掉旧时序，从第一帧重触发。
// - 动作播完自动回到稳定 idle；idle 呼吸与眨眼是低强度循环，可被任何动作打断。
// - 减动效：直接跳到末帧、短暂停留后回 idle；无呼吸、无眨眼、粒子只显示一次。
// - 页面隐藏 / 卸载 → 立即稳定 idle，回前台不补播（由 hook 层调用 reset）。

import {
  identityPose,
  lerpPose,
  poseOf,
  transitionOf,
  type PetActionId,
  type PetPose,
} from '../data/petVisuals';
import type { PetStageId } from './pet';
import type { PetTemperament } from '../data/types';

/** 可请求的动作（idle 由状态机自行进入，不通过 request） */
export type PetMotionKind =
  | 'headpat'
  | 'signature1'
  | 'signature2'
  | 'signature3'
  | 'evolve'
  | 'bloom'; // 回看当前阶段（展翼 + 柔光脉冲）

export interface PetParticle {
  id: string;
  /** 图内坐标（viewBox 空间，y 向上为正） */
  x: number;
  y: number;
  /** 已存活毫秒 */
  age: number;
  life: number;
}

export interface MotionSnapshot {
  /** 当前所处动作；'idle' = 稳定待机 */
  kind: 'idle' | PetMotionKind;
  /** 插值后的姿态（各部位 transform 数值） */
  pose: PetPose;
  /** 眨眼瞬间（渲染闭合眼睑覆盖层） */
  blinking: boolean;
  /** 一次性粒子（进化 / 庆祝光点） */
  particles: PetParticle[];
  /** 进化转场进行中的目标阶段；转场完成前渲染旧阶段轮廓，完成时切换 */
  pendingStage: PetStageId | null;
  /** 转场光效（CSS 变量驱动） */
  glow: 'soft' | 'bloom' | null;
}

export interface PetMotionOptions {
  personality: PetTemperament;
  stage: PetStageId;
  /** 系统或应用级减动效 */
  reducedMotion: boolean;
  /** 是否允许 idle 呼吸循环（小院 = true，首页 = false） */
  idleMotion?: boolean;
  /** 可注入随机源（测试用） */
  random?: () => number;
}

interface Segment {
  to: PetPose;
  durationMs: number;
  /** 段中点触发的副作用 */
  mid?: { switchStage?: true; glow?: 'soft' | 'bloom' };
}

/** 各动作单段时长（ms）；总时长约 1–1.5 s，符合「短、少、可被打断」 */
const SEGMENT_MS: Record<Exclude<PetMotionKind, 'evolve' | 'bloom'>, number> = {
  headpat: 320,
  signature1: 360,
  signature2: 380,
  signature3: 380,
};

const BLINK_MS = 160;

function coverPose(p: PetTemperament): PetPose {
  // 双翅掩面（进化转场第一段，复用现有翅膀层）
  return {
    ...identityPose(p, 'evolve'),
    head: [4, 0, -2],
    wingL: [-16, 0, -8],
    wingR: [16, 0, -8],
    body: [0.96, 0, 3],
  };
}

function revealPose(p: PetTemperament, glow: 'soft' | 'bloom'): PetPose {
  return {
    ...identityPose(p, 'evolve'),
    head: [glow === 'bloom' ? 6 : 3, 0, -1],
    wingL: [-10, 0, -6],
    wingR: [10, 0, -6],
    body: [1.12, 0, -2],
  };
}

function whiskPose(p: PetTemperament): PetPose {
  return {
    ...identityPose(p, 'evolve'),
    head: [-4, 0, -2],
    wingL: [-18, 0, -10],
    wingR: [18, 0, -10],
    body: [0.98, 0, 2],
  };
}

export interface PetMotionMachine {
  /** 当前选项（hook 在系统减动效变化时可重建机器） */
  options: PetMotionOptions;
  /** 推进时钟 dtMs，返回最新快照 */
  step(dtMs: number): MotionSnapshot;
  /** 不推进时钟，直接读取当前快照 */
  snapshot(): MotionSnapshot;
  /** 请求动作；不同动作进行中返回 false（忽略，不排队） */
  request(kind: PetMotionKind, targetStage?: PetStageId): boolean;
  /** 立即回到稳定 idle（页面隐藏 / 卸载） */
  reset(): MotionSnapshot;
  get kind(): 'idle' | PetMotionKind;
  get stage(): PetStageId;
}

export function createPetMotionMachine(options: PetMotionOptions): PetMotionMachine {
  const rand = options.random ?? Math.random;
  const idleMotion = options.idleMotion ?? false;

  let stage: PetStageId = options.stage;
  let kind: 'idle' | PetMotionKind = 'idle';
  let segments: Segment[] = [];
  let segIndex = 0;
  let segT = 0; // 已消耗的本段毫秒
  let midFired = false;
  let currentPose: PetPose = identityPose(options.personality);
  let fromPose: PetPose = identityPose(options.personality);
  let settleT = 0; // 减动效末帧停留计时

  // 眨眼与呼吸时钟
  let clock = 0;
  let nextBlinkAt = 2200 + rand() * 3200;
  let blinkT = -1;
  let particles: PetParticle[] = [];
  let particleSeq = 0;
  let pendingStage: PetStageId | null = null;
  let glow: 'soft' | 'bloom' | null = null;

  function buildSegments(m: PetMotionKind, target?: PetStageId): Segment[] | null {
    const p = options.personality;
    if (m === 'bloom') {
    // 展翼 + 柔光脉冲（运行时合成姿态，不占 §7.4 的 48 姿态配额）
    const open: PetPose = {
      ...identityPose(options.personality, 'bloom'),
      head: [0, 0, -3],
      wingL: [-14, 0, -6],
      wingR: [14, 0, -6],
      expression: 'happy',
    };
    return [
      { to: open, durationMs: 420, mid: { glow: 'bloom' } },
      { to: identityPose(options.personality, 'bloom'), durationMs: 260 },
    ];
  }
  if (m === 'evolve') {
      if (!target || target === stage) return null;
      const t = transitionOf(stage, target);
      if (!t) return null;
      const d = t.duration;
      const id = { ...identityPose(p, 'evolve' as PetActionId) };
      return [
        { to: coverPose(p), durationMs: Math.round(d * 0.4) },
        { to: revealPose(p, t.glow), durationMs: Math.round(d * 0.3), mid: { switchStage: true } },
        { to: whiskPose(p), durationMs: Math.round(d * 0.2) },
        { to: id, durationMs: 200 },
      ];
    }
    const action = m as PetActionId;
    const frames: PetPose[] = [];
    for (let key = 1; key <= 3; key++) {
      const f = poseOf(p, action, key);
      if (!f) return null;
      frames.push(f);
    }
    return [
      { to: frames[0], durationMs: SEGMENT_MS[m] },
      { to: frames[1], durationMs: SEGMENT_MS[m] },
      { to: frames[2], durationMs: SEGMENT_MS[m] },
      { to: identityPose(p), durationMs: 280 },
    ];
  }

  function spawnParticles(n: number) {
    for (let i = 0; i < n; i++) {
      particles.push({
        id: `pt-${particleSeq++}`,
        x: -40 + rand() * 80,
        y: -60 - rand() * 90,
        age: 0,
        life: 700 + rand() * 500,
      });
    }
  }

  function buildSnapshot(): MotionSnapshot {
    return {
      kind,
      pose: currentPose,
      blinking: blinkT >= 0,
      particles: [...particles],
      pendingStage,
      glow,
    };
  }

  function toIdleNow(): MotionSnapshot {
    kind = 'idle';
    segments = [];
    segIndex = 0;
    segT = 0;
    currentPose = identityPose(options.personality);
    fromPose = currentPose;
    particles = [];
    pendingStage = null;
    glow = null;
    settleT = 0;
    return buildSnapshot();
  }

  function step(dtMs: number): MotionSnapshot {
    const dt = Math.max(0, Math.min(dtMs, 100)); // 大间隔（挂起）不追播
    clock += dt;

    // 眨眼（减动效时关闭）
    if (!options.reducedMotion) {
      if (blinkT >= 0) {
        blinkT += dt;
        if (blinkT >= BLINK_MS) blinkT = -1;
      } else if (clock >= nextBlinkAt) {
        blinkT = 0;
        nextBlinkAt = clock + 2200 + rand() * 3200;
      }
    }

    // 粒子老化
    if (particles.length > 0) {
      particles = particles
        .map((pt) => ({ ...pt, age: pt.age + dt }))
        .filter((pt) => pt.age < pt.life);
    }

    if (kind === 'idle') {
      // idle 呼吸：仅小院（idleMotion）且未减动效
      if (idleMotion && !options.reducedMotion) {
        const ph = clock / 1000;
        const s = Math.sin(ph * 1.6);
        currentPose = {
          ...identityPose(options.personality),
          body: [1 + 0.012 * s, 0, -0.8 * (1 - Math.cos(ph * 1.6))],
          head: [0.6 * Math.sin(ph * 0.9 + 1), 0, 0.7 * s],
        };
      }
      return buildSnapshot();
    }

    // 减动效：跳末帧 → 短暂停留 → idle
    if (options.reducedMotion) {
      settleT += dt;
      if (settleT >= 350) return toIdleNow();
      return buildSnapshot();
    }

    // 正常播放：推进段
    const seg = segments[segIndex];
    if (!seg) return toIdleNow();
    segT += dt;
    const k = Math.min(1, segT / seg.durationMs);
    currentPose = lerpPose(fromPose, seg.to, k);

    if (seg.mid && !midFired && k >= 0.5) {
      midFired = true;
      if (seg.mid.switchStage && pendingStage) {
        stage = pendingStage;
        pendingStage = null;
        glow = null;
        spawnParticles(6);
      }
      if (seg.mid.glow) glow = seg.mid.glow;
    }

    if (k >= 1) {
      fromPose = seg.to;
      segIndex += 1;
      segT = 0;
      if (segIndex >= segments.length) {
        // 播完回 idle（保留最后的 idle 姿态作为 fromPose，避免跳变）
        fromPose = identityPose(options.personality);
        return toIdleNow();
      }
    }
    return buildSnapshot();
  }

  function request(m: PetMotionKind, target?: PetStageId): boolean {
    const segs = buildSegments(m, target);
    if (!segs) return false;
    if (kind !== 'idle' && kind !== m) return false; // 不同动作：忽略，不排队
    // 相同动作或从 idle：重触发前先清掉旧时序
    kind = m;
    segments = segs;
    segIndex = 0;
    segT = 0;
    midFired = false;
    currentPose = identityPose(options.personality);
    fromPose = currentPose;
    particles = [];
    settleT = 0;
    if (m === 'evolve' && target) {
      pendingStage = target;
      const t = transitionOf(stage, target);
      glow = t ? t.glow : 'soft';
    } else {
      pendingStage = null;
      glow = null;
    }
    if (options.reducedMotion) {
      // 直接落到末帧姿态（减动效：只切一次，不做逐帧过渡）
      currentPose = segs[segs.length - 2].to;
      settleT = 0;
    }
    return true;
  }

  return {
    options,
    step,
    snapshot: buildSnapshot,
    request,
    reset: toIdleNow,
    get kind() {
      return kind;
    },
    get stage() {
      return stage;
    },
  };
}
