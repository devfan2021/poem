// T13：升级反馈与满级纪念。
// - PetRewardSummary：进入小院时合并展示「尚未查看的等级变化」（一张卡，跨级不连播）；
//   每个奖励给出真实资产预览（进化 → 新轮廓；陈设 → 物件图；纹样 → 戴纹样的图）；
//   可跳过 / 可重看（跳过动画不影响使用）。
// - PetCommemoration：L12 本地成长纪念页（纯展示，不写任何表）。
import {
  PET_LEVEL_REWARDS,
  PET_STAGES,
  petStageOfLevel,
  type PetReward,
  type PetStageId,
} from '../../lib/pet';
import type { PetAccessoryColor, PetTemperament } from '../../data/types';
import { PET_PATTERNS } from '../../data/petVisuals';
import { PetAvatar } from './PetAvatar';
import { petAssetUrl } from './petAssets';

/** 进化奖励 → 该等级对应的阶段（真实新轮廓预览） */
function evolutionStageOf(reward: PetReward): PetStageId | null {
  if (reward.kind !== 'evolution') return null;
  // 五个进化奖励固定对应 L3/5/7/9/11 的阶段
  for (const [level, rewards] of Object.entries(PET_LEVEL_REWARDS)) {
    if (rewards.some((r) => r.id === reward.id)) {
      return petStageOfLevel(Number(level)).id;
    }
  }
  return null;
}

/** 陈设 / 场景类奖励 → 对应陈设资产 ID（真实物件图） */
const DECOR_BY_REWARD: Record<string, string> = {
  'poem-pouch': 'prop-pouch',
  cushion: 'decor-cushion',
  desk: 'decor-desk',
  window: 'decor-window',
  'garden-corner': 'decor-window-autumn',
  lantern: 'decor-lantern',
};

interface PreviewProps {
  reward: PetReward;
  personality: PetTemperament;
  palette: PetAccessoryColor;
  pattern: string | null;
}

/** 单个奖励的真实内容预览（进化出新轮廓 / 陈设出物件 / 纹样上身体） */
export function RewardPreview({ reward, personality, palette, pattern }: PreviewProps) {
  const stage = evolutionStageOf(reward);
  if (stage) {
    return (
      <PetAvatar
        personality={personality}
        stage={stage}
        expression="happy"
        palette={palette}
        pattern={pattern}
        size={96}
        label={reward.label}
        className="pet-reward-preview-figure"
      />
    );
  }
  const decorId = DECOR_BY_REWARD[reward.id];
  if (decorId) {
    const url = petAssetUrl(decorId);
    if (url) {
      return (
        <img
          src={url}
          alt={reward.label}
          className="pet-reward-preview-img"
          data-testid={`reward-asset-${reward.id}`}
        />
      );
    }
  }
  if (reward.id === 'pattern') {
    const p = PET_PATTERNS[0];
    return (
      <PetAvatar
        personality={personality}
        stage="elegant"
        expression="happy"
        palette={palette}
        pattern={p?.id ?? null}
        size={96}
        label={reward.label}
        className="pet-reward-preview-figure"
      />
    );
  }
  return null; // 能力 / 互动 / 游戏 / 纪念类：无独立资产，文字即内容
}

interface SummaryProps {
  /** 尚未查看的等级（升序，合并展示） */
  levels: number[];
  personality: PetTemperament;
  palette: PetAccessoryColor;
  pattern: string | null;
  onSkip: () => void;
  onReplay: () => void;
}

/** 升级卡：一张卡合并全部未查看等级；减动效时它本身就是「静态变化摘要」 */
export function PetRewardSummary({
  levels,
  personality,
  palette,
  pattern,
  onSkip,
  onReplay,
}: SummaryProps) {
  const top = levels[levels.length - 1];
  const stage = petStageOfLevel(top);
  return (
    <section className="pet-summary-card" data-testid="reward-summary" role="status">
      <header className="pet-summary-head">
        <strong>
          长大啦！L{top} · {stage.name}
        </strong>
        <span>
          {levels.length > 1 ? `一次看了 ${levels.join('、')}` : ''}
        </span>
      </header>
      <ul className="pet-summary-list" data-testid="reward-summary-list">
        {levels.map((level) => (
          <li key={level}>
            <span className="pet-summary-level" data-testid={`summary-level-${level}`}>
              L{level}
            </span>
            {(PET_LEVEL_REWARDS[level] ?? []).map((reward) => (
              <span key={reward.id} className="pet-summary-reward">
                {RewardPreview({
                  reward,
                  personality,
                  palette,
                  pattern,
                })}
                <em>{reward.label}</em>
              </span>
            ))}
          </li>
        ))}
      </ul>
      <footer className="pet-summary-actions">
        <button
          type="button"
          className="btn ghost"
          data-testid="summary-replay"
          onClick={onReplay}
        >
          重看一次
        </button>
        <button type="button" className="btn" data-testid="summary-skip" onClick={onSkip}>
          知道了
        </button>
      </footer>
    </section>
  );
}

/** L12 满级：本地成长纪念页（§9.2 满级不是停止陪伴） */
export function PetCommemoration({
  days,
  personality,
  palette,
  pattern,
}: {
  days: number;
  personality: PetTemperament;
  palette: PetAccessoryColor;
  pattern: string | null;
}) {
  return (
    <section className="pet-commemoration" data-testid="commemoration">
      <PetAvatar
        personality={personality}
        stage="ease"
        expression="happy"
        palette={palette}
        pattern={pattern}
        size={140}
        label="满级的小诗鹅"
      />
      <p className="pet-commemoration-line">
        已经一起读了 {days} 天诗，走到了 L12 · {PET_STAGES[5].name}。
      </p>
      <p className="pet-commemoration-sub">
        满级不是停止陪伴：它还是每天陪你读诗、给你递诗签、陪你玩的那只小诗鹅。
      </p>
    </section>
  );
}
