import { pinyin } from 'pinyin-pro';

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
