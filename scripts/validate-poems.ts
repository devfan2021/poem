import { seedPoems } from '../src/data/seedPoems';
import { COMPREHENSION } from '../src/data/comprehension';
import type { Comprehension, Genre, Poem, SchoolGrade, Season } from '../src/data/types';
import { toPinyinChars } from '../src/lib/pinyin';

const errors: string[] = [];
const warnings: string[] = [];
const ids = new Set<string>();

const REQUIRED: Array<keyof Poem> = ['id', 'title', 'author', 'dynasty', 'level', 'source', 'lines', 'translation', 'hint'];
const VALID_SEASONS: Season[] = ['春', '夏', '秋', '冬'];
const VALID_GRADES: SchoolGrade[] = [1, 2, 3, 4, 5, 6];
const VALID_GENRES: Genre[] = ['山水田园', '边塞征战', '咏物言志', '羁旅思乡', '赠友送别', '节日民俗', '童趣生活', '哲理励志'];
const VALID_COMPREHENSIONS: Comprehension[] = ['easy', 'mid', 'hard'];
const COMPREHENSION_LABEL: Record<Comprehension, string> = { easy: '易', mid: '中', hard: '难' };

for (const poem of seedPoems) {
  const label = `《${poem.title || '未命名'}》`;

  if (ids.has(poem.id)) errors.push(`${label}：id 重复（${poem.id}）`);
  ids.add(poem.id);

  for (const field of REQUIRED) {
    const value = poem[field];
    const empty = Array.isArray(value) ? value.length === 0 : value === '' || value == null;
    if (empty) errors.push(`${label}：缺少 ${field}`);
  }

  if (poem.level < 1 || poem.level > 5) errors.push(`${label}：level 必须在 1-5 之间`);

  if (poem.season != null && !VALID_SEASONS.includes(poem.season)) errors.push(`${label}：season 非法（${poem.season}）`);
  if (poem.schoolGrade != null && !VALID_GRADES.includes(poem.schoolGrade)) errors.push(`${label}：schoolGrade 非法（${poem.schoolGrade}）`);
  if (!poem.genre || !VALID_GENRES.includes(poem.genre)) errors.push(`${label}：genre 缺失或非法（${poem.genre}）`);
  if (!poem.comprehension || !VALID_COMPREHENSIONS.includes(poem.comprehension)) errors.push(`${label}：comprehension 缺失或非法（${poem.comprehension}）`);
  if (!(poem.id in COMPREHENSION)) errors.push(`${label}：comprehension.ts 缺少该 id 的映射（${poem.id}），不能依赖兜底默认值`);

  poem.lines.forEach((line, index) => {
    if (line.trim().length === 0) errors.push(`${label}：第 ${index + 1} 句为空`);
    const pinyin = toPinyinChars(line);
    const missing = pinyin.filter((item) => item.isZh && !item.py);
    if (missing.length > 0) {
      warnings.push(`${label}：第 ${index + 1} 句有 ${missing.length} 个字没有拼音`);
    }
  });

  if (!poem.translation) warnings.push(`${label}：没有译文`);
  if (!poem.hint) warnings.push(`${label}：没有记忆提示`);
}

console.log(`诗库共 ${seedPoems.length} 首`);
console.log(`级别分布：${[1, 2, 3, 4, 5].map((lv) => `L${lv} ${seedPoems.filter((p) => p.level === lv).length}`).join(' · ')}`);
console.log(
  `季节分布：${VALID_SEASONS.map((s) => `${s} ${seedPoems.filter((p) => p.season === s).length}`).join(' · ')} · 不限 ${seedPoems.filter((p) => !p.season).length}`,
);
console.log(`题材分布：${VALID_GENRES.map((g) => `${g} ${seedPoems.filter((p) => p.genre === g).length}`).join(' · ')}`);
console.log(
  `年级分布：${VALID_GRADES.map((g) => `${g}年级 ${seedPoems.filter((p) => p.schoolGrade === g).length}`).join(' · ')} · 拓展(未标) ${seedPoems.filter((p) => p.schoolGrade == null).length}`,
);
console.log(
  `理解难度分布：${VALID_COMPREHENSIONS.map((c) => `${COMPREHENSION_LABEL[c]} ${seedPoems.filter((p) => p.comprehension === c).length}`).join(' · ')}`,
);

// 反向校验：comprehension.ts 里不应该有诗库中不存在的 id（防止拼写错误/残留）
for (const key of Object.keys(COMPREHENSION)) {
  if (!ids.has(key)) warnings.push(`comprehension.ts 有多余映射：${key}（诗库中无此诗）`);
}

if (warnings.length > 0) {
  console.log('\n提醒：');
  warnings.forEach((w) => console.log(`  - ${w}`));
}

if (errors.length > 0) {
  console.error('\n校验失败：');
  errors.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}

console.log('\n校验通过。');
