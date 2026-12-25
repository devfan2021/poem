// 小诗鹅 Dock（T07）：首页安静入口。
// - 静置：不自动说话、不随机表演、不循环动画（§6.1）；
// - 完成今日计划后只开心一次（petLastCelebratedDate 记日期，刷新不重复，§14.1）；
// - 点击：首次 → 可选「认识一下」（名字 / 性格 / 配饰色，可跳过，§6.2）；
//   之后 → 轻量陪伴卡片（相伴天数、下一奖励、摸摸头、去小院，§6.3）；
// - 图标上不叠加角标、红点或未读数字（§6.1）。
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import type { PetAccessoryColor, PetTemperament } from '../../data/types';
import { PET_PERSONALITY_IDS, PET_PERSONALITIES } from '../../data/petPersonalities';
import { PET_PALETTES } from '../../data/petVisuals';
import { getNextPetReward, getPetProgress } from '../../lib/pet';
import { countCompanionDays } from '../../lib/petProgress';
import { pickDialogue } from '../../lib/petDialogue';
import { todayStr } from '../../lib/date';
import { usePetInteraction } from '../../hooks/usePetInteraction';
import { PetAvatar } from './PetAvatar';
import './pet.css';

/** 今日开心的展示时长（§8.4：0.8–1.2 s） */
const CHEER_MS = 1200;
const NAME_MAX = 8;

function clampName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '小诗鹅';
  return [...trimmed].slice(0, NAME_MAX).join('');
}

