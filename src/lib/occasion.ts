import type { Poem, Season } from '../data/types';
import { poemOccasions } from '../data/poemOccasions';
import { SEASON_ICON } from './tags';

/**
 * 应景计划：按当前节气、节日与季节给「新诗」加权。
 *
 * 设计原则：
 * - 不改 Poem 结构、不写用户数据，所有关联都是静态标签（src/data/poemOccasions.ts），
 *   因此不需要升级 IndexedDB / 备份格式。
 * - 只调整「新诗」的推荐顺序，不动到期复习队列，也不改变每日额度。
 * - 没有网络依赖：节气用太阳视黄经近似计算（北京时间），农历/传统节日用
 *   Intl 的中国农历历法；浏览器不支持时自动退化为只按节气与季节加权，不会报错。
 */

export const SOLAR_TERMS = [
  '小寒',
  '大寒',
  '立春',
  '雨水',
  '惊蛰',
  '春分',
  '清明',
  '谷雨',
  '立夏',
  '小满',
  '芒种',
  '夏至',
  '小暑',
  '大暑',
  '立秋',
  '处暑',
  '白露',
  '秋分',
  '寒露',
  '霜降',
  '立冬',
  '小雪',
  '大雪',
  '冬至',
] as const;

export type SolarTerm = (typeof SOLAR_TERMS)[number];

export const FESTIVALS = [
  '春节',
  '除夕',
  '元宵',
  '清明',
  '寒食',
  '端午',
  '七夕',
  '中秋',
  '重阳',
  '腊八',
  '冬至',
] as const;

export type Festival = (typeof FESTIVALS)[number];

/** 节日窗口：节前 3 天到节后 3 天都能「应景」；当天权重最高 */
export const FESTIVAL_WINDOW_DAYS = 3;

const FESTIVAL_ICON: Record<Festival, string> = {
  春节: '🧨',
  除夕: '🧧',
  元宵: '🏮',
  清明: '🌧️',
  寒食: '🌿',
  端午: '🐲',
  七夕: '✨',
  中秋: '🌕',
  重阳: '🍁',
  腊八: '🥣',
  冬至: '🥟',
};

const TERM_SEASON: Record<SolarTerm, Season> = {
  立春: '春',
  雨水: '春',
  惊蛰: '春',
  春分: '春',
  清明: '春',
  谷雨: '春',
  立夏: '夏',
  小满: '夏',
  芒种: '夏',
  夏至: '夏',
  小暑: '夏',
  大暑: '夏',
  立秋: '秋',
  处暑: '秋',
  白露: '秋',
  秋分: '秋',
  寒露: '秋',
  霜降: '秋',
  立冬: '冬',
  小雪: '冬',
  大雪: '冬',
  冬至: '冬',
  小寒: '冬',
  大寒: '冬',
};

/** 各节气对应的太阳视黄经（度） */
const TERM_LONGITUDE: Record<SolarTerm, number> = {
  小寒: 285,
  大寒: 300,
  立春: 315,
  雨水: 330,
  惊蛰: 345,
  春分: 0,
  清明: 15,
  谷雨: 30,
  立夏: 45,
  小满: 60,
  芒种: 75,
  夏至: 90,
  小暑: 105,
  大暑: 120,
  立秋: 135,
  处暑: 150,
  白露: 165,
  秋分: 180,
  寒露: 195,
  霜降: 210,
  立冬: 225,
  小雪: 240,
  大雪: 255,
  冬至: 270,
};

export function seasonOfTerm(term: SolarTerm): Season {
  return TERM_SEASON[term];
}

interface Ymd {
  y: number;
  m: number;
  d: number;
}

interface SolarTermDay {
  year: number;
  month: number;
  day: number;
  name: SolarTerm;
}

