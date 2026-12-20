// 资产预览页（测试 harness）：18 轮廓（彩色 + 剪影）/ 18 表情 / 48 姿态 / 道具陈设。
// 仅用于本地与 CI 的视觉比对（§7.4 / T05 验收），不属于生产 App。

import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { PetFigure } from '../../../src/components/pet/PetFigure.tsx';
import { PetAvatar } from '../../../src/components/pet/PetAvatar.tsx';
import { usePetInteraction } from '../../../src/hooks/usePetInteraction.ts';
import type { PetTemperament } from '../../../src/data/types.ts';
import type { PetStageId } from '../../../src/lib/pet.ts';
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
const PERSONALITIES = ['curious', 'calm', 'lively'] as const;

/** 动作演示：usePetInteraction 驱动 PetAvatar（T06 复核用） */
function MotionDemo() {
  const [personality, setPersonality] = useState<PetTemperament>('curious');
  const [stage, setStage] = useState<PetStageId>('fluff');
  const [reduced, setReduced] = useState(false);
  // 默认静止（保证 e2e transform 比对确定）；勾选后演示小院呼吸
  const [idle, setIdle] = useState(false);
  const { snapshot, play, reducedMotion } = usePetInteraction({
    personality,
    stage,
    appReducedMotion: reduced,
    idleMotion: idle,
    onStageChange: setStage,
  });
  const stageIdx = (STAGES as readonly string[]).indexOf(stage);
  const next = stageIdx < STAGES.length - 1 ? STAGES[stageIdx + 1] : null;
  return (
    <div className="cell" data-testid="motion-demo" style={{ flexWrap: 'wrap', maxWidth: 520 }}>
      <PetAvatar
        personality={personality}
        stage={stage}
        expression="default"
        palette="cinnabar"
        motion={snapshot}
        reducedMotion={reducedMotion}
        size={200}
      />
      <div style={{ fontSize: 12 }}>
        动作: <b data-testid="motion-kind">{snapshot.kind}</b> · 阶段: <b data-testid="motion-stage">{stage}</b>
        {reducedMotion ? ' · 减动效' : ''}
      </div>
      <div className="grid" style={{ padding: 0, margin: '6px 0' }}>
        <button data-testid="play-headpat" onClick={() => play('headpat')}>摸头</button>
        <button data-testid="play-sig1" onClick={() => play('signature1')}>标志动作 I</button>
        <button data-testid="play-sig2" onClick={() => play('signature2')}>标志动作 II</button>
        <button data-testid="play-sig3" onClick={() => play('signature3')}>标志动作 III</button>
        <button data-testid="play-evolve" disabled={!next} onClick={() => next && play('evolve', next)}>
          进化 → {next ? STAGE_NAME[next] : '已满级'}
        </button>
      </div>
      <div style={{ fontSize: 12, display: 'flex', gap: 12 }}>
        <label>
          性格{' '}
          <select data-testid="motion-personality" value={personality} onChange={(e) => setPersonality(e.target.value as PetTemperament)}>
            {PERSONALITIES.map((p) => (
              <option key={p} value={p}>
                {PET_PERSONALITIES[p].name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input type="checkbox" data-testid="motion-reduced" checked={reduced} onChange={(e) => setReduced(e.target.checked)} /> 应用级减动效
        </label>
        <label>
          <input type="checkbox" data-testid="motion-idle" checked={idle} onChange={(e) => setIdle(e.target.checked)} /> 呼吸
        </label>
      </div>
    </div>
  );
}

/** 每阶段一个独立机器：播放标志动作 I（T06「每阶段至少一个完整标志动作」） */
function StageSigFigure({ stage, personality = 'calm' }: { stage: PetStageId; personality?: PetTemperament }) {
  const { snapshot, play } = usePetInteraction({ personality, stage, idleMotion: false });
  return (
    <div className="cell" data-testid={`stagesig-${stage}-cell`}>
      <PetAvatar personality={personality} stage={stage} expression="default" palette="cinnabar" motion={snapshot} size={110} />
      <button data-testid={`stagesig-${stage}-play`} onClick={() => play('signature1')}>
        播放标志动作
      </button>
      <span className="label" data-testid={`stagesig-${stage}-kind`}>
        {STAGE_NAME[stage]} · {snapshot.kind}
      </span>
    </div>
  );
}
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
      <h1>小诗鹅视觉资产（T05/T06 预览）</h1>

      <h2>动作状态机演示（T06）</h2>
      <div className="grid">
        <MotionDemo />
      </div>

      <h2>六阶段标志动作（每阶段独立机器）</h2>
      <div className="grid">
        {STAGES.map((st) => (
          <StageSigFigure key={st} stage={st} />
        ))}
      </div>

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
