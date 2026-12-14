import type { SessionLog } from '../data/types';
import { todayStr } from './date';

/**
 * 连续练习天数：从今天往回数，当天有 ≥1 条 session 就算续上。
 * 今天还没练时从昨天开始数，避免一早 streak 就清零打击积极性。
 */
export function computeStreak(sessions: SessionLog[]): number {
  if (sessions.length === 0) return 0;
  const days = new Set(sessions.map((s) => s.date));
  const cursor = new Date();
  if (!days.has(todayStr(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    if (days.has(todayStr(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}
