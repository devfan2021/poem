import type { Poem } from '../data/types';
import { competitionQuestionBank as bank } from '../data/competitionQuestionBank';

export type ArenaMode =
  | 'next'
  | 'previous'
  | 'judge'
  | 'grid'
  | 'poet-title'
  | 'poem-title'
  | 'poem-eye'
  | 'single'
  | 'multi'
  | 'flower';

export interface ChoiceQuestion {
  type: 'choice';
  prompt: string;
  options: string[];
  answers: string[];
  multi: boolean;
  explanation: string;
}

export interface GridQuestion {
  type: 'grid';
  title: string;
  answer: string;
  targetLength: number;
  tokens: { id: number; char: string }[];
}

export interface FlowerQuestion {
  type: 'flower';
  character: string;
  acceptedLines: string[];
}

export type ArenaQuestion = ChoiceQuestion | GridQuestion | FlowerQuestion;

export const ARENA_MODES: {
  group: '必答题' | '抢答题' | '飞花令';
  mode: ArenaMode;
  label: string;
  tip: string;
}[] = [
  { group: '必答题', mode: 'next', label: '上接下', tip: '根据上一句接下一句' },
  { group: '必答题', mode: 'previous', label: '下接上', tip: '根据下一句想上一句' },
  { group: '必答题', mode: 'judge', label: '判断题', tip: '判断诗名与作者是否相符' },
  { group: '必答题', mode: 'grid', label: '九宫格连词成句', tip: '把诗句排回正确顺序' },
  { group: '抢答题', mode: 'poet-title', label: '诗人称号', tip: '诗人别称与人物配对' },
  { group: '抢答题', mode: 'poem-title', label: '古诗名', tip: '根据首句说出诗名' },
  { group: '抢答题', mode: 'poem-eye', label: '古诗的诗眼', tip: '找出句中最关键的字' },
  { group: '抢答题', mode: 'single', label: '选择题', tip: '根据诗名辨认作者' },
  { group: '抢答题', mode: 'multi', label: '多项选择题', tip: '根据诗人组合选出成员' },
  { group: '飞花令', mode: 'flower', label: '飞花令', tip: '说出含有指定字的一句诗' },
];

function pick<T>(items: T[]): T | undefined {
  return items.length ? items[Math.floor(Math.random() * items.length)] : undefined;
}

function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function unique(items: readonly string[]): string[] {
  return [...new Set(items.filter(Boolean))];
}

function makeChoice(
  prompt: string,
  correct: readonly string[],
  distractors: readonly string[],
  multi: boolean,
  explanation: string,
): ChoiceQuestion | null {
  const answers = unique(correct);
  const available = shuffled(unique(distractors).filter((x) => !answers.includes(x)));
  const distractorCount = multi ? Math.max(2, 4 - answers.length) : 3;
  if (answers.length === 0 || available.length < distractorCount) return null;
  return {
    type: 'choice',
    prompt,
    options: shuffled([...answers, ...available.slice(0, distractorCount)]),
    answers,
    multi,
    explanation,
  };
}

function makeLineQuestion(poems: Poem[], direction: 'next' | 'previous'): ChoiceQuestion | null {
  const candidates = poems.flatMap((poem) =>
    poem.lines.slice(1).map((line, i) => ({
      poem,
      prompt: direction === 'next' ? poem.lines[i] : line,
      answer: direction === 'next' ? line : poem.lines[i],
    })),
  );
  const item = pick(candidates);
  if (!item) return null;
  const allLines = unique(poems.flatMap((poem) => poem.lines));
  return makeChoice(
    direction === 'next' ? `《${item.poem.title}》中，下一句是什么？\n${item.prompt}` : `《${item.poem.title}》中，上一句是什么？\n${item.prompt}`,
    [item.answer],
    allLines,
    false,
    `答案出自《${item.poem.title}》，作者是${item.poem.author}。`,
  );
}

function makeJudgeQuestion(poems: Poem[]): ChoiceQuestion | null {
  const poem = pick(poems.filter((item) => item.title && item.author));
  if (!poem) return null;
  const authors = unique(poems.map((item) => item.author));
  const wrongAuthor = pick(authors.filter((author) => author !== poem.author));
  if (!wrongAuthor) return null;
  const correct = Math.random() < 0.5;
  const claim = correct ? poem.author : wrongAuthor;
  return {
    type: 'choice',
    prompt: `判断：${poem.title}是${claim}写的。`,
    options: ['正确', '错误'],
    answers: [correct ? '正确' : '错误'],
    multi: false,
    explanation: `诗库中《${poem.title}》的作者标注为${poem.author}。`,
  };
}

