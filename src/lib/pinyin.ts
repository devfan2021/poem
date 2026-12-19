import { customPinyin, pinyin } from 'pinyin-pro';

// 课本中容易读错的词，按词纠正，避免逐字读音误导孩子
customPinyin({
  那得: 'nǎ dé',
  一水间: 'yì shuǐ jiàn',
  数重山: 'shù chóng shān',
  万重山: 'wàn chóng shān',
  溪桥忽见: 'xī qiáo hū xiàn',
  见牛羊: 'xiàn niú yáng',
  轻骑: 'qīng jì',
  挑促织: 'tiǎo cù zhī',
  笼盖: 'lǒng gài',
  漫卷: 'màn juǎn',
  妻子: 'qī zǐ',
  衣裳: 'yī cháng',
  卷地: 'juǎn dì',
  雨雪霏霏: 'yù xuě fēi fēi',
  华叶: 'huā yè',
  朝露: 'zhāo lù',
  再少: 'zài shào',
  当银钲: 'dàng yín zhēng',
  场圃: 'cháng pǔ',
  坚劲: 'jiān jìng',
  去那边: 'qù nǎ biān',
  供耕织: 'gòng gēng zhī',
  // 逐字读音容易带偏的多音字（按诗句语境补齐，validate-pinyin 会逐条校验）
  为别: 'wéi bié',
  为鬼雄: 'wéi guǐ xióng',
  为异客: 'wéi yì kè',
  汉塞: 'hàn sài',
  西塞: 'xī sài',
  龙城飞将: 'lóng chéng fēi jiàng',
  兴尽: 'xìng jìn',
  应悔: 'yīng huǐ',
  应怜: 'yīng lián',
  弹洞: 'dàn dòng',
  曲项: 'qū xiàng',
  朝辞: 'zhāo cí',
  朝雨: 'zhāo yǔ',
  今朝: 'jīn zhāo',
  春朝: 'chūn zhāo',
  没马蹄: 'mò mǎ tí',
  燕然: 'yān rán',
  皇都: 'huáng dū',
  自在行: 'zì zài xíng',
  人未还: 'rén wèi huán',
  终不还: 'zhōng bù huán',
  一日还: 'yí rì huán',
  还来: 'huán lái',
  照我还: 'zhào wǒ huán',
  山重水复: 'shān chóng shuǐ fù',
  重抖擞: 'chóng dǒu sǒu',
  未肯降: 'wèi kěn xiáng',
  春种: 'chūn zhòng',
  候骑: 'hòu jì',
  只在: 'zhǐ zài',
  只缘: 'zhǐ yuán',
  只留: 'zhǐ liú',
  只把: 'zhǐ bǎ',
  只隔: 'zhǐ gé',
  只等: 'zhǐ děng',
  才了: 'cái liǎo',
  少小: 'shào xiǎo',
  生当作: 'shēng dāng zuò',
});

export interface PinyinChar {
  char: string;
  py: string;
  isZh: boolean;
}

interface PinyinAllItem {
  origin: string;
  pinyin: string;
  isZh: boolean;
}

/** 把一行诗拆成「字 + 拼音」序列，标点保留但不标音 */
export function toPinyinChars(line: string): PinyinChar[] {
  const items = pinyin(line, { type: 'all', toneType: 'symbol' }) as unknown as PinyinAllItem[];
  return items.map((item) => ({
    char: item.origin,
    py: item.pinyin,
    isZh: item.isZh,
  }));
}

/** 生成稳定 id：标题 + 作者的无声调拼音 */
export function slugId(title: string, author: string): string {
  const raw = pinyin(`${title}-${author}`, { type: 'array', toneType: 'none' }).join('-');
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
