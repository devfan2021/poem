// 校验 30 秒小检测、背诵抽查与每日小游戏的出题：每种题型在每首诗上都不出坏题。
// 运行：npx tsx scripts/validate-quiz.ts

import { seedPoems } from '../src/data/seedPoems';
import {
  QUIZ_KINDS,
  answerText,
  buildDailyQuiz,
  buildRecitationQuestions,
  dailyKind,
  makeAnyQuestion,
  makeQuestion,
  mulberry32,
  quizSeed,
  recitationQuestionCount,
  type QuizKind,
  type QuizQuestion,
} from '../src/lib/quiz';
import { canChooseEasy, recommendRating } from '../src/lib/recitation';

const errors: string[] = [];
const warnings: string[] = [];

function checkQuestion(q: QuizQuestion, label: string) {
  if (q.kind === 'order') {
    if (q.tokens.length < 4 || q.tokens.length > 7) {
      errors.push(`${label}：拼句长度 ${q.tokens.length} 不在 4-7 之间`);
    }
    const answerChars = [...q.answer].sort().join('');
    const tokenChars = q.tokens.map((t) => t.char).sort().join('');
    if (answerChars !== tokenChars) errors.push(`${label}：拼句字块与答案不一致（${q.answer}）`);
    if (new Set(q.tokens.map((t) => t.id)).size !== q.tokens.length) {
      errors.push(`${label}：拼句字块 id 重复`);
    }
    const shown = q.tokens.map((t) => t.char).join('');
    if (shown === q.answer && new Set([...q.answer]).size > 1) {
      errors.push(`${label}：拼句打乱后顺序没变（${q.answer}）`);
    }
    return;
  }

  if (q.options.length !== 4) errors.push(`${label}：选项不是 4 个`);
  if (new Set(q.options).size !== q.options.length) errors.push(`${label}：选项有重复`);
  if (q.answer < 0 || q.answer >= q.options.length) errors.push(`${label}：答案下标越界`);
  if (q.kind === 'chain') {
    if (q.options[q.answer] === q.prompt) errors.push(`${label}：接龙答案等于题干`);
    if (q.options.includes(q.prompt)) errors.push(`${label}：选项里混入了题干`);
  } else {
    if (!q.display.includes('＿＿')) errors.push(`${label}：填空题干里没有空格`);
    if (q.options[q.answer] !== q.word) errors.push(`${label}：填空答案与遮住的词不一致`);
    if (q.word.length !== 2) errors.push(`${label}：填空词不是两个字（${q.word}）`);
    if (q.display.includes(q.word)) errors.push(`${label}：填空题干没遮干净（${q.word}）`);
  }
}

function seededRng(seed: number) {
  return mulberry32(seed);
}

const unavailable: Record<QuizKind, string[]> = { chain: [], blank: [], order: [] };
let total = 0;

for (const poem of seedPoems) {
  const label = `《${poem.title}》`;
  for (const kind of QUIZ_KINDS) {
    const questions: QuizQuestion[] = [];
    for (let i = 0; i < 6; i += 1) {
      const q = makeQuestion(poem, kind, seedPoems, seededRng(2000 + i * 17));
      if (q) questions.push(q);
      else if (i === 0) unavailable[kind].push(label);
    }
    questions.forEach((q, i) => {
      checkQuestion(q, `${label} ${kind}#${i}`);
      total += 1;
    });
  }
  for (let i = 0; i < 4; i += 1) {
    const q = makeAnyQuestion(poem, seedPoems, seededRng(3000 + i), QUIZ_KINDS[i % QUIZ_KINDS.length]);
    if (!q) errors.push(`${label}：makeAnyQuestion 出不了题`);
    else {
      checkQuestion(q, `${label} 随机#${i}`);
      total += 1;
    }
  }
}

QUIZ_KINDS.forEach((kind) => {
  const n = unavailable[kind].length;
  if (n > 0) warnings.push(`${kind}：${n} 首诗没有可用题目（例如 ${unavailable[kind].slice(0, 5).join('、')}）`);
});