function makeGridQuestion(poems: Poem[]): GridQuestion | null {
  const candidates = poems.flatMap((poem) =>
    poem.lines.map((line) => ({
      title: poem.title,
      answer: [...line].filter((char) => /[\u3400-\u9fff]/.test(char)).join(''),
    })),
  ).filter((item) => item.answer.length >= 4 && item.answer.length <= 9);
  const item = pick(candidates);
  if (!item) return null;
  const chars = [...item.answer];
  const allChars = unique(
    poems.flatMap((poem) => [...poem.lines.join('')]).filter((char) => /[\u3400-\u9fff]/.test(char)),
  );
  while (chars.length < 9 && allChars.length > 0) {
    chars.push(pick(allChars) ?? '诗');
  }
  const tokens = shuffled(chars.map((char, id) => ({ id, char })));
  return { type: 'grid', title: item.title, answer: item.answer, targetLength: item.answer.length, tokens };
}

function makePoetTitleQuestion(): ChoiceQuestion | null {
  const item = pick([...bank.poetTitles]);
  if (!item) return null;
  return makeChoice(
    `“${item.title}”通常指哪位诗人？`,
    [item.author],
    bank.poetTitles.map((row) => row.author),
    false,
    `题库资料将“${item.title}”对应为${item.author}。`,
  );
}

function makePoemTitleQuestion(): ChoiceQuestion | null {
  const item = pick([...bank.poemFacts]);
  if (!item) return null;
  return makeChoice(
    `“${item.firstLine}”出自哪首诗？`,
    [item.title],
    bank.poemFacts.map((row) => row.title),
    false,
    `这是${item.author}《${item.title}》的开头。`,
  );
}

function makePoemEyeQuestion(): ChoiceQuestion | null {
  const item = pick([...bank.poemEyes]);
  if (!item) return null;
  const distractors = [...item.line].filter((char) => /[\u3400-\u9fff]/.test(char) && char !== item.character);
  return makeChoice(
    `题库标注的诗眼是哪个字？\n“${item.line}”`,
    [item.character],
    distractors,
    false,
    `题库标注的关键字是“${item.character}”。`,
  );
}

function makeSingleChoice(poems: Poem[]): ChoiceQuestion | null {
  const poem = pick(poems.filter((item) => item.title && item.author));
  if (!poem) return null;
  return makeChoice(
    `《${poem.title}》的作者是谁？`,
    [poem.author],
    poems.map((item) => item.author),
    false,
    `诗库中《${poem.title}》的作者标注为${poem.author}。`,
  );
}

function makeMultiChoice(): ChoiceQuestion | null {
  const group = pick([...bank.poetGroups]);
  if (!group || group.members.length < 2) return null;
  const allPoets = unique(bank.poetGroups.flatMap((item) => item.members));
  return makeChoice(
    `“${group.name}”包括哪几位诗人？（多选）`,
    group.members,
    allPoets,
    true,
    `${group.name}：${group.members.join('、')}。`,
  );
}

function normalizeLine(line: string): string {
  return line.replace(/[，。！？；、：,.?!;:\s]/g, '');
}

function makeFlowerQuestion(poems: Poem[]): FlowerQuestion | null {
  const lines = unique(
    poems.flatMap((poem) => poem.lines.map(normalizeLine)).filter((line) => line.length > 0),
  );
  const available = bank.flowerChars.filter((char) => lines.some((line) => line.includes(char)));
  const character = pick([...available]);
  if (!character) return null;
  return { type: 'flower', character, acceptedLines: lines.filter((line) => line.includes(character)) };
}

export function buildArenaQuestion(mode: ArenaMode, poems: Poem[]): ArenaQuestion | null {
  switch (mode) {
    case 'next':
      return makeLineQuestion(poems, 'next');
    case 'previous':
      return makeLineQuestion(poems, 'previous');
    case 'judge':
      return makeJudgeQuestion(poems);
    case 'grid':
      return makeGridQuestion(poems);
    case 'poet-title':
      return makePoetTitleQuestion();
    case 'poem-title':
      return makePoemTitleQuestion();
    case 'poem-eye':
      return makePoemEyeQuestion();
    case 'single':
      return makeSingleChoice(poems);
    case 'multi':
      return makeMultiChoice();
    case 'flower':
      return makeFlowerQuestion(poems);
  }
}

export function isArenaAnswerCorrect(question: ArenaQuestion, answer: string | string[]): boolean {
  if (question.type === 'flower') {
    return typeof answer === 'string' && question.acceptedLines.includes(normalizeLine(answer));
  }
  if (question.type === 'grid') return typeof answer === 'string' && answer === question.answer;
  const selected = unique(Array.isArray(answer) ? answer : [answer]).sort();
  return selected.join('|') === [...question.answers].sort().join('|');
}