function addDays({ y, m, d }: Ymd, delta: number): Ymd {
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function ymdStr({ y, m, d }: Ymd): string {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

/* ---------------- 节气计算（太阳视黄经近似） ---------------- */

const RAD = Math.PI / 180;

function solarLongitude(jd: number): number {
  const T = (jd - 2451545.0) / 36525;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * RAD;
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
    0.000289 * Math.sin(3 * M);
  const trueLon = L0 + C;
  const omega = (125.04 - 1934.136 * T) * RAD;
  const apparent = trueLon - 0.00569 - 0.00478 * Math.sin(omega);
  return ((apparent % 360) + 360) % 360;
}

function wrapDeg(delta: number): number {
  return ((((delta + 180) % 360) + 360) % 360) - 180;
}

/** 某年第 index 个节气（0=小寒 … 23=冬至）交节时刻的 UTC 毫秒 */
function solarTermInstantUtc(year: number, index: number): number {
  const target = TERM_LONGITUDE[SOLAR_TERMS[index]];
  const approx = Date.UTC(year, 0, 5) + index * 15.22 * 86400000;
  let lo = (approx - 6 * 86400000) / 86400000 + 2440587.5;
  let hi = (approx + 6 * 86400000) / 86400000 + 2440587.5;
  for (let i = 0; i < 52; i += 1) {
    const mid = (lo + hi) / 2;
    const delta = wrapDeg(solarLongitude(mid) - target);
    if (delta < 0) lo = mid;
    else hi = mid;
  }
  return (lo - 2440587.5) * 86400000;
}

const termYearCache = new Map<number, SolarTermDay[]>();

function termsOfYear(year: number): SolarTermDay[] {
  const cached = termYearCache.get(year);
  if (cached) return cached;
  const list: SolarTermDay[] = SOLAR_TERMS.map((name, index) => {
    // 节气日期按北京时间（UTC+8）落日
    const cst = new Date(solarTermInstantUtc(year, index) + 8 * 3600 * 1000);
    return {
      year,
      month: cst.getUTCMonth() + 1,
      day: cst.getUTCDate(),
      name,
    };
  });
  termYearCache.set(year, list);
  return list;
}

function solarTermOnYmd({ y, m, d }: Ymd): SolarTerm | null {
  const hit = termsOfYear(y).find((item) => item.month === m && item.day === d);
  return hit?.name ?? null;
}

/** 某一天的节气（若当天恰好交节），否则 null */
export function getSolarTermOn(date: Date = new Date()): SolarTerm | null {
  return solarTermOnYmd(localYmd(date));
}

/** 某年某个节气的公历日期（北京时间） */
export function getSolarTermDate(
  year: number,
  term: SolarTerm,
): { year: number; month: number; day: number } | null {
  const hit = termsOfYear(year).find((item) => item.name === term);
  return hit ? { year: hit.year, month: hit.month, day: hit.day } : null;
}

function activeTermFor(day: Ymd): SolarTerm {
  const todayMs = Date.UTC(day.y, day.m - 1, day.d);
  let active: { name: SolarTerm; ms: number } | null = null;
  for (const year of [day.y - 1, day.y]) {
    for (const item of termsOfYear(year)) {
      const ms = Date.UTC(item.year, item.month - 1, item.day);
      if (ms <= todayMs && (!active || ms > active.ms)) {
        active = { name: item.name, ms };
      }
    }
  }
  // 冬至之后、次年小寒之前都属于冬至；理论上一定有值
  return active?.name ?? '冬至';
}

/* ---------------- 农历与传统节日（Intl 中国历法） ---------------- */

interface LunarDate {
  month: number;
  day: number;
  isLeap: boolean;
}

let lunarFormatter: Intl.DateTimeFormat | null | undefined;

function getLunarFormatter(): Intl.DateTimeFormat | null {
  if (lunarFormatter !== undefined) return lunarFormatter;
  try {
    const formatter = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      timeZone: 'Asia/Shanghai',
      month: 'numeric',
      day: 'numeric',
    });
    lunarFormatter = formatter.resolvedOptions().calendar === 'chinese' ? formatter : null;
  } catch {
    lunarFormatter = null;
  }
  return lunarFormatter;
}

const lunarCache = new Map<string, LunarDate | null>();

