// 30 秒轻检测与每日小游戏的出题逻辑。
//
// 三种题型都只依赖诗库本身，不新增数据表：
//   chain 接龙 —— 给上一句，四选一接下句
//   blank 填空 —— 遮住一句里的两个字，四选一补全
//   order 拼句 —— 把一句诗的字打乱，按顺序点回来
//
// 每日小游戏按日期轮换题型，并用日期做随机种子，同一天重新进入题目一致。

import type { Poem } from '../data/types';

export type QuizKind = 'chain' | 'blank' | 'order';

export const QUIZ_KINDS: QuizKind[] = ['chain', 'blank', 'order'];

export const QUIZ_META: Record<QuizKind, { label: string; icon: string; tip: string }> = {
  chain: { label: '接龙', icon: '🔗', tip: '看上一句，接下句' },
  blank: { label: '填空', icon: '✏️', tip: '这句少了两个字' },
  order: { label: '拼句', icon: '🧩', tip: '把字排成一句诗' },
};

interface BaseQuestion {
  poemId: string;
  title: string;
  author: string;
}

export interface ChainQuestion extends BaseQuestion {
  kind: 'chain';
  /** 题干：上一句 */
  prompt: string;
  options: string[];
  answer: number;
}

export interface BlankQuestion extends BaseQuestion {
  kind: 'blank';
  /** 题干：被遮住两个字的整句 */
  display: string;
  /** 被遮住的词，用于答错后展示 */
  word: string;
  options: string[];
  answer: number;
}

export interface OrderQuestion extends BaseQuestion {
  kind: 'order';
  /** 正确顺序的整句（不含句末标点） */
  answer: string;
  tokens: { id: number; char: string }[];
}

export type QuizQuestion = ChainQuestion | BlankQuestion | OrderQuestion;

const CN = /[\u3400-\u9fff]/;
const PUNCT = /[，。？！；、：,.?!;:]/;

/** 中文字数（忽略标点与空格） */
export function cnLen(text: string): number {
  return [...text].filter((ch) => CN.test(ch)).length;
}

function isChinese(text: string): boolean {
  return [...text].every((ch) => CN.test(ch));
}

/** 把一行按标点切成小句，并记录小句在整行里的起始位置 */
function clausesOf(line: string): { text: string; start: number }[] {
  const out: { text: string; start: number }[] = [];
  let start = 0;
  for (let i = 0; i < line.length; i += 1) {
    if (PUNCT.test(line[i])) {
      if (i > start) out.push({ text: line.slice(start, i), start });
      start = i + 1;
    }
  }
  if (start < line.length) out.push({ text: line.slice(start), start });
  return out.filter((clause) => clause.text.trim().length > 0);
}

