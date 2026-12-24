// 小诗鹅视觉资产清单（§7.4 最小美术资产预算 / T05）。
// 架构：独立轮廓（18 组）+ 分层部件（body / neck / head / wing / extra）+ 动作变换复用（48 姿态）。
// 颜色只由 CSS 变量切换（pet.css 三套配色），本文件不写死任何主题色。
//
// 坐标系：每只鹅局部坐标，脚底中心 (0, 0)，向上为 -y；整体约 240 × 260 盒内。
// 画风遵循 G0 确认的手绘基准（docs/design/assets/*.svg）：
// 细灰褐描边 1.6px（--pet-outline）、米白主体（--pet-body）、单层浅灰明暗（--pet-shade）、
// 蓝色椭圆投影（--pet-shadow）、点状眼无高光、柔粉只做情绪点（--pet-blush）。

import type { PetStageId } from '../lib/pet';
import type { PetAccessoryColor, PetTemperament } from './types';

export type PetExpressionId =
  | 'default'
  | 'happy'
  | 'expectant'
  | 'thinking'
  | 'sleepy'
  | 'smug';

export const PET_EXPRESSIONS: PetExpressionId[] = [
  'default',
  'happy',
  'expectant',
  'thinking',
  'sleepy',
  'smug',
];

export const PET_EXPRESSION_LABEL: Record<PetExpressionId, string> = {
  default: '默认',
  happy: '开心',
  expectant: '期待',
  thinking: '思考',
  sleepy: '困倦',
  smug: '得意',
};

/** 动作：idle 待机 / headpat 摸头 / signature 1–3 性格标志动作（L3 / L7 / L10 解锁） */
export type PetActionId =
  | 'idle'
  | 'headpat'
  | 'signature1'
  | 'signature2'
  | 'signature3'
  /** 进化转场专用（运行时合成姿态，不占 §7.4 的 48 关键姿态配额） */
  | 'evolve'
  | 'bloom'; // 回看当前阶段：展翼+柔光（运行时合成，不占 48 姿态预算）

// ---------------------------------------------------------------------------
// 几何构造器：参数化贝塞尔，产出稳定 path 字符串。
// 每个「性格 × 阶段」组合使用不同的参数值，保证 18 组路径互不相同（§7.2 / §7.4）。
// ---------------------------------------------------------------------------

const r = (n: number): number => Math.round(n * 100) / 100;

/** 蛋形身体：脚底 y=0，宽 2w，高 h */
function bodyPath(w: number, h: number): string {
  return `M0 ${-h} C${r(-0.61 * w)} ${-h} ${-w} ${r(-0.73 * h)} ${-w} ${r(-0.42 * h)} C${-w} ${r(-0.13 * h)} ${r(-0.65 * w)} 2 ${r(-0.15 * w)} 2 L${r(0.2 * w)} 2 C${r(0.72 * w)} 2 ${w} ${r(-0.16 * h)} ${w} ${r(-0.42 * h)} C${w} ${r(-0.75 * h)} ${r(0.6 * w)} ${-h} 0 ${-h} Z`;
}

/** 头顶绒层（绒绒期特征） */
function fluffPath(cx: number, top: number, scale = 1): string {
  return `M${r(cx - 6 * scale)} ${top} C${r(cx - 10 * scale)} ${r(top - 13 * scale)} ${r(cx + 3 * scale)} ${r(top - 15 * scale)} ${r(cx + 5 * scale)} ${r(top - 4 * scale)}`;
}

/** 颈：从 (x, topY) 向上 高 h 的窄柱（顶部宽 w） */
function neckPath(x: number, topY: number, w: number, h: number): string {
  const half = w / 2;
  return `M${r(x - half)} ${r(topY)} L${r(x - half + 2)} ${r(topY - h)} L${r(x + half + 2)} ${r(topY - h)} L${r(x + half)} ${r(topY)} Z`;
}

/** 圆头：中心 (cx, cy)，宽 w 高 h 的贝塞尔卵形 */
function headPath(cx: number, cy: number, w: number, h: number): string {
  const x0 = r(cx - w * 0.5);
  const x1 = r(cx + w * 0.5);
  const top = r(cy - h * 0.5);
  const bot = r(cy + h * 0.5);
  return `M${r(cx - w * 0.32)} ${top} C${r(cx + w * 0.04)} ${top} ${x1} ${r(cy - h * 0.22)} ${x1} ${r(cy + h * 0.08)} C${x1} ${r(bot + h * 0.06)} ${r(cx + w * 0.16)} ${bot} ${cx} ${bot} C${r(cx - w * 0.28)} ${bot} ${x0} ${r(cy + h * 0.14)} ${x0} ${r(cy - h * 0.02)} C${x0} ${r(top + h * 0.34)} ${r(cx - w * 0.08)} ${top} ${r(cx - w * 0.32)} ${top} Z`;
}

/** 圆润手绘头（§7.6 / 参考样张）：中心 (cx, cy)，宽 w 高 h，避免旧实现的尖蛋头 */
function roundHeadPath(cx: number, cy: number, w: number, h: number): string {
  const top = r(cy - h / 2);
  const bot = r(cy + h / 2);
  const left = r(cx - w / 2);
  const right = r(cx + w / 2);
  return `M${r(cx)} ${top} C${r(cx + 0.32 * w)} ${top} ${right} ${r(cy - 0.27 * h)} ${right} ${r(cy + 0.02 * h)} C${right} ${r(cy + 0.31 * h)} ${r(cx + 0.28 * w)} ${bot} ${r(cx)} ${bot} C${r(cx - 0.32 * w)} ${bot} ${left} ${r(cy + 0.27 * h)} ${left} ${r(cy - 0.02 * h)} C${left} ${r(cy - 0.27 * h)} ${r(cx - 0.32 * w)} ${top} ${r(cx)} ${top} Z`;
}

/** 圆润手绘身体：底边在 floor，宽 2w 高 h（参考六阶段样张的圆墩比例） */
function roundBodyPath(w: number, h: number, floor = 2): string {
  return `M0 ${-h} C${r(-0.62 * w)} ${-h} ${r(-w)} ${r(-0.69 * h)} ${r(-w)} ${r(-0.375 * h)} C${r(-w)} ${r(-0.0625 * h)} ${r(-0.65 * w)} ${floor} ${r(-0.135 * w)} ${floor} L${r(0.19 * w)} ${floor} C${r(0.68 * w)} ${floor} ${r(w)} ${r(-0.125 * h)} ${r(w)} ${r(-0.375 * h)} C${r(w)} ${r(-0.708 * h)} ${r(0.62 * w)} ${-h} 0 ${-h} Z`;
}

/** 单层浅灰明暗（§7.6）：贴合身体左下，不叠加多层阴影 */
function bodyShadePath(w: number, h: number): string {
  return `M${r(-0.78 * w)} ${r(-0.54 * h)} C${r(-0.89 * w)} ${r(-0.31 * h)} ${r(-0.73 * w)} ${r(-0.06 * h)} ${r(-0.38 * w)} 0 L${r(-0.16 * w)} ${r(0.04 * h)} L${r(-0.19 * w)} ${r(-0.10 * h)} C${r(-0.54 * w)} ${r(-0.17 * h)} ${r(-0.68 * w)} ${r(-0.35 * h)} ${r(-0.62 * w)} ${r(-0.54 * h)} Z`;
}

/** 绒绒期小短翅（参考样张的圆润小鳍，不用尖刺） */
function fluffWingPath(side: -1 | 1, scale = 1, lift = 0): string {
  const s = side;
  return `M${r(70 * s * scale)} ${r(-52 - lift)} C${r(80 * s * scale)} ${r(-44 - lift)} ${r(80 * s * scale)} ${r(-30 - lift)} ${r(70 * s * scale)} ${r(-24 - lift)} C${r(64 * s * scale)} ${r(-32 - lift)} ${r(62 * s * scale)} ${r(-44 - lift)} ${r(70 * s * scale)} ${r(-52 - lift)} Z`;
}

