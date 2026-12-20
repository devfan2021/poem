// 资产预览页（测试 harness）：18 轮廓（彩色 + 剪影）/ 18 表情 / 48 姿态 / 道具陈设。
// 仅用于本地与 CI 的视觉比对（§7.4 / T05 验收），不属于生产 App。

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PetFigure } from '../../../src/components/pet/PetFigure.tsx';
import {
  PET_OUTLINES,
  PET_EXPRESSION_SETS,
  PET_POSES,
  PET_PROPS,
  PET_DECOR,
  PET_PATTERNS,
  PET_PALETTES,
  expressionOf,
} from '../../../src/data/petVisuals.ts';
import { PET_PERSONALITIES } from '../../../src/data/petPersonalities.ts';
import { PET_STAGES } from '../../../src/lib/pet.ts';
import '../../../src/components/pet/pet.css';

// 资产文件以 Vite 资源 URL 引入（相对路径不会被 bundle 处理，必须走 import）
const assetUrls = import.meta.glob('../../../src/components/pet/assets/*.svg', { eager: true, import: 'default' }) as Record<string, string>;
function assetUrl(file: string): string {
  const hit = Object.entries(assetUrls).find(([path]) => path.endsWith(`/${file}`));
  return hit ? hit[1]! : file;
}

const STAGES = ['fluff', 'curious', 'study', 'recite', 'elegant', 'ease'] as const;
const STAGE_NAME: Record<string, string> = Object.fromEntries(PET_STAGES.map((s) => [s.id, s.name]));

function OutlineCard({ id, personality, stage, silhouette = false, expression = 'default' }: {
  id: string;
  personality: 'curious' | 'calm' | 'lively';
  stage: (typeof STAGES)[number];
  silhouette?: boolean;
  expression?: Parameters<typeof expressionOf>[1];
}) {
  return (
    <div className={`cell ${silhouette ? 'silhouette' : ''}`} data-testid={`${id}-cell`}>
      <PetFigure personality={personality} stage={stage} expression={expression} palette="cinnabar" size={120} className={silhouette ? 'silhouette' : undefined} label={`${personality} ${stage}`} />
      <span className="label">{PET_PERSONALITIES[personality].name} · {STAGE_NAME[stage]}</span>
    </div>
  );
}

export function Preview() {
  return (
    <>
      <h1>小诗鹅视觉资产（T05 预览）</h1>

      <h2>18 组轮廓（彩色）</h2>
      <div className="grid">
        {PET_OUTLINES.map((o) => (
          <OutlineCard key={o.id} id="outline" personality={o.personality} stage={o.stage} />
        ))}
      </div>

      <h2>18 组轮廓（黑剪影 —— §7.2 剪影可辨检查）</h2>
      <div className="grid">
        {PET_OUTLINES.map((o) => (
          <OutlineCard key={`sil-${o.id}`} id="outline-silhouette" personality={o.personality} stage={o.stage} silhouette />
        ))}
      </div>

      <h2>18 组表情（每性格 6 个，跨阶段复用）</h2>
      <div className="grid">
        {PET_EXPRESSION_SETS.map((e) => (
          <div key={e.id} className="cell" data-testid={`${e.id}-cell`}>
            <PetFigure personality={e.personality} stage="study" expression={e.expression} palette="cinnabar" size={110} />
            <span className="label">{PET_PERSONALITIES[e.personality].name} · {e.expression}</span>
          </div>
        ))}
      </div>

      <h2>48 个关键姿态（16 / 性格：4 待机 + 3 摸头 + 3×3 标志动作）</h2>
      <div className="grid">
        {PET_POSES.map((p) => (
          <div key={p.id} className="cell" data-testid={`${p.id}-cell`}>
            <PetFigure personality={p.personality} stage="study" palette="cinnabar" pose={p} size={100} />
            <span className="label">
              {PET_PERSONALITIES[p.personality].name} {p.action}·k{p.key}
            </span>
          </div>
        ))}
      </div>

      <h2>5 件道具 + 8 件陈设（独立 SVG 文件）</h2>
      <div className="grid">
        {[...PET_PROPS, ...PET_DECOR].map((a) => (
          <div key={a.id} className="cell" data-testid={`${a.id}-cell`}>
            <img src={assetUrl(a.file)} width={110} height={80} alt={a.label} data-asset-file={a.file} />
            <span className="label">{a.label}</span>
          </div>
        ))}
      </div>

      <h2>3 套纹样（currentColor 切换）</h2>
      <div className="grid">
        {PET_PATTERNS.map((p) => (
          <div key={p.id} className="cell" data-testid={`${p.id}-cell`}>
            <svg width={120} height={80} viewBox="-50 -20 100 80" fill="#b5462f">
              {p.paths.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </svg>
            <span className="label">{p.label}</span>
          </div>
        ))}
      </div>

      <h2>3 套配色（仅切 CSS 变量）</h2>
      <div className="grid">
        {Object.values(PET_PALETTES).map((pal) => (
          <div key={pal.id} className={`cell ${pal.cssClass}`} data-testid={`palette-${pal.id}-cell`}>
            <PetFigure personality="curious" stage="curious" palette={pal.id} size={110} />
            <span className="label">{pal.label}</span>
          </div>
        ))}
      </div>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Preview />
  </StrictMode>,
);