function uniqueLines(poems: Poem[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  poems.forEach((poem) => {
    poem.lines.forEach((line) => {
      if (!seen.has(line) && cnLen(line) >= 3) {
        seen.add(line);
        out.push(line);
      }
    });
  });
  return out;
}

function pick<T>(rng: () => number, items: T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function shuffle<T>(rng: () => number, items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function takeDistinct<T>(rng: () => number, items: T[], count: number, exclude: (item: T) => boolean): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of shuffle(rng, items)) {
    if (out.length >= count) break;
    if (exclude(item)) continue;
    const key = String(item);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

/** 可复现的伪随机数：每日小游戏用日期做种子 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function quizSeed(dateStr: string): number {
  let hash = 2166136261;
  for (let i = 0; i < dateStr.length; i += 1) {
    hash ^= dateStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** 每天轮换一种题型（按 UTC 天数取模，同一天所有人都一样） */
export function dailyKind(dateStr: string): QuizKind {
  const [y, m, d] = dateStr.split('-').map(Number);
  const days = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  return QUIZ_KINDS[((days % QUIZ_KINDS.length) + QUIZ_KINDS.length) % QUIZ_KINDS.length];
}

function makeChain(poem: Poem, poems: Poem[], rng: () => number): ChainQuestion | null {
  const candidates: number[] = [];
  for (let i = 0; i < poem.lines.length - 1; i += 1) {
    if (cnLen(poem.lines[i]) >= 3 && cnLen(poem.lines[i + 1]) >= 3) candidates.push(i);
  }
  if (candidates.length === 0) return null;

  const index = pick(rng, candidates);
  const prompt = poem.lines[index];
  const answerLine = poem.lines[index + 1];
  const answerLen = cnLen(answerLine);

  const all = uniqueLines(poems).filter((line) => line !== answerLine && line !== prompt);
  const similar = all.filter((line) => Math.abs(cnLen(line) - answerLen) <= 1);
  const pool = similar.length >= 3 ? similar : all;
  const distractors = takeDistinct(rng, pool, 3, () => false);
  if (distractors.length < 3) return null;

  const options = shuffle(rng, [answerLine, ...distractors]);
  return {
    kind: 'chain',
    poemId: poem.id,
    title: poem.title,
    author: poem.author,
    prompt,
    options,
    answer: options.indexOf(answerLine),
  };
}

function makeBlank(poem: Poem, poems: Poem[], rng: () => number): BlankQuestion | null {
  // 候选：遮掉两个字后，整行里不能再出现同一个词（否则等于把答案留在题干里）
  const candidates: { line: string; start: number; word: string }[] = [];
  poem.lines.forEach((line) => {
    clausesOf(line).forEach((clause) => {
      if (cnLen(clause.text) < 4) return;
      for (let relative = 1; relative <= clause.text.length - 2; relative += 1) {
        const start = clause.start + relative;
        const word = line.slice(start, start + 2);
        if (word.length !== 2 || !isChinese(word)) continue;
        if (line.indexOf(word) !== line.lastIndexOf(word)) continue;
        candidates.push({ line, start, word });
      }
    });
  });
  if (candidates.length === 0) return null;

  const { line, start, word } = pick(rng, candidates);
  const display = `${line.slice(0, start)}＿＿${line.slice(start + 2)}`;
  if (display.includes(word)) return null;

  // 干扰项：其他诗里同样两个字的词，尽量不与答案同字
  const words: string[] = [];
  const seen = new Set<string>([word]);
  poems.forEach((p) => {
    p.lines.forEach((l) => {
      clausesOf(l).forEach((c) => {
        for (let s = 0; s + 2 <= c.text.length; s += 1) {
          const candidate = c.text.slice(s, s + 2);
          if (isChinese(candidate) && !seen.has(candidate)) {
            seen.add(candidate);
            words.push(candidate);
          }
        }
      });
    });
  });
  const distractors = takeDistinct(rng, words, 3, (w) => w === word || display.includes(w));
  if (distractors.length < 3) return null;

  const options = shuffle(rng, [word, ...distractors]);
  return {
    kind: 'blank',
    poemId: poem.id,
    title: poem.title,
    author: poem.author,
    display,
    word,
    options,
    answer: options.indexOf(word),
  };
}

function makeOrder(poem: Poem, rng: () => number): OrderQuestion | null {
  const candidates: string[] = [];
  poem.lines.forEach((line) => {
    clausesOf(line).forEach((clause) => {
      const len = cnLen(clause.text);
      if (len >= 4 && len <= 7 && isChinese(clause.text)) candidates.push(clause.text);
    });
  });
  if (candidates.length === 0) return null;

  const answer = pick(rng, candidates);
  const chars = [...answer];
  const tokens = chars.map((char, id) => ({ id, char }));
  let shuffled = shuffle(rng, tokens);
  if (shuffled.map((t) => t.char).join('') === answer) {
    shuffled = [...tokens.slice(1), tokens[0]];
  }
  return {
    kind: 'order',
    poemId: poem.id,
    title: poem.title,
    author: poem.author,
    answer,
    tokens: shuffled,
  };
}

export function makeQuestion(
  poem: Poem,
  kind: QuizKind,
  poems: Poem[],
  rng: () => number,
): QuizQuestion | null {
  if (kind === 'chain') return makeChain(poem, poems, rng);
  if (kind === 'blank') return makeBlank(poem, poems, rng);
  return makeOrder(poem, rng);
}

/** 随机出题；首选题型不适合这首时自动换一种 */
export function makeAnyQuestion(
  poem: Poem,
  poems: Poem[],
  rng: () => number,
  preferred?: QuizKind,
): QuizQuestion | null {
  const order = preferred
    ? [preferred, ...QUIZ_KINDS.filter((kind) => kind !== preferred)]
    : shuffle(rng, QUIZ_KINDS);
  for (const kind of order) {
    const question = makeQuestion(poem, kind, poems, rng);
    if (question) return question;
  }
  return null;
}

function questionKey(question: QuizQuestion): string {
  if (question.kind === 'chain') return `${question.poemId}|chain|${question.prompt}`;
  if (question.kind === 'blank') return `${question.poemId}|blank|${question.display}`;
  return `${question.poemId}|order|${question.answer}`;
}

export interface DailyQuizOptions {
  poems: Poem[];
  /** 已经学过的诗，优先从这里出题 */
  learnedIds: Set<string>;
  kind: QuizKind;
  count: number;
  seed: number;
}

/**
 * 生成一局小游戏。优先用学过的诗；学得太少时退回 L1/L2，保证随时能玩。
 * 同一天、同一 seed 生成同一套题。
 */
export function buildDailyQuiz({ poems, learnedIds, kind, count, seed }: DailyQuizOptions): QuizQuestion[] {
  const rng = mulberry32(seed);
  const learnedPool = poems.filter((poem) => learnedIds.has(poem.id));

  const out: QuizQuestion[] = [];
  const seen = new Set<string>();
  /** 从给定诗池里出题；rounds > 1 时允许同一首诗贡献不同句子的多道题 */
  const addFrom = (list: Poem[], rounds: number) => {
    for (let round = 0; round < rounds && out.length < count; round += 1) {
      for (const poem of shuffle(rng, list)) {
        if (out.length >= count) return;
        const question = makeQuestion(poem, kind, poems, rng);
        if (!question) continue;
        const key = questionKey(question);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(question);
      }
    }
  };

  if (learnedPool.length >= 3) {
    // 已学的诗够多：只从学过的诗里出题，不够时再借低年级诗补
    addFrom(learnedPool, 5);
    if (out.length < count) {
      addFrom(
        poems.filter((poem) => poem.level <= 2 && !learnedIds.has(poem.id)),
        3,
      );
    }
  } else {
    // 还没学几首：先用学过的，再用 L1/L2 陪玩
    addFrom(learnedPool, 2);
    addFrom(
      poems.filter((poem) => poem.level <= 2 && !learnedIds.has(poem.id)),
      5,
    );
  }
  if (out.length < count) addFrom(poems, 3);
  return out;
}

/** 供测试/校验脚本使用：把题目还原成可比较的字符串 */
export function answerText(question: QuizQuestion): string {
  if (question.kind === 'order') return question.answer;
  return question.options[question.answer];
}
