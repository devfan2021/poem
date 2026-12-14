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
  当银铮: 'dàng yín zhēng',
  场圃: 'cháng pǔ',
  坚劲: 'jiān jìng',
  去那边: 'qù nǎ biān',
  供耕织: 'gòng gēng zhī',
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
