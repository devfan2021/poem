export type Level = 1 | 2 | 3 | 4 | 5;

export type PoemSource = '课内' | '拓展';

/** 季节维度：诗中描绘的季节，无明确季节为 null */
export type Season = '春' | '夏' | '秋' | '冬';

/** 题材维度：按内容主旨划分，避免把爱情、咏史、忧民等作品强塞进写景或边塞 */
export type Genre =
  | '山水田园'
  | '边塞征战'
  | '咏物言志'
  | '羁旅思乡'
  | '赠友送别'
  | '节日民俗'
  | '童趣生活'
  | '哲理励志'
  | '咏史怀古'
  | '爱情相思'
  | '忧民讽喻'
  | '隐逸闲适'
  | '咏怀抒情'
  | '亲情家庭';

/** 学校年级（1–9），按教材册次或拓展诗建议适读年级归类；未标时为 null */
export type SchoolGrade = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/**
 * 理解难度：针对小学低年级孩子的理解力打标（与 level「体裁/长度」是两个独立维度）。
 *   easy 易 —— 画面直给 / 童趣 / 写景，译文一看就懂
 *   mid  中 —— 有明确情感或浅哲理，大意能懂，需稍讲解
 *   hard 难 —— 哲理抽象 / 用典多 / 家国情怀深 / 需历史背景
 */
export type Comprehension = 'easy' | 'mid' | 'hard';

/** 原始种子诗的字面量类型：season/genre/schoolGrade/comprehension 由诗库元数据在合并时注入 */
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
  /** 学校年级（1–9），教材诗按册次，课外拓展诗按建议适读年级；未标时为 null */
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
  /** 宠物名字，默认「小诗鹅」（旧版字段；petDataVersion=2 重置后仍保留该名字） */
  petName?: string;
  /** 领养的时间戳，未领养时为空（旧版字段；重置时重置为新版领养时间） */
  petAdoptedAt?: number;
  /** 上次已经庆祝过的等级，避免重复弹升级卡（旧版 30 级字段；重置时删除，新版用 petLastSeenBondLevel） */
  lastSeenLevel?: number;
  /** 剩余补签卡数量（旧版字段；重置时删除，新版无补签玩法） */
  repairCards?: number;
  /** 复习前是否出现背诵抽查，默认开 */
  quizOn?: boolean;
  /** 每日小游戏最近一次玩的日期（YYYY-MM-DD） */
  quizDate?: string;
  /** 对应 quizDate 的当日最好成绩 */
  quizBest?: number;

  /* ===== 新版宠物（petDataVersion = 2） ===== */
  /**
   * 宠物数据大版本。缺失 = 1（旧版）；启动时不等于 2 则触发一次性重置。
   * 升级路径禁止删库，只清 petDays 表与旧宠物设置字段。
   */
  petDataVersion?: number;
  /** 新版宠物性格：好奇派 / 沉静派 / 活泼派 */
  petTemperament?: PetTemperament;
  /** 新版宠物强调色：朱砂 / 青玉 / 黛蓝，对应 CSS 变量组 */
  petAccessoryColor?: PetAccessoryColor;
  /** 新版宠物配饰纹样 id（随等级解锁；空串 = 默认素色） */
  petAccessoryPattern?: string;
  /** 小院场景预设 id（随等级解锁；空串 = 默认场景） */
  petDecorPreset?: string;
  /** 宠物默认动画开关，默认开；关 = 最小动画（静态呈现） */
  petMotionEnabled?: boolean;
  /** 在小院停留满 N 分钟后的家长轻提醒；0 = 关闭 */
  petSessionReminderMinutes?: PetSessionReminderMinutes;
  /** 已庆祝过的默契等级，避免同等级重复弹升级卡 */
  petLastSeenBondLevel?: number;
  /** 首页当日开心反馈实际展示过的日期（YYYY-MM-DD），防刷新重复庆祝 */
  petLastCelebratedDate?: string;
  /** Dock「认识一下」浮层已跳过（true 后点击 Dock 直接进小院） */
  petIntroDismissed?: boolean;
}

