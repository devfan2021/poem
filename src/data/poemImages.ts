/**
 * 诗卡配图清单。
 *
 * 图片放在 public/img/poems/ 下，每首两张：
 *   {id}-card.webp  480×640  用于诗库卡片 / 列表
 *   {id}-full.webp  840×1120 用于学诗、复习页的题图
 *
 * 未列入本表的诗不显示配图，回落为纯色卡片。新增配图只需在此登记 id，
 * 不需要改动诗库种子数据（Poem 上没有图片字段，避免污染种子数据）。
 */
const POEM_IMAGE_IDS = [
  // 一年级 13 首
  'jiangnan',
  'hua-wangwei',
  'jingyesi',
  'gulangyuexing',
  'yonge',
  'zengwanglun',
  'xunyinzhe',
  'chunxiao',
  'meihua',
  'xiaoerchuidiao',
  'yesushansi',
  'dengguanquelou',
  'chilege',
  // 二年级 14 首
  'wanglushanpubu',
  'cunju',
  'yongliu',
  'cao-baijuyi',
  'xiaochujingcisi',
  'jueju-huangli',
  'minnong-qi1',
  'minnong-qi2',
  'jiangxue',
  'zhouyeshusuojian',
  'xiaochi',
  'chishang',
  'feng-liqiao',
  'huaji',
  // 三年级 18 首
  'suojian',
  'shanxing',
  'zengliujingwen',
  'yeshujian',
  'wangtianmenshan',
  'yinhu-shang',
  'wangdongting',
  'zaifabaidicheng',
  'cailianqu',
  'jueju-chiri',
  'huichong',
  'sanqudaozhong',
  'yijiangnan',
  'yuanri',
  'qingming',
  'jiuyuejiuri',
  'chuzhouxijian',
  'dalinsitaohua',
  // 四年级 20 首
  'langtaosha-7',
  'luzhai',
  'mujiangyin',
  'tixilinbi',
  'xuemei',
  'chusai',
  'liangzhouci-wanghan',
  'xiarijueju',
  'biedongda',
  'change',
  'suxinshixugongdian',
  'sishitianyuan-25',
  'qingpingle-cunju',
  'furonglou',
  'saixiaqu',
  'momei',
  'duzuojingtingshan',
  'feng-luoyin',
  'jiangpan-dubuxunhua',
  'busuanzi-yongmei',
  // 五年级 22 首
  'shanjuqiuming',
  'fengqiaoyebo',
  'yugezi',
  'niaomingjian',
  'cunwan',
  'zhizinongbing',
  'sishitianyuan-31',
  'xiangcunsiyue',
  'huanghelou',
  'liangzhouci-wangzhihuan',
  'shier',
  'tilinandi',
  'jihaizashi',
  'changxiangsi',
  'chan-yushinan',
  'qiqiao',
  'guanshuyougan',
  'guanshuyougan-2',
  'congjunxing',
  'qiuye-jiangxiao',
  'wenguanjun',
  'youziyin',
  // 六年级 9 首
  'huixiang-oushu',
  'sujiandejiang',
  'wanghulou',
  'xijiangyue',
  'langtaosha',
  'chunri',
  'qilv-changzheng',
  'pusa-man-dabodi',
  'guogurenzhuang',
];

const POEM_IMAGES = new Set(POEM_IMAGE_IDS);

/** 返回诗的配图地址；没有配图返回 null。BASE_URL 保证 GitHub Pages 子路径下也能正确加载。 */
export function poemImageUrl(id: string, size: 'card' | 'full' = 'card'): string | null {
  if (!POEM_IMAGES.has(id)) return null;
  return `${import.meta.env.BASE_URL}img/poems/${id}-${size}.webp`;
}
