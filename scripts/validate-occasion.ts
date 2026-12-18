// 校验「应景计划」：节气日期、农历节日、应景加权与今日计划排序。
// 运行：npx tsx scripts/validate-occasion.ts

import { seedPoems } from '../src/data/seedPoems';
import { poemOccasions } from '../src/data/poemOccasions';
import { DEFAULT_SETTINGS } from '../src/db/db';
import type { Poem, ReviewState, Settings } from '../src/data/types';
import {
  FESTIVALS,
  FESTIVAL_WINDOW_DAYS,
  SOLAR_TERMS,
  freshPriority,
  getOccasion,
  getSolarTermDate,
  getSolarTermOn,
  scorePoemForOccasion,
  seasonOfTerm,
  type SolarTerm,
} from '../src/lib/occasion';
import { buildTodayPlan } from '../src/lib/plan';

const errors: string[] = [];
const warnings: string[] = [];

function fail(message: string) {
  errors.push(message);
}

function localNoon(y: number, m: number, d: number): Date {
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

function fmtDate(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/* 1) 节气：已知年份锚点 + 全年 24 节气顺序/间隔 */

const TERM_FIXTURES: Array<{ year: number; term: SolarTerm; month: number; day: number }> = [
  { year: 2024, term: '立春', month: 2, day: 4 },
  { year: 2024, term: '清明', month: 4, day: 4 },
  { year: 2024, term: '夏至', month: 6, day: 21 },
  { year: 2024, term: '秋分', month: 9, day: 22 },
  { year: 2024, term: '冬至', month: 12, day: 21 },
  { year: 2025, term: '立春', month: 2, day: 3 },
  { year: 2025, term: '清明', month: 4, day: 4 },
  { year: 2025, term: '夏至', month: 6, day: 21 },
  { year: 2025, term: '秋分', month: 9, day: 23 },
  { year: 2025, term: '冬至', month: 12, day: 21 },
  { year: 2026, term: '立春', month: 2, day: 4 },
  { year: 2026, term: '清明', month: 4, day: 5 },
  { year: 2026, term: '夏至', month: 6, day: 21 },
  { year: 2026, term: '秋分', month: 9, day: 23 },
  { year: 2026, term: '冬至', month: 12, day: 22 },
];

for (const item of TERM_FIXTURES) {
  const got = getSolarTermDate(item.year, item.term);
  if (!got) {
    fail(`${item.year} 年 ${item.term} 节气算不出来`);
    continue;
  }
  if (got.month !== item.month || got.day !== item.day) {
    fail(
      `${item.year} 年 ${item.term} 应为 ${item.month}/${item.day}，实际 ${got.month}/${got.day}`,
    );
  }
}

let termYearChecks = 0;
for (const year of [2024, 2025, 2026, 2027, 2030]) {
  const days: number[] = [];
  SOLAR_TERMS.forEach((term, index) => {
    const got = getSolarTermDate(year, term);
    if (!got) {
      fail(`${year} 年 ${term} 缺失`);
      return;
    }
    const expectedMonth = Math.floor(index / 2) + 1;
    if (got.month !== expectedMonth) {
      fail(`${year} 年 ${term} 应在 ${expectedMonth} 月，实际 ${got.month} 月`);
    }
    if (got.day < 1 || got.day > 31) fail(`${year} 年 ${term} 日期非法：${got.day}`);
    days.push(Date.UTC(got.year, got.month - 1, got.day));
    // 节气当天必须能被 getSolarTermOn 命中（北京时间正午的 Date，按本地日期取年月日）
    const onDay = getSolarTermOn(localNoon(got.year, got.month, got.day));
    if (onDay !== term) {
      fail(`${year}-${fmtDate(got.year, got.month, got.day)} 应识别为 ${term}，实际 ${onDay}`);
    }
  });
  for (let i = 1; i < days.length; i += 1) {
    const gap = (days[i] - days[i - 1]) / 86400000;
    if (gap < 13 || gap > 17) {
      fail(`${year} 年 ${SOLAR_TERMS[i - 1]} → ${SOLAR_TERMS[i]} 间隔异常：${gap} 天`);
    }
  }
  if (days.length === 24) termYearChecks += 1;
}

// 每个节气的季节归属：春/夏/秋/冬连续成段
const SEASON_FIXTURES: Array<[SolarTerm, string]> = [
  ['立春', '春'],
  ['谷雨', '春'],
  ['立夏', '夏'],
  ['大暑', '夏'],
  ['立秋', '秋'],
  ['霜降', '秋'],
  ['立冬', '冬'],
  ['大寒', '冬'],
];
for (const [term, season] of SEASON_FIXTURES) {
  if (seasonOfTerm(term) !== season) fail(`${term} 应属${season}，实际 ${seasonOfTerm(term)}`);
}

/* 2) 农历与传统节日锚点 */

const FESTIVAL_FIXTURES: Array<{
  y: number;
  m: number;
  d: number;
  festival: string;
  note: string;
}> = [
  { y: 2025, m: 1, d: 7, festival: '腊八', note: '甲辰年腊月初八' },
  { y: 2025, m: 1, d: 28, festival: '除夕', note: '甲辰年除夕' },
  { y: 2025, m: 1, d: 29, festival: '春节', note: '乙巳年正月初一' },
  { y: 2026, m: 2, d: 16, festival: '除夕', note: '乙巳年除夕' },
  { y: 2026, m: 2, d: 17, festival: '春节', note: '丙午年正月初一' },
  { y: 2026, m: 3, d: 3, festival: '元宵', note: '丙午年正月十五' },
  { y: 2026, m: 4, d: 4, festival: '寒食', note: '清明前一日' },
  { y: 2026, m: 4, d: 5, festival: '清明', note: '清明节气' },
  { y: 2026, m: 6, d: 19, festival: '端午', note: '丙午年五月初五' },
  { y: 2026, m: 8, d: 19, festival: '七夕', note: '丙午年七月初七' },
  { y: 2026, m: 9, d: 25, festival: '中秋', note: '丙午年八月十五' },
  { y: 2026, m: 10, d: 18, festival: '重阳', note: '丙午年九月初九' },
  { y: 2026, m: 12, d: 22, festival: '冬至', note: '冬至节气' },
];

for (const item of FESTIVAL_FIXTURES) {
  const occasion = getOccasion(localNoon(item.y, item.m, item.d));
  const hit = occasion.festivals.find((f) => f.name === item.festival && f.offsetDays === 0);
  if (!hit) {
    fail(
      `${fmtDate(item.y, item.m, item.d)}（${item.note}）应命中节日 ${item.festival}，实际：${occasion.festivals
        .map((f) => `${f.name}${f.offsetDays}`)
        .join(',') || '无'}`,
    );
  }
}

// 节日窗口：清明前后 3 天内有效，第 4 天不再命中
const beforeWindow = getOccasion(localNoon(2026, 3, 31)); // 寒食 4/4 差 4 天，清明 4/5 差 5 天
if (beforeWindow.festivals.some((f) => f.name === '清明' || f.name === '寒食')) {
  fail(`2026-03-31 距寒食 4 天，不应命中清明/寒食窗口（窗口 ±${FESTIVAL_WINDOW_DAYS} 天）`);
}
const oneBeforeWindow = getOccasion(localNoon(2026, 4, 1)); // 寒食前 3 天，清明前 4 天
if (
  oneBeforeWindow.festivals.some((f) => f.name === '清明') ||
  !oneBeforeWindow.festivals.some((f) => f.name === '寒食' && f.offsetDays === 3)
) {
  fail('2026-04-01 应命中寒食（还有 3 天），但不应命中清明（还有 4 天）');
}
const inWindow = getOccasion(localNoon(2026, 4, 2)); // 清明前 3 天
if (!inWindow.festivals.some((f) => f.name === '清明' && f.offsetDays === 3)) {
  fail('2026-04-02 应命中清明（还有 3 天）');
}
const afterMidAutumn = getOccasion(localNoon(2026, 9, 22)); // 中秋 9/25，前 3 天
if (!afterMidAutumn.festivals.some((f) => f.name === '中秋' && f.offsetDays === 3)) {
  fail('2026-09-22 应命中中秋（还有 3 天）');
}

// 闰月不能误当传统节日：2025-07-31 是闰六月初七，不是七月初七
const leapMonth = getOccasion(localNoon(2025, 7, 31));
if (leapMonth.festivals.some((f) => f.name === '七夕')) {
  fail('2025-07-31 是闰六月，不应命中七夕');
}

// 交界日期：2026-01-03 仍处于上一年冬至后，季节应为冬
const newYear = getOccasion(localNoon(2026, 1, 3));
if (newYear.season !== '冬' || newYear.term !== '冬至') {
  fail(`2026-01-03 应为冬至/冬，实际 ${newYear.term}/${newYear.season}`);
}

/* 3) 应景标签合法性 */

const poemIds = new Set(seedPoems.map((p) => p.id));
const validFestivals = new Set<string>(FESTIVALS);
const validTerms = new Set<string>(SOLAR_TERMS);
const taggedFestivals = new Set<string>();
for (const [poemId, tag] of Object.entries(poemOccasions)) {
  if (!poemIds.has(poemId)) fail(`poemOccasions 有多余 id：${poemId}`);
  for (const name of tag.festivals ?? []) {
    if (!validFestivals.has(name)) fail(`${poemId}：未知节日 ${name}`);
    taggedFestivals.add(name);
  }
  for (const name of tag.terms ?? []) {
    if (!validTerms.has(name)) fail(`${poemId}：未知节气 ${name}`);
  }
}
const noPoemFestivals = FESTIVALS.filter((f) => !taggedFestivals.has(f));
if (noPoemFestivals.length > 0) {
  warnings.push(`这些节日暂无专属应景诗（仍会按季节加权）：${noPoemFestivals.join('、')}`);
}
// 每个季节至少要有一首诗，才能保证 24 节气都能通过季节加权兑现
for (const season of ['春', '夏', '秋', '冬'] as const) {
  const count = seedPoems.filter((p) => p.season === season).length;
  if (count === 0) fail(`诗库中没有任何「${season}」季诗，节气季节加权会失效`);
}

/* 4) 应景计划：特定日期的推荐与排序 */

const baseSettings: Settings = { ...DEFAULT_SETTINGS, newPerDay: 3, reviewPerDay: 30 };

function planOn(y: number, m: number, d: number, newPerDay = 3, reviews: ReviewState[] = []) {
  return buildTodayPlan(
    seedPoems,
    reviews,
    { ...baseSettings, newPerDay },
    localNoon(y, m, d),
  );
}

function expectFirst(
  y: number,
  m: number,
  d: number,
  expectedId: string,
  expectedReasons: string[],
  label: string,
) {
  const plan = planOn(y, m, d);
  if (plan.fresh[0]?.id !== expectedId) {
    fail(`${fmtDate(y, m, d)} 应优先推 ${expectedId}，实际 ${plan.fresh[0]?.id ?? '无'}`);
  }
  const reasons = plan.freshReasons[expectedId] ?? [];
  for (const reason of expectedReasons) {
    if (!reasons.includes(reason)) {
      fail(`${fmtDate(y, m, d)} ${expectedId} 缺少应景标签「${reason}」，实际 [${reasons.join(',')}]`);
    }
  }
  if (plan.occasion.label !== label) {
    fail(`${fmtDate(y, m, d)} 应景标签应为「${label}」，实际「${plan.occasion.label}」`);
  }
}

expectFirst(2026, 4, 5, 'qingming', ['清明', '春天'], '清明');
expectFirst(2026, 4, 4, 'hanshi', ['寒食', '春天'], '寒食');
expectFirst(2026, 2, 17, 'yuanri', ['春节', '春天'], '春节');
expectFirst(2026, 10, 18, 'jiuyuejiuri', ['重阳', '秋天'], '重阳');
expectFirst(2026, 12, 7, 'jiangxue', ['大雪', '冬天'], '大雪');

// 清明当日：《清明》《寒食》应排最前两位（节日跨级）
const qingmingPlan = planOn(2026, 4, 5);
if (qingmingPlan.fresh[0]?.id !== 'qingming' || qingmingPlan.fresh[1]?.id !== 'hanshi') {
  fail(`清明当日前两首应为 清明、寒食，实际 ${qingmingPlan.fresh.slice(0, 2).map((p) => p.id).join('、')}`);
}

// 春节前 2 天：《元日》仍然应景排前（窗口加权）
const preSpring = planOn(2026, 2, 15);
if (preSpring.fresh[0]?.id !== 'yuanri' || !(preSpring.freshReasons.yuanri ?? []).includes('春节')) {
  fail(`2026-02-15（春节前 2 天）应优先推《元日》，实际 ${preSpring.fresh[0]?.id}`);
}
if (preSpring.occasion.festivals.find((f) => f.name === '春节')?.offsetDays !== 2) {
  fail('2026-02-15 春节 offsetDays 应为 2');
}

// 七夕：三首牵牛织女/乞巧诗应该占据前三位
const qixiPlan = planOn(2026, 8, 19, 5);
const qixiTop3 = new Set(qixiPlan.fresh.slice(0, 3).map((p) => p.id));
for (const id of ['qiqiao', 'tiaotiaoqianniuxing', 'qiuxi-dumu']) {
  if (!qixiTop3.has(id)) fail(`七夕前三位应包含 ${id}，实际 ${[...qixiTop3].join('、')}`);
  if (!(qixiPlan.freshReasons[id] ?? []).includes('七夕')) fail(`${id} 缺少「七夕」应景标签`);
}

// 中秋：三首望月/中秋诗占据前三位，其中低年级静夜思、古朗月行排前
const midAutumn = planOn(2026, 9, 25, 5);
const midAutumnTop3 = new Set(midAutumn.fresh.slice(0, 3).map((p) => p.id));
for (const id of ['shiwuyewangyue', 'jingyesi', 'gulangyuexing']) {
  if (!midAutumnTop3.has(id)) fail(`中秋前三位应包含 ${id}，实际 ${[...midAutumnTop3].join('、')}`);
  if (!(midAutumn.freshReasons[id] ?? []).includes('中秋')) fail(`${id} 缺少「中秋」应景标签`);
}
if (midAutumn.fresh[0]?.id !== 'jingyesi') {
  fail(`中秋应优先推低年级《静夜思》，实际 ${midAutumn.fresh[0]?.id}`);
}

// 普通春日：应优先春天诗，且不低于任何非春诗
const springDay = planOn(2026, 3, 15, 5);
if (!springDay.fresh.every((p) => p.season === '春')) {
  fail(`2026-03-15 前 5 首应全是春天诗，实际 ${springDay.fresh.map((p) => `${p.id}:${p.season}`).join('、')}`);
}
if (!springDay.fresh.every((p) => (springDay.freshReasons[p.id] ?? []).includes('春天'))) {
  fail('2026-03-15 前 5 首新诗都应带「春天」应景标签');
}

// 普通冬日（大雪节气内）：雪/梅诗优先
const winterDay = planOn(2026, 12, 18, 3);
if (winterDay.occasion.label !== '冬天' || winterDay.occasion.term !== '大雪') {
  fail(`2026-12-18 应为 冬天/大雪，实际 ${winterDay.occasion.label}/${winterDay.occasion.term}`);
}
if (!winterDay.fresh.every((p) => (winterDay.freshReasons[p.id] ?? []).includes('大雪'))) {
  fail(`2026-12-18 前三首应带「大雪」标签：${winterDay.fresh.map((p) => p.id).join('、')}`);
}

// 所有抽样日期：排序优先级必须单调不增；新诗数量不超过额度；理由只给入选新诗
const SAMPLE_DATES: Array<[number, number, number]> = [
  [2025, 1, 28],
  [2025, 7, 31],
  [2026, 1, 3],
  [2026, 2, 15],
  [2026, 2, 17],
  [2026, 3, 3],
  [2026, 4, 4],
  [2026, 4, 5],
  [2026, 6, 19],
  [2026, 8, 19],
  [2026, 9, 22],
  [2026, 9, 25],
  [2026, 10, 18],
  [2026, 11, 22],
  [2026, 12, 7],
  [2026, 12, 18],
  [2026, 12, 22],
];
let dateChecks = 0;
for (const [y, m, d] of SAMPLE_DATES) {
  const now = localNoon(y, m, d);
  const occasion = getOccasion(now);
  const full = buildTodayPlan(seedPoems, [], { ...baseSettings, newPerDay: 999 }, now);
  if (full.fresh.length !== seedPoems.length) {
    fail(`${fmtDate(y, m, d)} 全量新诗数量应为 ${seedPoems.length}，实际 ${full.fresh.length}`);
  }
  let prev = Infinity;
  for (const poem of full.fresh) {
    const priority = freshPriority(poem, occasion);
    if (priority > prev) {
      fail(`${fmtDate(y, m, d)} 新诗排序没有按应景优先级：${poem.id}(${priority}) 排在 ${prev} 之后`);
      break;
    }
    prev = priority;
  }
  const limited = buildTodayPlan(seedPoems, [], { ...baseSettings, newPerDay: 2 }, now);
  if (limited.fresh.length !== 2) fail(`${fmtDate(y, m, d)} 新诗额度 2 应返回 2 首`);
  const reasonKeys = Object.keys(limited.freshReasons);
  if (reasonKeys.length !== limited.fresh.length) {
    fail(`${fmtDate(y, m, d)} freshReasons 数量应与入选新诗一致`);
  }
  for (const poem of limited.fresh) {
    const reasons = limited.freshReasons[poem.id] ?? [];
    if (new Set(reasons).size !== reasons.length) fail(`${fmtDate(y, m, d)} ${poem.id} 应景标签重复`);
    for (const reason of reasons) {
      if (!validFestivals.has(reason) && !validTerms.has(reason) && !/^[春夏秋冬]天$/.test(reason)) {
        fail(`${fmtDate(y, m, d)} ${poem.id} 出现未知应景标签：${reason}`);
      }
    }
    const scored = scorePoemForOccasion(poem, occasion);
    if (freshPriority(poem, occasion) !== scored.score + ({ 1: 40, 2: 25, 3: 10, 4: 0, 5: 0 }[poem.level] ?? 0)) {
      fail(`${fmtDate(y, m, d)} ${poem.id} 优先级计算不一致`);
    }
  }
  dateChecks += 1;
}

// 额度为 0 不出新诗
const zeroQuota = planOn(2026, 4, 5, 0);
if (zeroQuota.fresh.length !== 0 || Object.keys(zeroQuota.freshReasons).length !== 0) {
  fail('newPerDay=0 时不应返回新诗或应景标签');
}

// 到期复习不受应景影响：仍按到期日升序、排除已学诗
const duePoems: Poem[] = seedPoems.slice(0, 4);
const dueReviews: ReviewState[] = [
  { poemId: duePoems[3].id, stage: 1, dueDate: '2026-12-18', learnedAt: 1, lapses: 0 },
  { poemId: duePoems[1].id, stage: 1, dueDate: '2026-12-17', learnedAt: 1, lapses: 0 },
  { poemId: duePoems[2].id, stage: 1, dueDate: '2026-12-17', learnedAt: 1, lapses: 0 },
  { poemId: duePoems[0].id, stage: 1, dueDate: '2026-12-19', learnedAt: 1, lapses: 0 },
];
const reviewPlan = buildTodayPlan(
  seedPoems,
  dueReviews,
  { ...baseSettings, newPerDay: 2, reviewPerDay: 30 },
  localNoon(2026, 12, 18),
);
const dueIds = reviewPlan.due.map((p) => p.id);
const expectedDue = [duePoems[1].id, duePoems[2].id, duePoems[3].id];
if (reviewPlan.dueTotal !== 3 || JSON.stringify(dueIds) !== JSON.stringify(expectedDue)) {
  fail(`到期复习应按到期日升序返回 ${expectedDue.join('、')}，实际 ${dueIds.join('、')}`);
}
if (reviewPlan.fresh.some((p) => dueReviews.some((r) => r.poemId === p.id))) {
  fail('已学过的诗不应再出现在新诗推荐里');
}
if (reviewPlan.freshTotal !== seedPoems.length - dueReviews.length) {
  fail(`复习后再算新诗总数应为 ${seedPoems.length - dueReviews.length}，实际 ${reviewPlan.freshTotal}`);
}
for (const p of reviewPlan.fresh) {
  if (!(p.id in reviewPlan.freshReasons)) fail(`新诗 ${p.id} 缺少 freshReasons 记录`);
}

/* 输出 */

if (warnings.length > 0) {
  console.log(`⚠️ 应景提示 ${warnings.length} 条：`);
  warnings.forEach((w) => console.log(`  - ${w}`));
}
if (errors.length > 0) {
  console.error(`❌ 应景校验失败 ${errors.length} 条：`);
  errors.slice(0, 40).forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}

console.log(
  `✅ 应景校验通过：${termYearChecks} 年 × 24 节气、${FESTIVAL_FIXTURES.length} 个节日/节气锚点、${dateChecks} 个抽样日期排序、${Object.keys(poemOccasions).length} 条应景标注`,
);
