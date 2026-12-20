// T06 动作状态机单元测试：lerpPose 插值 + 单一动作规则 + 减动效 + 呼吸/眨眼 + 进化转场。
// 机器是纯函数（注入随机源），不依赖 DOM / 定时器。

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lerpPose, poseOf, identityPose } from '../../src/data/petVisuals';
import { createPetMotionMachine } from '../../src/lib/petMotion';

/** 确定性伪随机（0..1） */
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

test('lerpPose：t=0.5 取中点，越界钳制', () => {
  const from = identityPose('curious');
  const to = poseOf('curious', 'headpat', 1)!; // head [-10,-2,2]
  const mid = lerpPose(from, to, 0.5);
  assert.deepEqual(mid.head, [-5, -1, 1]);
  assert.deepEqual(lerpPose(from, to, -1).head, [0, 0, 0]);
  assert.deepEqual(lerpPose(from, to, 2).head, to.head);
  // body 缩放混合
  const bodyMid = lerpPose(from, { ...to, body: [0.9, 2, -3] }, 0.5);
  assert.deepEqual(bodyMid.body, [0.95, 1, -1.5]);
});

test('headpat 完整播放后回到稳定 idle', () => {
  const m = createPetMotionMachine({ personality: 'curious', stage: 'fluff', reducedMotion: false });
  assert.equal(m.request('headpat'), true);
  // 320×3 + 280 + 余量
  for (let i = 0; i < 16; i++) m.step(100);
  assert.equal(m.kind, 'idle');
  assert.deepEqual(m.snapshot().pose.body, [1, 0, 0]);
});

test('不同动作进行中被忽略（不排队）', () => {
  const m = createPetMotionMachine({ personality: 'curious', stage: 'fluff', reducedMotion: false });
  m.request('headpat');
  m.step(100); // 播放中
  assert.equal(m.request('signature1'), false);
  assert.equal(m.kind, 'headpat');
  assert.equal(m.request('signature2'), false);
  assert.equal(m.kind, 'headpat');
});

test('相同动作可从初始帧重触发（先清旧时序）', () => {
  const m = createPetMotionMachine({ personality: 'calm', stage: 'study', reducedMotion: false });
  assert.equal(m.request('headpat'), true);
  m.step(200); // 半程
  assert.equal(m.request('headpat'), true); // 重触发
  // 重触发后应能完整走完全程后回 idle
  for (let i = 0; i < 20; i++) m.step(100);
  assert.equal(m.kind, 'idle');
});

test('减动效：跳末帧、短暂停留后回 idle；无呼吸无眨眼', () => {
  const m = createPetMotionMachine({
    personality: 'curious',
    stage: 'fluff',
    reducedMotion: true,
    idleMotion: true,
    random: seededRandom(7),
  });
  m.request('headpat');
  // 直接落在 K3 姿态（curious headpat K3 head [-8,-1,2]）
  assert.deepEqual(m.snapshot().pose.head, [-8, -1, 2]);
  // 呼吸关闭
  for (let i = 0; i < 60; i++) m.step(100);
  assert.equal(m.kind, 'idle');
  assert.deepEqual(m.snapshot().pose.body, [1, 0, 0]);
  // 眨眼关闭
  for (let i = 0; i < 100; i++) m.step(100);
  assert.equal(m.snapshot().blinking, false);
});

test('idle 呼吸（小院）：身体轻微 squash 振荡，幅度受限', () => {
  const m = createPetMotionMachine({
    personality: 'calm',
    stage: 'ease',
    reducedMotion: false,
    idleMotion: true,
    random: seededRandom(1),
  });
  let maxDev = 0;
  for (let i = 0; i < 400; i++) {
    const s = m.step(16);
    maxDev = Math.max(maxDev, Math.abs(s.pose.body[0] - 1));
  }
  assert.ok(maxDev > 0.005, `呼吸应有可见振幅: ${maxDev}`);
  assert.ok(maxDev <= 0.02, `呼吸幅度应轻微: ${maxDev}`);
});

