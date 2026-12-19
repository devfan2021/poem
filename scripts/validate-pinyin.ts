// 校验逐字拼音里的多音字：诗句语境下必须读对，防止 pinyin-pro 默认读音带偏孩子。
// 运行：npx tsx scripts/validate-pinyin.ts

import { seedPoems } from '../src/data/seedPoems';
import type { PinyinChar } from '../src/lib/pinyin';
import { toPinyinChars } from '../src/lib/pinyin';

interface PinyinCase {
  line: string;
  phrase: string;
  py: string;
}

const CASES: PinyinCase[] = [
  // 为：动词「是 / 做 / 作为」读 wéi，介词「因为 / 为了」读 wèi
  { line: '此地一为别，', phrase: '为别', py: 'wéi bié' },
  { line: '死亦为鬼雄。', phrase: '为鬼雄', py: 'wéi guǐ xióng' },
  { line: '独在异乡为异客，', phrase: '为异客', py: 'wéi yì kè' },
  { line: '无为在歧路，', phrase: '为在', py: 'wéi zài' },
  { line: '为有暗香来。', phrase: '为有', py: 'wèi yǒu' },
  { line: '为有源头活水来。', phrase: '为有', py: 'wèi yǒu' },
  { line: '为谁辛苦为谁甜？', phrase: '为谁', py: 'wèi shuí' },
  // 朝：早晨读 zhāo，朝代 / 朝向读 cháo
  { line: '朝辞白帝彩云间，', phrase: '朝辞', py: 'zhāo cí' },
  { line: '渭城朝雨浥轻尘，', phrase: '朝雨', py: 'zhāo yǔ' },
  { line: '装点此关山，今朝更好看。', phrase: '今朝', py: 'jīn zhāo' },
  { line: '我言秋日胜春朝。', phrase: '春朝', py: 'chūn zhāo' },
  { line: '青青园中葵，朝露待日晞。', phrase: '朝露', py: 'zhāo lù' },
  { line: '南朝四百八十寺，', phrase: '南朝', py: 'nán cháo' },
  // 还：返回读 huán，仍然读 hái
  { line: '万里长征人未还。', phrase: '未还', py: 'wèi huán' },
  { line: '不破楼兰终不还。', phrase: '不还', py: 'bù huán' },
  { line: '千里江陵一日还。', phrase: '日还', py: 'rì huán' },
  { line: '待到重阳日，还来就菊花。', phrase: '还来', py: 'huán lái' },
  { line: '明月何时照我还？', phrase: '我还', py: 'wǒ huán' },
  { line: '白日放歌须纵酒，青春作伴好还乡。', phrase: '还乡', py: 'huán xiāng' },
  { line: '春去花还在，', phrase: '还在', py: 'hái zài' },
  { line: '千磨万击还坚劲，', phrase: '还坚', py: 'hái jiān' },
  // 重：层叠 / 再次读 chóng，重量 / 浓重读 zhòng
  { line: '山重水复疑无路，', phrase: '山重', py: 'shān chóng' },
  { line: '我劝天公重抖擞，', phrase: '重抖', py: 'chóng dǒu' },
  { line: '轻舟已过万重山。', phrase: '万重', py: 'wàn chóng' },
  { line: '晓看红湿处，花重锦官城。', phrase: '花重', py: 'huā zhòng' },
  { line: '待到重阳日，还来就菊花。', phrase: '重阳', py: 'chóng yáng' },
  // 行：行走 / 流动读 xíng，行列读 háng
  { line: '此日中流自在行。', phrase: '在行', py: 'zài xíng' },
  { line: '一行白鹭上青天。', phrase: '一行', py: 'yì háng' },
  // 应：应当读 yīng，应答读 yìng
  { line: '嫦娥应悔偷灵药，', phrase: '应悔', py: 'yīng huǐ' },
  { line: '应怜屐齿印苍苔，', phrase: '应怜', py: 'yīng lián' },
  { line: '怕得鱼惊不应人。', phrase: '应人', py: 'yìng rén' },
  // 弹：子弹 / 弹丸读 dàn，弹奏读 tán
  { line: '当年鏖战急，弹洞前村壁。', phrase: '弹洞', py: 'dàn dòng' },
  { line: '弹琴复长啸。', phrase: '弹琴', py: 'tán qín' },
  // 曲：弯曲读 qū，歌曲读 qǔ
  { line: '曲项向天歌。', phrase: '曲项', py: 'qū xiàng' },
  { line: '此夜曲中闻折柳，', phrase: '曲中', py: 'qǔ zhōng' },
  // 兴尽：兴致读 xìng
  { line: '兴尽晚回舟，', phrase: '兴尽', py: 'xìng jìn' },
  // 没：淹没 / 盖过读 mò
  { line: '浅草才能没马蹄。', phrase: '没马', py: 'mò mǎ' },
  { line: '出没风波里。', phrase: '出没', py: 'chū mò' },
  // 塞：边塞 / 地名读 sài
  { line: '征蓬出汉塞，', phrase: '汉塞', py: 'hàn sài' },
  { line: '西塞山前白鹭飞，', phrase: '西塞', py: 'xī sài' },
  // 将：将军读 jiàng
  { line: '但使龙城飞将在，', phrase: '飞将', py: 'fēi jiàng' },
  // 燕：燕然 / 燕山读 yān，燕子读 yàn
  { line: '都护在燕然。', phrase: '燕然', py: 'yān rán' },
  { line: '泥融飞燕子，', phrase: '燕子', py: 'yàn zi' },
  // 都：都城读 dū，全都读 dōu
  { line: '绝胜烟柳满皇都。', phrase: '皇都', py: 'huáng dū' },
  { line: '怪生无雨都张伞，', phrase: '都张', py: 'dōu zhāng' },
  // 降：投降 / 降服读 xiáng，降落 / 降下读 jiàng
  { line: '梅雪争春未肯降，', phrase: '肯降', py: 'kěn xiáng' },
  { line: '受降城外月如霜。', phrase: '受降', py: 'shòu xiáng' },
  { line: '不拘一格降人才。', phrase: '降人', py: 'jiàng rén' },
  // 种：播种读 zhòng
  { line: '春种一粒粟，', phrase: '春种', py: 'chūn zhòng' },
  { line: '也傍桑阴学种瓜。', phrase: '种瓜', py: 'zhòng guā' },
  // 骑：骑兵读 jì（教材旧读，与「轻骑」一致）
  { line: '萧关逢候骑，', phrase: '候骑', py: 'hòu jì' },
  { line: '欲将轻骑逐，', phrase: '轻骑', py: 'qīng jì' },
  { line: '牧童骑黄牛，', phrase: '骑黄', py: 'qí huáng' },
  // 现代教材注音：斜读 xié，衰读 shuāi
  { line: '远上寒山石径斜，', phrase: '径斜', py: 'jìng xié' },
  { line: '乡音无改鬓毛衰。', phrase: '毛衰', py: 'máo shuāi' },
  // 只：副词「只」读 zhǐ
  { line: '只在此山中，', phrase: '只在', py: 'zhǐ zài' },
  { line: '只缘身在此山中。', phrase: '只缘', py: 'zhǐ yuán' },
  { line: '只留清气满乾坤。', phrase: '只留', py: 'zhǐ liú' },
  { line: '俏也不争春，只把春来报。', phrase: '只把', py: 'zhǐ bǎ' },
  { line: '钟山只隔数重山。', phrase: '只隔', py: 'zhǐ gé' },
  { line: '红军不怕远征难，万水千山只等闲。', phrase: '只等', py: 'zhǐ děng' },
  // 了：完成读 liǎo
  { line: '才了蚕桑又插田。', phrase: '才了', py: 'cái liǎo' },
  // 少：年少读 shào
  { line: '少小离家老大回，', phrase: '少小', py: 'shào xiǎo' },
  // 当：应当读 dāng（「当作」读 dàng，「当银钲」即取此义）
  { line: '生当作人杰，', phrase: '生当', py: 'shēng dāng' },
  { line: '彩丝穿取当银钲。', phrase: '取当', py: 'qǔ dàng' },
];

