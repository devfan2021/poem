// PetAvatar：小诗鹅外观组件（T06）。
// 只接收展示型 props（性格 / 阶段 / 表情 / 动作快照 / 配色 / 纹样 / 动效开关），
// 不读取数据库、不持有定时器——动作时序由 usePetInteraction 的快照驱动。

import type { PetAccessoryColor, PetTemperament } from '../../data/types';
import type { PetStageId } from '../../lib/pet';
import type { MotionSnapshot } from '../../lib/petMotion';
import type { PetExpressionId } from '../../data/petVisuals';
import { PetFigure } from './PetFigure';


export interface PetAvatarProps {
  personality: PetTemperament;
  stage: PetStageId;
  expression: PetExpressionId;
  palette: PetAccessoryColor;
  pattern?: string | null;
  /** usePetInteraction 返回的动作快照；null = 静止基准姿态 */
  motion?: MotionSnapshot | null;
  /** 减动效（系统 或 应用级）：呼吸 / 眨眼不再叠加 */
  reducedMotion?: boolean;
  size?: number;
  className?: string;
  label?: string;
}

export function PetAvatar({
  personality,
  stage,
  expression,
  palette,
  pattern,
  motion = null,
  reducedMotion = false,
  size = 180,
  className,
  label,
}: PetAvatarProps) {
  return (
    <PetFigure
      personality={personality}
      stage={stage}
      expression={expression}
      palette={palette}
      pattern={pattern}
      pose={motion?.pose ?? null}
      blinking={motion?.blinking && !reducedMotion}
      particles={motion?.particles ?? undefined}
      glow={motion?.glow ?? null}
      size={size}
      className={className}
      label={label ?? `小诗鹅（${personality}）`}
    />
  );
}
