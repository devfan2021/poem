import type { SchoolGrade } from './types';

/**
 * 《古诗文书》目录中的文言文/典故故事（共 12 篇）。
 *
 * 现阶段仅记录目录元数据，暂不接入诗库（seedPoems），也不参与筛选/导出。
 * 后续若扩展「文言文朗读/背诵」功能，可在此基础上补 lines/translation/hint
 * 并接入数据库。schoolGrade 已按书目录预先标好。
 *
 * 数据来源：用户提供的《古诗文书》目录照片（1–108 全集）。
 */
export interface ClassicalTextSeed {
  id: string;
  title: string;
  author: string;
  /** 书里的序号 */
  bookIndex: number;
  schoolGrade: SchoolGrade;
  /** 体裁备注，便于后续区分文言文/神话/典故 */
  kind: '文言文' | '神话' | '典故';
  /** 来源典籍 */
  source: string;
}

export const classicalTexts: ClassicalTextSeed[] = [
  { id: 'simaguang', title: '司马光', author: '佚名', bookIndex: 37, schoolGrade: 3, kind: '文言文', source: '《宋史》' },
  { id: 'shouzhudaitu', title: '守株待兔', author: '韩非', bookIndex: 42, schoolGrade: 3, kind: '典故', source: '《韩非子·五蠹》' },
  { id: 'jingweitianhai', title: '精卫填海', author: '佚名', bookIndex: 53, schoolGrade: 4, kind: '神话', source: '《山海经·北山经》' },
  { id: 'wangrong', title: '王戎不取道旁李', author: '刘义庆', bookIndex: 59, schoolGrade: 4, kind: '文言文', source: '《世说新语·雅量》' },
  { id: 'nangyingyedu', title: '囊萤夜读', author: '房玄龄等', bookIndex: 70, schoolGrade: 4, kind: '文言文', source: '《晋书·车胤传》' },
  { id: 'tiechuchengzhen', title: '铁杵成针', author: '祝穆', bookIndex: 71, schoolGrade: 4, kind: '典故', source: '《方舆胜览》' },
  { id: 'shaonianzhongguoshuo', title: '少年中国说（节选）', author: '梁启超', bookIndex: 81, schoolGrade: 5, kind: '文言文', source: '《饮冰室合集》' },
  { id: 'gurenrandushu-1', title: '古人谈读书（一）', author: '《论语》', bookIndex: 82, schoolGrade: 5, kind: '文言文', source: '《论语》' },
  { id: 'gurenrandushu-2', title: '古人谈读书（二）', author: '朱熹', bookIndex: 83, schoolGrade: 5, kind: '文言文', source: '《朱子读书法》' },
  { id: 'gurenrandushu-3', title: '古人谈读书（三）', author: '曾国藩', bookIndex: 84, schoolGrade: 5, kind: '文言文', source: '《曾国藩家书》' },
  { id: 'zixiangmaodun', title: '自相矛盾', author: '韩非', bookIndex: 97, schoolGrade: 5, kind: '典故', source: '《韩非子·难一》' },
  { id: 'yangshizhizi', title: '杨氏之子', author: '刘义庆', bookIndex: 98, schoolGrade: 5, kind: '文言文', source: '《世说新语·言语》' },
];