/** 参考样张的举翅（右侧好奇/标志动作） */
function curiousRaiseWingPath(scale = 1): string {
  const s = scale;
  return `M${r(40 * s)} ${r(-92)} C${r(56 * s)} ${r(-100)} ${r(62 * s)} ${r(-116)} ${r(58 * s)} ${r(-130)} C${r(56 * s)} ${r(-138)} ${r(66 * s)} ${r(-140)} ${r(70 * s)} ${r(-132)} C${r(80 * s)} ${r(-110)} ${r(70 * s)} ${r(-90)} ${r(52 * s)} ${r(-82)} Z`;
}

/** 参考样张的抱胸小翅（沉静） */
function calmWingPath(side: -1 | 1, scale = 1): string {
  const s = side * scale;
  return `M${r(72 * s)} ${r(-78)} C${r(60 * s)} ${r(-96)} ${r(40 * s)} ${r(-96)} ${r(32 * s)} ${r(-84)} L${r(34 * s)} ${r(-68)} C${r(44 * s)} ${r(-78)} ${r(58 * s)} ${r(-80)} ${r(68 * s)} ${r(-70)} Z`;
}

/** 曲颈（风雅期）：从身体右侧弯向头下 (topX, topY) */
function curveNeckPath(topX: number, topY: number): string {
  return `M24 -100 C52 -108 66 ${r(topY + 28)} 62 ${r(topY + 18)} L84 ${r(topY + 18)} C${r(topX + 10)} ${r(topY - 14)} 74 -96 40 -84 Z`;
}

/** 举起的翅膀（右侧）：长 len，自身体右上伸出 */
function wingUpPath(scale: number, lift: number): string {
  const s = scale;
  return `M${r(42 * s)} ${r(-96 - lift)} C${r(60 * s)} ${r(-104 - lift)} ${r(68 * s)} ${r(-122 - lift * 2)} ${r(64 * s)} ${r(-140 - lift * 2)} C${r(62 * s)} ${r(-150 - lift * 2)} ${r(72 * s)} ${r(-152 - lift * 2)} ${r(76 * s)} ${r(-144 - lift * 2)} C${r(88 * s)} ${r(-120 - lift * 2)} ${r(78 * s)} ${r(-96 - lift)} ${r(56 * s)} ${r(-86 - lift)} Z`;
}

/** 抱胸翅膀（左 / 右） */
function wingChestPath(side: -1 | 1, scale: number): string {
  const s = scale * side;
  return `M${r(72 * s)} -78 C${r(60 * s)} -96 ${r(40 * s)} -96 ${r(32 * s)} -84 L${r(34 * s)} -68 C${r(44 * s)} -78 ${r(58 * s)} -80 ${r(68 * s)} -70 Z`;
}

/** 展开双翅（侧翼）：跨度 span/2（单侧），上挑 lift */
function wingOpenPath(side: -1 | 1, span: number, lift: number): string {
  const s = side;
  const inner = 56;
  return `M${r(inner * s)} -86 C${r((inner + span * 0.36) * s)} ${r(-92 - lift)} ${r((inner + span * 0.56) * s)} ${r(-110 - lift * 1.6)} ${r((inner + span * 0.64) * s)} ${r(-132 - lift * 1.6)} C${r((inner + span * 0.44) * s)} ${r(-114 - lift)} ${r((inner + span * 0.22) * s)} -106 ${r((inner + span * 0.05) * s)} -106 Z`;
}

/** 小短翅（绒绒期侧边） */
function wingStubPath(side: -1 | 1, scale: number, lift: number): string {
  const s = side;
  return `M${r(70 * s * scale)} ${r(-52 - lift)} C${r(80 * s * scale)} ${r(-44 - lift)} ${r(80 * s * scale)} ${r(-30 - lift)} ${r(70 * s * scale)} ${r(-24 - lift)} C${r(64 * s * scale)} ${r(-32 - lift)} ${r(62 * s * scale)} ${r(-44 - lift)} ${r(70 * s * scale)} ${r(-52 - lift)} Z`;
}

/** 诗囊（好奇期左侧外凸） */
function pouchPath(scale: number): string {
  const s = scale;
  return `M${r(-66 * s)} -78 C${r(-84 * s)} -78 ${r(-94 * s)} -64 ${r(-92 * s)} -46 C${r(-90 * s)} -28 ${r(-74 * s)} -20 ${r(-58 * s)} -26 C${r(-44 * s)} -32 ${r(-40 * s)} -50 ${r(-46 * s)} -64 C${r(-50 * s)} -74 ${r(-56 * s)} -78 ${r(-66 * s)} -78 Z`;
}

/** 横书（身体前方居中，含书脊与书签一条 path） */
function bookPath(scale: number): string {
  const s = scale;
  return `M${r(-34 * s)} ${r(-66 * s)} L${r(58 * s)} ${r(-66 * s)} L${r(58 * s)} ${r(-42 * s)} L${r(-34 * s)} ${r(-42 * s)} Z M12 ${r(-66 * s)} L12 ${r(-42 * s)} M${r(20 * s)} ${r(-66 * s)} L${r(20 * s)} ${r(-50 * s)} L${r(25 * s)} ${r(-55 * s)} L${r(30 * s)} ${r(-50 * s)} L${r(30 * s)} ${r(-66 * s)}`;
}

/** 披肩（吟诗期左下三角） */
function capePath(scale: number): string {
  const s = scale;
  return `M-10 -96 L${r(-84 * s)} -14 L${r(-40 * s)} 2 ${r(16 * s)} -60 Z`;
}

/** 三枚尾羽阶梯（风雅期左侧） */
function tailPaths(scale: number): string[] {
  const s = scale;
  return [
    `M-56 -70 L${r(-108 * s)} -92 L${r(-100 * s)} -112 L${r(-52 * s)} -90 Z`,
    `M-60 -50 L${r(-118 * s)} -58 L${r(-114 * s)} -80 L${r(-56 * s)} -72 Z`,
    `M-58 -30 L${r(-116 * s)} -22 L${r(-112 * s)} 0 L${r(-52 * s)} -8 Z`,
  ];
}

/** 卷轴（风雅期右侧） */
function scrollPath(scale: number): string {
  const s = scale;
  return `M86 ${r(-58 * s)} L${r(144 * s)} ${r(-58 * s)} L${r(144 * s)} ${r(-40 * s)} L86 ${r(-40 * s)} Z`;
}

/** 冠羽（自在期头顶） */
function crownPath(cx: number, top: number, scale: number): string {
  const s = scale;
  return `M${r(cx - 12 * s)} ${top} L${r(cx + s)} ${r(top - 22 * s)} L${r(cx + 12 * s)} ${top} Z`;
}

/** 飘带（自在期 / 活泼派） */
function ribbonPath(scale: number, lift: number): string {
  const s = scale;
  return `M-120 ${r(-150 - lift)} C${r(-70 * s)} ${r(-184 - lift)} ${r(44 * s)} ${r(-188 - lift)} ${r(100 * s)} ${r(-150 - lift)}`;
}

/** 小叶镜（好奇派标志物，举起的手边）：杆 + 镜圈两条 path */
function mirrorPaths(scale: number, lift: number): { stick: string; ring: string } {
  const s = scale;
  const cx = r(92 * s);
  const cy = r(-162 - lift);
  const outer = r(13 * s);
  const inner = r(8 * s);
  return {
    stick: `M70 ${r(-138 - lift)} L${r(82 * s)} ${r(-148 - lift)}`,
    ring: `M${cx - outer} ${cy} A${outer} ${outer} 0 1 0 ${cx + outer} ${cy} A${outer} ${outer} 0 1 0 ${cx - outer} ${cy} Z M${cx - inner} ${cy} A${inner} ${inner} 0 1 1 ${cx + inner} ${cy} A${inner} ${inner} 0 1 1 ${cx - inner} ${cy} Z`,
  };
}

