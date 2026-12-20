// 小诗鹅 SVG 资产 URL 解析（T05 资产、T13 奖励预览共用）。
// 按「源文件相对路径键」匹配，不受构建 hash 与小文件 data-URI 内联影响。
import { PET_DECOR, PET_PROPS, type PetAssetRef } from '../../data/petVisuals';

const ALL_FILES: PetAssetRef[] = [...PET_DECOR, ...PET_PROPS];

const ASSETS = import.meta.glob('./assets/*.svg', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const FILE_INDEX = new Map<string, string>();
for (const [key, url] of Object.entries(ASSETS)) {
  const file = key.split('/').pop();
  if (file) FILE_INDEX.set(file, url);
}

export function petAssetUrl(itemId: string): string | null {
  const ref = ALL_FILES.find((r) => r.id === itemId);
  if (!ref) return null;
  return FILE_INDEX.get(ref.file) ?? null;
}
