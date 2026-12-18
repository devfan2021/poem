import type { Poem, ReviewState, Settings } from '../data/types';
import { todayStr } from './date';
import { freshPriority, getOccasion, scorePoemForOccasion, type Occasion } from './occasion';

const GRADE_ORDER = ['一上', '一下', '二上', '二下', '三上', '三下', '四上', '四下', '五上', '五下', '六上', '六下'];

function gradeRank(grade: string): number {
  const i = GRADE_ORDER.indexOf(grade);
  return i === -1 ? 99 : i;
}

export interface TodayPlan {
  due: Poem[];
  fresh: Poem[];
  dueTotal: number;
  freshTotal: number;
  /** 当日应景信息（节气/节日/季节），用于今日页展示 */
  occasion: Occasion;
  /** 今日新诗的应景理由（poemId -> 如 ['清明', '春天']），只含当天入选的新诗 */
  freshReasons: Record<string, string[]>;
}

/**
 * 今日计划：
 * - 到期复习只按到期日排序，不受应景影响；
 * - 新诗按「应景分 + 级别小幅偏置」排序：节日 > 节气 > 季节 > 童趣生活，
 *   同等应景程度下低级别/低年级优先，最后按标题稳定排序；
 * - 仍然只取 newPerDay 首，不改变每日新诗额度。
 */
export function buildTodayPlan(
  poems: Poem[],
  reviews: ReviewState[],
  settings: Settings,
  now: Date = new Date(),
): TodayPlan {
  const map = new Map(reviews.map((r) => [r.poemId, r]));
  const today = todayStr(now);
  const occasion = getOccasion(now);

  const allDue = poems
    .filter((p) => {
      const state = map.get(p.id);
      return !!state && state.dueDate <= today;
    })
    .sort((a, b) => (map.get(a.id)?.dueDate ?? '').localeCompare(map.get(b.id)?.dueDate ?? ''));

  const rankedFresh = poems
    .filter((p) => !map.has(p.id))
    .map((poem) => ({
      poem,
      priority: freshPriority(poem, occasion),
    }))
    .sort(
      (a, b) =>
        b.priority - a.priority ||
        a.poem.level - b.poem.level ||
        gradeRank(a.poem.grade) - gradeRank(b.poem.grade) ||
        a.poem.title.localeCompare(b.poem.title, 'zh'),
    );

  const fresh = rankedFresh.slice(0, settings.newPerDay).map((item) => item.poem);
  const freshReasons: Record<string, string[]> = {};
  for (const poem of fresh) {
    freshReasons[poem.id] = scorePoemForOccasion(poem, occasion).reasons;
  }

  return {
    due: allDue.slice(0, settings.reviewPerDay),
    fresh,
    dueTotal: allDue.length,
    freshTotal: rankedFresh.length,
    occasion,
    freshReasons,
  };
}