// ---------------------------------------------------------------------------
// 18 组轮廓：6 阶段 × 3 性格
// 身体 / 头 / 翅 / 附加结构各自独立参数化，同一路径不得跨组合复用（§7.2）。
// ---------------------------------------------------------------------------

export interface PetFoot {
  x: number;
  y: number;
  w: number;
  h: number;
  rx: number;
  /** 绕自身中心旋转（活泼派单脚踮起） */
  rotate?: number;
}

export interface PetOutline {
  id: string;
  personality: PetTemperament;
  stage: PetStageId;
  /** 整体倾角（°），以 tiltOrigin 为轴 */
  tilt: number;
  tiltOrigin: [number, number];
  body: string;
  /** 单层浅灰明暗路径（§7.6） */
  shade: string;
  neck: string | null;
  neckCurve: string | null;
  head: string;
  /** 头中心与尺寸（表情按此归一化缩放） */
  headBox: { cx: number; cy: number; w: number; h: number };
  headTilt: number;
  wingL: string;
  wingR: string;
  /** 两枚小圆弧脚（脚层独立于身体倾斜） */
  feet: PetFoot[];
  /** 椭圆投影宽度半径 */
  shadowRx: number;
  /** 附加结构路径（诗囊 / 披肩 / 尾羽 / 冠 / 飘带 / 叶镜 / 书 / 卷轴…） */
  extras: Array<{ kind: string; d: string; accent?: boolean; curve?: boolean; behind?: boolean }>;
}

/** 默认脚：两枚小圆弧脚（参考样张 #D08A45） */
const DEFAULT_FEET: PetFoot[] = [
  { x: -32, y: 4, w: 22, h: 8, rx: 4 },
  { x: 10, y: 4, w: 22, h: 8, rx: 4 },
];

// 三性格的手调差异（细微，保证 18 组路径互异且剪影可辨）
const PERSONALITY_DELTA: Record<
  PetTemperament,
  { dw: number; dh: number; dhW: number; dhH: number; dHeadX: number }
> = {
  curious: { dw: -2, dh: 2, dhW: -2, dhH: 2, dHeadX: 2 },
  calm: { dw: 3, dh: -3, dhW: 2, dhH: 0, dHeadX: 0 },
  lively: { dw: 0, dh: 4, dhW: -1, dhH: 2, dHeadX: 3 },
};

const STAGE_BASE: Record<
  PetStageId,
  {
    bodyW: number;
    bodyH: number;
    neck: number | null;
    neckW: number;
    head: { cx: number; cy: number; w: number; h: number };
    wing: 'stub' | 'up' | 'chest' | 'open' | 'none';
    curveNeck?: boolean;
  }
> = {
  fluff: { bodyW: 74, bodyH: 96, neck: null, neckW: 0, head: { cx: 0, cy: -136, w: 100, h: 96 }, wing: 'stub' },
  curious: { bodyW: 68, bodyH: 110, neck: 42, neckW: 24, head: { cx: 10, cy: -192, w: 64, h: 80 }, wing: 'up' },
  study: { bodyW: 72, bodyH: 108, neck: 32, neckW: 24, head: { cx: 4, cy: -176, w: 78, h: 76 }, wing: 'chest' },
  recite: { bodyW: 68, bodyH: 112, neck: 34, neckW: 24, head: { cx: 6, cy: -182, w: 76, h: 74 }, wing: 'up' },
  elegant: { bodyW: 70, bodyH: 104, neck: 0, neckW: 0, head: { cx: 74, cy: -186, w: 70, h: 66 }, wing: 'none', curveNeck: true },
  ease: { bodyW: 72, bodyH: 118, neck: 30, neckW: 24, head: { cx: 10, cy: -184, w: 88, h: 76 }, wing: 'open' },
};

const STAGES: PetStageId[] = ['fluff', 'curious', 'study', 'recite', 'elegant', 'ease'];
const PERSONALITIES: PetTemperament[] = ['curious', 'calm', 'lively'];

// 各阶段对翅膀姿态的覆盖（§7.3 阶段轮廓特征优先；性格只做幅度与附加物差异）
// 翅膀姿态归属：
// - 阶段层决定「识别性结构」：绒绒无脖颈 / 好奇诗囊 / 学伴横书 / 吟诗披肩 / 风雅尾羽+卷轴 / 自在展翼+冠。
// - 性格层决定「翅膀姿态 + 标志物」，对齐 G0 参考性格图：
//   好奇派 = 举翅 + 小叶镜；沉静派 = 抱胸 + 书；活泼派 = 展翅 + 飘带。
// - 例外（§7.3 最低轮廓差优先）：自在期展翅是阶段轮廓特征，三性格都展翅，
//   仅跨度 / 倾角 / 飘带不同；学伴期的书是阶段结构，三性格都有，避免与抱胸翅冲突。
// 性格对翅膀的整体幅度（细微差异，保证 18 组路径互异）
const PERSONALITY_WING_SCALE: Record<PetTemperament, number> = {
  curious: 0.92,
  calm: 1.0,
  lively: 1.12,
};

const PERSONALITY_WING: Record<PetTemperament, 'up' | 'chest' | 'open'> = {
  curious: 'up',
  calm: 'chest',
  lively: 'open',
};

/** 展翅单侧跨度参数（展翅总宽 = 112 + 1.28 × span） */
const OPEN_SPAN: Record<PetTemperament, Partial<Record<PetStageId, number>>> = {
  curious: { fluff: 60, recite: 96, elegant: 80, ease: 84 },
  calm: { fluff: 66, recite: 104, elegant: 88, ease: 94 },
  lively: { fluff: 78, recite: 118, elegant: 100, ease: 112 },
};

const PERSONALITY_TILT: Record<PetTemperament, number> = {
  curious: -10,
  calm: 0,
  lively: 4,
};

const PERSONALITY_HEAD_TILT: Record<PetTemperament, number> = {
  curious: -8,
  calm: 0,
  lively: 6,
};

/** 前面三级（L1–L4）的第一步形态重制：绒绒期与好奇期，严格对照 §7.1/§7.6 手绘基准。 */
function buildFluffCombo(personality: PetTemperament): PetOutline {
  const spec = {
    curious: {
      bodyW: 72, bodyH: 96, head: { cx: 2, cy: -135, w: 100, h: 94 },
      tilt: -6, tiltOrigin: [0, -40] as [number, number], headTilt: -4,
      wingL: fluffWingPath(-1, 0.92, 0), wingR: fluffWingPath(1, 1.02, 13),
      feet: [{ x: -30, y: 6, w: 22, h: 8, rx: 4 }, { x: 8, y: 6, w: 22, h: 8, rx: 4 }],
      shadowRx: 60,
    },
    calm: {
      bodyW: 76, bodyH: 96, head: { cx: 0, cy: -136, w: 102, h: 96 },
      tilt: 0, tiltOrigin: [0, -40] as [number, number], headTilt: 0,
      wingL: fluffWingPath(-1, 1.0, 0), wingR: fluffWingPath(1, 1.0, 0),
      feet: [{ x: -32, y: 6, w: 22, h: 8, rx: 4 }, { x: 10, y: 6, w: 22, h: 8, rx: 4 }],
      shadowRx: 60,
    },
    lively: {
      bodyW: 74, bodyH: 100, head: { cx: -2, cy: -138, w: 100, h: 96 },
      tilt: 4, tiltOrigin: [0, -50] as [number, number], headTilt: 4,
      wingL: fluffWingPath(-1, 1.18, 10), wingR: fluffWingPath(1, 1.22, 12),
      feet: [{ x: -30, y: 6, w: 22, h: 8, rx: 4, rotate: -10 }, { x: 10, y: 6, w: 22, h: 8, rx: 4 }],
      shadowRx: 62,
    },
  }[personality];
  const headTop = spec.head.cy - spec.head.h / 2;
  return {
    id: `outline-fluff-${personality}`,
    personality,
    stage: 'fluff',
    tilt: spec.tilt,
    tiltOrigin: spec.tiltOrigin,
    body: roundBodyPath(spec.bodyW, spec.bodyH, 4),
    shade: bodyShadePath(spec.bodyW, spec.bodyH),
    neck: null,
    neckCurve: null,
    head: roundHeadPath(spec.head.cx, spec.head.cy, spec.head.w, spec.head.h),
    headBox: { cx: r(spec.head.cx), cy: r(spec.head.cy), w: r(spec.head.w), h: r(spec.head.h) },
    headTilt: spec.headTilt,
    wingL: spec.wingL,
    wingR: spec.wingR,
    feet: spec.feet,
    shadowRx: spec.shadowRx,
    // §7.3 绒绒期：圆身短翅、无大型道具（性格差异只放在轮廓/站姿/小翅膀）
    extras: [{ kind: 'fluff-top', d: fluffPath(spec.head.cx, headTop, 1), curve: true }],
  };
}

