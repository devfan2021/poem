// 小诗鹅渲染器：纯 SVG 分层（轮廓 + 表情 + 姿态 transform），无 DB / 无定时器。
// 动画时序由 T06 的 usePetMotion hook 驱动；本组件只按给定姿态快照渲染。

import './pet.css';
import type { PetStageId } from '../../lib/pet';
import type { PetAccessoryColor, PetTemperament } from '../../data/types';
import {
  PET_PALETTES,
  PET_PATTERNS,
  expressionOf,
  outlineOf,
  type PetExpressionId,
  type PetPose,
} from '../../data/petVisuals';

export interface PetFigureProps {
  personality: PetTemperament;
  stage: PetStageId;
  expression?: PetExpressionId;
  palette: PetAccessoryColor;
  pattern?: string | null;
  /** 当前姿态快照（分层 transform）；null = 基准姿态 */
  pose?: PetPose | null;
  /** 渲染宽度（px） */
  size?: number;
  className?: string;
  label?: string;
}

export function PetFigure({
  personality,
  stage,
  expression = 'default',
  palette,
  pattern,
  pose = null,
  size = 180,
  className,
  label,
}: PetFigureProps) {
  const outline = outlineOf(personality, stage);
  const face = expressionOf(personality, pose?.expression ?? expression);
  const patternDef = pattern ? patternPaths(pattern) : null;

  const [hRot, hDx, hDy] = pose?.head ?? [0, 0, 0];
  const [wlRot, wlDx, wlDy] = pose?.wingL ?? [0, 0, 0];
  const [wrRot, wrDx, wrDy] = pose?.wingR ?? [0, 0, 0];
  const [squashY, bDx, bDy] = pose?.body ?? [1, 0, 0];

  const { cx, cy, w } = outline.headBox;
  const faceScale = (w / 100).toFixed(3);

  const accentClass = (e: { accent?: boolean; curve?: boolean }) =>
    e.accent ? (e.curve ? 'pet-accent-stroke' : 'pet-accent-fill') : 'pet-feature pf-stroke';

  return (
    <svg
      className={`pet-figure ${PET_PALETTES[palette].cssClass} ${className ?? ''}`}
      width={size}
      height={(size * 250) / 260}
      viewBox="-130 -240 260 250"
      role="img"
      aria-label={label ?? '小诗鹅'}
      data-personality={personality}
      data-stage={stage}
      data-expression={pose?.expression ?? expression}
    >
      {/* 地面投影（结构色，不随配饰变化） */}
      <ellipse cx="0" cy="10" rx="86" ry="12" fill="var(--pet-shadow)" />

      {/* 身体组：姿态 squash 以脚底为轴 */}
      <g transform={`translate(${bDx} ${bDy}) scale(1 ${squashY}) rotate(${outline.tilt} 0 -40)`}>
        {/* 翅膀（身体后方轮廓） */}
        <g
          className="pf-anim pf-wing-l"
          transform={`translate(${wlDx} ${wlDy}) rotate(${wlRot} -55 -70)`}
        >
          <path d={outline.wingL} className="pf-body pf-stroke" />
        </g>
        <g
          className="pf-anim pf-wing-r"
          transform={`translate(${wrDx} ${wrDy}) rotate(${wrRot} 55 -70)`}
        >
          <path d={outline.wingR} className="pf-body pf-stroke" />
        </g>

        {/* 身体与颈 */}
        <path d={outline.body} className="pf-body pf-stroke" />
        {outline.neck && <path d={outline.neck} className="pf-body pf-stroke" />}
        {outline.neckCurve && <path d={outline.neckCurve} className="pf-body pf-stroke" />}

        {/* 附加结构（披肩 / 尾羽 / 卷轴 / 冠 / 绒层…） */}
        {outline.extras.map((e, i) => (
          <path key={`${e.kind}-${i}`} d={e.d} className={`${accentClass(e)} pf-stroke`} />
        ))}

        {/* 头（姿态旋转 + 表情 + 纹样随头） */}
        <g
          className="pf-anim pf-head"
          transform={`translate(${hDx} ${hDy}) rotate(${outline.headTilt + hRot} ${cx} ${cy})`}
        >
          <path d={outline.head} className="pf-body pf-stroke" />
          {patternDef && (
            <g
              transform={`translate(${cx} ${cy}) scale(${faceScale} ${faceScale})`}
              fill="var(--pet-accent)"
              opacity={0.5}
            >
              {patternDef.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
          )}
          <g transform={`translate(${cx} ${cy}) scale(${faceScale} ${faceScale})`}>
            {face.paths.map((p, i) =>
              p.kind === 'blush' ? (
                <path key={i} d={p.d} fill="var(--pet-blush)" />
              ) : p.kind === 'beak' ? (
                <path key={i} d={p.d} className="pet-accent-fill pf-stroke" stroke="var(--pet-beak-dark)" />
              ) : (
                <path key={i} d={p.d} className="pet-ink" />
              ),
            )}
          </g>
        </g>
      </g>
    </svg>
  );
}

/** 纹样 path 查找（避免在组件里写死图案） */
function patternPaths(id: string): string[] | null {
  const p = PET_PATTERNS.find((x) => x.id === id);
  return p ? p.paths : null;
}
