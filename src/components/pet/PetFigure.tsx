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
import type { PetParticle } from '../../lib/petMotion';

export interface PetFigureProps {
  personality: PetTemperament;
  stage: PetStageId;
  expression?: PetExpressionId;
  palette: PetAccessoryColor;
  pattern?: string | null;
  /** 当前姿态快照（分层 transform）；null = 基准姿态 */
  pose?: PetPose | null;
  /** 呼吸 / 眨眼 / 粒子等一次性表现层（由 usePetInteraction 快照驱动） */
  blinking?: boolean;
  particles?: PetParticle[];
  /** 进化转场光效 */
  glow?: 'soft' | 'bloom' | null;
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
  blinking = false,
  particles,
  glow = null,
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

  const accentClass = (e: { kind: string; accent?: boolean; curve?: boolean }) =>
    e.kind === 'pouch'
      ? 'pf-body pf-stroke'
      : e.accent
        ? e.curve
          ? 'pet-accent-stroke'
          : 'pet-accent-fill'
        : 'pet-feature pf-stroke';
  const behindExtras = outline.extras.filter((e) => e.behind);
  const frontExtras = outline.extras.filter((e) => !e.behind);

  return (
    <svg
      className={`pet-figure ${PET_PALETTES[palette].cssClass} ${className ?? ''}`}
      width={size}
      height={(size * 270) / 260}
      viewBox="-130 -240 260 270"
      role="img"
      aria-label={label ?? '小诗鹅'}
      data-personality={personality}
      data-stage={stage}
      data-expression={pose?.expression ?? expression}
    >
      {/* 地面投影（§7.6：单个蓝色椭圆 #C9D6E8，不叠加多层阴影） */}
      <ellipse cx="0" cy="12" rx={outline.shadowRx} ry="8" fill="var(--pet-shadow)" opacity="0.5" />

      {/* 进化转场光效（CSS 变量驱动的颜色） */}
      {glow && (
        <circle
          cx="0"
          cy="-80"
          r={glow === 'bloom' ? 120 : 95}
          className={`pet-glow pet-glow-${glow}`}
          fill="var(--pet-accent)"
        />
      )}

      {/* 身体组：姿态 squash 以脚底为轴 */}
      <g
        transform={`translate(${bDx} ${bDy}) scale(1 ${squashY}) rotate(${outline.tilt} ${outline.tiltOrigin[0]} ${outline.tiltOrigin[1]})`}
      >
        {/* 身体后方的附加结构（如好奇期诗囊） */}
        {behindExtras.map((e, i) => (
          <path key={`behind-${e.kind}-${i}`} d={e.d} className={accentClass(e)} />
        ))}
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
        {outline.shade && <path d={outline.shade} className="pf-shade" />}
        {outline.neck && <path d={outline.neck} className="pf-body pf-stroke" />}
        {outline.neckCurve && <path d={outline.neckCurve} className="pf-body pf-stroke" />}

        {/* 附加结构（披肩 / 尾羽 / 卷轴 / 冠 / 绒层…） */}
        {frontExtras.map((e, i) => (
          <path key={`${e.kind}-${i}`} d={e.d} className={accentClass(e)} />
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
          <g transform={`translate(${cx} ${cy}) scale(${faceScale} ${faceScale}) translate(0 12)`}>
            {blinking && (
              <g className="pet-ink">
                <path d="M-30 -6 Q-22 2 -14 -6" fill="none" />
                <path d="M14 -6 Q22 2 30 -6" fill="none" />
              </g>
            )}
            {face.paths.map((p, i) =>
              p.kind === 'blush' ? (
                <path key={i} d={p.d} className="pf-blush" fill="var(--pet-blush)" opacity={0.7} />
              ) : p.kind === 'beak' ? (
                <path key={i} d={p.d} className="pet-accent-fill pf-stroke" stroke="var(--pet-outline)" />
              ) : (
                <path key={i} d={p.d} className="pet-ink" />
              ),
            )}
          </g>
        </g>

        {/* 一次性粒子（进化 / 庆祝） */}
        {particles && particles.length > 0 && (
          <g>
            {particles.map((pt) => (
              <circle
                key={pt.id}
                cx={pt.x}
                cy={pt.y}
                r={3 + 2 * (pt.age / pt.life)}
                fill="var(--pet-accent)"
                opacity={Math.max(0, 1 - pt.age / pt.life) * 0.8}
              />
            ))}
          </g>
        )}
      </g>

      {/* 脚层：两枚小圆弧脚，不随身体倾角旋转（§7.6 / §8.2 feet 图层） */}
      <g className="pf-feet" transform={`translate(${bDx} ${bDy})`}>
        {outline.feet.map((f, i) => (
          <rect
            key={i}
            x={f.x}
            y={f.y}
            width={f.w}
            height={f.h}
            rx={f.rx}
            fill="var(--pet-feet)"
            transform={
              f.rotate
                ? `rotate(${f.rotate} ${f.x + f.w / 2} ${f.y + f.h / 2})`
                : undefined
            }
          />
        ))}
      </g>
    </svg>
  );
}

/** 纹样 path 查找（避免在组件里写死图案） */
function patternPaths(id: string): string[] | null {
  const p = PET_PATTERNS.find((x) => x.id === id);
  return p ? p.paths : null;
}
