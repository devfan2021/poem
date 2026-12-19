import type { Comprehension, Genre, PoemSource, SchoolGrade, Season } from './types';

/**
 * 上传诗库（P0000–P0254）与每日打卡诗库 ID 的完整目录映射。
 * P0006/P0235 是同一首《悯农（其一）》；P0083 含两首《忆江南》，分别映射到两个打卡 ID。
 * 目录只保存来源、册次与标签；正文仍由 seedPoems 中的原 ID 统一提供。
 */
export interface CatalogPoemMeta {
  catalogIds: string[];
  grade: string;
  source: PoemSource;
  schoolGrade?: SchoolGrade;
  themes: string[];
  season?: Season | null;
  genre?: Genre;
  comprehension?: Comprehension;
}

export const catalogPoems: Record<string, CatalogPoemMeta> = {
  jiangnan: { catalogIds: ['P0000'], grade: '一上', source: '课内', schoolGrade: 1, themes: ['乐府诗', '田园农事', '咏夏'] }, // 江南
  'hua-wangwei': { catalogIds: ['P0001'], grade: '一上', source: '课内', schoolGrade: 1, themes: ['五言绝句', '山水风景', '咏物明志'] }, // 画
  gulangyuexing: { catalogIds: ['P0002'], grade: '一上', source: '课内', schoolGrade: 1, themes: ['五言绝句', '咏月', '神话想象'] }, // 古朗月行（节选）
  'feng-liqiao': { catalogIds: ['P0003'], grade: '一上', source: '课内', schoolGrade: 1, themes: ['五言绝句', '咏物明志'] }, // 风
  'competition-p0004': { catalogIds: ['P0004'], grade: '一上', source: '拓展', schoolGrade: 1, themes: ['五言绝句', '亲情家庭'], season: null, genre: '亲情家庭', comprehension: 'mid' }, // 七步诗
  'xiangsi-wangwei': { catalogIds: ['P0005'], grade: '一上', source: '拓展', schoolGrade: 1, themes: ['五言绝句', '爱情相思'] }, // 相思
  'minnong-qi1': { catalogIds: ['P0006', 'P0235'], grade: '一上', source: '课内', schoolGrade: 1, themes: ['五言绝句', '田园农事', '忧民讽刺'] }, // 悯农（其一）
  'competition-p0007': { catalogIds: ['P0007'], grade: '一上', source: '拓展', schoolGrade: 1, themes: ['五言绝句', '山水风景'], season: null, genre: '山水田园', comprehension: 'easy' }, // 九溪十八涧
  'competition-p0008': { catalogIds: ['P0008'], grade: '一上', source: '拓展', schoolGrade: 1, themes: ['五言绝句', '思乡怀人'], season: '春', genre: '羁旅思乡', comprehension: 'mid' }, // 绝句（江碧鸟逾白）
  'competition-p0009': { catalogIds: ['P0009'], grade: '一上', source: '拓展', schoolGrade: 1, themes: ['五言绝句', '咏冬'], season: '冬', genre: '山水田园', comprehension: 'easy' }, // 逢雪宿芙蓉山主人
  'competition-p0010': { catalogIds: ['P0010'], grade: '一上', source: '拓展', schoolGrade: 1, themes: ['七言绝句', '咏秋'], season: '秋', genre: '山水田园', comprehension: 'easy' }, // “一”字诗
  'competition-p0011': { catalogIds: ['P0011'], grade: '一上', source: '拓展', schoolGrade: 1, themes: ['五言绝句', '哲理感悟'], season: null, genre: '咏怀抒情', comprehension: 'mid' }, // 乐游原
  'competition-p0012': { catalogIds: ['P0012'], grade: '一上', source: '拓展', schoolGrade: 1, themes: ['五言绝句', '愁思孤独'], season: null, genre: '咏怀抒情', comprehension: 'mid' }, // 秋浦歌
  changgexing: { catalogIds: ['P0013'], grade: '一上', source: '课内', schoolGrade: 1, themes: ['乐府诗', '读书求学'] }, // 长歌行
  chilege: { catalogIds: ['P0014'], grade: '一上', source: '课内', schoolGrade: 1, themes: ['乐府诗', '边塞征战'] }, // 敕勒歌
  'competition-p0015': { catalogIds: ['P0015'], grade: '一上', source: '拓展', schoolGrade: 1, themes: ['五言绝句', '读书求学'], season: null, genre: '哲理励志', comprehension: 'easy' }, // 惜时
  xunyinzhe: { catalogIds: ['P0016'], grade: '一下', source: '课内', schoolGrade: 1, themes: ['五言绝句', '隐逸闲适'] }, // 寻隐者不遇
  chishang: { catalogIds: ['P0017'], grade: '一下', source: '课内', schoolGrade: 1, themes: ['五言绝句', '咏夏', '儿童童趣'] }, // 池上
  xiaochi: { catalogIds: ['P0018'], grade: '一下', source: '课内', schoolGrade: 1, themes: ['七言绝句', '咏夏'] }, // 小池
  huaji: { catalogIds: ['P0019'], grade: '一下', source: '课内', schoolGrade: 1, themes: ['七言绝句', '山水风景', '咏物明志'] }, // 画鸡
  zengwanglun: { catalogIds: ['P0020'], grade: '一下', source: '课内', schoolGrade: 1, themes: ['七言绝句', '送别友情'] }, // 赠汪伦
  'competition-p0021': { catalogIds: ['P0021'], grade: '一下', source: '拓展', schoolGrade: 1, themes: ['五言绝句', '山水风景'], season: null, genre: '山水田园', comprehension: 'easy' }, // 山雨
  'competition-p0022': { catalogIds: ['P0022'], grade: '一下', source: '拓展', schoolGrade: 1, themes: ['古体诗', '山水风景'], season: null, genre: '山水田园', comprehension: 'easy' }, // 条山苍
  'competition-p0023': { catalogIds: ['P0023'], grade: '一下', source: '拓展', schoolGrade: 1, themes: ['五言绝句', '咏物明志'], season: null, genre: '咏物言志', comprehension: 'easy' }, // 莲石
  'competition-p0024': { catalogIds: ['P0024'], grade: '一下', source: '拓展', schoolGrade: 1, themes: ['七言绝句', '咏秋'], season: '秋', genre: '隐逸闲适', comprehension: 'easy' }, // 题秋江独钓图
  'competition-p0025': { catalogIds: ['P0025'], grade: '一下', source: '拓展', schoolGrade: 1, themes: ['五言绝句', '送别友情'], season: null, genre: '赠友送别', comprehension: 'mid' }, // 山中送别
  'huixiang-oushu': { catalogIds: ['P0026'], grade: '一下', source: '课内', schoolGrade: 1, themes: ['七言绝句', '思乡怀人', '儿童童趣'] }, // 回乡偶书
  'liangzhouci-wangzhihuan': { catalogIds: ['P0027'], grade: '一下', source: '课内', schoolGrade: 1, themes: ['七言绝句', '边塞征战'] }, // 凉州词
  chunyexiyu: { catalogIds: ['P0028'], grade: '一下', source: '课内', schoolGrade: 1, themes: ['五言律诗', '咏春'] }, // 春夜喜雨
  zhouyeshusuojian: { catalogIds: ['P0029'], grade: '一下', source: '课内', schoolGrade: 1, themes: ['五言绝句', '咏夏', '儿童童趣'] }, // 舟夜书所见
  saixiaqu: { catalogIds: ['P0030'], grade: '一下', source: '课内', schoolGrade: 1, themes: ['五言绝句', '边塞征战'] }, // 塞下曲
  'competition-p0031': { catalogIds: ['P0031'], grade: '一下', source: '拓展', schoolGrade: 1, themes: ['五言绝句', '边塞征战'], season: null, genre: '边塞征战', comprehension: 'easy' }, // 塞下曲（其二）
  meihua: { catalogIds: ['P0032'], grade: '二上', source: '课内', schoolGrade: 2, themes: ['五言绝句', '咏物明志', '咏冬'] }, // 梅花
  xiaoerchuidiao: { catalogIds: ['P0033'], grade: '二上', source: '课内', schoolGrade: 2, themes: ['七言绝句', '儿童童趣'] }, // 小儿垂钓
  dengguanquelou: { catalogIds: ['P0034'], grade: '二上', source: '课内', schoolGrade: 2, themes: ['五言绝句', '哲理感悟'] }, // 登鹳雀楼
  wanglushanpubu: { catalogIds: ['P0035'], grade: '二上', source: '课内', schoolGrade: 2, themes: ['七言绝句', '山水风景', '神话想象'] }, // 望庐山瀑布
  jiangxue: { catalogIds: ['P0036'], grade: '二上', source: '课内', schoolGrade: 2, themes: ['五言绝句', '山水风景', '咏冬'] }, // 江雪
  yesushansi: { catalogIds: ['P0037'], grade: '二上', source: '课内', schoolGrade: 2, themes: ['五言绝句', '神话想象'] }, // 夜宿山寺
  fengqiaoyebo: { catalogIds: ['P0038'], grade: '二上', source: '课内', schoolGrade: 2, themes: ['七言绝句', '咏秋', '咏月'] }, // 枫桥夜泊
  wangtianmenshan: { catalogIds: ['P0039'], grade: '二上', source: '课内', schoolGrade: 2, themes: ['七言绝句', '山水风景'] }, // 望天门山
  jiangnanchun: { catalogIds: ['P0040'], grade: '二上', source: '课内', schoolGrade: 2, themes: ['七言绝句', '山水风景', '咏春'] }, // 江南春
  zhuliguan: { catalogIds: ['P0041'], grade: '二上', source: '拓展', schoolGrade: 2, themes: ['五言绝句', '山水风景', '咏物明志', '咏月', '隐逸闲适'] }, // 竹里馆
  'competition-p0042': { catalogIds: ['P0042'], grade: '二上', source: '拓展', schoolGrade: 2, themes: ['五言绝句', '田园农事', '忧民讽刺'], season: null, genre: '忧民讽喻', comprehension: 'mid' }, // 蚕妇
  suojian: { catalogIds: ['P0043'], grade: '二上', source: '课内', schoolGrade: 2, themes: ['五言绝句', '田园农事', '咏夏', '儿童童趣'] }, // 所见
  'competition-p0044': { catalogIds: ['P0044'], grade: '二上', source: '拓展', schoolGrade: 2, themes: ['五言绝句', '山水风景', '田园农事', '儿童童趣'], season: '春', genre: '童趣生活', comprehension: 'easy' }, // 题画
  'competition-p0045': { catalogIds: ['P0045'], grade: '二上', source: '拓展', schoolGrade: 2, themes: ['七言绝句', '咏物明志'], season: '春', genre: '咏物言志', comprehension: 'easy' }, // 舍外早梅
  'competition-p0046': { catalogIds: ['P0046'], grade: '二上', source: '拓展', schoolGrade: 2, themes: ['五言绝句', '咏物明志'], season: '秋', genre: '咏物言志', comprehension: 'easy' }, // 咏兰诗
  wuyixiang: { catalogIds: ['P0047'], grade: '二上', source: '拓展', schoolGrade: 2, themes: ['七言绝句', '咏史怀古'] }, // 乌衣巷
  'competition-p0048': { catalogIds: ['P0048'], grade: '二下', source: '拓展', schoolGrade: 2, themes: ['五言绝句', '咏物明志'], season: null, genre: '咏物言志', comprehension: 'easy' }, // 兰室五咏·其五
  yongliu: { catalogIds: ['P0049'], grade: '二下', source: '课内', schoolGrade: 2, themes: ['七言绝句', '咏物明志', '咏春'] }, // 咏柳
  'competition-p0050': { catalogIds: ['P0050'], grade: '二下', source: '拓展', schoolGrade: 2, themes: ['五言律诗', '送别友情'], season: null, genre: '赠友送别', comprehension: 'mid' }, // 赋得古原草送别
  xiaochujingcisi: { catalogIds: ['P0051'], grade: '二下', source: '课内', schoolGrade: 2, themes: ['七言绝句', '送别友情', '山水风景', '田园农事', '咏夏'] }, // 晓出净慈寺送林子方
  momei: { catalogIds: ['P0052'], grade: '二下', source: '课内', schoolGrade: 2, themes: ['七言绝句', '咏物明志'] }, // 墨梅
  youziyin: { catalogIds: ['P0053'], grade: '二下', source: '课内', schoolGrade: 2, themes: ['五言古诗', '亲情家庭'] }, // 游子吟
  songyuaner: { catalogIds: ['P0054'], grade: '二下', source: '拓展', schoolGrade: 2, themes: ['七言绝句', '送别友情', '隐逸闲适'] }, // 送元二使安西
  wangdongting: { catalogIds: ['P0055'], grade: '二下', source: '课内', schoolGrade: 2, themes: ['七言绝句', '山水风景', '咏秋', '咏月'] }, // 望洞庭
  'competition-p0056': { catalogIds: ['P0056'], grade: '二下', source: '拓展', schoolGrade: 2, themes: ['七言绝句', '咏物明志', '咏秋'], season: '秋', genre: '咏物言志', comprehension: 'easy' }, // 菊花
  dalinsitaohua: { catalogIds: ['P0057'], grade: '二下', source: '课内', schoolGrade: 2, themes: ['七言绝句', '咏春'] }, // 大林寺桃花
  'jueju-huangli': { catalogIds: ['P0058'], grade: '二下', source: '课内', schoolGrade: 2, themes: ['七言绝句'] }, // 绝句
  luzhai: { catalogIds: ['P0059'], grade: '二下', source: '课内', schoolGrade: 2, themes: ['五言绝句', '山水风景'] }, // 鹿柴
  cunwan: { catalogIds: ['P0060'], grade: '二下', source: '课内', schoolGrade: 2, themes: ['七言绝句', '田园农事', '儿童童趣'] }, // 村晚
  'competition-p0061': { catalogIds: ['P0061'], grade: '二下', source: '拓展', schoolGrade: 2, themes: ['五言绝句', '咏春', '哲理感悟'], season: '春', genre: '哲理励志', comprehension: 'mid' }, // 暮春
  shantingxiari: { catalogIds: ['P0062'], grade: '二下', source: '拓展', schoolGrade: 2, themes: ['七言绝句', '咏夏'] }, // 山亭夏日
  'competition-p0063': { catalogIds: ['P0063'], grade: '二下', source: '拓展', schoolGrade: 2, themes: ['古体诗', '咏史怀古', '愁思孤独'], season: null, genre: '咏怀抒情', comprehension: 'hard' }, // 登幽州台歌
  shanxing: { catalogIds: ['P0064'], grade: '三上', source: '课内', schoolGrade: 3, themes: ['七言绝句', '山水风景', '咏秋'] }, // 山行
  yeshujian: { catalogIds: ['P0065'], grade: '三上', source: '课内', schoolGrade: 3, themes: ['七言绝句', '咏夏', '咏秋', '儿童童趣'] }, // 夜书所见
  zaifabaidicheng: { catalogIds: ['P0066'], grade: '三上', source: '课内', schoolGrade: 3, themes: ['七言绝句', '山水风景'] }, // 早发白帝城
  'chan-yushinan': { catalogIds: ['P0067'], grade: '三上', source: '课内', schoolGrade: 3, themes: ['五言绝句', '咏物明志'] }, // 蝉
  'competition-p0068': { catalogIds: ['P0068'], grade: '三上', source: '拓展', schoolGrade: 3, themes: ['七言律诗', '思乡怀人', '山水风景'], season: null, genre: '羁旅思乡', comprehension: 'hard' }, // 黄鹤楼
  cailianqu: { catalogIds: ['P0069'], grade: '三上', source: '课内', schoolGrade: 3, themes: ['七言绝句', '田园农事', '咏物明志', '咏夏'] }, // 采莲曲
  huanghelou: { catalogIds: ['P0070'], grade: '三上', source: '课内', schoolGrade: 3, themes: ['七言绝句', '思乡怀人', '送别友情'] }, // 黄鹤楼送孟浩然之广陵
  bochuanguazhou: { catalogIds: ['P0071'], grade: '三上', source: '课内', schoolGrade: 3, themes: ['七言绝句', '山水风景', '咏月'] }, // 泊船瓜洲
  'competition-p0072': { catalogIds: ['P0072'], grade: '三上', source: '拓展', schoolGrade: 3, themes: ['七言绝句', '咏春'], season: '春', genre: '爱情相思', comprehension: 'mid' }, // 题都城南庄
  'competition-p0073': { catalogIds: ['P0073'], grade: '三上', source: '拓展', schoolGrade: 3, themes: ['五言绝句', '隐逸闲适'], season: null, genre: '隐逸闲适', comprehension: 'easy' }, // 山中杂诗
  'competition-p0074': { catalogIds: ['P0074'], grade: '三上', source: '拓展', schoolGrade: 3, themes: ['五言绝句', '送别友情'], season: null, genre: '赠友送别', comprehension: 'easy' }, // 送灵澈上人
  cunju: { catalogIds: ['P0075'], grade: '三上', source: '课内', schoolGrade: 3, themes: ['七言绝句', '田园农事', '咏春', '儿童童趣'] }, // 村居
  shiwuyewangyue: { catalogIds: ['P0076'], grade: '三上', source: '课内', schoolGrade: 3, themes: ['七言绝句', '咏月', '节日节令'] }, // 十五夜望月
  'competition-p0077': { catalogIds: ['P0077'], grade: '三上', source: '拓展', schoolGrade: 3, themes: ['七言绝句', '咏冬'], season: '冬', genre: '咏物言志', comprehension: 'easy' }, // 山中雪后
  'competition-p0078': { catalogIds: ['P0078'], grade: '三上', source: '拓展', schoolGrade: 3, themes: ['七言绝句', '田园农事', '儿童童趣'], season: null, genre: '童趣生活', comprehension: 'easy' }, // 牧童
  'competition-p0079': { catalogIds: ['P0079'], grade: '三上', source: '拓展', schoolGrade: 3, themes: ['七言绝句', '读书求学', '励志报国'], season: null, genre: '哲理励志', comprehension: 'easy' }, // 劝学
  'jueju-chiri': { catalogIds: ['P0080'], grade: '三下', source: '课内', schoolGrade: 3, themes: ['五言绝句', '咏春'] }, // 绝句
  huichong: { catalogIds: ['P0081'], grade: '三下', source: '课内', schoolGrade: 3, themes: ['七言绝句', '咏春'] }, // 惠崇春江晚景
  'competition-p0082': { catalogIds: ['P0082'], grade: '三下', source: '拓展', schoolGrade: 3, themes: ['七言绝句', '咏春', '咏冬'], season: '春', genre: '山水田园', comprehension: 'easy' }, // 春雪
  yijiangnan: { catalogIds: ['P0083'], grade: '三下', source: '课内', schoolGrade: 3, themes: ['词', '思乡怀人', '山水风景'] }, // 忆江南
  'yijiangnan-2': { catalogIds: ['P0083'], grade: '三下', source: '课内', schoolGrade: 3, themes: ['词', '思乡怀人', '山水风景'] }, // 忆江南（其二）
  yuanri: { catalogIds: ['P0084'], grade: '三下', source: '课内', schoolGrade: 3, themes: ['七言绝句', '咏春', '节日节令'] }, // 元日
  qingming: { catalogIds: ['P0085'], grade: '三下', source: '课内', schoolGrade: 3, themes: ['七言绝句', '田园农事', '节日节令', '儿童童趣'] }, // 清明
  jiuyuejiuri: { catalogIds: ['P0086'], grade: '三下', source: '课内', schoolGrade: 3, themes: ['七言绝句', '思乡怀人', '节日节令', '亲情家庭'] }, // 九月九日忆山东兄弟
  chuzhouxijian: { catalogIds: ['P0087'], grade: '三下', source: '课内', schoolGrade: 3, themes: ['七言绝句', '山水风景', '隐逸闲适'] }, // 滁州西涧
  chunri: { catalogIds: ['P0088'], grade: '三下', source: '课内', schoolGrade: 3, themes: ['七言绝句', '咏春'] }, // 春日
  yugezi: { catalogIds: ['P0089'], grade: '三下', source: '课内', schoolGrade: 3, themes: ['词', '山水风景', '隐逸闲适'] }, // 渔歌子
  sanqudaozhong: { catalogIds: ['P0090'], grade: '三下', source: '课内', schoolGrade: 3, themes: ['七言绝句'] }, // 三衢道中
  zaochun: { catalogIds: ['P0091'], grade: '三下', source: '课内', schoolGrade: 3, themes: ['七言绝句', '咏春'] }, // 早春呈水部张十八员外
  'competition-p0092': { catalogIds: ['P0092'], grade: '三下', source: '拓展', schoolGrade: 3, themes: ['七言绝句', '哲理感悟'], season: null, genre: '哲理励志', comprehension: 'mid' }, // 登飞来峰
  'competition-p0093': { catalogIds: ['P0093'], grade: '三下', source: '拓展', schoolGrade: 3, themes: ['七言绝句', '咏物明志', '咏春'], season: '春', genre: '咏物言志', comprehension: 'easy' }, // 海棠
  'competition-p0094': { catalogIds: ['P0094'], grade: '三下', source: '拓展', schoolGrade: 3, themes: ['七言绝句', '思乡怀人'], season: null, genre: '咏怀抒情', comprehension: 'mid' }, // 客中行
  'competition-p0095': { catalogIds: ['P0095'], grade: '三下', source: '拓展', schoolGrade: 3, themes: ['古体诗', '田园农事', '咏春', '隐逸闲适'], season: '春', genre: '隐逸闲适', comprehension: 'easy' }, // 田园乐
  mujiangyin: { catalogIds: ['P0096'], grade: '四上', source: '课内', schoolGrade: 4, themes: ['七言绝句', '山水风景', '咏秋', '咏月'] }, // 暮江吟
  tixilinbi: { catalogIds: ['P0097'], grade: '四上', source: '课内', schoolGrade: 4, themes: ['七言绝句', '山水风景', '哲理感悟'] }, // 题西林壁
  'competition-p0098': { catalogIds: ['P0098'], grade: '四上', source: '拓展', schoolGrade: 4, themes: ['七言绝句', '咏史怀古'], season: '春', genre: '咏史怀古', comprehension: 'hard' }, // 江南逢李龟年
  xuemei: { catalogIds: ['P0099'], grade: '四上', source: '课内', schoolGrade: 4, themes: ['七言绝句', '咏物明志', '咏冬'] }, // 雪梅
  change: { catalogIds: ['P0100'], grade: '四上', source: '课内', schoolGrade: 4, themes: ['七言绝句', '神话想象'] }, // 嫦娥
  chusai: { catalogIds: ['P0101'], grade: '四上', source: '课内', schoolGrade: 4, themes: ['七言绝句', '边塞征战'] }, // 出塞
  xiarijueju: { catalogIds: ['P0102'], grade: '四上', source: '课内', schoolGrade: 4, themes: ['五言绝句', '咏夏', '励志报国'] }, // 夏日绝句
  biedongda: { catalogIds: ['P0103'], grade: '四上', source: '课内', schoolGrade: 4, themes: ['七言绝句', '送别友情'] }, // 别董大
  zengliujingwen: { catalogIds: ['P0104'], grade: '四上', source: '课内', schoolGrade: 4, themes: ['七言绝句', '送别友情', '咏秋'] }, // 赠刘景文
  'competition-p0105': { catalogIds: ['P0105'], grade: '四上', source: '拓展', schoolGrade: 4, themes: ['七言绝句', '咏夏'], season: '夏', genre: '山水田园', comprehension: 'mid' }, // 夏日追凉
  'competition-p0106': { catalogIds: ['P0106'], grade: '四上', source: '拓展', schoolGrade: 4, themes: ['七言绝句', '读书求学'], season: null, genre: '哲理励志', comprehension: 'mid' }, // 劝学诗
  'competition-p0107': { catalogIds: ['P0107'], grade: '四上', source: '拓展', schoolGrade: 4, themes: ['七言绝句', '咏冬', '读书求学', '哲理感悟'], season: '冬', genre: '哲理励志', comprehension: 'mid' }, // 冬夜读书示子聿
  'competition-p0108': { catalogIds: ['P0108'], grade: '四上', source: '拓展', schoolGrade: 4, themes: ['七言绝句', '忧民讽刺'], season: null, genre: '忧民讽喻', comprehension: 'mid' }, // 赠花卿
  'competition-p0109': { catalogIds: ['P0109'], grade: '四上', source: '拓展', schoolGrade: 4, themes: ['词', '咏秋', '咏史怀古'], season: '秋', genre: '咏史怀古', comprehension: 'hard' }, // 浪淘沙·北戴河
  'competition-p0110': { catalogIds: ['P0110'], grade: '四上', source: '拓展', schoolGrade: 4, themes: ['乐府诗', '读书求学', '惜时'], season: null, genre: '哲理励志', comprehension: 'mid' }, // 明日歌
  'competition-p0111': { catalogIds: ['P0111'], grade: '四上', source: '拓展', schoolGrade: 4, themes: ['五言律诗', '隐逸闲适'], season: null, genre: '隐逸闲适', comprehension: 'mid' }, // 题李凝幽居
  yonge: { catalogIds: ['P0112'], grade: '一上', source: '课内', schoolGrade: 1, themes: ['古体诗', '咏物明志'] }, // 咏鹅
  'minnong-qi2': { catalogIds: ['P0113'], grade: '一上', source: '课内', schoolGrade: 1, themes: ['五言绝句', '田园农事', '忧民讽刺'] }, // 悯农（其二）
  chunxiao: { catalogIds: ['P0114'], grade: '一下', source: '课内', schoolGrade: 1, themes: ['五言绝句', '咏春'] }, // 春晓
  jingyesi: { catalogIds: ['P0115'], grade: '一下', source: '课内', schoolGrade: 1, themes: ['五言绝句', '思乡怀人', '咏月'] }, // 静夜思
  'yinhu-shang': { catalogIds: ['P0116'], grade: '三上', source: '课内', schoolGrade: 3, themes: ['七言绝句', '山水风景'] }, // 饮湖上初晴后雨
  'liangzhouci-wanghan': { catalogIds: ['P0117'], grade: '四上', source: '课内', schoolGrade: 4, themes: ['七言绝句', '边塞征战', '隐逸闲适'] }, // 凉州词
  suxinshixugongdian: { catalogIds: ['P0118'], grade: '四下', source: '课内', schoolGrade: 4, themes: ['七言绝句', '儿童童趣'] }, // 宿新市徐公店
  'sishitianyuan-25': { catalogIds: ['P0119'], grade: '四下', source: '课内', schoolGrade: 4, themes: ['七言绝句', '田园农事', '咏春', '儿童童趣'] }, // 四时田园杂兴（其二十五）
  'qingpingle-cunju': { catalogIds: ['P0120'], grade: '四下', source: '课内', schoolGrade: 4, themes: ['词', '山水风景', '田园农事', '咏春', '儿童童趣'] }, // 清平乐·村居
  duzuojingtingshan: { catalogIds: ['P0121'], grade: '四下', source: '课内', schoolGrade: 4, themes: ['五言绝句', '山水风景'] }, // 独坐敬亭山
  furonglou: { catalogIds: ['P0122'], grade: '四下', source: '课内', schoolGrade: 4, themes: ['七言绝句', '送别友情'] }, // 芙蓉楼送辛渐
  'busuanzi-yongmei': { catalogIds: ['P0123'], grade: '四下', source: '课内', schoolGrade: 4, themes: ['词', '咏物明志'] }, // 卜算子·咏梅
  'jiangpan-dubuxunhua': { catalogIds: ['P0124'], grade: '四下', source: '课内', schoolGrade: 4, themes: ['七言绝句', '咏春'] }, // 江畔独步寻花
  'feng-luoyin': { catalogIds: ['P0125'], grade: '四下', source: '课内', schoolGrade: 4, themes: ['七言绝句', '咏物明志', '忧民讽刺'] }, // 蜂
  qiqiao: { catalogIds: ['P0126'], grade: '五上', source: '课内', schoolGrade: 5, themes: ['七言绝句', '节日节令', '神话想象'] }, // 乞巧
  shier: { catalogIds: ['P0127'], grade: '五上', source: '课内', schoolGrade: 5, themes: ['七言绝句', '亲情家庭'] }, // 示儿
  tilinandi: { catalogIds: ['P0128'], grade: '五上', source: '课内', schoolGrade: 5, themes: ['七言绝句', '山水风景'] }, // 题临安邸
  jihaizashi: { catalogIds: ['P0129'], grade: '五上', source: '课内', schoolGrade: 5, themes: ['七言绝句', '励志报国'] }, // 己亥杂诗
  shanjuqiuming: { catalogIds: ['P0130'], grade: '五上', source: '课内', schoolGrade: 5, themes: ['五言律诗', '山水风景', '咏秋', '隐逸闲适'] }, // 山居秋暝
  changxiangsi: { catalogIds: ['P0131'], grade: '五上', source: '课内', schoolGrade: 5, themes: ['词', '思乡怀人'] }, // 长相思
  guanshuyougan: { catalogIds: ['P0132'], grade: '五上', source: '课内', schoolGrade: 5, themes: ['七言绝句', '读书求学', '哲理感悟'] }, // 观书有感
  'sishitianyuan-31': { catalogIds: ['P0133'], grade: '五下', source: '课内', schoolGrade: 5, themes: ['七言绝句', '田园农事', '儿童童趣'] }, // 四时田园杂兴（其三十一）
  zhizinongbing: { catalogIds: ['P0134'], grade: '五下', source: '课内', schoolGrade: 5, themes: ['七言绝句', '儿童童趣'] }, // 稚子弄冰
  congjunxing: { catalogIds: ['P0135'], grade: '五下', source: '课内', schoolGrade: 5, themes: ['七言绝句', '边塞征战'] }, // 从军行
  'qiuye-jiangxiao': { catalogIds: ['P0136'], grade: '五下', source: '课内', schoolGrade: 5, themes: ['七言绝句', '咏秋'] }, // 秋夜将晓出篱门迎凉有感
  wenguanjun: { catalogIds: ['P0137'], grade: '五下', source: '课内', schoolGrade: 5, themes: ['七言律诗', '边塞征战'] }, // 闻官军收河南河北
  sujiandejiang: { catalogIds: ['P0138'], grade: '六上', source: '课内', schoolGrade: 6, themes: ['五言绝句', '山水风景'] }, // 宿建德江
  wanghulou: { catalogIds: ['P0139'], grade: '六上', source: '课内', schoolGrade: 6, themes: ['七言绝句', '山水风景', '咏夏'] }, // 六月二十七日望湖楼醉书
  xijiangyue: { catalogIds: ['P0140'], grade: '六上', source: '课内', schoolGrade: 6, themes: ['词', '田园农事', '咏夏'] }, // 西江月·夜行黄沙道中
  guogurenzhuang: { catalogIds: ['P0141'], grade: '六上', source: '课内', schoolGrade: 6, themes: ['五言律诗', '送别友情', '田园农事', '隐逸闲适'] }, // 过故人庄
  langtaosha: { catalogIds: ['P0142'], grade: '六上', source: '课内', schoolGrade: 6, themes: ['词', '神话想象'] }, // 浪淘沙（其一）
  shuhuyin: { catalogIds: ['P0143'], grade: '六上', source: '课内', schoolGrade: 6, themes: ['七言绝句', '山水风景'] }, // 书湖阴先生壁
  'qilv-changzheng': { catalogIds: ['P0144'], grade: '六上', source: '课内', schoolGrade: 6, themes: ['七言律诗', '边塞征战', '山水风景'] }, // 七律·长征
  caiwei: { catalogIds: ['P0145'], grade: '六下', source: '课内', schoolGrade: 6, themes: ['诗经', '思乡怀人', '边塞征战'] }, // 采薇（节选）
  jiangshangyuzhe: { catalogIds: ['P0146'], grade: '六下', source: '课内', schoolGrade: 6, themes: ['五言绝句'] }, // 江上渔者
  youyuanbuzhi: { catalogIds: ['P0147'], grade: '六下', source: '课内', schoolGrade: 6, themes: ['七言绝句', '咏春'] }, // 游园不值
  busuanzi: { catalogIds: ['P0148'], grade: '六下', source: '课内', schoolGrade: 6, themes: ['词', '送别友情', '山水风景'] }, // 卜算子·送鲍浩然之浙东
  huanxisha: { catalogIds: ['P0149'], grade: '六下', source: '课内', schoolGrade: 6, themes: ['词', '山水风景'] }, // 浣溪沙
  'qingpingle-huang': { catalogIds: ['P0150'], grade: '六下', source: '课内', schoolGrade: 6, themes: ['词', '读书求学', '隐逸闲适', '愁思孤独'] }, // 清平乐
  shihuiyin: { catalogIds: ['P0151'], grade: '六下', source: '课内', schoolGrade: 6, themes: ['七言绝句', '咏物明志'] }, // 石灰吟
  zhushi: { catalogIds: ['P0152'], grade: '六下', source: '课内', schoolGrade: 6, themes: ['七言绝句', '咏物明志'] }, // 竹石
  mashi: { catalogIds: ['P0153'], grade: '六下', source: '课内', schoolGrade: 6, themes: ['五言绝句', '边塞征战', '咏物明志'] }, // 马诗
  'competition-p0154': { catalogIds: ['P0154'], grade: '七上', source: '课内', themes: ['乐府诗', '山水风景', '咏秋', '励志报国', '长诗'], season: '秋', genre: '咏怀抒情', comprehension: 'hard' }, // 观沧海
  'competition-p0155': { catalogIds: ['P0155'], grade: '七上', source: '课内', themes: ['七言绝句', '送别友情'], season: '春', genre: '赠友送别', comprehension: 'hard' }, // 闻王昌龄左迁龙标遥有此寄
  cibeigushanxia: { catalogIds: ['P0156'], grade: '七上', source: '课内', themes: ['五言律诗', '思乡怀人', '山水风景'] }, // 次北固山下
  'tianjingsha-qiusi': { catalogIds: ['P0157'], grade: '七上', source: '课内', themes: ['散曲', '思乡怀人', '咏秋'] }, // 天净沙·秋思
  emeishanyuege: { catalogIds: ['P0158'], grade: '七上', source: '课内', themes: ['七言绝句', '山水风景'] }, // 峨眉山月歌
  'competition-p0159': { catalogIds: ['P0159'], grade: '七上', source: '课内', themes: ['五言绝句', '思乡怀人', '边塞征战', '咏秋'], season: '秋', genre: '边塞征战', comprehension: 'hard' }, // 行军九日思长安故园
  yeshangshouxiangcheng: { catalogIds: ['P0160'], grade: '七上', source: '课内', themes: ['七言绝句', '边塞征战'] }, // 夜上受降城闻笛
  'qiuci-liuyuxi': { catalogIds: ['P0161'], grade: '七上', source: '课内', themes: ['七言绝句', '咏秋'] }, // 秋词（其一）
  yeyujibei: { catalogIds: ['P0162'], grade: '七上', source: '课内', themes: ['七言绝句', '咏秋', '爱情相思'] }, // 夜雨寄北
  'competition-p0163': { catalogIds: ['P0163'], grade: '七上', source: '课内', themes: ['七言绝句', '边塞征战', '励志报国', '咏冬'], season: '冬', genre: '边塞征战', comprehension: 'hard' }, // 十一月四日风雨大作（其二）
  'competition-p0164': { catalogIds: ['P0164'], grade: '七上', source: '课内', themes: ['七言绝句', '山水风景', '咏怀抒情'], season: '秋', genre: '咏怀抒情', comprehension: 'hard' }, // 潼关
  'competition-p0165': { catalogIds: ['P0165'], grade: '七下', source: '课内', themes: ['乐府诗', '思乡怀人', '边塞征战', '亲情家庭', '长诗'], season: null, genre: '边塞征战', comprehension: 'hard' }, // 木兰诗
  chunyeluochengyundi: { catalogIds: ['P0166'], grade: '七下', source: '课内', themes: ['七言绝句', '思乡怀人', '咏春'] }, // 春夜洛城闻笛
  fengrujingshi: { catalogIds: ['P0167'], grade: '七下', source: '课内', themes: ['七言绝句', '思乡怀人'] }, // 逢入京使
  'competition-p0168': { catalogIds: ['P0168'], grade: '七下', source: '课内', themes: ['七言绝句', '咏春'], season: '春', genre: '山水田园', comprehension: 'hard' }, // 晚春
  wangyue: { catalogIds: ['P0169'], grade: '七下', source: '课内', themes: ['五言律诗', '山水风景'] }, // 望岳
  youshanxicun: { catalogIds: ['P0170'], grade: '七下', source: '课内', themes: ['七言律诗', '山水风景', '田园农事', '哲理感悟', '隐逸闲适'] }, // 游山西村
  'competition-p0171': { catalogIds: ['P0171'], grade: '七下', source: '课内', themes: ['七言绝句', '励志报国'], season: null, genre: '咏怀抒情', comprehension: 'hard' }, // 己亥杂诗（其五）
  'competition-p0172': { catalogIds: ['P0172'], grade: '七下', source: '课内', themes: ['七言绝句', '咏史怀古'], season: null, genre: '咏史怀古', comprehension: 'hard' }, // 泊秦淮
  'competition-p0173': { catalogIds: ['P0173'], grade: '七下', source: '课内', themes: ['七言绝句', '咏史怀古'], season: null, genre: '咏史怀古', comprehension: 'hard' }, // 贾生
  guosongyuan: { catalogIds: ['P0174'], grade: '七下', source: '课内', themes: ['七言绝句', '山水风景', '咏物明志'] }, // 过松源晨炊漆公店（其五）
  yueke: { catalogIds: ['P0175'], grade: '七下', source: '课内', themes: ['七言绝句'] }, // 约客
  'yewang-wangji': { catalogIds: ['P0176'], grade: '八上', source: '课内', themes: ['五言律诗'] }, // 野望
  shizhisaishang: { catalogIds: ['P0177'], grade: '八上', source: '课内', themes: ['五言律诗', '边塞征战'] }, // 使至塞上
  dujingmensongbie: { catalogIds: ['P0178'], grade: '八上', source: '课内', themes: ['五言律诗', '思乡怀人', '送别友情', '山水风景'] }, // 渡荆门送别
  qiantanghuchunxing: { catalogIds: ['P0179'], grade: '八上', source: '课内', themes: ['七言律诗', '山水风景', '咏春'] }, // 钱塘湖春行
  'competition-p0180': { catalogIds: ['P0180'], grade: '八上', source: '课内', themes: ['爱情相思', '五言古诗'], season: null, genre: '爱情相思', comprehension: 'hard' }, // 庭中有奇树
  'competition-p0181': { catalogIds: ['P0181'], grade: '八上', source: '课内', themes: ['乐府诗', '励志报国', '长诗'], season: null, genre: '哲理励志', comprehension: 'hard' }, // 龟虽寿
  'competition-p0182': { catalogIds: ['P0182'], grade: '八上', source: '课内', themes: ['咏冬', '五言古诗', '咏物明志'], season: '冬', genre: '咏物言志', comprehension: 'hard' }, // 赠从弟（其二）
  'competition-p0183': { catalogIds: ['P0183'], grade: '八上', source: '课内', themes: ['励志报国', '忧民讽刺', '乐府诗'], season: null, genre: '忧民讽喻', comprehension: 'hard' }, // 梁甫行
  'competition-p0184': { catalogIds: ['P0184'], grade: '八上', source: '课内', themes: ['古体诗', '隐逸闲适', '咏秋'], season: '秋', genre: '隐逸闲适', comprehension: 'hard' }, // 饮酒（其五）
  'competition-p0185': { catalogIds: ['P0185'], grade: '八上', source: '课内', themes: ['五言律诗', '思乡怀人', '咏春'], season: '春', genre: '咏怀抒情', comprehension: 'hard' }, // 春望
  'competition-p0186': { catalogIds: ['P0186'], grade: '八上', source: '课内', themes: ['咏秋', '乐府诗', '七言古诗', '边塞征战', '励志报国'], season: '秋', genre: '边塞征战', comprehension: 'hard' }, // 雁门太守行
  'competition-p0187': { catalogIds: ['P0187'], grade: '八上', source: '课内', themes: ['七言绝句', '咏史怀古'], season: null, genre: '咏史怀古', comprehension: 'hard' }, // 赤壁
  'competition-p0188': { catalogIds: ['P0188'], grade: '八上', source: '课内', themes: ['词', '神话想象', '哲理感悟'], season: null, genre: '咏怀抒情', comprehension: 'hard' }, // 渔家傲
  'competition-p0189': { catalogIds: ['P0189'], grade: '八上', source: '课内', themes: ['词', '咏春', '哲理感悟'], season: '春', genre: '咏怀抒情', comprehension: 'hard' }, // 浣溪沙
  'competition-p0190': { catalogIds: ['P0190'], grade: '八上', source: '课内', themes: ['词', '山水风景', '咏春'], season: '春', genre: '山水田园', comprehension: 'hard' }, // 采桑子
  'competition-p0191': { catalogIds: ['P0191'], grade: '八上', source: '课内', themes: ['词', '愁思孤独', '咏秋'], season: '秋', genre: '咏怀抒情', comprehension: 'hard' }, // 相见欢
  rumengling: { catalogIds: ['P0192'], grade: '八上', source: '课内', themes: ['词', '隐逸闲适'] }, // 如梦令·常记溪亭日暮
  'competition-p0193': { catalogIds: ['P0193'], grade: '八下', source: '课内', themes: ['诗经', '爱情相思', '长诗'], season: null, genre: '爱情相思', comprehension: 'hard' }, // 关雎
  'competition-p0194': { catalogIds: ['P0194'], grade: '八下', source: '课内', themes: ['诗经', '山水风景', '爱情相思', '长诗'], season: '秋', genre: '爱情相思', comprehension: 'hard' }, // 蒹葭
  'competition-p0195': { catalogIds: ['P0195'], grade: '八下', source: '课内', themes: ['诗经', '忧民讽刺'], season: null, genre: '忧民讽喻', comprehension: 'hard' }, // 式微
  'competition-p0196': { catalogIds: ['P0196'], grade: '八下', source: '课内', themes: ['诗经', '爱情相思', '长诗'], season: null, genre: '爱情相思', comprehension: 'hard' }, // 子衿
  songdushaofu: { catalogIds: ['P0197'], grade: '八下', source: '课内', themes: ['五言律诗', '送别友情'] }, // 送杜少府之任蜀州
  'competition-p0198': { catalogIds: ['P0198'], grade: '八下', source: '课内', themes: ['五言律诗', '山水风景', '赠友酬唱', '咏怀抒情', '咏秋'], season: '秋', genre: '咏怀抒情', comprehension: 'hard' }, // 望洞庭湖赠张丞相
  tiposhansi: { catalogIds: ['P0199'], grade: '八下', source: '课内', themes: ['五言律诗', '隐逸闲适'] }, // 题破山寺后禅院
  songyouren: { catalogIds: ['P0200'], grade: '八下', source: '课内', themes: ['五言律诗', '送别友情'] }, // 送友人
  'competition-p0201': { catalogIds: ['P0201'], grade: '八下', source: '课内', themes: ['词', '愁思孤独'], season: null, genre: '咏怀抒情', comprehension: 'hard' }, // 卜算子·黄州定慧院寓居作
  'competition-p0202': { catalogIds: ['P0202'], grade: '八下', source: '课内', themes: ['词', '咏物明志', '愁思孤独', '咏冬'], season: '冬', genre: '咏物言志', comprehension: 'hard' }, // 卜算子·咏梅
  'competition-p0203': { catalogIds: ['P0203'], grade: '八下', source: '课内', themes: ['古体诗', '忧民讽刺', '长诗'], season: null, genre: '忧民讽喻', comprehension: 'hard' }, // 石壕吏
  'competition-p0204': { catalogIds: ['P0204'], grade: '八下', source: '课内', themes: ['古体诗', '咏秋', '长诗', '忧民讽刺'], season: '秋', genre: '忧民讽喻', comprehension: 'hard' }, // 茅屋为秋风所破歌
  'competition-p0205': { catalogIds: ['P0205'], grade: '八下', source: '课内', themes: ['古体诗', '咏冬', '忧民讽刺', '长诗'], season: '冬', genre: '忧民讽喻', comprehension: 'hard' }, // 卖炭翁
  'competition-p0206': { catalogIds: ['P0206'], grade: '九上', source: '课内', themes: ['古体诗', '励志报国', '长诗'], season: null, genre: '哲理励志', comprehension: 'hard' }, // 行路难（其一）
  'competition-p0207': { catalogIds: ['P0207'], grade: '九上', source: '课内', themes: ['七言律诗', '赠友酬唱', '咏怀抒情', '哲理感悟'], season: null, genre: '咏怀抒情', comprehension: 'hard' }, // 酬乐天扬州初逢席上见赠
  'competition-p0208': { catalogIds: ['P0208'], grade: '九上', source: '课内', themes: ['词', '咏月', '长诗', '思乡怀人', '亲情家庭', '节日节令', '咏秋'], season: '秋', genre: '咏怀抒情', comprehension: 'hard' }, // 水调歌头
  'competition-p0209': { catalogIds: ['P0209'], grade: '九上', source: '课内', themes: ['五言律诗', '思乡怀人', '边塞征战', '咏秋', '咏月', '亲情家庭'], season: '秋', genre: '亲情家庭', comprehension: 'hard' }, // 月夜忆舍弟
  'competition-p0210': { catalogIds: ['P0210'], grade: '九上', source: '课内', themes: ['七言律诗', '山水风景', '咏史怀古', '咏秋'], season: '秋', genre: '咏史怀古', comprehension: 'hard' }, // 长沙过贾谊宅
  'competition-p0211': { catalogIds: ['P0211'], grade: '九上', source: '课内', themes: ['七言律诗', '咏怀抒情', '咏冬'], season: '冬', genre: '咏怀抒情', comprehension: 'hard' }, // 左迁至蓝关示侄孙湘
  'competition-p0212': { catalogIds: ['P0212'], grade: '九上', source: '课内', themes: ['五言律诗', '思乡怀人', '咏秋'], season: '秋', genre: '羁旅思乡', comprehension: 'hard' }, // 商山早行
  'competition-p0213': { catalogIds: ['P0213'], grade: '九上', source: '课内', themes: ['七言律诗', '山水风景', '咏史怀古', '咏秋'], season: '秋', genre: '咏史怀古', comprehension: 'hard' }, // 咸阳城东楼
  'competition-p0214': { catalogIds: ['P0214'], grade: '九上', source: '课内', themes: ['七言律诗', '咏月', '爱情相思', '愁思孤独', '咏春'], season: '春', genre: '爱情相思', comprehension: 'hard' }, // 无题
  'competition-p0215': { catalogIds: ['P0215'], grade: '九上', source: '课内', themes: ['词', '咏春', '长诗'], season: '春', genre: '山水田园', comprehension: 'hard' }, // 行香子
  'competition-p0216': { catalogIds: ['P0216'], grade: '九上', source: '课内', themes: ['愁思孤独', '词', '咏秋'], season: '秋', genre: '咏怀抒情', comprehension: 'hard' }, // 丑奴儿·书博山道中壁
  'competition-p0217': { catalogIds: ['P0217'], grade: '九上', source: '课内', themes: ['词', '山水风景', '咏冬', '长诗'], season: '冬', genre: '咏怀抒情', comprehension: 'hard' }, // 沁园春·雪
  'competition-p0218': { catalogIds: ['P0218'], grade: '九下', source: '课内', themes: ['词', '边塞征战', '咏秋'], season: '秋', genre: '边塞征战', comprehension: 'hard' }, // 渔家傲·秋思
  'competition-p0219': { catalogIds: ['P0219'], grade: '九下', source: '课内', themes: ['词', '励志报国', '长诗'], season: null, genre: '咏怀抒情', comprehension: 'hard' }, // 江城子·密州出猎
  'competition-p0220': { catalogIds: ['P0220'], grade: '九下', source: '课内', themes: ['词', '边塞征战', '咏秋', '励志报国'], season: '秋', genre: '边塞征战', comprehension: 'hard' }, // 破阵子·为陈同甫赋壮词以寄之
  'competition-p0221': { catalogIds: ['P0221'], grade: '九下', source: '课内', themes: ['词', '咏秋', '节日节令', '励志报国', '长诗'], season: '秋', genre: '咏怀抒情', comprehension: 'hard' }, // 满江红
  'competition-p0222': { catalogIds: ['P0222'], grade: '九下', source: '课内', themes: ['词', '哲理感悟', '咏春'], season: '春', genre: '哲理励志', comprehension: 'hard' }, // 定风波
  'competition-p0223': { catalogIds: ['P0223'], grade: '九下', source: '课内', themes: ['词', '咏史怀古'], season: '春', genre: '咏史怀古', comprehension: 'hard' }, // 临江仙·夜登小阁忆洛中旧游
  'competition-p0224': { catalogIds: ['P0224'], grade: '九下', source: '课内', themes: ['词', '咏秋', '节日节令', '咏月'], season: '秋', genre: '咏怀抒情', comprehension: 'hard' }, // 太常引·建康中秋夜为吕叔潜赋
  'competition-p0225': { catalogIds: ['P0225'], grade: '九下', source: '课内', themes: ['词', '边塞征战', '咏秋'], season: '秋', genre: '边塞征战', comprehension: 'hard' }, // 浣溪沙
  'competition-p0226': { catalogIds: ['P0226'], grade: '九下', source: '课内', themes: ['五言律诗', '思乡怀人', '励志报国'], season: null, genre: '咏怀抒情', comprehension: 'hard' }, // 南安军
  'competition-p0227': { catalogIds: ['P0227'], grade: '九下', source: '课内', themes: ['五言律诗', '思乡怀人', '励志报国'], season: null, genre: '咏怀抒情', comprehension: 'hard' }, // 别云间
  'competition-p0228': { catalogIds: ['P0228'], grade: '九下', source: '课内', themes: ['散曲', '咏史怀古'], season: null, genre: '咏史怀古', comprehension: 'hard' }, // 山坡羊·骊山怀古
  'competition-p0229': { catalogIds: ['P0229'], grade: '九下', source: '课内', themes: ['散曲', '咏物明志', '忧民讽刺'], season: null, genre: '忧民讽喻', comprehension: 'hard' }, // 朝天子·咏喇叭
  'competition-p0230': { catalogIds: ['P0230'], grade: '九下', source: '课内', themes: ['七言古诗', '思乡怀人', '送别友情', '边塞征战', '长诗', '咏秋'], season: '秋', genre: '边塞征战', comprehension: 'hard' }, // 白雪歌送武判官归京
  'competition-p0231': { catalogIds: ['P0231'], grade: '九下', source: '课内', themes: ['乐府诗', '思乡怀人', '边塞征战', '长诗', '忧民讽刺'], season: null, genre: '忧民讽喻', comprehension: 'hard' }, // 十五从军征
  'competition-p0232': { catalogIds: ['P0232'], grade: '九下', source: '课内', themes: ['词', '咏史怀古'], season: null, genre: '咏史怀古', comprehension: 'hard' }, // 南乡子·登京口北固亭有怀
  'competition-p0233': { catalogIds: ['P0233'], grade: '九下', source: '课内', themes: ['七言律诗', '励志报国'], season: null, genre: '咏怀抒情', comprehension: 'hard' }, // 过零丁洋
  'competition-p0234': { catalogIds: ['P0234'], grade: '九下', source: '课内', themes: ['散曲', '山水风景', '忧民讽刺', '咏史怀古'], season: null, genre: '咏史怀古', comprehension: 'hard' }, // 山坡羊·潼关怀古
  'qiuxi-dumu': { catalogIds: ['P0236'], grade: '课外', source: '拓展', themes: ['七言绝句', '咏秋', '咏月', '神话想象'] }, // 秋夕
  'competition-p0237': { catalogIds: ['P0237'], grade: '课外', source: '拓展', themes: ['词', '愁思孤独', '咏秋'], season: '秋', genre: '咏怀抒情', comprehension: 'mid' }, // 相见欢
  'competition-p0238': { catalogIds: ['P0238'], grade: '课外', source: '拓展', themes: ['词', '咏月', '愁思孤独'], season: null, genre: '咏怀抒情', comprehension: 'mid' }, // 虞美人
  'competition-p0239': { catalogIds: ['P0239'], grade: '课外', source: '拓展', themes: ['词', '送别友情', '爱情相思', '长诗', '咏秋'], season: '秋', genre: '爱情相思', comprehension: 'hard' }, // 雨霖铃
  'competition-p0240': { catalogIds: ['P0240'], grade: '课外', source: '拓展', themes: ['词', '山水风景', '咏史怀古', '长诗'], season: null, genre: '咏史怀古', comprehension: 'hard' }, // 念奴娇·赤壁怀古
  'competition-p0241': { catalogIds: ['P0241'], grade: '课外', source: '拓展', themes: ['词', '节日节令', '长诗', '咏春'], season: '春', genre: '节日民俗', comprehension: 'hard' }, // 青玉案·元夕
  'competition-p0242': { catalogIds: ['P0242'], grade: '课外', source: '拓展', themes: ['七言古诗', '山水风景', '咏春', '咏月', '长诗'], season: '春', genre: '咏怀抒情', comprehension: 'hard' }, // 春江花月夜（节选）
  xiangcunsiyue: { catalogIds: ['P0243'], grade: '课外', source: '课内', themes: ['七言绝句', '田园农事'] }, // 乡村四月
  'competition-p0244': { catalogIds: ['P0244'], grade: '课外', source: '拓展', themes: ['七言绝句', '咏春', '惜春'], season: '春', genre: '咏怀抒情', comprehension: 'mid' }, // 送春
  'competition-p0245': { catalogIds: ['P0245'], grade: '课外', source: '拓展', themes: ['词', '咏秋', '励志报国'], season: '秋', genre: '咏怀抒情', comprehension: 'hard' }, // 清平乐·六盘山
  'competition-p0246': { catalogIds: ['P0246'], grade: '课外', source: '拓展', themes: ['五言绝句', '咏秋', '赠友酬唱'], season: '秋', genre: '赠友送别', comprehension: 'mid' }, // 秋夜寄邱二十二员外
  'competition-p0247': { catalogIds: ['P0247'], grade: '课外', source: '拓展', themes: ['五言律诗', '咏春', '赠友酬唱'], season: '春', genre: '赠友送别', comprehension: 'mid' }, // 长安遇冯著
  'competition-p0248': { catalogIds: ['P0248'], grade: '课外', source: '拓展', themes: ['五言律诗', '咏秋', '隐逸闲适', '赠友酬唱'], season: '秋', genre: '赠友送别', comprehension: 'mid' }, // 寄全椒山中道士
  'competition-p0249': { catalogIds: ['P0249'], grade: '课外', source: '拓展', themes: ['七言律诗', '思乡怀人', '咏春'], season: '春', genre: '羁旅思乡', comprehension: 'mid' }, // 长安春望
  'competition-p0250': { catalogIds: ['P0250'], grade: '课外', source: '拓展', themes: ['七言律诗', '思乡怀人', '咏秋'], season: '秋', genre: '羁旅思乡', comprehension: 'mid' }, // 晚次鄂州
  'competition-p0251': { catalogIds: ['P0251'], grade: '课外', source: '拓展', themes: ['词', '山水风景', '愁思孤独', '长诗', '咏秋', '思乡怀人'], season: '秋', genre: '羁旅思乡', comprehension: 'hard' }, // 苏幕遮·怀旧
  'competition-p0252': { catalogIds: ['P0252'], grade: '课外', source: '拓展', themes: ['古体诗', '山水风景', '咏月', '长诗', '音乐描写', '咏秋'], season: '秋', genre: '咏怀抒情', comprehension: 'hard' }, // 琵琶行（节选）
  'competition-p0253': { catalogIds: ['P0253'], grade: '课外', source: '拓展', themes: ['五言律诗', '山水风景', '咏秋', '忧民讽刺'], season: '秋', genre: '忧民讽喻', comprehension: 'mid' }, // 渡百里湖
  'competition-p0254': { catalogIds: ['P0254'], grade: '课外', source: '拓展', themes: ['乐府诗', '叙事诗', '爱情相思'], season: null, genre: '爱情相思', comprehension: 'mid' }, // 孔雀东南飞（节选）
};