function lunarOn({ y, m, d }: Ymd): LunarDate | null {
  const key = ymdStr({ y, m, d });
  if (lunarCache.has(key)) return lunarCache.get(key) ?? null;
  const formatter = getLunarFormatter();
  if (!formatter) {
    lunarCache.set(key, null);
    return null;
  }
  try {
    // 用北京时间正午，避免设备时区影响农历日期
    const date = new Date(Date.UTC(y, m - 1, d, 4));
    let monthText = '';
    let dayText = '';
    for (const part of formatter.formatToParts(date)) {
      if (part.type === 'month') monthText = part.value;
      else if (part.type === 'day') dayText = part.value;
    }
    const month = Number(monthText.replace(/\D/g, ''));
    const day = Number(dayText.replace(/\D/g, ''));
    if (!month || !day) {
      lunarCache.set(key, null);
      return null;
    }
    const result: LunarDate = { month, day, isLeap: monthText.includes('闰') };
    lunarCache.set(key, result);
    return result;
  } catch {
    lunarCache.set(key, null);
    return null;
  }
}

const LUNAR_FESTIVALS: Array<{ month: number; day: number; name: Festival }> = [
  { month: 1, day: 1, name: '春节' },
  { month: 1, day: 15, name: '元宵' },
  { month: 5, day: 5, name: '端午' },
  { month: 7, day: 7, name: '七夕' },
  { month: 8, day: 15, name: '中秋' },
  { month: 9, day: 9, name: '重阳' },
  { month: 12, day: 8, name: '腊八' },
];

function festivalsOnDay(day: Ymd): Festival[] {
  const result: Festival[] = [];
  const term = solarTermOnYmd(day);
  if (term === '清明') result.push('清明');
  if (term === '冬至') result.push('冬至');

  // 寒食 = 清明前一日
  const next = addDays(day, 1);
  if (solarTermOnYmd(next) === '清明') result.push('寒食');

  const lunar = lunarOn(day);
  if (lunar && !lunar.isLeap) {
    const hit = LUNAR_FESTIVALS.find((item) => item.month === lunar.month && item.day === lunar.day);
    if (hit) result.push(hit.name);
    // 除夕 = 腊月最后一天（次日为正月初一）
    if (lunar.month === 12) {
      const nextLunar = lunarOn(next);
      if (nextLunar && !nextLunar.isLeap && nextLunar.month === 1 && nextLunar.day === 1) {
        result.push('除夕');
      }
    }
  }
  return result;
}

/* ---------------- 当日应景信息 ---------------- */

export interface FestivalHit {
  name: Festival;
  /** 该节日的公历日期 YYYY-MM-DD */
  date: string;
  /** 相对今天的天数：负=已过，0=今天，正=还有几天 */
  offsetDays: number;
}

export interface Occasion {
  /** YYYY-MM-DD（设备本地日期） */
  date: string;
  season: Season;
  /** 当前所处节气（最近一个已交节气） */
  term: SolarTerm;
  /** 今天恰好交节时非空 */
  termToday: SolarTerm | null;
  /** 前后 FESTIVAL_WINDOW_DAYS 天内命中的节日 */
  festivals: FestivalHit[];
  /** 简短标签：如「清明」「临近春节」「大雪」「冬天」 */
  label: string;
  /** 辅助说明：如「春天 · 今日清明」「还有 2 天 · 春天」「大雪时节」 */
  subtitle: string;
  icon: string;
}

function localYmd(date: Date): Ymd {
  return { y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() };
}

const occasionCache = new Map<string, Occasion>();

