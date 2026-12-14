// 文本朗读（Web Speech API）
// 兼容要点（Safari / iOS）：
// 1. getVoices() 首次同步返回空数组，必须监听 voiceschanged 后再取。
// 2. iOS 的 speechSynthesis 容易卡在 paused 状态，speak 前先 cancel + resume。
// 3. iOS 可能垃圾回收掉没有被强引用的 utterance，导致无声/中断，需持有引用。
//
// 音色选择统一收口在这里：只暴露中文语音，调用方按 name 选。

let cachedVoices: SpeechSynthesisVoice[] = [];
let currentUtterance: SpeechSynthesisUtterance | null = null;

function loadVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  cachedVoices = window.speechSynthesis.getVoices();
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
}

export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/** 只返回中文语音（zh 开头），设置页下拉与朗读选音都走这里 */
export function getChineseVoices(): SpeechSynthesisVoice[] {
  return cachedVoices.filter((v) => v.lang.toLowerCase().startsWith('zh'));
}

/** 按 name 选中文语音；未指定或匹配不到时回退第一个中文语音 */
function pickChineseVoice(name?: string): SpeechSynthesisVoice | undefined {
  const zh = getChineseVoices();
  if (zh.length === 0) return undefined;
  if (name) {
    const matched = zh.find((v) => v.name === name);
    if (matched) return matched;
  }
  return zh[0];
}

export function stopSpeak(): void {
  if (!canSpeak()) return;
  if (currentUtterance) window.speechSynthesis.cancel();
  currentUtterance = null;
}

export interface SpeakOptions {
  rate?: number;
  /** 指定音色（SpeechSynthesisVoice.name），为空时自动选第一个中文语音 */
  voice?: string;
}

export function speak(text: string, opts: SpeakOptions = {}): void {
  if (!canSpeak()) return;
  const content = (text ?? '').trim();
  if (!content) return;

  const synth = window.speechSynthesis;
  // 清空队列并解除 iOS 可能的 paused 卡死状态
  synth.cancel();
  if (synth.paused) synth.resume();

  const utterance = new SpeechSynthesisUtterance(content);
  utterance.lang = 'zh-CN';
  utterance.rate = opts.rate ?? 0.8;
  utterance.pitch = 1;

  const zh = pickChineseVoice(opts.voice);
  if (zh) utterance.voice = zh;

  // 持有强引用，避免 iOS 回收导致朗读中断或无声
  currentUtterance = utterance;
  utterance.onend = () => {
    currentUtterance = null;
  };
  utterance.onerror = (e) => {
    currentUtterance = null;
    // 控制台留痕，便于排查（如语音未下载、被打断等）
    console.warn('[tts] speak error', e.error);
  };

  synth.speak(utterance);
}
