/**
 * 用 Web Audio 合成的短促音效，不加载任何外部文件，离线可用。
 * 由用户点击（自评按钮）触发，满足浏览器自动播放策略。
 */

let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean): void {
  enabled = on;
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || !enabled) return null;
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  start: number,
  dur: number,
  type: OscillatorType = 'sine',
  gain = 0.14,
): void {
  const ac = getCtx();
  if (!ac) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** 脱口而出 / 完成全部：明亮上行琶音 C5-E5-G5-C6 */
export function playGreat(): void {
  if (!getCtx()) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.22, 'triangle', 0.16));
}

/** 想了一下 / 普通完成：C5-G5 两音 */
export function playGood(): void {
  if (!getCtx()) return;
  [523.25, 783.99].forEach((f, i) => tone(f, i * 0.1, 0.2, 'triangle', 0.14));
}

/** 卡住了：温柔下行，不做成「答错」的蜂鸣 */
export function playSoft(): void {
  if (!getCtx()) return;
  [440, 392].forEach((f, i) => tone(f, i * 0.12, 0.22, 'sine', 0.1));
}

/** 里程碑：小号感的欢庆乐句 */
export function playMilestone(): void {
  if (!getCtx()) return;
  const seq = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
  seq.forEach((f, i) => tone(f, i * 0.11, 0.28, i % 2 ? 'triangle' : 'sine', 0.17));
}