test('首页（无 idle 呼吸）：idle 姿态保持静止', () => {
  const m = createPetMotionMachine({ personality: 'calm', stage: 'ease', reducedMotion: false, idleMotion: false });
  for (let i = 0; i < 400; i++) m.step(16);
  assert.deepEqual(m.snapshot().pose.body, [1, 0, 0]);
});

test('眨眼：长时间待机必然发生眨眼', () => {
  const m = createPetMotionMachine({
    personality: 'curious',
    stage: 'curious',
    reducedMotion: false,
    random: seededRandom(3),
  });
  let blinked = false;
  for (let i = 0; i < 800; i++) {
    if (m.step(16).blinking) blinked = true;
  }
  assert.ok(blinked, '12.8s 内至少眨眼一次');
});

test('大 dt 截断（后台挂起回来不补播）', () => {
  const m = createPetMotionMachine({
    personality: 'calm',
    stage: 'ease',
    reducedMotion: false,
    idleMotion: true,
    random: seededRandom(5),
  });
  const s = m.step(5000); // 模拟挂起 5 秒后一帧
  // 只推进 100ms：sin(0.16)*0.012 ≈ 0.0019，远离“追播 5 秒”的状态
  assert.ok(Math.abs(s.pose.body[0] - 1) < 0.01);
});

test('reset：立即稳定 idle、清空粒子与转场状态', () => {
  const m = createPetMotionMachine({ personality: 'lively', stage: 'ease', reducedMotion: false });
  m.request('evolve'); // 无目标 → 拒绝
  assert.equal(m.kind, 'idle');
  m.request('evolve', 'fluff'); // ease→fluff 无转场配置 → 拒绝
  assert.equal(m.kind, 'idle');
  const s = m.reset();
  assert.equal(s.kind, 'idle');
  assert.deepEqual(s.pose.body, [1, 0, 0]);
  assert.equal(s.pendingStage, null);
  assert.equal(s.glow, null);
  assert.equal(s.particles.length, 0);
});

test('进化转场：中点切换阶段并发粒子，播完回 idle', () => {
  const m = createPetMotionMachine({ personality: 'curious', stage: 'fluff', reducedMotion: false });
  assert.equal(m.request('evolve', 'curious'), true);
  assert.equal(m.snapshot().pendingStage, 'curious');
  assert.equal(String(m.stage), 'fluff'); // 尚未切换（用 String 避免断言库收窄 getter 类型）
  assert.ok(m.snapshot().glow !== null);

  let switched = false;
  let particlesSeen = 0;
  // 900ms 转场 = 360 + 270 + 180 + 200 四段
  for (let i = 0; i < 25; i++) {
    const s = m.step(100);
    if (m.stage === 'curious') switched = true;
    particlesSeen = Math.max(particlesSeen, s.particles.length);
    if (m.kind === 'idle' && i > 10) break;
  }
  assert.ok(switched, '转场中点应切换阶段');
  assert.ok(particlesSeen > 0, '转场应有粒子');
  assert.equal(m.kind, 'idle');
  assert.equal(m.stage, 'curious');
  assert.equal(m.snapshot().pendingStage, null);
  assert.equal(m.snapshot().glow, null);
});

test('同目标 / 无目标进化请求被拒绝', () => {
  const m = createPetMotionMachine({ personality: 'curious', stage: 'curious', reducedMotion: false });
  assert.equal(m.request('evolve', 'curious'), false); // 同阶段
  assert.equal(m.request('evolve'), false); // 无目标
  assert.equal(m.kind, 'idle');
});

test('18 组组合的姿态数据均可构造完整动作序列', () => {
  const stages = ['fluff', 'curious', 'study', 'recite', 'elegant', 'ease'] as const;
  for (const personality of ['curious', 'calm', 'lively'] as const) {
    for (const stage of stages) {
      const m = createPetMotionMachine({ personality, stage, reducedMotion: false });
      for (const kind of ['headpat', 'signature1', 'signature2', 'signature3'] as const) {
        assert.equal(m.request(kind), true, `${personality}/${stage} 应能播放 ${kind}`);
        for (let i = 0; i < 16; i++) m.step(100);
        assert.equal(m.kind, 'idle', `${personality}/${stage} ${kind} 应播完回 idle`);
      }
    }
  }
});