function buildCuriousCombo(personality: PetTemperament): PetOutline {
  const spec = {
    curious: {
      bodyW: 68, bodyH: 112, floor: 2, head: { cx: 10, cy: -192, w: 84, h: 80 },
      neck: { x: 9, w: 24, h: 42 },
      tilt: -10, tiltOrigin: [0, -60] as [number, number], headTilt: -2,
      wingL: fluffWingPath(-1, 0.86, 0), wingR: curiousRaiseWingPath(1),
      pouchScale: 1,
      feet: [{ x: -32, y: 4, w: 22, h: 8, rx: 4 }, { x: 10, y: 4, w: 22, h: 8, rx: 4 }],
      shadowRx: 58,
    },
    calm: {
      bodyW: 70, bodyH: 110, floor: 2, head: { cx: 4, cy: -190, w: 82, h: 78 },
      neck: { x: 5, w: 24, h: 40 },
      tilt: -10, tiltOrigin: [0, -60] as [number, number], headTilt: 0,
      wingL: calmWingPath(-1, 1), wingR: calmWingPath(1, 1),
      pouchScale: 1,
      feet: [{ x: -33, y: 4, w: 22, h: 8, rx: 4 }, { x: 10, y: 4, w: 22, h: 8, rx: 4 }],
      shadowRx: 58,
    },
    lively: {
      bodyW: 66, bodyH: 112, floor: 2, head: { cx: 12, cy: -192, w: 82, h: 80 },
      neck: { x: 10, w: 24, h: 42 },
      tilt: -10, tiltOrigin: [0, -60] as [number, number], headTilt: 4,
      wingL: wingOpenPath(-1, 70, 6), wingR: wingOpenPath(1, 70, 6),
      pouchScale: 0.92,
      feet: [{ x: -30, y: 2, w: 22, h: 8, rx: 4, rotate: -12 }, { x: 11, y: 5, w: 22, h: 8, rx: 4 }],
      shadowRx: 60,
    },
  }[personality];
  return {
    id: `outline-curious-${personality}`,
    personality,
    stage: 'curious',
    tilt: spec.tilt,
    tiltOrigin: spec.tiltOrigin,
    body: roundBodyPath(spec.bodyW, spec.bodyH, spec.floor),
    shade: bodyShadePath(spec.bodyW, spec.bodyH),
    neck: neckPath(spec.neck.x, -spec.bodyH + 2, spec.neck.w, spec.neck.h),
    neckCurve: null,
    head: roundHeadPath(spec.head.cx, spec.head.cy, spec.head.w, spec.head.h),
    headBox: { cx: r(spec.head.cx), cy: r(spec.head.cy), w: r(spec.head.w), h: r(spec.head.h) },
    headTilt: spec.headTilt,
    wingL: spec.wingL,
    wingR: spec.wingR,
    feet: spec.feet,
    shadowRx: spec.shadowRx,
    extras: [
      // §7.3 好奇期：诗囊在一侧形成明显外凸（画在身体后方）
      { kind: 'pouch', d: pouchPath(spec.pouchScale), behind: true },
      { kind: 'pouch-strap', d: 'M-52 -96 L-30 -40', accent: true, curve: true },
    ],
  };
}

/** 组装一组轮廓 */
function buildCombo(personality: PetTemperament, stage: PetStageId): PetOutline {
  if (stage === 'fluff') return buildFluffCombo(personality);
  if (stage === 'curious') return buildCuriousCombo(personality);
  const base = STAGE_BASE[stage];
  const d = PERSONALITY_DELTA[personality];
  const bodyW = base.bodyW + d.dw;
  const bodyH = base.bodyH + d.dh;
  const head = {
    cx: base.head.cx + d.dHeadX,
    cy: base.head.cy,
    w: base.head.w + d.dhW,
    h: base.head.h + d.dhH,
  };

  const scale = PERSONALITY_WING_SCALE[personality];
  const lift = personality === 'lively' ? 10 : personality === 'curious' ? 4 : 0;

  // 阶段结构特征（§7.3）：自在期展翅对三性格成立；其余阶段用性格姿态
  const wing = stage === 'ease' ? 'open' : PERSONALITY_WING[personality];

  let wingL: string;
  let wingR: string;
  switch (wing) {
    case 'up':
      wingL = wingStubPath(-1, 0.9, 0); // 左翅贴身
      wingR = wingUpPath(scale, lift);
      break;
    case 'chest':
      wingL = wingChestPath(-1, scale);
      wingR = wingChestPath(1, scale);
      break;
    case 'open':
    default: {
      const span = (OPEN_SPAN[personality][stage] ?? 60) * scale;
      wingL = wingOpenPath(-1, span, lift);
      wingR = wingOpenPath(1, span, lift);
      break;
    }
  }

  const hasBook = stage === 'study' || personality === 'calm';
  const hasMirror = personality === 'curious' && wing === 'up' && !hasBook;
  const hasRibbon = stage === 'ease' || personality === 'lively';

  const extras: PetOutline['extras'] = [];
  if (stage === 'recite') extras.push({ kind: 'cape', d: capePath(scale) });
  if (stage === 'elegant') {
    for (const t of tailPaths(scale)) extras.push({ kind: 'tail', d: t });
    extras.push({ kind: 'scroll', d: scrollPath(scale) });
  }
  if (stage === 'ease') {
    extras.push({ kind: 'crown', d: crownPath(head.cx, head.cy - head.h / 2, scale) });
  }
  if (hasRibbon) extras.push({ kind: 'ribbon', d: ribbonPath(scale, lift), accent: true, curve: true });
  if (hasBook) extras.push({ kind: 'book', d: bookPath(scale) });
  if (hasMirror) {
    const m = mirrorPaths(scale, lift);
    extras.push({ kind: 'mirror-stick', d: m.stick, accent: true, curve: true });
    extras.push({ kind: 'mirror-ring', d: m.ring, accent: true });
  }

  return {
    id: `outline-${stage}-${personality}`,
    personality,
    stage,
    tilt: PERSONALITY_TILT[personality],
    tiltOrigin: [0, -40],
    body: bodyPath(bodyW, bodyH),
    shade: bodyShadePath(bodyW, bodyH),
    neck: base.neck ? neckPath(12, -bodyH + 2, base.neckW, base.neck) : null,
    neckCurve: base.curveNeck ? curveNeckPath(head.cx - 8, head.cy + head.h / 2 - 18) : null,
    head: headPath(head.cx, head.cy, head.w, head.h),
    headBox: { cx: r(head.cx), cy: r(head.cy), w: r(head.w), h: r(head.h) },
    headTilt: PERSONALITY_HEAD_TILT[personality],
    wingL,
    wingR,
    feet: DEFAULT_FEET,
    shadowRx: 58,
    extras,
  };
}

/** §7.4：6 阶段 × 3 性格 = 18 组独立轮廓 */
export const PET_OUTLINES: PetOutline[] = STAGES.flatMap((stage) =>
  PERSONALITIES.map((personality) => buildCombo(personality, stage)),
);

