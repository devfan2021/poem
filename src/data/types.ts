export type Level = 1 | 2 | 3 | 4 | 5;

export type PoemSource = '课内' | '拓展';

/** 季节维度：诗中描绘的季节，无明确季节为 null */
export type Season = '春' | '夏' | '秋' | '冬';

/** 题材维度：按内容主旨划分（参考高考语文古诗题材八分法，结合小学实际调整为 8 类） */
export type Genre =
  | '山水田园'
  | '边塞征战'
  | '咏物言志'
  | '羁旅思乡'
  | '赠友送别'
  | '节日民俗'
  | '童趣生活'
  | '哲理励志';

/** 学校年级（1–6），依据《古诗文书》目录归类；不在该书目录里的拓展诗为 null */
export type SchoolGrade = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * 理解难度：针对小学低年级孩子的理解力打标（与 level「体裁/长度」是两个独立维度）。
 *   easy 易 —— 画面直给 / 童趣 / 写景，译文一看就懂
 *   mid  中 —— 有明确情感或浅哲理，大意能懂，需稍讲解
 *   hard 难 —— 哲理抽象 / 用典多 / 家国情怀深 / 需历史背景
 */
export type Comprehension = 'easy' | 'mid' | 'hard';

/** 原始种子诗的字面量类型：season/genre/schoolGrade/comprehension 由 poemMeta/bookGrade/comprehension 在合并时注入 */
export type PoemSeed = Omit<Poem, 'season' | 'genre' | 'schoolGrade' | 'comprehension'>;

export interface Poem {
  id: string;
  title: string;
  author: string;
  dynasty: string;
  /** 1 五绝 / 2 七绝 / 3 律诗词 / 4 长篇节选 / 5 整篇长诗 */
  level: Level;
  source: PoemSource;
  /** 部编版册次，如「二上」；拓展诗可留空 */
  grade: string;
  /** 学校年级（1–6），按《古诗文书》目录归类；不在该书目录的拓展诗为 null */
  schoolGrade: SchoolGrade | null;
  themes: string[];
  /** 季节维度，无明确季节为 null */
  season: Season | null;
  /** 题材维度 */
  genre: Genre;
  /** 理解难度（易/中/难），与 level 体裁长度相互独立 */
  comprehension: Comprehension;
  /** 逐句原文，含标点 */
  lines: string[];
  /** 一句白话 */
  translation: string;
  /** 一句画面提示，帮助记忆 */
  hint: string;
}

export type Rating = 'easy' | 'ok' | 'hard';

/** 一次背诵抽查的结果：答对题数 / 总题数 / 题型（对应 quiz.ts 的 QuizKind） */
export interface VerificationRecord {
  total: number;
  correct: number;
  kinds: string[];
}

export interface ReviewState {
  poemId: string;
  /** 0..6，对应 1/3/7/15/30/60/120 天 */
  stage: number;
  /** YYYY-MM-DD，本地日期 */
  dueDate: string;
  learnedAt: number;
  lastReviewedAt?: number;
  lapses: number;
  lastRating?: Rating;
}

export interface SessionLog {
  id?: number;
  poemId: string;
  mode: 'learn' | 'review';
  rating: Rating;
  /** YYYY-MM-DD */
  date: string;
  createdAt: number;
  /** 自评前的背诵抽查结果；跳过抽查或关闭抽查的复习没有这项 */
  verification?: VerificationRecord;
}

/** 宠物打卡记录：一天一条，当天完成今日计划即为打卡成功 */
export interface PetDay {
  /** YYYY-MM-DD */
  date: string;
  completed: boolean;
  /** auto 正常打卡；repaired 由补签卡补上 */
  source: 'auto' | 'repaired';
}

export interface Recording {
  id?: number;
  poemId: string;
  blob: Blob;
  mime: string;
  createdAt: number;
}

export interface Settings {
  key: string;
  newPerDay: number;
  reviewPerDay: number;
  showPinyin: boolean;
  pinHash?: string;
  /** 内置诗库版本，用于增量补充新诗 */
  seedVersion?: number;
  /** 练习音效，默认开 */
  soundOn?: boolean;
  /** 已庆祝过的最高里程碑（已掌握首数），避免重复弹窗 */
  lastMilestone?: number;
  /** 朗读音色（SpeechSynthesisVoice.name），为空时自动选第一个中文语音 */
  ttsVoice?: string;
  /** 宠物名字，默认「小诗鹅」 */
  petName?: string;
  /** 领养的时间戳，未领养时为空 */
  petAdoptedAt?: number;
  /** 上次已经庆祝过的等级，避免重复弹升级卡 */
  lastSeenLevel?: number;
  /** 剩余补签卡数量 */
  repairCards?: number;
  /** 复习前是否出现背诵抽查，默认开 */
  quizOn?: boolean;
  /** 每日小游戏最近一次玩的日期（YYYY-MM-DD） */
  quizDate?: string;
  /** 对应 quizDate 的当日最好成绩 */
  quizBest?: number;
}
