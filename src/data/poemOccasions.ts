import type { Festival, SolarTerm } from '../lib/occasion';

export interface PoemOccasionTag {
  /** 与这首诗直接相关的传统节日（只在节前 3 天到节后 3 天加权） */
  festivals?: Festival[];
  /** 与这首诗直接相关的节气（只在当前节气正是它时加权） */
  terms?: SolarTerm[];
}

/**
 * 「应景计划」的静态映射：不改 Poem 结构、不进用户数据/备份。
 * 季节加权直接读取 poem.season，这里只补节日与节气的精确关联。
 * 新增或调整应景诗只改本文件；npm run validate 会校验 id、节日/节气名称是否合法。
 */
export const poemOccasions: Record<string, PoemOccasionTag> = {
  // 春节 · 正月初一
  yuanri: { festivals: ['春节'] },
  // 清明（既是节日也是节气）
  qingming: { festivals: ['清明'], terms: ['清明'] },
  // 寒食 = 清明前一日
  hanshi: { festivals: ['寒食'] },
  // 七夕 · 七月初七
  qiqiao: { festivals: ['七夕'] },
  tiaotiaoqianniuxing: { festivals: ['七夕'] },
  'qiuxi-dumu': { festivals: ['七夕'] },
  // 中秋 · 八月十五（望月诗一起应景，低年级也有得选）
  shiwuyewangyue: { festivals: ['中秋'] },
  jingyesi: { festivals: ['中秋'] },
  gulangyuexing: { festivals: ['中秋'] },
  // 重阳 · 九月初九
  jiuyuejiuri: { festivals: ['重阳'] },
  // 冬季雪/梅诗：小雪到大寒这些节气里优先
  jiangxue: { terms: ['小雪', '大雪', '冬至', '小寒', '大寒'] },
  meihua: { terms: ['小雪', '大雪', '冬至', '小寒', '大寒'] },
  xuemei: { terms: ['小雪', '大雪', '冬至', '小寒', '大寒'] },
  biedongda: { terms: ['小雪', '大雪', '冬至', '小寒', '大寒'] },
  saixiaqu: { terms: ['小雪', '大雪', '冬至', '小寒', '大寒'] },
  // 咏梅词：小寒、大寒、立春时节应景
  'busuanzi-yongmei': { terms: ['小寒', '大寒', '立春'] },
};
