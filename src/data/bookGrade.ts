import type { SchoolGrade } from './types';

/**
 * 每首诗的「学校年级」标签，按《古诗文书》目录归类，按 id 索引。
 * 由 seedPoems 合并时注入到每首诗上；未列出的 id（即不在该书目录里的拓展诗）为 null。
 *
 * 书目录年级分界：
 *   一年级 1–13 ｜ 二年级 14–27 ｜ 三年级 28–47
 *   四年级 48–71 ｜ 五年级 72–99 ｜ 六年级 100–108
 *
 * 注意：书的编排 ≠ 部编版册次。例如「回乡偶书」册次是二上，但在这本书里排在六年级（107）。
 * 有书目录映射时优先使用；其余明确标出一上至九下的诗词，由合并流程按册次补充。
 */
export const bookGrade: Record<string, SchoolGrade> = {
  // 一年级 1–13
  yonge: 1,
  jiangnan: 1,
  'hua-wangwei': 1,
  'minnong-qi2': 1,
  gulangyuexing: 1,
  'feng-liqiao': 1,
  chunxiao: 1,
  zengwanglun: 1,
  jingyesi: 1,
  xunyinzhe: 1,
  chishang: 1,
  xiaochi: 1,
  huaji: 1,
  // 二年级 14–27
  meihua: 2,
  xiaoerchuidiao: 2,
  dengguanquelou: 2,
  wanglushanpubu: 2,
  jiangxue: 2,
  yesushansi: 2,
  chilege: 2,
  cunju: 2,
  yongliu: 2,
  'cao-baijuyi': 2,
  xiaochujingcisi: 2,
  'jueju-huangli': 2,
  'minnong-qi1': 2,
  zhouyeshusuojian: 2,
  // 三年级 28–47
  suojian: 3,
  shanxing: 3,
  zengliujingwen: 3,
  yeshujian: 3,
  wangtianmenshan: 3,
  'yinhu-shang': 3,
  wangdongting: 3,
  zaifabaidicheng: 3,
  cailianqu: 3,
  'jueju-chiri': 3,
  huichong: 3,
  sanqudaozhong: 3,
  yijiangnan: 3,
  'yijiangnan-2': 3,
  yuanri: 3,
  qingming: 3,
  jiuyuejiuri: 3,
  chuzhouxijian: 3,
  dalinsitaohua: 3,
  // 四年级 48–71
  'langtaosha-7': 4,
  luzhai: 4,
  mujiangyin: 4,
  tixilinbi: 4,
  xuemei: 4,
  change: 4,
  chusai: 4,
  'liangzhouci-wanghan': 4,
  xiarijueju: 4,
  biedongda: 4,
  'sishitianyuan-25': 4,
  suxinshixugongdian: 4,
  'qingpingle-cunju': 4,
  'busuanzi-yongmei': 4,
  'jiangpan-dubuxunhua': 4,
  'feng-luoyin': 4,
  duzuojingtingshan: 4,
  furonglou: 4,
  saixiaqu: 4,
  momei: 4,
  // 五年级 72–99
  'chan-yushinan': 5,
  qiqiao: 5,
  shier: 5,
  tilinandi: 5,
  jihaizashi: 5,
  shanjuqiuming: 5,
  fengqiaoyebo: 5,
  changxiangsi: 5,
  yugezi: 5,
  guanshuyougan: 5,
  'guanshuyougan-2': 5,
  'sishitianyuan-31': 5,
  zhizinongbing: 5,
  cunwan: 5,
  youziyin: 5,
  niaomingjian: 5,
  congjunxing: 5,
  'qiuye-jiangxiao': 5,
  wenguanjun: 5,
  'liangzhouci-wangzhihuan': 5,
  huanghelou: 5,
  xiangcunsiyue: 5,
  // 六年级 100–108
  sujiandejiang: 6,
  wanghulou: 6,
  xijiangyue: 6,
  guogurenzhuang: 6,
  'qilv-changzheng': 6,
  'pusa-man-dabodi': 6,
  chunri: 6,
  'huixiang-oushu': 6,
  langtaosha: 6,
};

const BOOK_GRADE_BY_NUMERAL: Record<string, SchoolGrade> = {
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};

/** 从明确的一上至九下册次提取年级；「课外」、空值和建议年级不参与推导。 */
export function schoolGradeFromBook(book: string): SchoolGrade | null {
  const match = /^([一二三四五六七八九])[上下]$/.exec(book);
  return match ? BOOK_GRADE_BY_NUMERAL[match[1]] ?? null : null;
}

/**
 * book 为「课外」或空白的拓展诗，按篇幅、理解难度与常见学习阶段补充建议适读年级。
 * 仅用于年级筛选，不表示对应年级教材收录；grade 和 source 仍保留原目录口径。
 */
export const recommendedSchoolGrade: Record<string, SchoolGrade> = {
  // 小学拓展
  xianjuchuxia: 3,
  'qiuxi-dumu': 5,
  zhouguoanren: 5,
  'competition-p0244': 5, // 送春
  'competition-p0246': 5, // 秋夜寄邱二十二员外
  'competition-p0245': 6, // 清平乐·六盘山

  // 七年级拓展
  'competition-p0247': 7, // 长安遇冯著
  'competition-p0248': 7, // 寄全椒山中道士

  // 八年级拓展
  'competition-p0237': 8, // 相见欢
  'competition-p0249': 8, // 长安春望
  'competition-p0250': 8, // 晚次鄂州
  'competition-p0253': 8, // 渡百里湖

  // 九年级拓展：长词、长篇叙事或需要较深背景
  'competition-p0238': 9, // 虞美人
  'competition-p0239': 9, // 雨霖铃
  'competition-p0240': 9, // 念奴娇·赤壁怀古
  'competition-p0241': 9, // 青玉案·元夕
  'competition-p0242': 9, // 春江花月夜（节选）
  'competition-p0251': 9, // 苏幕遮·怀旧
  'competition-p0252': 9, // 琵琶行（节选）
  'competition-p0254': 9, // 孔雀东南飞（节选）
};