export function outlineOf(personality: PetTemperament, stage: PetStageId): PetOutline {
  return (
    PET_OUTLINES.find((o) => o.personality === personality && o.stage === stage) ??
    PET_OUTLINES[0]!
  );
}

// ---------------------------------------------------------------------------
// 18 组表情：3 性格 × 6 情绪，跨阶段复用（按 headBox 归一化缩放绘制）
// 表情坐标空间：以头中心为原点、头高为 100 的局部系（渲染时缩放）
// ---------------------------------------------------------------------------

export interface PetExpression {
  id: string;
  personality: PetTemperament;
  expression: PetExpressionId;
  /** 眼睛 / 眉 / 喙 / 情绪点路径，head 局部坐标（头高 = 100） */
  paths: Array<{ kind: 'eye' | 'brow' | 'beak' | 'blush' | 'lid'; d: string; accent?: boolean }>;
}

interface FaceSpec {
  personality: PetTemperament;
  expression: PetExpressionId;
  paths: PetExpression['paths'];
}

// 三性格的基础眼型：好奇 = 点眼挑眉；沉静 = 点眼垂睫；活泼 = 弯月眼
// 六个情绪在同一坐标系（头高 100，原点头中心，眼区 y ≈ -18）

const FACES: FaceSpec[] = [
  // ---- 好奇派：点眼 + 挑眉 ----
  {
    personality: 'curious',
    expression: 'default',
    paths: [
      { kind: 'eye', d: 'M-21 -18 a5 5 0 1 0 0.1 0 Z' },
      { kind: 'eye', d: 'M11 -20 a5 5 0 1 0 0.1 0 Z' },
      { kind: 'brow', d: 'M-29 -30 C-24 -38 -16 -38 -11 -33' },
      { kind: 'brow', d: 'M5 -34 C10 -41 18 -41 23 -36' },
      { kind: 'beak', d: 'M-3 -10 L12 -3 L-3 4 L-12 -3 Z', accent: true },
    ],
  },
  {
    personality: 'curious',
    expression: 'happy',
    paths: [
      { kind: 'eye', d: 'M-27 -18 C-22 -26 -13 -26 -8 -18' },
      { kind: 'eye', d: 'M6 -20 C11 -28 20 -28 25 -20' },
      { kind: 'beak', d: 'M-6 -10 L14 -2 L-6 8 L-16 -2 Z', accent: true },
      { kind: 'blush', d: 'M-36 -6 a8 5 0 1 0 0.1 0 Z', accent: true },
      { kind: 'blush', d: 'M20 -8 a8 5 0 1 0 0.1 0 Z', accent: true },
    ],
  },
  {
    personality: 'curious',
    expression: 'expectant',
    paths: [
      { kind: 'eye', d: 'M-21 -22 a6.5 6.5 0 1 0 0.1 0 Z' },
      { kind: 'eye', d: 'M11 -24 a6.5 6.5 0 1 0 0.1 0 Z' },
      { kind: 'brow', d: 'M-30 -34 C-24 -43 -15 -43 -10 -38' },
      { kind: 'brow', d: 'M4 -38 C10 -46 19 -46 25 -41' },
      { kind: 'beak', d: 'M-2 -10 L12 -6 L-2 -2 L-10 -6 Z', accent: true },
    ],
  },
  {
    personality: 'curious',
    expression: 'thinking',
    paths: [
      { kind: 'eye', d: 'M-21 -18 a5 5 0 1 0 0.1 0 Z' },
      { kind: 'lid', d: 'M6 -21 L21 -21' },
      { kind: 'brow', d: 'M-29 -32 C-24 -39 -15 -39 -11 -35' },
      { kind: 'brow', d: 'M6 -36 L22 -34' },
      { kind: 'beak', d: 'M-4 -8 L8 -5 L-4 -2 Z', accent: true },
    ],
  },
  {
    personality: 'curious',
    expression: 'sleepy',
    paths: [
      { kind: 'eye', d: 'M-27 -16 C-22 -10 -13 -10 -8 -16' },
      { kind: 'eye', d: 'M6 -16 C11 -10 20 -10 25 -16' },
      { kind: 'brow', d: 'M-28 -28 C-23 -31 -15 -31 -10 -29' },
      { kind: 'brow', d: 'M7 -28 C12 -31 20 -31 25 -29' },
      { kind: 'beak', d: 'M-4 -6 L8 -3 L-4 0 Z', accent: true },
    ],
  },
  {
    personality: 'curious',
    expression: 'smug',
    paths: [
      { kind: 'eye', d: 'M-21 -17 a5 5 0 1 0 0.1 0 Z' },
      { kind: 'lid', d: 'M-26 -21 L-15 -21' },
      { kind: 'lid', d: 'M5 -21 L20 -18' },
      { kind: 'brow', d: 'M-29 -30 C-23 -37 -14 -37 -10 -34' },
      { kind: 'brow', d: 'M6 -38 L22 -32' },
      { kind: 'beak', d: 'M-6 -8 L12 -2 L-6 4 L-13 -2 Z', accent: true },
    ],
  },

  // ---- 沉静派：点眼 + 平睫，节奏最稳 ----
  {
    personality: 'calm',
    expression: 'default',
    paths: [
      { kind: 'eye', d: 'M-20 -16 a5 5 0 1 0 0.1 0 Z' },
      { kind: 'eye', d: 'M10 -16 a5 5 0 1 0 0.1 0 Z' },
      { kind: 'lid', d: 'M-26 -21 L-13 -21' },
      { kind: 'lid', d: 'M6 -21 L19 -21' },
      { kind: 'beak', d: 'M-2 -8 L10 -3 L-2 2 Z', accent: true },
    ],
  },
  {
    personality: 'calm',
    expression: 'happy',
    paths: [
      { kind: 'eye', d: 'M-26 -14 C-21 -20 -13 -20 -8 -14' },
      { kind: 'eye', d: 'M5 -14 C10 -20 18 -20 23 -14' },
      { kind: 'beak', d: 'M-5 -6 L12 0 L-5 6 Z', accent: true },
      { kind: 'blush', d: 'M-34 -4 a7 4.5 0 1 0 0.1 0 Z', accent: true },
      { kind: 'blush', d: 'M21 -4 a7 4.5 0 1 0 0.1 0 Z', accent: true },
    ],
  },
  {
    personality: 'calm',
    expression: 'expectant',
    paths: [
      { kind: 'eye', d: 'M-20 -18 a6 6 0 1 0 0.1 0 Z' },
      { kind: 'eye', d: 'M10 -18 a6 6 0 1 0 0.1 0 Z' },
      { kind: 'lid', d: 'M-27 -24 L-12 -24' },
      { kind: 'lid', d: 'M5 -24 L20 -24' },
      { kind: 'beak', d: 'M-3 -6 L11 -2 L-3 2 L-9 -2 Z', accent: true },
    ],
  },
  {
    personality: 'calm',
    expression: 'thinking',
    paths: [
      { kind: 'lid', d: 'M-26 -16 L-13 -16' },
      { kind: 'lid', d: 'M6 -16 L19 -16' },
      { kind: 'brow', d: 'M-25 -25 L-12 -25' },
      { kind: 'brow', d: 'M7 -23 L20 -25' },
      { kind: 'beak', d: 'M-3 -6 L7 -4 L-3 -2 Z', accent: true },
    ],
  },
  {
    personality: 'calm',
    expression: 'sleepy',
    paths: [
      { kind: 'eye', d: 'M-25 -14 C-20 -9 -12 -9 -7 -14' },
      { kind: 'eye', d: 'M4 -14 C9 -9 17 -9 22 -14' },
      { kind: 'lid', d: 'M-26 -21 L-13 -21' },
      { kind: 'lid', d: 'M6 -21 L19 -21' },
      { kind: 'beak', d: 'M-3 -4 L8 -2 L-3 0 Z', accent: true },
    ],
  },
  {
    personality: 'calm',
    expression: 'smug',
    paths: [
      { kind: 'lid', d: 'M-26 -15 L-12 -12' },
      { kind: 'lid', d: 'M5 -12 L20 -15' },
      { kind: 'brow', d: 'M-26 -24 L-12 -24' },
      { kind: 'brow', d: 'M6 -25 L20 -22' },
      { kind: 'beak', d: 'M-5 -6 L11 -1 L-5 4 L-11 -1 Z', accent: true },
    ],
  },

  // ---- 活泼派：弯月眼 + 上扬喙 ----
  {
    personality: 'lively',
    expression: 'default',
    paths: [
      { kind: 'eye', d: 'M-26 -14 C-20 -23 -9 -23 -3 -14' },
      { kind: 'eye', d: 'M8 -15 C14 -24 25 -24 31 -15' },
      { kind: 'beak', d: 'M-3 -7 L12 -1 L-3 5 Z', accent: true },
      { kind: 'beak', d: 'M-1 5 L12 7 L-1 11 Z', accent: true },
      { kind: 'blush', d: 'M-35 -4 a7 4 0 1 0 0.1 0 Z', accent: true },
      { kind: 'blush', d: 'M24 -4 a7 4 0 1 0 0.1 0 Z', accent: true },
    ],
  },
  {
    personality: 'lively',
    expression: 'happy',
    paths: [
      { kind: 'eye', d: 'M-28 -14 C-21 -25 -8 -25 -1 -14' },
      { kind: 'eye', d: 'M7 -15 C14 -26 27 -26 34 -15' },
      { kind: 'beak', d: 'M-6 -8 L14 0 L-6 8 Z', accent: true },
      { kind: 'beak', d: 'M-3 8 L14 11 L-3 16 Z', accent: true },
      { kind: 'blush', d: 'M-37 -3 a8 5 0 1 0 0.1 0 Z', accent: true },
      { kind: 'blush', d: 'M25 -3 a8 5 0 1 0 0.1 0 Z', accent: true },
    ],
  },
  {
    personality: 'lively',
    expression: 'expectant',
    paths: [
      { kind: 'eye', d: 'M-19 -18 a6 6 0 1 0 0.1 0 Z' },
      { kind: 'eye', d: 'M11 -19 a6 6 0 1 0 0.1 0 Z' },
      { kind: 'brow', d: 'M-27 -30 C-21 -38 -13 -38 -8 -34' },
      { kind: 'brow', d: 'M7 -31 C13 -39 22 -39 28 -35' },
      { kind: 'beak', d: 'M-4 -6 L12 0 L-4 6 Z', accent: true },
    ],
  },
  {
    personality: 'lively',
    expression: 'thinking',
    paths: [
      { kind: 'eye', d: 'M-26 -14 C-20 -23 -9 -23 -3 -14' },
      { kind: 'lid', d: 'M8 -18 L30 -18' },
      { kind: 'brow', d: 'M-8 -30 C-2 -36 6 -36 12 -32' },
      { kind: 'beak', d: 'M-3 -6 L10 -1 L-3 4 Z', accent: true },
    ],
  },
  {
    personality: 'lively',
    expression: 'sleepy',
    paths: [
      { kind: 'eye', d: 'M-27 -12 C-21 -6 -10 -6 -4 -12' },
      { kind: 'eye', d: 'M8 -12 C14 -6 25 -6 31 -12' },
      { kind: 'beak', d: 'M-2 -4 L10 0 L-2 4 Z', accent: true },
    ],
  },
  {
    personality: 'lively',
    expression: 'smug',
    paths: [
      { kind: 'eye', d: 'M-28 -16 C-21 -27 -8 -27 -1 -16' },
      { kind: 'eye', d: 'M7 -12 C14 -23 27 -23 34 -12' },
      { kind: 'brow', d: 'M-29 -30 C-22 -39 -9 -39 -2 -35' },
      { kind: 'beak', d: 'M-7 -8 L15 1 L-7 10 Z', accent: true },
      { kind: 'beak', d: 'M-3 10 L15 13 L-3 19 Z', accent: true },
    ],
  },
];

