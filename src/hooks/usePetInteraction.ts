// usePetInteraction：把纯逻辑动作状态机（petMotion）接到 React。
// 职责：rAF 时钟、系统减动效监听、页面隐藏即回 idle（不补播）、卸载清理。
// 不在这里读数据库 / 写设置——性格、阶段、减动效开关都由调用方传入。

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createPetMotionMachine,
  type MotionSnapshot,
  type PetMotionKind,
  type PetMotionMachine,
} from '../lib/petMotion';
import type { PetStageId } from '../lib/pet';
import type { PetTemperament } from '../data/types';

export interface UsePetInteractionOptions {
  personality: PetTemperament;
  stage: PetStageId;
  /** 应用级减动效（如小院开关）；系统级在内部监听 prefers-reduced-motion */
  appReducedMotion?: boolean;
  /** 是否允许 idle 呼吸循环（小院 = true，首页 = false） */
  idleMotion?: boolean;
  /** 进化转场中点（轮廓切换时刻）回调：调用方在此提交新阶段 */
  onStageChange?: (stage: PetStageId) => void;
  /** 一次动作播完（回到 idle）时回调；页面隐藏导致的 reset 不触发 */
  onActionEnd?: (kind: PetMotionKind) => void;
}

export interface PetInteraction {
  /** 当前动作快照（插值姿态 + 眨眼 + 粒子 + 转场目标） */
  snapshot: MotionSnapshot;
  /** 请求动作；返回 false = 被忽略（另一动作进行中） */
  play: (kind: PetMotionKind, targetStage?: PetStageId) => boolean;
  /** 生效的减动效（系统 或 应用级） */
  reducedMotion: boolean;
}

function useSystemReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/** 快照浅比较：姿态数值 / 眨眼 / 粒子 / 转场任一变化才重渲染 */
function snapshotChanged(a: MotionSnapshot, b: MotionSnapshot): boolean {
  if (a.kind !== b.kind) return true;
  if (a.blinking !== b.blinking) return true;
  if (a.pendingStage !== b.pendingStage) return true;
  if (a.glow !== b.glow) return true;
  if (a.particles.length !== b.particles.length) return true;
  const pa = a.pose;
  const pb = b.pose;
  return (
    pa.head.some((v, i) => v !== pb.head[i]) ||
    pa.wingL.some((v, i) => v !== pb.wingL[i]) ||
    pa.wingR.some((v, i) => v !== pb.wingR[i]) ||
    pa.body.some((v, i) => v !== pb.body[i])
  );
}

export function usePetInteraction(options: UsePetInteractionOptions): PetInteraction {
  const systemReduced = useSystemReducedMotion();
  const reducedMotion = systemReduced || (options.appReducedMotion ?? false);
  const { personality, stage, idleMotion } = options;

  const machineRef = useRef<PetMotionMachine | null>(null);
  if (machineRef.current === null) {
    machineRef.current = createPetMotionMachine({ personality, stage, reducedMotion, idleMotion });
  }
  const onStageChangeRef = useRef(options.onStageChange);
  onStageChangeRef.current = options.onStageChange;
  const onActionEndRef = useRef(options.onActionEnd);
  onActionEndRef.current = options.onActionEnd;
  const lastActionRef = useRef<PetMotionKind | null>(null);
  const lastKindRef = useRef<MotionSnapshot['kind']>('idle');
  const lastMachineStageRef = useRef(stage);
  const stagePropRef = useRef(stage);
  stagePropRef.current = stage;

  const [snapshot, setSnapshot] = useState<MotionSnapshot>(() => machineRef.current!.snapshot());

  // 配置变化时重建机器；阶段由机器自持（进化转场自己切换），
  // 仅当外部 stage 与机器不一致且机器不在通往该阶段的转场中时才重建。
  useEffect(() => {
    const m = machineRef.current;
    if (m && m.stage === stage) return; // 进化转场已把机器带到目标阶段，勿打断
    const rebuilt = createPetMotionMachine({ personality, stage, reducedMotion, idleMotion });
    machineRef.current = rebuilt;
    lastMachineStageRef.current = rebuilt.stage;
    setSnapshot(rebuilt.snapshot());
  }, [personality, stage, reducedMotion, idleMotion]);

  // rAF 时钟：持续 step（idle 呼吸 / 眨眼 / 动作推进）。
  // 静置优化（T14）：idleMotion=false（如首页 Dock）且机器处于 idle 时
  // 完全暂停循环（无空转 rAF）；play / 回前台 / 状态变化时再 kick 恢复。
  const idleMotionRef = useRef(idleMotion);
  idleMotionRef.current = idleMotion;
  const rafActiveRef = useRef(false);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const kick = () => {
      if (rafActiveRef.current) return;
      rafActiveRef.current = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const loop = (now: number) => {
      const m = machineRef.current;
      if (!m || document.hidden) {
        rafActiveRef.current = false;
        return;
      }
      const active = m.snapshot().kind !== 'idle';
      // 不呼吸且无动作 → 停帧，等下次 kick
      if (!idleMotionRef.current && !active) {
        rafActiveRef.current = false;
        return;
      }
      raf = requestAnimationFrame(loop);
      const dt = Math.min(now - last, 1000);
      last = now;
      // 机器内部完成进化转场 → 通知调用方提交新阶段
      if (m.stage !== lastMachineStageRef.current) {
        lastMachineStageRef.current = m.stage;
        onStageChangeRef.current?.(m.stage);
      }
      const next = m.step(dt);
      // 动作播完 → 回 idle：触发一次 onActionEnd（页面隐藏的 reset 不触发）
      if (lastKindRef.current !== 'idle' && next.kind === 'idle' && lastActionRef.current) {
        onActionEndRef.current?.(lastActionRef.current);
        lastActionRef.current = null;
      }
      lastKindRef.current = next.kind;
      setSnapshot((prev) => (snapshotChanged(prev, next) ? next : prev));
    };
    kickRef.current = kick;
    kick();
    return () => {
      cancelAnimationFrame(raf);
      rafActiveRef.current = false;
      kickRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 页面隐藏 → 立即稳定 idle；回前台不补播（dt 截断 100ms 兜底）
  const kickRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        const m = machineRef.current;
        if (m) {
          lastActionRef.current = null; // 隐藏中断：不算“播完”
          lastKindRef.current = 'idle';
          setSnapshot(m.reset());
        }
      } else {
        kickRef.current?.(); // 回前台：恢复循环（idle 呼吸场景）
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const play = useCallback((kind: PetMotionKind, targetStage?: PetStageId) => {
    const m = machineRef.current;
    if (!m) return false;
    kickRef.current?.();
    const ok = m.request(kind, targetStage);
    if (ok) lastActionRef.current = kind;
    const next = m.snapshot();
    lastKindRef.current = next.kind;
    setSnapshot(next);
    return ok;
  }, []);

  return useMemo(
    () => ({ snapshot, play, reducedMotion }),
    [snapshot, play, reducedMotion],
  );
}