export default function PetDock() {
  const navigate = useNavigate();
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const days = useLiveQuery(() => countCompanionDays(), []);
  const todayRow = useLiveQuery(() => db.petDays.get(todayStr()), []);

  const personality = (settings?.petTemperament ?? 'curious') as PetTemperament;
  const palette = (settings?.petAccessoryColor ?? 'cinnabar') as PetAccessoryColor;
  const petName = settings?.petName?.trim() || '小诗鹅';
  const progress = useMemo(() => getPetProgress(days ?? 0), [days]);
  const nextReward = useMemo(() => getNextPetReward(days ?? 0), [days]);

  const { snapshot, play, reducedMotion } = usePetInteraction({
    personality,
    stage: progress.stage.id,
    appReducedMotion: settings?.petMotionEnabled === false,
    idleMotion: false, // 首页静止：不呼吸、不眨眼（§6.1）
  });

  const [introOpen, setIntroOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [cheering, setCheering] = useState(false);
  const [line, setLine] = useState<string | null>(null);

  // 认识流程草稿（默认取当前设置，可改可跳过）
  const [draftName, setDraftName] = useState('');
  const [draftPersonality, setDraftPersonality] = useState<PetTemperament>('curious');
  const [draftPalette, setDraftPalette] = useState<PetAccessoryColor>('cinnabar');

  const cheerGuard = useRef(false);

  // 今日计划完成 → 首页只开心一次；写入日期标记后不会再触发（§14.1）
  useEffect(() => {
    if (!settings || !todayRow?.completed) return;
    const today = todayStr();
    if (settings.petLastCelebratedDate === today || cheerGuard.current) return;
    cheerGuard.current = true;
    setCheering(true);
    setLine(pickDialogue('highfive', personality));
    if (!reducedMotion) play('headpat');
    void db.settings.put({ ...settings, petLastCelebratedDate: today });
  }, [settings, todayRow?.completed, reducedMotion, play, personality]);

  // 开心表情自行收束，避免依赖上一条 effect 的清理顺序
  useEffect(() => {
    if (!cheering) return;
    const t = window.setTimeout(() => setCheering(false), CHEER_MS);
    return () => window.clearTimeout(t);
  }, [cheering]);

  const openIntro = () => {
    setDraftName(petName);
    setDraftPersonality(personality);
    setDraftPalette(palette);
    setIntroOpen(true);
    setCardOpen(false);
  };

  const onTap = () => {
    if (!settings) return; // 设置行未加载完：忽略，避免已跳过的用户被误弹认识层
    if (!settings.petIntroDismissed) {
      openIntro();
      return;
    }
    setCardOpen((v) => !v);
  };

  async function dismissIntro(thenGo: boolean) {
    setIntroOpen(false);
    if (settings) {
      await db.settings.put({
        ...settings,
        petName: clampName(draftName),
        petTemperament: draftPersonality,
        petAccessoryColor: draftPalette,
        petIntroDismissed: true,
      });
    }
    if (thenGo) navigate('/pet');
  }

  const onPetHead = () => {
    play('headpat');
    setLine(pickDialogue('petHead', personality));
  };

  const goGarden = () => {
    setCardOpen(false);
    navigate('/pet');
  };

  const previewPersonality = introOpen ? draftPersonality : personality;
  const previewPalette = introOpen ? draftPalette : palette;

  return (
    <div className="pet-dock" data-testid="pet-dock" data-ready={settings ? 'true' : 'false'}>
      <button
        type="button"
        className="pet-dock-btn"
        data-testid="pet-dock-btn"
        onClick={onTap}
        aria-expanded={cardOpen || introOpen}
        aria-label={`打开${petName}的陪伴卡片`}
        title={`${petName} · 相伴 ${days ?? 0} 天`}
      >
        <PetAvatar
          personality={previewPersonality}
          stage={progress.stage.id}
          expression={cheering ? 'happy' : 'default'}
          palette={previewPalette}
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
            personality={draftPersonality}
            stage={progress.stage.id}
            expression="happy"
            palette={draftPalette}
            pattern={settings?.petAccessoryPattern ?? ''}
            motion={snapshot}
            reducedMotion={reducedMotion}
            size={104}
          />
          <label className="pet-intro-name">
            <span>叫它什么？</span>
            <input
              type="text"
              value={draftName}
              maxLength={NAME_MAX}
              data-testid="pet-intro-name"
              onChange={(e) => setDraftName(e.target.value)}
            />
          </label>
          <div className="pet-intro-group" data-testid="pet-intro-personality">
            <span>性格</span>
            <div className="pet-intro-options">
              {PET_PERSONALITY_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`chip ${draftPersonality === id ? 'chip-active' : ''}`}
                  data-testid={`intro-personality-${id}`}
                  onClick={() => setDraftPersonality(id)}
                >
                  {PET_PERSONALITIES[id].name}
                </button>
              ))}
            </div>
          </div>
          <div className="pet-intro-group" data-testid="pet-intro-palette">
            <span>配饰色</span>
            <div className="pet-intro-options">
              {Object.values(PET_PALETTES).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`chip ${draftPalette === p.id ? 'chip-active' : ''}`}
                  data-testid={`intro-palette-${p.id}`}
                  onClick={() => setDraftPalette(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="pet-intro-actions">
            <button className="btn" data-testid="pet-intro-start" onClick={() => void dismissIntro(true)}>
              就这样认识吧
            </button>
            <button
              className="btn ghost"
              data-testid="pet-intro-dismiss"
              onClick={() => void dismissIntro(false)}
            >
              先看看再决定
            </button>
          </div>
        </div>
      )}

      {cardOpen && !introOpen && (
        <div className="pet-card" role="dialog" aria-label={`${petName}的陪伴卡片`} data-testid="pet-card">
          <div className="pet-card-head">
            <b>{petName}</b>
            <span>相伴 {days ?? 0} 天</span>
          </div>
          <PetAvatar
            personality={personality}
            stage={progress.stage.id}
            expression={cheering ? 'happy' : 'default'}
            palette={palette}
            pattern={settings?.petAccessoryPattern ?? ''}
            motion={snapshot}
            reducedMotion={reducedMotion}
            size={96}
          />
          <p className="pet-card-line" data-testid="pet-card-line">
            {line ?? (todayRow?.completed ? '今天也很认真。' : '我在这儿，学完再玩。')}
          </p>
          <p className="pet-card-next" data-testid="pet-card-next">
            {nextReward.rewardLabel == null
              ? '已经满级，随时来坐坐'
              : `再相伴 ${nextReward.remainingDays} 天，解锁${nextReward.rewardLabel}`}
          </p>
          <div className="pet-intro-actions">
            <button className="btn" data-testid="dock-head-btn" onClick={onPetHead}>
              摸摸头
            </button>
            <button className="btn ghost" data-testid="dock-garden-btn" onClick={goGarden}>
              去小院
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