/** §7.4：每性格 6 组表情，跨阶段复用 → 18 组 */
export const PET_EXPRESSION_SETS: PetExpression[] = FACES.map((f) => ({
  id: `face-${f.personality}-${f.expression}`,
  personality: f.personality,
  expression: f.expression,
  paths: f.paths,
}));

export function expressionOf(
  personality: PetTemperament,
  expression: PetExpressionId,
): PetExpression {
  return (
    PET_EXPRESSION_SETS.find((e) => e.personality === personality && e.expression === expression) ??
    PET_EXPRESSION_SETS[0]!
  );
}

// ---------------------------------------------------------------------------
// 48 个动作关键姿态：3 性格 × 16（待机 4 + 摸头 3 + 标志动作 I/II/III 各 3）
// 姿态 = 分层 group 的 transform 参考（§7.4），跨阶段复用；
// [rot°, dx, dy]，rot 以部件自身锚点旋转。
// ---------------------------------------------------------------------------

export interface PetPose {
  id: string;
  personality: PetTemperament;
  action: PetActionId;
  /** 同动作内的第几关键帧（1 起） */
  key: number;
  head: [number, number, number];
  wingL: [number, number, number];
  wingR: [number, number, number];
  body: [number, number, number]; // [squashY(1=不变), dx, dy]
  /** 姿态期间切换的表情；null = 保持当前 */
  expression: PetExpressionId | null;
}

interface PoseSpec {
  action: PetActionId;
  key: number;
  head: [number, number, number];
  wingL: [number, number, number];
  wingR: [number, number, number];
  body: [number, number, number];
  expression: PetExpressionId | null;
}

