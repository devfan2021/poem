// 文本朗读（Web Speech API）
// 兼容要点（Safari / iOS）：
// 1. getVoices() 首次同步返回空数组，必须监听 voiceschanged 后再取。
// 2. iOS 的 speechSynthesis 容易卡在 paused 状态，speak 前先 cancel + resume。
// 3. iOS 可能垃圾回收掉没有被强引用的 utterance，导致无声/中断，需持有引用。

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

export function stopSpeak(): void {
  if (!canSpeak()) return;
  if (currentUtterance) window.speechSynthesis.cancel();
  currentUtterance = null;
}

export function speak(text: string, rate = 0.8): void {
  if (!canSpeak()) return;
  const content = (text ?? '').trim();
  if (!content) return;

  const synth = window.speechSynthesis;
  // 清空队列并解除 iOS 可能的 paused 卡死状态
  synth.cancel();
  if (synth.paused) synth.resume();

  const utterance = new SpeechSynthesisUtterance(content);
  utterance.lang = 'zh-CN';
  utterance.rate = rate;
  utterance.pitch = 1;

  const zh = cachedVoices.find((v) => v.lang.toLowerCase().startsWith('zh'));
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
