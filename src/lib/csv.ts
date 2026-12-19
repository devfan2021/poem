import Papa from 'papaparse';
import type { Comprehension, Genre, Level, Poem, PoemSource, SchoolGrade, Season } from '../data/types';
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
  schoolGrade: ['schoolgrade', 'school_grade', '学校年级'],
  themes: ['themes', '主题', '标签'],
  season: ['season', '季节'],
  genre: ['genre', '题材', '分类'],
  comprehension: ['comprehension', '理解难度', '易中难'],
  lines: ['lines', '正文', '诗句', '内容'],
  translation: ['translation', '译文', '白话'],
  hint: ['hint', '提示', '画面'],
};

function parseSchoolGrade(value: string): SchoolGrade | null {
  const v = value.trim();
  if (!v) return null;
  const n = parseInt(v, 10);
  if (n >= 1 && n <= 9) return n as SchoolGrade;
  const map: Record<string, SchoolGrade> = {
    初一: 7,
    初二: 8,
    初三: 9,
    一: 1,
    二: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
    七: 7,
    八: 8,
    九: 9,
  };
  for (const [k, g] of Object.entries(map)) {
    if (v.includes(k)) return g;
  }
  return null;
}

function parseComprehension(value: string): Comprehension {
  const v = value.trim().toLowerCase();
  if (!v) return 'mid';
  if (v === 'easy' || v.includes('易') || v === '1' || v === 'l1') return 'easy';
  if (v === 'hard' || v.includes('难') || v === '3' || v === 'l3') return 'hard';
  return 'mid';
}

const GENRES: Genre[] = ['山水田园', '边塞征战', '咏物言志', '羁旅思乡', '赠友送别', '节日民俗', '童趣生活', '哲理励志', '咏史怀古', '爱情相思', '忧民讽喻', '隐逸闲适', '咏怀抒情', '亲情家庭'];
const SEASONS: Season[] = ['春', '夏', '秋', '冬'];

function parseSeason(value: string, themes: string[]): Season | null {
  const v = value.trim();
  if (v) {
    const hit = SEASONS.find((s) => v.includes(s));
    if (hit) return hit;
  }
  if (themes.some((t) => t.includes('春') || t.includes('春节'))) return '春';
  if (themes.some((t) => t.includes('夏'))) return '夏';
  if (themes.some((t) => t.includes('秋'))) return '秋';
  if (themes.some((t) => t.includes('冬') || t.includes('雪'))) return '冬';
  return null;
}

function parseGenre(value: string, themes: string[]): Genre {
  const v = value.trim();
  if (v) {
    const hit = GENRES.find((g) => v.includes(g));
    if (hit) return hit;
  }
  if (themes.some((t) => t.includes('边塞') || t.includes('爱国'))) return '边塞征战';
  if (themes.some((t) => t.includes('忧民') || t.includes('讽刺') || t.includes('讽喻') || t.includes('悯农'))) return '忧民讽喻';
  if (themes.some((t) => t.includes('咏史') || t.includes('怀古'))) return '咏史怀古';
  if (themes.some((t) => t.includes('爱情') || t.includes('相思'))) return '爱情相思';
  if (themes.some((t) => t.includes('亲情') || t.includes('母爱') || t.includes('家庭'))) return '亲情家庭';
  if (themes.some((t) => t.includes('咏物'))) return '咏物言志';
  if (themes.some((t) => t.includes('思乡') || t.includes('咏月'))) return '羁旅思乡';
  if (themes.some((t) => t.includes('送别') || t.includes('友情'))) return '赠友送别';
  if (themes.some((t) => t.includes('节日') || t.includes('神话') || t.includes('春节'))) return '节日民俗';
  if (themes.some((t) => t.includes('童趣'))) return '童趣生活';
  if (themes.some((t) => t.includes('隐逸') || t.includes('闲适'))) return '隐逸闲适';
  if (themes.some((t) => t.includes('咏怀') || t.includes('愁思') || t.includes('惜春'))) return '咏怀抒情';
  if (themes.some((t) => t.includes('哲理') || t.includes('励志'))) return '哲理励志';
  return '山水田园';
}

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
    const themes = splitList(getField(row, 'themes'));
    const id = getField(row, 'id') || slugId(title, author) || `poem-${index + 1}`;

    map.set(id, {
      id,
      title,
      author,
      dynasty: getField(row, 'dynasty') || '',
      level,
      source,
      grade: getField(row, 'grade'),
      schoolGrade: parseSchoolGrade(getField(row, 'schoolGrade')),
      themes,
      season: parseSeason(getField(row, 'season'), themes),
      genre: parseGenre(getField(row, 'genre'), themes),
      comprehension: parseComprehension(getField(row, 'comprehension')),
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
