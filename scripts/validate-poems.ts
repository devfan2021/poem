import { seedPoems } from '../src/data/seedPoems';
import type { Poem } from '../src/data/types';
import { toPinyinChars } from '../src/lib/pinyin';

const errors: string[] = [];
const warnings: string[] = [];
const ids = new Set<string>();

const REQUIRED: Array<keyof Poem> = ['id', 'title', 'author', 'dynasty', 'level', 'source', 'lines', 'translation', 'hint'];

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
