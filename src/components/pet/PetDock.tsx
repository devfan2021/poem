// 小诗鹅 Dock（T07）：首页安静入口。
// - 静置，不弹层、不自动说话、不抢注意力；
// - 停留 30 秒后仅一次轻柔呼吸光（减动效时跳过）；
// - 首次点击 → 可选「认识一下」浮层（可一键跳过，永不强制）；
// - 认识后点击 → 进入 /pet 小院。
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import type { PetAccessoryColor, PetTemperament } from '../../data/types';
import { PET_PERSONALITIES } from '../../data/petPersonalities';
import { getPetProgress } from '../../lib/pet';
import { countCompanionDays } from '../../lib/petProgress';
import { usePetInteraction } from '../../hooks/usePetInteraction';
import { PetAvatar } from './PetAvatar';
import './pet.css';

/** 静置多久后允许一次呼吸光（§6：唯一自发动作，且不阻塞学习） */
const IDLE_GLOW_MS = 30_000;

export default function PetDock() {
  const navigate = useNavigate();
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const days = useLiveQuery(() => countCompanionDays(), []);

  const personality = (settings?.petTemperament ?? 'curious') as PetTemperament;
  const progress = useMemo(() => getPetProgress(days ?? 0), [days]);
  const { snapshot, play, reducedMotion } = usePetInteraction({
    personality,
    stage: progress.stage.id,
    appReducedMotion: settings?.petMotionEnabled === false,
    idleMotion: false, // 首页静止：不呼吸、不眨眼（§13）
  });

  const [introOpen, setIntroOpen] = useState(false);
  const glowFiredRef = useRef(false);

  // 停留 30s → 一次呼吸光；减动效（系统或应用级）时不做
  useEffect(() => {
    if (reducedMotion || glowFiredRef.current) return;
    const t = window.setTimeout(() => {
      glowFiredRef.current = true;
      play('bloom');
    }, IDLE_GLOW_MS);
    return () => window.clearTimeout(t);
  }, [reducedMotion, play]);

  const onTap = () => {
    if (!settings) return; // 设置行未加载完：忽略，避免已跳过的用户被误弹认识层
    if (!settings.petIntroDismissed) {
      setIntroOpen(true); // 首次点击：可选认识流程
      return;
    }
    navigate('/pet');
  };

  async function dismissIntro(thenGo: boolean) {
    setIntroOpen(false);
    if (settings) {
      await db.settings.put({ ...settings, petIntroDismissed: true });
    }
    if (thenGo) navigate('/pet');
  }

  const palette = (settings?.petAccessoryColor ?? 'cinnabar') as PetAccessoryColor;

  // T13 学习完成页的可忽略提示：有未查看的等级变化时，Dock 上一个小圆点（非模态）
  const hasUnseen =
    days != null && progress.level > (settings?.petLastSeenBondLevel ?? progress.level);

  return (
    <div className="pet-dock" data-testid="pet-dock" data-ready={settings ? 'true' : 'false'}>
      <button
        type="button"
        className="pet-dock-btn"
        data-testid="pet-dock-btn"
        onClick={onTap}
        aria-label={`进入小诗鹅小院（Lv${progress.level} ${progress.stage.name}）`}
        title={hasUnseen ? '小诗鹅长大了一点，点它看看' : '小诗鹅小院'}
      >
        {hasUnseen && <span className="pet-dock-dot" data-testid="pet-dock-dot" aria-hidden />}
        <PetAvatar
          personality={personality}
          stage={progress.stage.id}
          expression="default"
          palette={palette}
          pattern={settings?.petAccessoryPattern ?? ''}
          motion={snapshot}
          reducedMotion={reducedMotion}
          size={56}
        />
      </button>

      {introOpen && (
        <div
          className="pet-intro"
          role="dialog"
          aria-label="认识一下小诗鹅"
          data-testid="pet-intro"
        >
          <PetAvatar
            personality={personality}
            stage={progress.stage.id}
            expression="happy"
            palette={palette}
            pattern={settings?.petAccessoryPattern ?? ''}
            motion={snapshot}
            reducedMotion={reducedMotion}
            size={110}
          />
          <b>
            {PET_PERSONALITIES[personality].name} · {progress.stage.name}
          </b>
          <p className="hint">
            已相伴 {days ?? 0} 天。它不会打扰你，想来小院看看随时点它。
          </p>
          <div className="pet-intro-actions">
            <button className="btn" data-testid="pet-intro-start" onClick={() => void dismissIntro(true)}>
              去小院看看
            </button>
            <button
              className="btn ghost"
              data-testid="pet-intro-dismiss"
              onClick={() => void dismissIntro(false)}
            >
              知道了
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
