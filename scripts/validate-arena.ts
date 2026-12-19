import { competitionQuestionBank as bank } from '../src/data/competitionQuestionBank';
import { seedPoems } from '../src/data/seedPoems';
import { ARENA_MODES, buildArenaQuestion, isArenaAnswerCorrect } from '../src/lib/arena';

const errors: string[] = [];
const fail = (message: string) => errors.push(message);
const isNonEmpty = (value: string) => value.trim().length > 0;
const isEmpty = (items: readonly unknown[]) => items.length === 0;

if (isEmpty(bank.poetTitles)) fail('诗人称号素材为空');
for (const item of bank.poetTitles) {
  if (!isNonEmpty(item.title) || !isNonEmpty(item.author)) fail('诗人称号素材缺少称号或诗人');
}

if (isEmpty(bank.poetGroups)) fail('诗人组合素材为空');
for (const item of bank.poetGroups) {
  if (!isNonEmpty(item.name) || item.members.length < 2 || item.members.some((name) => !isNonEmpty(name))) {
    fail(`诗人组合素材不完整：${item.name || '未命名'}`);
  }
}

if (isEmpty(bank.poemFacts)) fail('诗名/首句素材为空');
for (const item of bank.poemFacts) {
  if (!isNonEmpty(item.title) || !isNonEmpty(item.author) || !isNonEmpty(item.firstLine)) {
    fail(`诗名/首句素材不完整：${item.title || '未命名'}`);
  }
}

if (isEmpty(bank.poemEyes)) fail('诗眼素材为空');
for (const item of bank.poemEyes) {
  if (!isNonEmpty(item.line) || !isNonEmpty(item.character) || !item.line.includes(item.character)) {
    fail(`诗眼字不在标注诗句中：${item.line || '未命名'}`);
  }
}

if (isEmpty(bank.flowerChars)) fail('飞花令字库为空');
const poemLines = seedPoems.flatMap((poem) => poem.lines);
for (const char of bank.flowerChars) {
  if ([...char].length !== 1 || !poemLines.some((line) => line.includes(char))) {
    fail(`飞花令字没有可接受诗句：${char}`);
  }
}

const poems = seedPoems;
for (const item of ARENA_MODES) {
  let generated = 0;
  for (let attempt = 0; attempt < 20 && generated === 0; attempt += 1) {
    const question = buildArenaQuestion(item.mode, poems);
    if (!question) continue;
    generated += 1;

    if (question.type === 'choice') {
      if (new Set(question.options).size !== question.options.length) {
        fail(`${item.label}：选项重复`);
      }
      if (!question.answers.every((answer) => question.options.includes(answer))) {
        fail(`${item.label}：正确答案未包含在选项中`);
      }
      if (!isArenaAnswerCorrect(question, question.answers)) {
        fail(`${item.label}：正确答案判定失败`);
      }
    } else if (question.type === 'grid') {
      if (question.tokens.length !== 9) fail('九宫格必须恰好有 9 个字块');
      if (question.targetLength !== [...question.answer].length) fail('九宫格目标长度与答案不一致');
      if ([...question.answer].some((char) => !question.tokens.some((token) => token.char === char))) {
        fail('九宫格缺少目标诗句的字');
      }
      if (!isArenaAnswerCorrect(question, question.answer)) fail('九宫格正确答案判定失败');
    } else if (!question.acceptedLines.some((line) => line.includes(question.character))) {
      fail(`飞花令缺少包含「${question.character}」的参考句`);
    }
  }
  if (generated === 0) fail(`${item.label}：无法生成题目`);
}

if (errors.length > 0) {
  console.error('训练场校验失败：');
  errors.forEach((error) => console.error(`  - ${error}`));
  process.exit(1);
}

console.log(`训练场校验通过：${ARENA_MODES.length} 类题型，${bank.poetTitles.length} 条称号、${bank.poetGroups.length} 组诗人组合、${bank.poemFacts.length} 条诗名首句、${bank.poemEyes.length} 条诗眼、${bank.flowerChars.length} 个飞花令字。`);