/** 新版宠物性格（三套独立轮廓与动作，不是换色） */
export type PetTemperament = 'curious' | 'calm' | 'lively';

/** 新版宠物强调色（三套 CSS 变量组） */
export type PetAccessoryColor = 'cinnabar' | 'jade' | 'indigo';

/** 小院时长提醒档位（分钟），0 表示关闭 */
export type PetSessionReminderMinutes = 0 | 3 | 5 | 10;

/* ===== 诗词素养（诗词小课堂） ===== */

/** 知识卡类别：字词 / 画面意象 / 诗人 / 情境 / 表达方式 / 关联文化 */
export type KnowledgeCategory = 'word' | 'image' | 'poet' | 'context' | 'craft' | 'connection';

/** 知识陈述类型：可核查的事实 / 一种合理解读（不是唯一标准答案） */
export type KnowledgeStatementKind = 'fact' | 'interpretation';

/** 知识卡资料来源，用于编辑核验；儿童页面默认折叠 */
export interface KnowledgeSource {
  id: string;
  /** 资料名称，如《全唐诗》或教材 */
  title: string;
  /** 出处 / 版本 / 篇目等可核查位置 */
  locator: string;
  /** 可选在线链接，仅供家长核验，不强制联网访问 */
  url?: string;
}

export interface KnowledgeCard {
  id: string;
  category: KnowledgeCategory;
  kind: KnowledgeStatementKind;
  title: string;
  /** 儿童可读的短正文，建议 30–80 个汉字 */
  body: string;
  /** 可选的小问题，与 answer 成对出现 */
  question?: string;
  answer?: string;
  /** 引用本首 knowledge.sources 的 id，至少一条 */
  sourceIds: string[];
}

/** 合上答案后的一道轻量回想题（先口头回答，再看参考答案） */
export interface KnowledgeRecall {
  prompt: string;
  answer: string;
  sourceIds: string[];
}

export interface KnowledgeReviewStatus {
  status: 'reviewed' | 'draft';
  /** 审核人 / 编辑整理者 */
  reviewer: string;
  /** YYYY-MM-DD */
  reviewedAt: string;
}

/** 单首诗的小课堂内容：随应用静态发布，不写回诗库对象 */
export interface PoemKnowledge {
  poemId: string;
  cards: KnowledgeCard[];
  recall: KnowledgeRecall;
  sources: KnowledgeSource[];
  reviewStatus: KnowledgeReviewStatus;
}

/** 回想自评结果：我想起来了 / 再看一次（仅自我反馈，不是客观成绩） */
export type KnowledgeRecallResult = 'remembered' | 'revisit';

/**
 * 诗词素养独立进度（Dexie knowledgeProgress 表）：
 * 与背诵 SRS（reviews / sessions）完全分离，读写这里不会改动背诵状态。
 */
/** 花园陈设固定槽位（T08：不可拖拽，仅固定位置 + 自由组合） */
export type PetDecorSlot = 'left' | 'right' | 'back' | 'head' | 'bottom';

/** 花园陈设放置记录（§10.2 decoration 数据层；最多 8 件） */
export interface Decoration {
  /** 自增主键（'++id'） */
  id?: number;
  slot: PetDecorSlot;
  /** petVisuals PET_DECOR 中的资产 id（如 decor-fan） */
  item: string;
}

export interface KnowledgeProgress {
  poemId: string;
  /** 首次探索时间戳 */
  firstExploredAt: number;
  /** 最近一次打开阅读的时间戳 */
  lastExploredAt: number;
  /** 最近一次回想时间戳；还没做过回想为空 */
  lastRecalledAt?: number;
  /** 下次可回想的本地日期 YYYY-MM-DD */
  nextRecallDate: string;
  /** 最近一次回想自评结果 */
  lastRecallResult?: KnowledgeRecallResult;
  /** 完成回想的次数 */
  recallCount: number;
}