// 每性格 16 个关键姿态（手调）
const POSES: Record<PetTemperament, PoseSpec[]> = {
  curious: [
    // 待机 4：先停顿观察，再轻动
    { action: 'idle', key: 1, head: [0, 0, 0], wingL: [0, 0, 0], wingR: [0, 0, 0], body: [1, 0, 0], expression: 'default' },
    { action: 'idle', key: 2, head: [-4, 0, -2], wingL: [0, 0, 0], wingR: [6, 0, -2], body: [0.99, 0, 0], expression: null },
    { action: 'idle', key: 3, head: [3, 2, 1], wingL: [-4, 0, 0], wingR: [10, 0, -4], body: [0.98, 0, 1], expression: null },
    { action: 'idle', key: 4, head: [-2, -1, 2], wingL: [2, 0, 0], wingR: [4, 0, -1], body: [0.99, 0, 0], expression: null },
    // 摸头 3：往后倚、闭眼受用
    { action: 'headpat', key: 1, head: [-10, -2, 2], wingL: [-6, 0, 0], wingR: [8, 0, 0], body: [0.98, 0, 1], expression: null },
    { action: 'headpat', key: 2, head: [-14, -3, 3], wingL: [-8, 0, 1], wingR: [12, 0, 1], body: [0.97, 0, 2], expression: 'happy' },
    { action: 'headpat', key: 3, head: [-8, -1, 2], wingL: [-4, 0, 0], wingR: [6, 0, 0], body: [0.99, 0, 1], expression: 'smug' },
    // 标志动作 I（L3）：举叶镜观察 —— 停顿 → 前探 → 两连跳预备
    { action: 'signature1', key: 1, head: [6, 3, -2], wingL: [0, 0, 0], wingR: [14, 0, -6], body: [1, 0, 0], expression: 'expectant' },
    { action: 'signature1', key: 2, head: [10, 5, -4], wingL: [0, 0, 0], wingR: [22, 2, -10], body: [0.98, 2, -1], expression: 'expectant' },
    { action: 'signature1', key: 3, head: [6, 2, -2], wingL: [-2, 0, 0], wingR: [12, 0, -4], body: [0.99, 0, 0], expression: 'default' },
    // 标志动作 II（L7）：快速两连跳（先停顿观察的节奏）
    { action: 'signature2', key: 1, head: [0, 0, 0], wingL: [0, 0, 0], wingR: [0, 0, 0], body: [0.96, 0, 2], expression: 'expectant' },
    { action: 'signature2', key: 2, head: [0, 0, -6], wingL: [-10, 0, -2], wingR: [14, 0, -6], body: [1.03, 0, -8], expression: 'happy' },
    { action: 'signature2', key: 3, head: [0, 0, 0], wingL: [0, 0, 0], wingR: [6, 0, -2], body: [0.98, 0, 1], expression: 'default' },
    // 标志动作 III（L10）：叶镜对窗
    { action: 'signature3', key: 1, head: [8, -2, -2], wingL: [0, 0, 0], wingR: [18, -2, -8], body: [1, 0, 0], expression: 'thinking' },
    { action: 'signature3', key: 2, head: [12, -3, -4], wingL: [0, 0, 0], wingR: [26, -3, -12], body: [0.99, -1, -1], expression: 'thinking' },
    { action: 'signature3', key: 3, head: [4, 0, -1], wingL: [0, 0, 0], wingR: [8, 0, -2], body: [1, 0, 0], expression: 'smug' },
  ],
  calm: [
    // 待机 4：慢呼吸，视线稳定
    { action: 'idle', key: 1, head: [0, 0, 0], wingL: [0, 0, 0], wingR: [0, 0, 0], body: [1, 0, 0], expression: 'default' },
    { action: 'idle', key: 2, head: [0, 0, -1], wingL: [2, 0, 0], wingR: [-2, 0, 0], body: [0.99, 0, 0], expression: null },
    { action: 'idle', key: 3, head: [0, 0, 1], wingL: [4, 0, 0], wingR: [-4, 0, 0], body: [0.98, 0, 1], expression: null },
    { action: 'idle', key: 4, head: [0, 0, 0], wingL: [2, 0, 0], wingR: [-2, 0, 0], body: [0.99, 0, 0], expression: null },
    // 摸头 3：微微低头，平稳受用
    { action: 'headpat', key: 1, head: [6, 0, 2], wingL: [3, 0, 1], wingR: [-3, 0, 1], body: [0.98, 0, 1], expression: null },
    { action: 'headpat', key: 2, head: [8, 0, 3], wingL: [5, 0, 1], wingR: [-5, 0, 1], body: [0.97, 0, 2], expression: 'happy' },
    { action: 'headpat', key: 3, head: [3, 0, 1], wingL: [2, 0, 0], wingR: [-2, 0, 0], body: [0.99, 0, 1], expression: 'default' },
    // 标志动作 I（L3）：翻书页（慢三拍）
    { action: 'signature1', key: 1, head: [0, 0, 0], wingL: [-6, 0, -2], wingR: [8, 0, -3], body: [1, 0, 0], expression: 'thinking' },
    { action: 'signature1', key: 2, head: [2, 0, -2], wingL: [-10, 0, -4], wingR: [12, 0, -5], body: [0.99, 0, -1], expression: 'thinking' },
    { action: 'signature1', key: 3, head: [0, 0, 0], wingL: [-4, 0, -1], wingR: [5, 0, -1], body: [1, 0, 0], expression: 'default' },
    // 标志动作 II（L7）：缓慢点头 + 展翼
    { action: 'signature2', key: 1, head: [4, 0, 1], wingL: [-4, 0, 0], wingR: [4, 0, 0], body: [1, 0, 0], expression: null },
    { action: 'signature2', key: 2, head: [7, 0, 3], wingL: [-8, 0, 1], wingR: [8, 0, 1], body: [0.98, 0, 1], expression: 'happy' },
    { action: 'signature2', key: 3, head: [2, 0, 1], wingL: [-2, 0, 0], wingR: [2, 0, 0], body: [0.99, 0, 0], expression: null },
    // 标志动作 III（L10）：合书送递
    { action: 'signature3', key: 1, head: [-3, 1, 0], wingL: [-8, 0, -2], wingR: [10, 0, -3], body: [1, 0, 0], expression: 'expectant' },
    { action: 'signature3', key: 2, head: [-5, 2, -2], wingL: [-12, 0, -4], wingR: [14, 0, -6], body: [0.99, 0, -1], expression: 'expectant' },
    { action: 'signature3', key: 3, head: [0, 0, 0], wingL: [0, 0, 0], wingR: [0, 0, 0], body: [1, 0, 0], expression: 'default' },
  ],
  lively: [
    // 待机 4：三段节拍，翅膀随拍
    { action: 'idle', key: 1, head: [0, 0, 0], wingL: [0, 0, 0], wingR: [0, 0, 0], body: [1, 0, 0], expression: 'default' },
    { action: 'idle', key: 2, head: [-3, 0, -3], wingL: [-8, 0, -2], wingR: [8, 0, -2], body: [1.02, 0, -3], expression: null },
    { action: 'idle', key: 3, head: [2, 0, -5], wingL: [-10, 0, -4], wingR: [10, 0, -4], body: [1.04, 0, -6], expression: null },
    { action: 'idle', key: 4, head: [0, 0, -1], wingL: [-4, 0, -1], wingR: [4, 0, -1], body: [0.99, 0, -1], expression: null },
    // 摸头 3：原地蹦两下
    { action: 'headpat', key: 1, head: [-6, -1, -2], wingL: [-8, 0, -2], wingR: [8, 0, -2], body: [0.97, 0, 2], expression: null },
    { action: 'headpat', key: 2, head: [-8, -2, -6], wingL: [-12, 0, -4], wingR: [12, 0, -4], body: [1.05, 0, -8], expression: 'happy' },
    { action: 'headpat', key: 3, head: [-3, 0, -1], wingL: [-5, 0, -1], wingR: [5, 0, -1], body: [0.99, 0, 1], expression: 'happy' },
    // 标志动作 I（L3）：飘带画弧
    { action: 'signature1', key: 1, head: [5, -2, 0], wingL: [-10, 0, -2], wingR: [12, 0, -4], body: [1, 0, 0], expression: 'expectant' },
    { action: 'signature1', key: 2, head: [9, -4, -5], wingL: [-16, 0, -6], wingR: [20, 0, -9], body: [1.03, 0, -6], expression: 'happy' },
    { action: 'signature1', key: 3, head: [2, 0, -1], wingL: [-4, 0, -1], wingR: [6, 0, -1], body: [0.99, 0, 0], expression: 'default' },
    // 标志动作 II（L7）：三段节拍跳跃
    { action: 'signature2', key: 1, head: [0, 0, -2], wingL: [-8, 0, -2], wingR: [8, 0, -2], body: [0.96, 0, 2], expression: 'expectant' },
    { action: 'signature2', key: 2, head: [0, 0, -8], wingL: [-14, 0, -6], wingR: [14, 0, -6], body: [1.06, 0, -10], expression: 'happy' },
    { action: 'signature2', key: 3, head: [0, 0, -3], wingL: [-6, 0, -2], wingR: [6, 0, -2], body: [0.98, 0, -2], expression: 'default' },
    // 标志动作 III（L10）：飘带 + 落地收势
    { action: 'signature3', key: 1, head: [6, -3, -4], wingL: [-12, 0, -4], wingR: [18, 0, -8], body: [1.03, 0, -5], expression: 'happy' },
    { action: 'signature3', key: 2, head: [3, -1, -8], wingL: [-8, 0, -6], wingR: [12, 0, -10], body: [0.95, 0, -2], expression: 'smug' },
    { action: 'signature3', key: 3, head: [0, 0, 0], wingL: [0, 0, 0], wingR: [0, 0, 0], body: [1, 0, 0], expression: 'default' },
  ],
};

/** §7.4：每性格 16 个关键姿态，三性格合计 48 */
export const PET_POSES: PetPose[] = (Object.keys(POSES) as PetTemperament[]).flatMap((personality) =>
  POSES[personality].map((p) => ({
    ...p,
    personality,
    id: `pose-${personality}-${p.action}-${p.key}`,
  })),
);

export function poseOf(
  personality: PetTemperament,
  action: PetActionId,
  key: number,
): PetPose | null {
  return (
    PET_POSES.find((p) => p.personality === personality && p.action === action && p.key === key) ??
    null
  );
}