const allLines = new Set<string>();
seedPoems.forEach((poem) => poem.lines.forEach((line) => allLines.add(line)));

const errors: string[] = [];
const findChars = (chars: PinyinChar[], phrase: string): PinyinChar[] | null => {
  const han = chars.filter((c) => c.isZh);
  for (let i = 0; i + phrase.length <= han.length; i += 1) {
    if (han.slice(i, i + phrase.length).map((c) => c.char).join('') === phrase) {
      return han.slice(i, i + phrase.length);
    }
  }
  return null;
};

CASES.forEach(({ line, phrase, py }) => {
  if (!allLines.has(line)) {
    errors.push(`诗库里找不到这一行（校验用例写错了？）：${line}`);
    return;
  }
  const found = findChars(toPinyinChars(line), phrase);
  if (!found) {
    errors.push(`「${line}」里找不到「${phrase}」`);
    return;
  }
  const actual = found.map((c) => c.py).join(' ');
  if (actual !== py) {
    errors.push(`「${line}」的「${phrase}」应读 ${py}，实际是 ${actual}`);
  }
});

if (errors.length > 0) {
  console.error(`❌ 多音字校验失败 ${errors.length} 条：`);
  errors.forEach((error) => console.error(`  - ${error}`));
  process.exit(1);
}

console.log(`✅ 多音字校验通过：${CASES.length} 条诗句注音全部正确`);