export function getOccasion(date: Date = new Date()): Occasion {
  const today = localYmd(date);
  const cacheKey = ymdStr(today);
  const cached = occasionCache.get(cacheKey);
  if (cached) return cached;

  const term = activeTermFor(today);
  const season = seasonOfTerm(term);
  const termToday = solarTermOnYmd(today);

  const hits = new Map<Festival, FestivalHit>();
  for (let offset = -FESTIVAL_WINDOW_DAYS; offset <= FESTIVAL_WINDOW_DAYS; offset += 1) {
    const day = addDays(today, offset);
    for (const name of festivalsOnDay(day)) {
      const prev = hits.get(name);
      if (!prev || Math.abs(offset) < Math.abs(prev.offsetDays)) {
        hits.set(name, { name, date: ymdStr(day), offsetDays: offset });
      }
    }
  }
  const festivals = [...hits.values()].sort(
    (a, b) =>
      Math.abs(a.offsetDays) - Math.abs(b.offsetDays) ||
      b.offsetDays - a.offsetDays ||
      a.name.localeCompare(b.name, 'zh'),
  );

  const exact = festivals.filter((hit) => hit.offsetDays === 0);
  const upcoming = festivals
    .filter((hit) => hit.offsetDays > 0)
    .sort((a, b) => a.offsetDays - b.offsetDays);

  let label: string;
  let subtitle: string;
  let icon: string;
  if (exact.length > 0) {
    label = exact.map((hit) => hit.name).join(' · ');
    subtitle = termToday ? `${season}天 · 今日${termToday}` : `${season}天 · ${term}时节`;
    icon = FESTIVAL_ICON[exact[0].name];
  } else if (upcoming.length > 0) {
    const nextHit = upcoming[0];
    label = `临近${nextHit.name}`;
    subtitle = `还有 ${nextHit.offsetDays} 天 · ${season}天`;
    icon = FESTIVAL_ICON[nextHit.name];
  } else if (termToday) {
    label = termToday;
    subtitle = `${season}天 · 今日节气`;
    icon = SEASON_ICON[season];
  } else {
    label = `${season}天`;
    subtitle = `${term}时节`;
    icon = SEASON_ICON[season];
  }

  const occasion: Occasion = {
    date: cacheKey,
    season,
    term,
    termToday,
    festivals,
    label,
    subtitle,
    icon,
  };
  occasionCache.set(cacheKey, occasion);
  return occasion;
}

/* ---------------- 新诗加权 ---------------- */

export const OCCASION_WEIGHTS = {
  /** 节日当天 */
  festivalDay: 100,
  /** 节日窗口内每远一天递减（±3 天仍为 55） */
  festivalPerDay: 15,
  /** 显式标注的节气 == 当前节气 */
  termActive: 50,
  /** 诗中季节 == 当前季节 */
  seasonMatch: 20,
  /** 童趣生活题材（低龄友好） */
  childlike: 5,
} as const;

/** 级别小幅偏置：同等应景程度下仍然短诗/低级别优先，但节日/节气诗可以跨级插队 */
export const LEVEL_BIAS: Record<number, number> = { 1: 40, 2: 25, 3: 10, 4: 0, 5: 0 };

export interface OccasionScore {
  /** 纯应景分（不含级别偏置） */
  score: number;
  /** 展示给用户的应景原因，如 ['清明', '春天'] */
  reasons: string[];
}

export function scorePoemForOccasion(
  poem: Pick<Poem, 'id' | 'season' | 'genre'>,
  occasion: Occasion,
): OccasionScore {
  let score = 0;
  const reasons: string[] = [];
  const tags = poemOccasions[poem.id];

  // 1) 节日：显式标注的节日命中窗口，当天 100 分，每远一天 -15
  if (tags?.festivals?.length && occasion.festivals.length > 0) {
    let best: { hit: FestivalHit; points: number } | null = null;
    for (const hit of occasion.festivals) {
      if (!tags.festivals.includes(hit.name)) continue;
      const points = Math.max(
        0,
        OCCASION_WEIGHTS.festivalDay - OCCASION_WEIGHTS.festivalPerDay * Math.abs(hit.offsetDays),
      );
      if (points > 0 && (!best || points > best.points)) best = { hit, points };
    }
    if (best) {
      score += best.points;
      reasons.push(best.hit.name);
    }
  }

  // 2) 节气：显式标注的节气 == 当前节气
  if (tags?.terms?.includes(occasion.term)) {
    score += OCCASION_WEIGHTS.termActive;
    if (!reasons.includes(occasion.term)) reasons.push(occasion.term);
  }

  // 3) 季节：诗的季节 == 当前季节
  if (poem.season && poem.season === occasion.season) {
    score += OCCASION_WEIGHTS.seasonMatch;
    reasons.push(`${poem.season}天`);
  }

  // 4) 童趣生活：低龄孩子更容易坚持
  if (poem.genre === '童趣生活') {
    score += OCCASION_WEIGHTS.childlike;
  }

  return { score, reasons };
}

/** 新诗排序优先级：应景分 + 级别偏置（仅供 buildTodayPlan 排序使用） */
export function freshPriority(poem: Pick<Poem, 'id' | 'season' | 'genre' | 'level'>, occasion: Occasion): number {
  return scorePoemForOccasion(poem, occasion).score + (LEVEL_BIAS[poem.level] ?? 0);
}
