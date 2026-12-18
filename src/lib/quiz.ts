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

/** Intl.Segmenter 在不支持的环境下返回空数组，自动回退到固定位置取词 */
interface WordPart {
  segment: string;
  index: number;
  isWordLike?: boolean;
}
const SegmenterCtor = (
  Intl as unknown as {
    Segmenter?: new (
      locales?: string,
      options?: { granularity: 'word' },
    ) => { segment(input: string): Iterable<WordPart> };
  }
).Segmenter;
const wordSegmenter = SegmenterCtor ? new SegmenterCtor('zh', { granularity: 'word' }) : null;

function segmentWords(text: string): WordPart[] {
  if (!wordSegmenter) return [];
  try {
    return Array.from(wordSegmenter.segment(text));
  } catch {
    return [];
  }
}

/** 从文本里找可以作为填空选项的两字词：优先用分词得到的真词，其次才是滑窗 */
function twoCharWords(text: string, strongOnly: boolean): string[] {
  const out: string[] = [];
  segmentWords(text).forEach((part) => {
    if (part.isWordLike === false) return;
    if (part.segment.length === 2 && isChinese(part.segment)) out.push(part.segment);
  });
  if (!strongOnly) {
    for (let s = 0; s + 2 <= text.length; s += 1) {
      const word = text.slice(s, s + 2);
      if (isChinese(word)) out.push(word);
    }
  }
  return out;
}

function uniqueStrings(items: string[]): string[] {
  return [...new Set(items)];
}

function makeBlank(poem: Poem, poems: Poem[], rng: () => number): BlankQuestion | null {
  // 候选：遮掉两个字后，整行里不能再出现同一个词（否则等于把答案留在题干里）
  const preferred: { line: string; start: number; word: string }[] = [];
  const fallback: { line: string; start: number; word: string }[] = [];
  poem.lines.forEach((line) => {
    clausesOf(line).forEach((clause) => {
      if (cnLen(clause.text) < 4) return;
      segmentWords(clause.text).forEach((part) => {
        if (part.isWordLike === false) return;
        if (part.segment.length !== 2 || !isChinese(part.segment)) return;
        const start = clause.start + part.index;
        const word = line.slice(start, start + 2);
        if (line.indexOf(word) !== line.lastIndexOf(word)) return;
        preferred.push({ line, start, word });
      });
      // 回退：句末两个字（多数是「明月 / 江雪 / 层楼」这类好记的词）
      const start = clause.start + clause.text.length - 2;
      const word = line.slice(start, start + 2);
      if (isChinese(word) && line.indexOf(word) === line.lastIndexOf(word)) {
        fallback.push({ line, start, word });
      }
    });
  });
  const candidates = preferred.length > 0 ? preferred : fallback;
  if (candidates.length === 0) return null;

  const { line, start, word } = pick(rng, candidates);
  const display = `${line.slice(0, start)}＿＿${line.slice(start + 2)}`;
  if (display.includes(word)) return null;

  // 干扰项：优先取其他诗里分词得到的真词，不够再用滑窗补
  const strongPoems: string[] = [];
  const lazyPoems: string[] = [];
  poems.forEach((p) => {
    p.lines.forEach((l) => {
      clausesOf(l).forEach((c) => {
        strongPoems.push(...twoCharWords(c.text, true));
        lazyPoems.push(...twoCharWords(c.text, false));
      });
    });
  });
  const blocked = new Set([word]);
  const take = (pool: string[], need: number): string[] => {
    const out: string[] = [];
    for (const candidate of shuffle(rng, uniqueStrings(pool))) {
      if (out.length >= need) break;
      if (blocked.has(candidate) || display.includes(candidate)) continue;
      blocked.add(candidate);
      out.push(candidate);
    }
    return out;
  };
  const distractors = take(strongPoems, 3);
  if (distractors.length < 3) distractors.push(...take(lazyPoems, 3 - distractors.length));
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

/** 背诵抽查题数：短诗 2 题，长诗（6 句及以上）3 题 */
export function recitationQuestionCount(poem: Poem): number {
  return poem.lines.length >= 6 ? 3 : 2;
}

/**
 * 为一首诗生成背诵抽查题：尽量覆盖不同题型和句子，供学新诗 / 复习的验证闭环使用。
 * 与每日小游戏不同，这里按调用时的随机数即时出题，不要求同种子复现。
 */
export function buildRecitationQuestions(
  poem: Poem,
  poems: Poem[],
  rng: () => number = Math.random,
): QuizQuestion[] {
  const target = recitationQuestionCount(poem);
  const out: QuizQuestion[] = [];
  const seen = new Set<string>();
  const kinds = shuffle(rng, QUIZ_KINDS);

  for (let round = 0; round < 8 && out.length < target; round += 1) {
    for (const kind of kinds) {
      if (out.length >= target) break;
      const question = makeQuestion(poem, kind, poems, rng);
      if (!question) continue;
      const key = questionKey(question);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(question);
    }
  }

  if (out.length === 0) {
    const fallback = makeAnyQuestion(poem, poems, rng);
    if (fallback) out.push(fallback);
  }
  return out;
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
