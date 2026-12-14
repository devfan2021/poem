import Papa from 'papaparse';
import type { Level, Poem, PoemSource } from '../data/types';
import { db } from '../db/db';
import { addDaysStr } from './date';
import { slugId } from './pinyin';

const ALIASES: Record<string, string[]> = {
  id: ['id', '编号', '序号'],
  title: ['title', '标题', '题目', '诗名'],
  author: ['author', '作者'],
  dynasty: ['dynasty', '朝代'],
  level: ['level', '级别', '难度'],
  source: ['source', '来源'],
  grade: ['grade', '年级', '册次'],
  themes: ['themes', '主题', '标签'],
  lines: ['lines', '正文', '诗句', '内容'],
  translation: ['translation', '译文', '白话'],
  hint: ['hint', '提示', '画面'],
};

const LEVEL_MAP: Record<string, Level> = {
  '1': 1,
  l1: 1,
  一: 1,
  '2': 2,
  l2: 2,
  二: 2,
  '3': 3,
  l3: 3,
  三: 3,
  '4': 4,
  l4: 4,
  四: 4,
  '5': 5,
  l5: 5,
  五: 5,
};

function normalizeKey(key: string): string {
  return key.replace(/^\uFEFF/, '').trim().toLowerCase();
}

function getField(row: Record<string, string>, field: string): string {
  const aliases = ALIASES[field] ?? [field];
  for (const alias of aliases) {
    const key = Object.keys(row).find((k) => normalizeKey(k) === normalizeKey(alias));
    if (key && row[key] != null) return String(row[key]).trim();
  }
  return '';
}

function splitList(value: string): string[] {
  return value
    .split(/[|｜、，,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function splitLines(value: string): string[] {
  const byBar = value
    .split(/[|｜]/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (byBar.length > 1) return byBar;
  return value
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function inferLevel(lines: string[]): Level {
  const longest = Math.max(...lines.map((l) => l.replace(/[^\u4e00-\u9fa5]/g, '').length), 0);
  if (longest <= 6) return 1;
  if (longest <= 8) return 2;
  return 3;
}

export interface ParseResult {
  poems: Poem[];
  errors: string[];
}

export function parsePoemCsv(text: string): ParseResult {
  const parsed = Papa.parse<Record<string, string>>(text.replace(/^\uFEFF/, '').trim(), {
    header: true,
    skipEmptyLines: true,
  });

  const errors: string[] = [];
  if (parsed.errors.length > 0) {
    errors.push(`CSV 格式提示：${parsed.errors[0].message}`);
  }

  const map = new Map<string, Poem>();

  parsed.data.forEach((row, index) => {
    const title = getField(row, 'title');
    const lines = splitLines(getField(row, 'lines'));
    if (!title) {
      errors.push(`第 ${index + 2} 行：缺少标题`);
      return;
    }
    if (lines.length === 0) {
      errors.push(`第 ${index + 2} 行《${title}》：缺少正文`);
      return;
    }

    const author = getField(row, 'author') || '佚名';
    const levelRaw = getField(row, 'level').toLowerCase();
    const level = LEVEL_MAP[levelRaw] ?? inferLevel(lines);
    const sourceRaw = getField(row, 'source');
    const source: PoemSource = sourceRaw.includes('拓展') ? '拓展' : '课内';
    const id = getField(row, 'id') || slugId(title, author) || `poem-${index + 1}`;

    map.set(id, {
      id,
      title,
      author,
      dynasty: getField(row, 'dynasty') || '',
      level,
      source,
      grade: getField(row, 'grade'),
      themes: splitList(getField(row, 'themes')),
      lines,
      translation: getField(row, 'translation'),
      hint: getField(row, 'hint'),
    });
  });

  return { poems: [...map.values()], errors };
}

export interface ImportOptions {
  markMastered: boolean;
  spreadDays: number;
}

export interface ImportResult {
  added: number;
  updated: number;
  mastered: number;
}

export async function importPoems(poems: Poem[], options: ImportOptions): Promise<ImportResult> {
  let added = 0;
  let updated = 0;
  let mastered = 0;

  await db.transaction('rw', db.poems, db.reviews, async () => {
    for (let i = 0; i < poems.length; i++) {
      const poem = poems[i];
      const exists = await db.poems.get(poem.id);
      await db.poems.put(poem);
      if (exists) updated += 1;
      else added += 1;

      if (options.markMastered && !(await db.reviews.get(poem.id))) {
        const offset = Math.floor((i * options.spreadDays) / Math.max(poems.length, 1));
        await db.reviews.put({
          poemId: poem.id,
          stage: 4,
          dueDate: addDaysStr(offset),
          learnedAt: Date.now(),
          lapses: 0,
        });
        mastered += 1;
      }
    }
  });

  return { added, updated, mastered };
}