// 背诵抽查：每首诗多次生成都要有题、题目合法、同组不重复；短诗 2 题、长诗 3 题
let recitationSets = 0;
let recitationCount = 0;
let recitationIncomplete = 0;
for (const poem of seedPoems) {
  const target = recitationQuestionCount(poem);
  for (let s = 0; s < 4; s += 1) {
    const label = `《${poem.title}》背诵抽查#${s}`;
    const qs = buildRecitationQuestions(poem, seedPoems, seededRng(5000 + s * 31));
    if (qs.length === 0) {
      errors.push(`${label}：生成不了题目`);
      continue;
    }
    if (qs.length < target) recitationIncomplete += 1;
    const sigs = new Set<string>();
    qs.forEach((q, i) => {
      checkQuestion(q, `${label}-${i + 1}`);
      const sig = q.kind === 'chain'
        ? `chain:${q.prompt}->${answerText(q)}`
        : q.kind === 'blank'
          ? `blank:${q.display}:${answerText(q)}`
          : `order:${q.answer}`;
      if (sigs.has(sig)) errors.push(`${label}：同一组出现重复题（${sig}）`);
      sigs.add(sig);
      recitationCount += 1;
    });
    recitationSets += 1;
  }
}
if (recitationIncomplete > 0) {
  warnings.push(`背诵抽查：有 ${recitationIncomplete} 组未凑满目标题数`);
}

// 背诵验证闭环的档位规则
const verifyCases: { total: number; correct: number; rec: string | undefined; easy: boolean }[] = [
  { total: 2, correct: 2, rec: 'easy', easy: true },
  { total: 3, correct: 3, rec: 'easy', easy: true },
  { total: 2, correct: 1, rec: 'ok', easy: false },
  { total: 3, correct: 2, rec: 'ok', easy: false },
  { total: 2, correct: 0, rec: 'hard', easy: false },
  { total: 1, correct: 0, rec: 'ok', easy: false },
];
verifyCases.forEach(({ total, correct, rec, easy }) => {
  const record = { total, correct, kinds: ['chain'] };
  if (recommendRating(record) !== rec) {
    errors.push(`抽查 ${correct}/${total} 推荐档位应为 ${rec}，实际 ${recommendRating(record)}`);
  }
  if (canChooseEasy(record) !== easy) {
    errors.push(`抽查 ${correct}/${total} 能否选「脱口而出」应为 ${easy}`);
  }
});
if (recommendRating(null) !== undefined || canChooseEasy(null)) {
  errors.push('没有抽查记录时不应推荐档位，也不应允许直接选「脱口而出」');
}

// 每日小游戏：连续 30 天，三种题型各跑一遍，题目数、题型一致、同种子可复现
const learnedIds = new Set(seedPoems.slice(0, 12).map((p) => p.id));
const startDate = new Date(2026, 0, 1);
let deckChecks = 0;
for (let day = 0; day < 30; day += 1) {
  const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + day);
  const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const naturalKind = dailyKind(dateStr);
  for (const kind of QUIZ_KINDS) {
    const seed = quizSeed(dateStr);
    const deckA = buildDailyQuiz({ poems: seedPoems, learnedIds, kind, count: 5, seed });
    const deckB = buildDailyQuiz({ poems: seedPoems, learnedIds, kind, count: 5, seed });
    if (JSON.stringify(deckA) !== JSON.stringify(deckB)) {
      errors.push(`${dateStr} ${kind}：同种子两次生成结果不一致`);
    }
    if (kind === naturalKind && deckA.length !== 5) {
      errors.push(`${dateStr} 今日题型 ${naturalKind}：只生成了 ${deckA.length} 题`);
    }
    if (deckA.length < 5) warnings.push(`${dateStr} ${kind}：生成 ${deckA.length} 题`);
    if (deckA.some((q) => q.kind !== kind)) errors.push(`${dateStr} ${kind}：混入了其他题型`);
    const keys = new Set(deckA.map((q) => `${q.poemId}|${answerText(q)}`));
    if (keys.size !== deckA.length) errors.push(`${dateStr} ${kind}：同一局里出现了重复题`);
    deckA.forEach((q, i) => checkQuestion(q, `${dateStr} ${kind} 第${i + 1}题`));
    deckChecks += 1;
  }
}

const learnedFallback = buildDailyQuiz({
  poems: seedPoems,
  learnedIds: new Set(),
  kind: 'blank',
  count: 5,
  seed: quizSeed('2026-12-18'),
});
if (learnedFallback.length !== 5) errors.push(`没有已学诗时兜底题数不足：${learnedFallback.length}`);

if (warnings.length > 0) {
  console.log(`⚠️ 出题提示 ${warnings.length} 条：`);
  warnings.slice(0, 20).forEach((w) => console.log(`  - ${w}`));
}
if (errors.length > 0) {
  console.error(`❌ 出题校验失败 ${errors.length} 条：`);
  errors.slice(0, 30).forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}

console.log(
  `✅ 出题校验通过：单题 ${total} 道，背诵抽查 ${recitationSets} 组 ${recitationCount} 题，每日牌组 ${deckChecks} 组，覆盖 ${seedPoems.length} 首诗`,
);
