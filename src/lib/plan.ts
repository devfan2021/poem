import type { Poem, ReviewState, Settings } from '../data/types';
import { todayStr } from './date';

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
}

export function buildTodayPlan(poems: Poem[], reviews: ReviewState[], settings: Settings): TodayPlan {
  const map = new Map(reviews.map((r) => [r.poemId, r]));
  const today = todayStr();

  const allDue = poems
    .filter((p) => {
      const state = map.get(p.id);
      return !!state && state.dueDate <= today;
    })
    .sort((a, b) => (map.get(a.id)?.dueDate ?? '').localeCompare(map.get(b.id)?.dueDate ?? ''));

  const allFresh = poems
    .filter((p) => !map.has(p.id))
    .sort(
      (a, b) =>
        a.level - b.level ||
        gradeRank(a.grade) - gradeRank(b.grade) ||
        a.title.localeCompare(b.title, 'zh'),
    );

  return {
    due: allDue.slice(0, settings.reviewPerDay),
    fresh: allFresh.slice(0, settings.newPerDay),
    dueTotal: allDue.length,
    freshTotal: allFresh.length,
  };
}
