import type { Rating, VerificationRecord } from '../data/types';

/** 抽查是否全对 */
export function isVerificationPassed(record: VerificationRecord | null | undefined): boolean {
  return !!record && record.total > 0 && record.correct === record.total;
}

/**
 * 根据抽查结果给出推荐档位：
 * - 全对：脱口而出
 * - 全错（2 题及以上）：卡住了
 * - 其余：想了一下
 */
export function recommendRating(record: VerificationRecord | null | undefined): Rating | undefined {
  if (!record || record.total <= 0) return undefined;
  if (record.correct === record.total) return 'easy';
  if (record.correct === 0 && record.total >= 2) return 'hard';
  return 'ok';
}

/** 抽查没全对时不允许选「脱口而出」，避免自评跟验证结果脱节 */
export function canChooseEasy(record: VerificationRecord | null | undefined): boolean {
  return isVerificationPassed(record);
}

export function verificationText(record: VerificationRecord): string {
  return `抽查 ${record.correct}/${record.total}`;
}
