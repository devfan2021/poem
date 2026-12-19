import type { Comprehension } from './types';
import { competitionComprehension } from './competitionPoems';

/**
 * 每首诗的「理解难度」—— 与 types 里的 level（体裁/长度：五绝/七绝/律诗…）是两个独立维度。
 *
 * 标尺（针对小学低年级孩子的理解力，不是文学难度）：
 *   easy  易  —— 画面直给 / 童趣 / 写景为主，译文一看就懂，几乎不需背景讲解
 *   mid   中  —— 有较明确的情感或浅哲理（思乡 / 母爱 / 励志 / 惜别），大意能懂，需稍作讲解
 *   hard  难  —— 哲理抽象 / 用典多 / 家国情怀深沉 / 需历史背景（边塞报国、忧国忧民、政治抱负）
 *
 * 强制规则：
 *   1. 诗库里每首诗的 id 都必须在这里有一条，validate-poems 会拦截缺失。
 *   2. 新增诗时务必补齐 comprehension，并在 validate 里核对分布。
 *   3. 这是主观教学判断，允许按孩子实际情况调整；改这里 = 改筛选结果，不会动正文。
 */
export const COMPREHENSION: Record<string, Comprehension> = {
  // ===== 一年级（低年级）=====
  yonge: 'easy', // 咏鹅
  jiangnan: 'easy', // 江南
  'hua-wangwei': 'easy', // 画
  'minnong-qi2': 'easy', // 悯农（其二）
  gulangyuexing: 'easy', // 古朗月行（节选）
  chunxiao: 'easy', // 春晓
  zengwanglun: 'easy', // 赠汪伦
  jingyesi: 'easy', // 静夜思
  xunyinzhe: 'easy', // 寻隐者不遇
  chishang: 'easy', // 池上
  xiaochi: 'easy', // 小池
  huaji: 'easy', // 画鸡

  // ===== 二年级 =====
  meihua: 'easy', // 梅花
  xiaoerchuidiao: 'easy', // 小儿垂钓
  dengguanquelou: 'mid', // 登鹳雀楼（更上一层楼，浅哲理）
  wanglushanpubu: 'easy', // 望庐山瀑布
  jiangxue: 'mid', // 江雪（孤寂意境）
  yesushansi: 'easy', // 夜宿山寺
  chilege: 'easy', // 敕勒歌
  cunju: 'easy', // 村居
  yongliu: 'easy', // 咏柳
  'cao-baijuyi': 'mid', // 赋得古原草送别（节选，哲理+送别）
  xiaochujingcisi: 'easy', // 晓出净慈寺送林子方
  'jueju-huangli': 'easy', // 绝句（两个黄鹂鸣翠柳）
  'minnong-qi1': 'mid', // 悯农（其一，对比批判）
  zhouyeshusuojian: 'easy', // 舟夜书所见
  suojian: 'easy', // 所见
  shanxing: 'easy', // 山行

  // ===== 三年级 =====
  zengliujingwen: 'mid', // 赠刘景文（勉励）
  yeshujian: 'mid', // 夜书所见（思乡）
  wangtianmenshan: 'easy', // 望天门山
  'yinhu-shang': 'mid', // 饮湖上初晴后雨（西施典故）
  wangdongting: 'easy', // 望洞庭
  zaifabaidicheng: 'easy', // 早发白帝城
  cailianqu: 'easy', // 采莲曲
  'jueju-chiri': 'easy', // 绝句（迟日江山丽）
  huichong: 'easy', // 惠崇春江晚景
  sanqudaozhong: 'easy', // 三衢道中
  yijiangnan: 'easy', // 忆江南
  yuanri: 'easy', // 元日
  qingming: 'mid', // 清明（哀思）
  jiuyuejiuri: 'mid', // 九月九日忆山东兄弟（思乡）
  chuzhouxijian: 'easy', // 滁州西涧
  dalinsitaohua: 'easy', // 大林寺桃花
  'feng-liqiao': 'easy', // 风

  // ===== 四年级 =====
  'huixiang-oushu': 'mid', // 回乡偶书（思乡感慨）
  'langtaosha-7': 'easy', // 浪淘沙（其七，钱塘潮画面）
  luzhai: 'easy', // 鹿柴
  mujiangyin: 'easy', // 暮江吟
  tixilinbi: 'hard', // 题西林壁（哲理）
  xuemei: 'hard', // 雪梅（对比哲理）
  chusai: 'hard', // 出塞（用典+边塞报国）
  'liangzhouci-wanghan': 'hard', // 凉州词·王翰（边塞豪情）
  xiarijueju: 'hard', // 夏日绝句（用典+爱国）
  biedongda: 'mid', // 别董大（送别勉励）
  change: 'mid', // 嫦娥（用典+孤寂）
  suxinshixugongdian: 'easy', // 宿新市徐公店
  'sishitianyuan-25': 'easy', // 四时田园杂兴（其二十五）
  'qingpingle-cunju': 'easy', // 清平乐·村居
  furonglou: 'mid', // 芙蓉楼送辛渐（送别+品格）
  saixiaqu: 'hard', // 塞下曲（其三，边塞军事）
  momei: 'mid', // 墨梅（咏物言志）
  duzuojingtingshan: 'mid', // 独坐敬亭山（孤寂意境）
  'feng-luoyin': 'hard', // 蜂（哲理讽刺）
  'jiangpan-dubuxunhua': 'easy', // 江畔独步寻花（其五）
  'busuanzi-yongmei': 'hard', // 卜算子·咏梅（政治寓意）

  // ===== 五年级 =====
  shier: 'hard', // 示儿（爱国+历史背景）
  tilinandi: 'hard', // 题临安邸（讽刺+历史背景）
  jihaizashi: 'hard', // 己亥杂诗（哲理+政治抱负）
  shanjuqiuming: 'easy', // 山居秋暝
  fengqiaoyebo: 'mid', // 枫桥夜泊（羁旅愁）
  changxiangsi: 'mid', // 长相思（思乡）
  yugezi: 'easy', // 渔歌子
  'chan-yushinan': 'mid', // 蝉（咏物言志）
  qiqiao: 'easy', // 乞巧
  guanshuyougan: 'hard', // 观书有感（其一，哲理）
  'guanshuyougan-2': 'hard', // 观书有感（其二，哲理）
  'sishitianyuan-31': 'easy', // 四时田园杂兴（其三十一）
  zhizinongbing: 'easy', // 稚子弄冰
  cunwan: 'easy', // 村晚
  congjunxing: 'hard', // 从军行（边塞报国）
  'qiuye-jiangxiao': 'hard', // 秋夜将晓出篱门迎凉有感（爱国+历史）
  wenguanjun: 'hard', // 闻官军收河南河北（历史事件）
  youziyin: 'mid', // 游子吟（母爱）
  niaomingjian: 'easy', // 鸟鸣涧
  'liangzhouci-wangzhihuan': 'hard', // 凉州词·王之涣（边塞+用典）
  huanghelou: 'mid', // 黄鹤楼送孟浩然之广陵（送别）
  xiangcunsiyue: 'easy', // 乡村四月

  // ===== 六年级 =====
  sujiandejiang: 'mid', // 宿建德江（羁旅愁）
  wanghulou: 'easy', // 六月二十七日望湖楼醉书
  xijiangyue: 'easy', // 西江月·夜行黄沙道中
  'qilv-changzheng': 'hard', // 七律·长征（历史背景）
  'pusa-man-dabodi': 'hard', // 菩萨蛮·大柏地（革命历史背景）
  langtaosha: 'easy', // 浪淘沙（其一，想象）
  jiangnanchun: 'mid', // 江南春（历史感）
  shuhuyin: 'easy', // 书湖阴先生壁
  guogurenzhuang: 'easy', // 过故人庄
  chunri: 'mid', // 春日（表面写景，内含哲理）
  hanshi: 'hard', // 寒食（用典+讽喻）
  tiaotiaoqianniuxing: 'mid', // 迢迢牵牛星（相思，文字稍古）
  shiwuyewangyue: 'mid', // 十五夜望月（思乡）
  mashi: 'hard', // 马诗（咏马言志+边塞背景）
  shihuiyin: 'mid', // 石灰吟（咏物言志品格）
  zhushi: 'mid', // 竹石（咏物言志）
  caiwei: 'hard', // 采薇（节选，戍卒思乡+时间流逝）
  chunyexiyu: 'easy', // 春夜喜雨
  zaochun: 'easy', // 早春呈水部张十八员外
  jiangshangyuzhe: 'mid', // 江上渔者（对比同情）
  bochuanguazhou: 'mid', // 泊船瓜洲（思乡）
  youyuanbuzhi: 'easy', // 游园不值
  busuanzi: 'mid', // 卜算子·送鲍浩然之浙东（送别）
  huanxisha: 'hard', // 浣溪沙（旷达哲理）
  'qingpingle-huang': 'mid', // 清平乐（春归何处，惜春）
  changgexing: 'hard', // 长歌行（光阴哲理）

  // ===== 扩展诗库 第 1 批（28 首）=====
  zhuliguan: 'easy', // 竹里馆（静景，极短）
  'xiangsi-wangwei': 'easy', // 相思（红豆咏物）
  emeishanyuege: 'mid', // 峨眉山月歌（地名多，思乡）
  chunyeluochengyundi: 'mid', // 春夜洛城闻笛（折柳典故）
  fengrujingshi: 'easy', // 逢入京使（口语化）
  yeshangshouxiangcheng: 'mid', // 夜上受降城闻笛（边塞思乡）
  'qiuci-liuyuxi': 'easy', // 秋词（一反悲秋，直白）
  yeyujibei: 'mid', // 夜雨寄北（含蓄思念）
  yueke: 'easy', // 约客（闲适画面）
  guosongyuan: 'mid', // 过松源晨炊漆公店（浅哲理）
  'tianjingsha-qiusi': 'mid', // 天净沙·秋思（画面强，情感深）
  rumengling: 'easy', // 如梦令（童趣）
  zhouguoanren: 'easy', // 舟过安仁（童趣）
  xianjuchuxia: 'easy', // 闲居初夏午睡起（童趣）
  shantingxiari: 'easy', // 山亭夏日（夏日画面）
  'qiuxi-dumu': 'mid', // 秋夕（宫怨，需讲解）
  wuyixiang: 'mid', // 乌衣巷（怀古，略需背景）
  songyuaner: 'mid', // 送元二使安西（送别）
  cibeigushanxia: 'mid', // 次北固山下（思乡）
  wangyue: 'mid', // 望岳（励志+写景）
  shizhisaishang: 'hard', // 使至塞上（边塞+身世）
  dujingmensongbie: 'mid', // 渡荆门送别（思乡）
  songdushaofu: 'mid', // 送杜少府之任蜀州（送别）
  qiantanghuchunxing: 'easy', // 钱塘湖春行（早春画面）
  tiposhansi: 'mid', // 题破山寺后禅院（禅意）
  songyouren: 'mid', // 送友人（送别）
  'yewang-wangji': 'hard', // 野望（采薇典故+隐逸）
  youshanxicun: 'mid', // 游山西村（哲理）
  ...competitionComprehension,
};
