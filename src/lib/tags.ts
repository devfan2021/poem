import type { Genre, Season } from '../data/types';

/** 题材枚举（筛选与展示共用） */
export const GENRES: Genre[] = [
  '山水田园',
  '边塞征战',
  '咏物言志',
  '羁旅思乡',
  '赠友送别',
  '节日民俗',
  '童趣生活',
  '哲理励志',
];

/** 季节枚举 */
export const SEASONS: Season[] = ['春', '夏', '秋', '冬'];

/** 题材图标，让筛选与卡片更直观有趣 */
export const GENRE_ICON: Record<Genre, string> = {
  山水田园: '🏞️',
  边塞征战: '⚔️',
  咏物言志: '🌿',
  羁旅思乡: '🌙',
  赠友送别: '🤝',
  节日民俗: '🎉',
  童趣生活: '🪁',
  哲理励志: '💡',
};

/** 季节图标 */
export const SEASON_ICON: Record<Season, string> = {
  春: '🌸',
  夏: '☀️',
  秋: '🍂',
  冬: '❄️',
};