// ---------------------------------------------------------------------------
// 姿态插值（T06 动作状态机在关键帧之间逐帧过渡用）
// ---------------------------------------------------------------------------

/** 某一性格的静止姿态（部位零偏移、body 缩放 1） */
export function identityPose(
  personality: PetTemperament,
  action: PetActionId = 'idle',
): PetPose {
  return {
    id: `pose-${personality}-identity`,
    personality,
    action,
    key: 0,
    head: [0, 0, 0],
    wingL: [0, 0, 0],
    wingR: [0, 0, 0],
    body: [1, 0, 0],
    expression: null,
  };
}

/**
 * 线性混合两个姿态。body 第一维是缩放（1 = 不变），其余维度是角度/位移。
 * 表情在 t 跨过 0.5 时切换到目标姿态的表情。
 */
export function lerpPose(a: PetPose, b: PetPose, t: number): PetPose {
  const mix = (x: number[], y: number[]) => {
    const k = Math.max(0, Math.min(1, t));
    return [
      r(x[0] + (y[0] - x[0]) * k),
      r(x[1] + (y[1] - x[1]) * k),
      r(x[2] + (y[2] - x[2]) * k),
    ] as [number, number, number];
  };
  return {
    id: b.id,
    personality: b.personality,
    action: b.action,
    key: b.key,
    head: mix(a.head, b.head),
    wingL: mix(a.wingL, b.wingL),
    wingR: mix(a.wingR, b.wingR),
    body: mix(a.body, b.body),
    expression: t < 0.5 ? a.expression : b.expression,
  };
}

// ---------------------------------------------------------------------------
// 5 组进化转场（§7.4：复用旧、新轮廓与共享光效，不新增整套身体画稿）
// ---------------------------------------------------------------------------

export interface PetTransition {
  id: string;
  from: PetStageId;
  to: PetStageId;
  /** 转场时长（毫秒）；减动效时直接切新轮廓 */
  duration: number;
  /** 光效：由 CSS 变量驱动，不画新资产 */
  glow: 'soft' | 'bloom';
}

export const PET_TRANSITIONS: PetTransition[] = [
  { id: 'evo-fluff-curious', from: 'fluff', to: 'curious', duration: 900, glow: 'soft' },
  { id: 'evo-curious-study', from: 'curious', to: 'study', duration: 900, glow: 'soft' },
  { id: 'evo-study-recite', from: 'study', to: 'recite', duration: 1000, glow: 'soft' },
  { id: 'evo-recite-elegant', from: 'recite', to: 'elegant', duration: 1100, glow: 'bloom' },
  { id: 'evo-elegant-ease', from: 'elegant', to: 'ease', duration: 1200, glow: 'bloom' },
];

export function transitionOf(from: PetStageId, to: PetStageId): PetTransition | null {
  return PET_TRANSITIONS.find((t) => t.from === from && t.to === to) ?? null;
}

// ---------------------------------------------------------------------------
// 手持道具 5 件 / 小院陈设 8 件 / 配饰纹样 3 套 / 配色 3 套
// 道具与陈设为独立 SVG 文件（src/components/pet/assets/），此处登记清单。
// ---------------------------------------------------------------------------

export interface PetAssetRef {
  id: string;
  /** 相对 src/components/pet/assets/ 的文件名（Vite 直接可引用） */
  file: string;
  label: string;
}

/** 手持道具（§7.4：5 件） */
export const PET_PROPS: PetAssetRef[] = [
  { id: 'prop-mirror', file: 'prop-mirror.svg', label: '小叶镜' },
  { id: 'prop-book', file: 'prop-book.svg', label: '书本' },
  { id: 'prop-pouch', file: 'prop-pouch.svg', label: '诗囊' },
  { id: 'prop-sign', file: 'prop-sign.svg', label: '诗签' },
  { id: 'prop-ribbon', file: 'prop-ribbon.svg', label: '飘带' },
];

/** 小院陈设（§7.4：8 件 = 坐垫 / 书桌 / 纸灯 / 窗框 + 四季窗景） */
export const PET_DECOR: PetAssetRef[] = [
  { id: 'decor-cushion', file: 'decor-cushion.svg', label: '坐垫' },
  { id: 'decor-desk', file: 'decor-desk.svg', label: '小书桌' },
  { id: 'decor-lantern', file: 'decor-lantern.svg', label: '纸灯' },
  { id: 'decor-window', file: 'decor-window.svg', label: '窗框' },
  { id: 'decor-window-spring', file: 'decor-window-spring.svg', label: '春景窗' },
  { id: 'decor-window-summer', file: 'decor-window-summer.svg', label: '夏景窗' },
  { id: 'decor-window-autumn', file: 'decor-window-autumn.svg', label: '秋景窗' },
  { id: 'decor-window-winter', file: 'decor-window-winter.svg', label: '冬景窗' },
];

/**
 * 配饰纹样（§7.4：3 套，全部 currentColor，随配饰色变量切换）。
 * 纹样画在 head 局部坐标（头高 100）的小披肩 / 围巾区域。
 */
export interface PetPattern {
  id: string;
  label: string;
  paths: string[];
}

export const PET_PATTERNS: PetPattern[] = [
  {
    id: 'pattern-cloud',
    label: '云纹',
    paths: [
      'M-16 10 C-14 4 -8 4 -6 8 C-2 2 6 2 8 7 C13 5 17 9 15 12 Z',
      'M-30 22 C-28 16 -22 16 -20 20 C-16 14 -8 14 -6 19 C-1 17 3 21 1 24 Z',
      'M4 30 C6 24 12 24 14 28 C18 22 26 22 28 27 Z',
    ],
  },
  {
    id: 'pattern-wave',
    label: '水纹',
    paths: [
      'M-30 12 C-22 6 -14 18 -6 12 C2 6 10 18 18 12 C26 6 34 18 40 12',
      'M-34 26 C-26 20 -18 32 -10 26 C-2 20 6 32 14 26 C22 20 30 32 38 26',
      'M-28 40 C-20 34 -12 46 -4 40 C4 34 12 46 20 40 C28 34 36 46 42 40',
    ],
  },
  {
    id: 'pattern-plum',
    label: '梅纹',
    paths: [
      'M-20 12 a4 4 0 1 0 0.1 0 M-12 8 a4 4 0 1 0 0.1 0 M-16 18 a4 4 0 1 0 0.1 0 M-8 16 a4 4 0 1 0 0.1 0 M-14 12 a2 2 0 1 0 0.1 0',
      'M8 24 a4 4 0 1 0 0.1 0 M16 20 a4 4 0 1 0 0.1 0 M12 30 a4 4 0 1 0 0.1 0 M20 28 a4 4 0 1 0 0.1 0 M16 24 a2 2 0 1 0 0.1 0',
      'M-34 34 C-30 28 -24 30 -22 34 C-18 28 -12 30 -10 34',
    ],
  },
];

/** 三套配色：仅切换 CSS 变量（pet.css），不增加 SVG / PNG 数量 */
export const PET_PALETTES: Record<PetAccessoryColor, { id: PetAccessoryColor; label: string; cssClass: string }> = {
  cinnabar: { id: 'cinnabar', label: '朱砂', cssClass: 'pet-palette-cinnabar' },
  jade: { id: 'jade', label: '青玉', cssClass: 'pet-palette-jade' },
  indigo: { id: 'indigo', label: '黛蓝', cssClass: 'pet-palette-indigo' },
};

/** 完整资产清单（validate / 测试统一入口） */
export const PET_VISUAL_MANIFEST = {
  outlines: PET_OUTLINES,
  expressions: PET_EXPRESSION_SETS,
  poses: PET_POSES,
  transitions: PET_TRANSITIONS,
  props: PET_PROPS,
  decor: PET_DECOR,
  patterns: PET_PATTERNS,
  palettes: Object.values(PET_PALETTES),
} as const;
