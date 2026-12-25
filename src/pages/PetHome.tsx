// 小院（T08）：小院 / 成长 / 装扮 三标签单页（§6.4）。
// - Settings（§12.2）是唯一配置源；decoration 表只存「槽位 + 陈设 id」。
// - 保存装扮 = 一次动作；放置/移除陈设 = 一次动作；不可拖拽，仅固定槽位。
// - 陈设按奖励等级解锁（L4 坐垫 / L6 书桌 / L8 窗景 / L10 纸灯），未解锁不可放置。
// - 不进 SEED_VERSION，不改诗词数据。
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { db, getSettings } from '../db/db';
import type {
  Decoration,
  PetAccessoryColor,
  PetDecorSlot,
  PetSessionReminderMinutes,
  PetTemperament,
  Settings,
} from '../data/types';
import { PET_PERSONALITIES } from '../data/petPersonalities';
import { PET_DECOR, PET_PALETTES, PET_PATTERNS } from '../data/petVisuals';
import {
  PET_LEVEL_REWARDS,
  PET_MAX_LEVEL,
  PET_STAGES,
  getPetProgress,
  isPetRewardUnlocked,
} from '../lib/pet';
import {
  PET_ACCESSORY_COLORS,
  PET_REMINDER_MINUTES,
  PET_TEMPERAMENTS,
  countCompanionDays,
  shouldShowPetReminder,
  addVisibleTime,
} from '../lib/petProgress';
import {
  PET_DECOR_MAX,
  listDecorations,
  placeDecoration,
  removeDecoration,
} from '../lib/petDecor';
import { usePetInteraction } from '../hooks/usePetInteraction';
import { pickDialogue } from '../lib/petDialogue';
import { fetchPoemSign, type PoemSign } from '../lib/petSign';
import {
  HIDE_SPOTS,
  clickSpot,
  newHideSeekRound,
  shouldHint,
  type HideSpot,
  type HideSeekRound,
} from '../lib/petHideSeek';
import { PetAvatar } from '../components/pet/PetAvatar';
import { PetCommemoration, PetRewardSummary } from '../components/pet/PetRewardSummary';
import { petStageOfLevel, unseenBondChanges } from '../lib/pet';
import type { PetMotionKind } from '../lib/petMotion';
import '../components/pet/pet.css';

/* 陈设独立 SVG 资产（vite 资源 URL；按文件名映射 id） */
const DECOR_ASSETS = import.meta.glob('../components/pet/assets/*.svg', {
  eager: true,
  import: 'default',
}) as Record<string, string>;
function decorUrl(itemId: string): string | null {
  const ref = PET_DECOR.find((d) => d.id === itemId);
  if (!ref) return null;
  // 按 glob 键（源文件相对路径）匹配，不受构建 hash / 小文件 data-URI 内联影响
  return Object.entries(DECOR_ASSETS).find(([k]) => k.endsWith(`/${ref.file}`))?.[1] ?? null;
}

const TABS = [
  { id: 'yard', label: '小院' },
  { id: 'growth', label: '成长' },
  { id: 'decor', label: '装扮' },
] as const;
type TabId = (typeof TABS)[number]['id'];

/** 陈设 → 解锁奖励 ID（§7.5 / §9.2：陈设随成长解锁） */
const DECOR_UNLOCK: Record<string, string> = {
  'decor-cushion': 'cushion',
  'decor-desk': 'desk',
  'decor-lantern': 'lantern',
  'decor-window': 'window',
  'decor-window-spring': 'window',
  'decor-window-summer': 'window',
  'decor-window-autumn': 'window',
  'decor-window-winter': 'window',
};

const NAME_MAX = 8;

function clampPetName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '小诗鹅';
  return [...trimmed].slice(0, NAME_MAX).join('');
}

const SLOTS: { id: PetDecorSlot; label: string }[] = [
  { id: 'left', label: '左侧' },
  { id: 'right', label: '右侧' },
  { id: 'back', label: '身后' },
  { id: 'head', label: '头顶' },
  { id: 'bottom', label: '脚下' },
];

/** 槽位在场景里的固定坐标（不可拖拽；% 相对场景容器） */
const SLOT_POS: Record<PetDecorSlot, { left: string; top: string; width: string; zIndex: number }> = {
  back: { left: '52%', top: '26%', width: '34%', zIndex: 0 },
  left: { left: '4%', top: '50%', width: '20%', zIndex: 2 },
  right: { left: '74%', top: '50%', width: '20%', zIndex: 2 },
  head: { left: '41%', top: '4%', width: '17%', zIndex: 2 },
  bottom: { left: '34%', top: '86%', width: '26%', zIndex: 2 },
};

/** 花园场景：宠物 + 固定槽位陈设 */
function GardenScene(props: {
  personality: PetTemperament;
  stage: string;
  expression: string;
  palette: PetAccessoryColor;
  pattern: string;
  motion: ReturnType<typeof usePetInteraction>['snapshot'];
  reducedMotion: boolean;
  decorations: Decoration[];
  bubble?: string | null;
  size?: number;
}) {
  const size = props.size ?? 320;
  return (
    <div
      data-testid="garden-scene"
      style={{ position: 'relative', width: size, height: size, margin: '0 auto' }}
    >
      <div style={{ position: 'absolute', inset: '8% 14%' }}>
        {props.bubble ? (
          <div className="pet-bubble-line" role="status" aria-live="polite" data-testid="pet-bubble">
            {props.bubble}
          </div>
        ) : null}
        <PetAvatar
          personality={props.personality}
          stage={props.stage as never}
          expression={props.expression as never}
          palette={props.palette}
          pattern={props.pattern}
          motion={props.motion}
          reducedMotion={props.reducedMotion}
          size={size * 0.72}
        />
      </div>
      {props.decorations.map((d) => {
        const url = decorUrl(d.item);
        if (!url) return null;
        const pos = SLOT_POS[d.slot];
        const ref = PET_DECOR.find((x) => x.id === d.item);
        return (
          <img
            key={d.id}
            src={url}
            alt={ref?.label ?? d.item}
            data-testid={`decor-${d.slot}-${d.item}`}
            style={{ position: 'absolute', ...pos }}
            className="pet-decor"
          />
        );
      })}
    </div>
  );
}

/* ---------------- 标签一：我的成长 ---------------- */
function GrowthTab(props: { days: number; onReplay: () => void }) {
  const { days, onReplay } = props;
  const progress = useMemo(() => getPetProgress(days), [days]);
  const pct = progress.nextLevelAt
    ? Math.min(100, Math.round((days / progress.nextLevelAt) * 100))
    : 100;
  const allRewards = useMemo(() => {
    const rows: { level: number; id: string; label: string; unlocked: boolean }[] = [];
    for (let lv = 1; lv <= PET_MAX_LEVEL; lv++) {
      for (const r of PET_LEVEL_REWARDS[lv] ?? []) {
        rows.push({
          level: lv,
          id: r.id,
          label: r.label,
          unlocked: isPetRewardUnlocked(r.id, days),
        });
      }
    }
    return rows;
  }, [days]);

  return (
    <div className="pet-home-tab">
      <div className="pet-home-stats" data-testid="growth-stats">
        <div className="stat">
          <b data-testid="growth-level">{progress.level}</b>
          <span>等级 / {PET_MAX_LEVEL}</span>
        </div>
        <div className="stat">
          <b data-testid="growth-stage">{progress.stage.name}</b>
          <span>当前阶段</span>
        </div>
        <div className="stat">
          <b>{days}</b>
          <span>相伴天数</span>
        </div>
      </div>

      <div className="pet-home-progress">
        <div className="bar" data-testid="growth-progress">
          <div className="bar-fill" style={{ width: `${pct}%` }} />
        </div>
        <span className="hint">
          {progress.maxed
            ? '已到达最高默契等级'
            : `距离 Lv${progress.nextLevel} 还差 ${progress.remainingDays} 天`}
          {progress.nextReward ? ` · 下一奖励：${progress.nextReward.label}` : ''}
        </span>
      </div>

      <div className="pet-home-timeline" data-testid="growth-timeline">
        {PET_STAGES.map((st) => (
          <div
            key={st.id}
            className={st.id === progress.stage.id ? 'tl-item current' : 'tl-item'}
            data-testid={`stage-${st.id}`}
          >
            <div className="tl-dot" />
            <span>{st.name}</span>
            <em>Lv{st.range[0]}–{st.range[1]}</em>
          </div>
        ))}
      </div>

      <button className="btn" data-testid="replay-animation" onClick={onReplay}>
        回看当前阶段动画
      </button>

      <h3>奖励一览（按等级解锁）</h3>
      <ul className="pet-home-rewards" data-testid="growth-rewards">
        {allRewards.map((r) => (
          <li key={r.id} className={r.unlocked ? 'unlocked' : 'locked'} data-testid={`reward-${r.id}`}>
            <span>Lv{r.level}</span>
            <span>{r.label}</span>
            <em>{r.unlocked ? '已解锁' : '未解锁'}</em>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------- 标签二：宠物个性化 ---------------- */
function CustomTab(props: {
  settings: Settings;
  stageId: string;
  onSaved: (draft: {
    name: string;
    personality: PetTemperament;
    palette: PetAccessoryColor;
    pattern: string;
    reminder: PetSessionReminderMinutes;
  }) => void;
}) {
  const { settings, stageId, onSaved } = props;
  const [draft, setDraft] = useState({
    name: settings.petName?.trim() || '小诗鹅',
    personality: (settings.petTemperament ?? 'curious') as PetTemperament,
    palette: (settings.petAccessoryColor ?? 'cinnabar') as PetAccessoryColor,
    pattern: settings.petAccessoryPattern ?? '',
    reminder: (settings.petSessionReminderMinutes ?? 0) as PetSessionReminderMinutes,
  });
  const [saved, setSaved] = useState(false);

  return (
    <div className="pet-home-tab">
      {stageId === 'ease' && (
        <p className="banner" data-testid="ease-mode-banner">
          小诗鹅已进入「自在期」：它已是诗园里的常驻伙伴，随时来陪读就好。
        </p>
      )}
      <label className="field">
        名字
        <input
          type="text"
          maxLength={NAME_MAX}
          value={draft.name}
          data-testid="custom-name"
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
      </label>
      <label className="field">
        性格
        <select
          value={draft.personality}
          onChange={(e) => setDraft({ ...draft, personality: e.target.value as PetTemperament })}
        >
          {PET_TEMPERAMENTS.map((p) => (
            <option key={p} value={p}>
              {PET_PERSONALITIES[p].name}（{PET_PERSONALITIES[p].tagline}）
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        强调色
        <select
          value={draft.palette}
          onChange={(e) => setDraft({ ...draft, palette: e.target.value as PetAccessoryColor })}
        >
          {PET_ACCESSORY_COLORS.map((c) => (
            <option key={c} value={c}>
              {PET_PALETTES[c].label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        配饰纹样
        <select
          value={draft.pattern}
          onChange={(e) => setDraft({ ...draft, pattern: e.target.value })}
        >
          <option value="">素色（默认）</option>
          {PET_PATTERNS.map((pt) => (
            <option key={pt.id} value={pt.id}>
              {pt.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        停留时长轻提醒
        <select
          value={draft.reminder}
          onChange={(e) =>
            setDraft({ ...draft, reminder: Number(e.target.value) as PetSessionReminderMinutes })
          }
        >
          {PET_REMINDER_MINUTES.map((m) => (
            <option key={m} value={m}>
              {m === 0 ? '关闭' : `${m} 分钟后提醒`}
            </option>
          ))}
        </select>
      </label>
      <button
        className="btn"
        data-testid="save-custom"
        onClick={() => {
          onSaved(draft);
          setSaved(true);
        }}
      >
        保存装扮
      </button>
      {saved && <span className="hint" data-testid="custom-saved">已保存 ✓</span>}
    </div>
  );
}

/* ---------------- 标签三：花园陈设 ---------------- */
function DecorTab(props: {
  settings: Settings;
  stageId: string;
  days: number;
  decorations: Decoration[];
  motion: ReturnType<typeof usePetInteraction>['snapshot'];
  reducedMotion: boolean;
  onPlace: (slot: PetDecorSlot, item: string) => void;
  onRemove: (id: number) => void;
}) {
  const { settings, stageId, days, decorations, onPlace, onRemove } = props;
  const full = decorations.length >= PET_DECOR_MAX;
  return (
    <div className="pet-home-tab" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 20 }}>
      <GardenScene
        personality={(settings.petTemperament ?? 'curious') as PetTemperament}
        stage={stageId}
        expression="default"
        palette={(settings.petAccessoryColor ?? 'cinnabar') as PetAccessoryColor}
        pattern={settings.petAccessoryPattern ?? ''}
        motion={props.motion}
        reducedMotion={props.reducedMotion}
        decorations={decorations}
        size={300}
      />
      <div>
        <p className="hint" data-testid="decor-count">
          已放置 {decorations.length} / {PET_DECOR_MAX} 件（固定槽位，不可拖拽）
        </p>
        {SLOTS.map((slot) => {
          const items = decorations.filter((d) => d.slot === slot.id);
          return (
            <div key={slot.id} className="slot-row" data-testid={`slot-${slot.id}`}>
              <b>{slot.label}</b>
              {items.map((d) => (
                <span key={d.id} className="chip">
                  {PET_DECOR.find((x) => x.id === d.item)?.label ?? d.item}
                  <button aria-label="移除" data-testid={`decor-remove-${d.id}`} onClick={() => { if (d.id != null) onRemove(d.id); }}>
                    ×
                  </button>
                </span>
              ))}
              <select
                disabled={full}
                value=""
                data-testid={`slot-add-${slot.id}`}
                onChange={(e) => {
                  if (e.target.value) onPlace(slot.id, e.target.value);
                  e.target.value = '';
                }}
              >
                <option value="">＋ 添加陈设…</option>
                {PET_DECOR.map((d) => {
                  const unlockId = DECOR_UNLOCK[d.id];
                  const unlocked = !unlockId || isPetRewardUnlocked(unlockId, days);
                  return (
                    <option
                      key={d.id}
                      value={d.id}
                      disabled={!unlocked || decorations.some((x) => x.item === d.id)}
                    >
                      {unlocked ? d.label : `${d.label}（未解锁）`}
                    </option>
                  );
                })}
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- 页面 ---------------- */
export default function PetHome() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [days, setDays] = useState(0);
  const [decorations, setDecorations] = useState<Decoration[]>([]);
  const [tab, setTab] = useState<TabId>('yard');
  /** 连续互动计数：第 3 次后回到书本旁，但互动仍可继续（§6.4 不硬锁） */
  const [plays, setPlays] = useState(0);
  /** 21:00 后切换安静夜读表情（§6.4） */
  const nightScene = new Date().getHours() >= 21;

  async function refreshDecor() {
    setDecorations(await listDecorations());
  }

  useEffect(() => {
    (async () => {
      const [s, d, decos] = await Promise.all([
        getSettings(),
        countCompanionDays(),
        db.decoration.toArray(),
      ]);
      setSettings(s);
      setDays(d);
      setDecorations(decos);
    })();
  }, []);

  const daysRef = useMemo(() => days, [days]);
  const stageId = useMemo(() => {
    if (settings == null) return 'fluff';
    return getPetProgress(daysRef).stage.id;
  }, [settings, daysRef]);
  const personality = (settings?.petTemperament ?? 'curious') as PetTemperament;
  const [bubble, setBubble] = useState<string | null>(null);
  const [signOpen, setSignOpen] = useState(false);
  const [sign, setSign] = useState<PoemSign | null>(null);
  const [signRevealed, setSignRevealed] = useState(false);
  const [seekOpen, setSeekOpen] = useState(false);
  const [seekRound, setSeekRound] = useState<HideSeekRound | null>(null);
  const hintShownRef = useRef(false);
  const bubbleTimer = useRef(0);

  const showBubbleRef = useRef<(text: string) => void>(() => {});
  showBubbleRef.current = (text: string) => {
    window.clearTimeout(bubbleTimer.current);
    setBubble(text);
    bubbleTimer.current = window.setTimeout(() => setBubble(null), 4200);
  };

  const { snapshot, play, reducedMotion } = usePetInteraction({
    personality,
    stage: stageId,
    appReducedMotion: settings?.petMotionEnabled === false,
    idleMotion: true,
    onActionEnd: (kind) => {
      if (kind === 'signature1' || kind === 'signature2' || kind === 'signature3') {
        showBubbleRef.current(pickDialogue(kind, personality));
      }
    },
  });

  const greetedRef = useRef(false);
  useEffect(() => {
    if (!settings || greetedRef.current || days < 1) return;
    greetedRef.current = true;
    showBubbleRef.current(
      pickDialogue('greeting', (settings.petTemperament ?? 'curious') as PetTemperament),
    );
  }, [settings, days]);

  // 连续互动三次 → 回到书本旁（§6.4）；互动按钮仍可用，不硬锁、不扣体力
  useEffect(() => {
    if (plays === 3) showBubbleRef.current('我去翻一页书，你还可以摸摸我。');
  }, [plays]);

  // —— 家长可选的小院时长提醒（§12.2）：连续待满 N 分钟 → 非打断横幅，点到「知道了」当次不再提示。
  // 后台暂停：页面不可见的时间不累计（§12.3 前台计时、后台暂停）——
  // 只累加可见期间；visibilitychange 回来时重置基准，后台时长不计入。
  const [reminderDismissed, setReminderDismissed] = useState(false);
  const [tick, setTick] = useState(0);
  const timeRef = useRef({ visibleMs: 0, lastTickMs: Date.now() });
  const reminderMinutes = settings?.petSessionReminderMinutes ?? 0;
  useEffect(() => {
    if (reminderMinutes <= 0 || reminderDismissed) return;
    const onVisibility = () => {
      const now = Date.now();
      timeRef.current = addVisibleTime(timeRef.current, now, document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', onVisibility);
    const t = window.setInterval(() => {
      const now = Date.now();
      timeRef.current = addVisibleTime(
        timeRef.current,
        now,
        document.visibilityState === 'visible',
      );
      setTick((n) => n + 1);
    }, 5000);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(t);
    };
  }, [reminderMinutes, reminderDismissed]);
  void tick;
  const showReminder =
    reminderMinutes > 0 &&
    shouldShowPetReminder({
      elapsedMs:
        timeRef.current.visibleMs +
        (document.visibilityState === 'visible'
          ? Date.now() - timeRef.current.lastTickMs
          : 0),
      minutes: reminderMinutes,
      dismissed: reminderDismissed,
    });

  // —— T13 升级反馈：进入小院合并展示未查看的等级变化（可跳过 / 可重看，跨级不连播）——
  // （hooks 必须在 settings 空值守卫之前，避免条件 hooks）
  const [summaryLevels, setSummaryLevels] = useState<number[]>([]);
  const [commemOpen, setCommemOpen] = useState(false);
  const summaryDoneRef = useRef(false);
  const playRef = useRef<(kind: PetMotionKind, targetStage?: never) => boolean>(() => false);
  playRef.current = play;
  useEffect(() => {
    if (!settings || summaryDoneRef.current) return;
    summaryDoneRef.current = true;
    const level = getPetProgress(days).level;
    const changes = unseenBondChanges(settings.petLastSeenBondLevel ?? null, level);
    setSummaryLevels(changes);
    if (changes.length === 0) return;
    // 进入时一次 ≤1.6s 的进化 / 解锁动作（减动效：只出静态摘要卡，不播）
    if (reducedMotion) return;
    const lastSeen = settings.petLastSeenBondLevel ?? level;
    const stageChanged =
      lastSeen < level &&
      petStageOfLevel(lastSeen).id !== getPetProgress(days).stage.id;
    playRef.current(stageChanged ? 'evolve' : 'bloom');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, days, reducedMotion]);

  if (!settings) return <div className="page">加载中…</div>;

  async function saveCustom(draft: {
    name: string;
    personality: PetTemperament;
    palette: PetAccessoryColor;
    pattern: string;
    reminder: PetSessionReminderMinutes;
  }) {
    const next = {
      ...settings!,
      petName: clampPetName(draft.name),
      petTemperament: draft.personality,
      petAccessoryColor: draft.palette,
      petAccessoryPattern: draft.pattern,
      petSessionReminderMinutes: draft.reminder,
    };
    await db.settings.put(next);
    setSettings(next);
    play('signature1'); // 保存 = 一次标志动作（§14.3）
  }

  async function place(slot: PetDecorSlot, item: string) {
    const unlockId = DECOR_UNLOCK[item];
    if (unlockId && !isPetRewardUnlocked(unlockId, days)) return; // 未解锁陈设不可放置（§7.5）
    if (decorations.some((d) => d.item === item)) return; // 每件陈设只放一次（8 件 = 8 种）
    const ok = await placeDecoration(slot, item); // 库内兜底 8 件上限
    if (!ok) return;
    await refreshDecor();
    play('signature1'); // 放置 = 一次动作（§14.3）
  }

  async function remove(id: number) {
    await removeDecoration(id);
    await refreshDecor();
    play('signature1');
  }

  // —— 轻互动（§10）：摸头全程可用；玩一下 = 当前已解锁的最高标志动作 ——
  // 注意：isPetRewardUnlocked 第二参是「相伴天数」，不是等级
  const SIG_REWARDS = [
    ['signature-move-3', 'signature3'],
    ['signature-move-2', 'signature2'],
    ['signature-move-1', 'signature1'],
  ] as const;
  const sigUnlocked =
    SIG_REWARDS.find(([rid]) => isPetRewardUnlocked(rid, days))?.[1] ?? null;
  const onPetHead = () => {
    play('headpat'); // 连点 = 重新触发同一短动作（机器内不排队）
    showBubbleRef.current(pickDialogue('petHead', personality));
    setPlays((n) => n + 1);
  };
  const onPlay = () => {
    if (!sigUnlocked) return;
    play(sigUnlocked);
    setPlays((n) => n + 1);
  };

  // —— 诗签（§10.3，L5 解锁，严格只读）——
  const signUnlocked = isPetRewardUnlocked('poem-sign', days);
  async function drawSign() {
    for (let i = 0; i < 4; i += 1) {
      const next = await fetchPoemSign();
      if (!next || next.poemId !== sign?.poemId) {
        setSign(next);
        setSignRevealed(false);
        return;
      }
    }
  }
  const onSign = () => {
    if (!signUnlocked) return;
    setSignOpen(true);
    void drawSign();
  };

  // —— 诗签捉迷藏（§10.4，L6 解锁；只读，无货币无抽奖）——
  const seekUnlocked = isPetRewardUnlocked('hide-seek', days);
  async function startSeek() {
    const next = await fetchPoemSign();
    if (!next) return;
    hintShownRef.current = false;
    setSeekRound(newHideSeekRound(next));
  }
  const onSeek = () => {
    if (!seekUnlocked) return;
    setSeekOpen(true);
    void startSeek();
  };
  const onSpot = (spot: HideSpot) => {
    setSeekRound((r) => {
      if (!r || r.found) return r;
      const next = clickSpot(r, spot);
      if (shouldHint(next) && !hintShownRef.current) {
        hintShownRef.current = true;
        const label = HIDE_SPOTS.find((x) => x.id === next.spot)?.label ?? '';
        showBubbleRef.current(
          pickDialogue('hideSeekHint', personality).replace('{spot}', label),
        );
      }
      return next;
    });
  };

  const confirmSummary = async () => {
    if (summaryLevels.length === 0) return;
    const level = getPetProgress(days).level;
    const latest = (await db.settings.get('app')) ?? settings;
    const next = { ...latest, petLastSeenBondLevel: level };
    await db.settings.put(next);
    setSettings(next);
    setSummaryLevels([]);
  };

  const palette = (settings.petAccessoryColor ?? 'cinnabar') as PetAccessoryColor;
  const pattern = settings.petAccessoryPattern || null;
  const maxed = getPetProgress(days).maxed;

  return (
    <div className="page pet-home" data-testid="pet-home">
      <header className="pet-home-header">
        <Link className="btn back" to="/">
          ← 返回
        </Link>
        <h1>小诗鹅 · 小院</h1>
      </header>

      {showReminder && (
        <div className="pet-reminder" data-testid="pet-reminder" role="status">
          <span>
            在小院待满 {reminderMinutes} 分钟啦，休息一下，回首页继续读诗吧？
          </span>
          <button
            type="button"
            className="btn ghost"
            data-testid="reminder-home"
            onClick={() => {
              setReminderDismissed(true);
              navigate('/');
            }}
          >
            回首页
          </button>
          <button
            type="button"
            className="btn ghost"
            data-testid="reminder-dismiss"
            onClick={() => setReminderDismissed(true)}
          >
            再玩一会儿
          </button>
        </div>
      )}

      <nav className="pet-home-tabs" role="tablist" data-testid="pet-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? 'active' : ''}
            data-testid={`tab-${t.id}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {summaryLevels.length > 0 && (
        <PetRewardSummary
          levels={summaryLevels}
          personality={personality}
          palette={palette}
          pattern={pattern}
          onSkip={() => void confirmSummary()}
          onReplay={() => play('evolve')}
        />
      )}

      {commemOpen && (
        <>
          <PetCommemoration
            days={days}
            personality={personality}
            palette={palette}
            pattern={pattern}
          />
          <div className="pet-sign-actions">
            <button
              type="button"
              className="btn"
              data-testid="commem-close"
              onClick={() => setCommemOpen(false)}
            >
              回小院
            </button>
          </div>
        </>
      )}

      {maxed && !commemOpen && (
        <div className="pet-sign-actions">
          <button
            type="button"
            className="btn"
            data-testid="commemorate-btn"
            onClick={() => setCommemOpen(true)}
          >
            成长纪念（L12）
          </button>
        </div>
      )}

      {tab === 'yard' && (
        <div className="pet-yard-layout">
          <div className="pet-scene-col">
            <GardenScene
              personality={personality}
              stage={stageId}
              expression={nightScene ? 'sleepy' : 'default'}
              palette={(settings.petAccessoryColor ?? 'cinnabar') as PetAccessoryColor}
              pattern={settings.petAccessoryPattern ?? ''}
              motion={snapshot}
              reducedMotion={reducedMotion}
              decorations={decorations}
              bubble={bubble}
              size={300}
            />
            <div className="pet-action-row" data-testid="pet-actions">
              <button type="button" className="btn" data-testid="pet-head-btn" onClick={onPetHead}>
                摸摸头
              </button>
              <button
                type="button"
                className="btn"
                data-testid="play-btn"
                disabled={!sigUnlocked}
                onClick={onPlay}
                title={sigUnlocked ? undefined : 'L3 解锁'}
              >
                玩一下{sigUnlocked ? '' : '（L3 解锁）'}
              </button>
              <button
                type="button"
                className="btn"
                data-testid="sign-btn"
                disabled={!signUnlocked}
                onClick={onSign}
                title={signUnlocked ? undefined : 'L5 解锁'}
              >
                诗签{signUnlocked ? '' : '（L5 解锁）'}
              </button>
              <button
                type="button"
                className="btn"
                data-testid="seek-btn"
                disabled={!seekUnlocked}
                onClick={onSeek}
                title={seekUnlocked ? undefined : 'L6 解锁'}
              >
                捉迷藏{seekUnlocked ? '' : '（L6 解锁）'}
              </button>
            </div>
            {signOpen && (
              <div className="pet-sign-panel" data-testid="sign-panel">
                {sign == null ? (
                  <>
                    <p className="pet-sign-empty" data-testid="sign-empty">
                      等一起读过一首诗，我就能给你递诗签啦
                    </p>
                    <Link className="btn ghost" to="/">
                      回去读一首
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="pet-sign-text" data-testid="sign-text">
                      {sign.sign}
                    </p>
                    {signRevealed ? (
                      <p className="pet-sign-answer" data-testid="sign-answer">
                        《{sign.title}》· {sign.author}
                      </p>
                    ) : null}
                    <div className="pet-sign-actions">
                      {!signRevealed ? (
                        <>
                          <button
                            type="button"
                            className="btn"
                            data-testid="sign-remember"
                            onClick={() => {
                              setSignRevealed(true);
                              showBubbleRef.current(pickDialogue('poemSignHit', personality));
                            }}
                          >
                            我想起来了
                          </button>
                          <button
                            type="button"
                            className="btn ghost"
                            data-testid="sign-reveal"
                            onClick={() => {
                              setSignRevealed(true);
                              showBubbleRef.current(pickDialogue('poemSignMiss', personality));
                            }}
                          >
                            点开答案
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="btn"
                            data-testid="sign-again"
                            onClick={() => void drawSign()}
                          >
                            换一张
                          </button>
                          <button
                            type="button"
                            className="btn ghost"
                            data-testid="sign-close"
                            onClick={() => setSignOpen(false)}
                          >
                            回小院
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
            {seekOpen && (
              <div className="pet-seek-panel" data-testid="seek-panel">
                {seekRound == null ? (
                  <p className="pet-sign-empty" data-testid="seek-empty">
                    等一起读过一首诗，我就能藏诗签啦
                  </p>
                ) : seekRound.found ? (
                  <>
                    <p className="pet-sign-text" data-testid="seek-found-sign">
                      {seekRound.sign.sign}
                    </p>
                    <p className="pet-sign-answer" data-testid="seek-found-answer">
                      《{seekRound.sign.title}》· {seekRound.sign.author}
                    </p>
                    <div className="pet-sign-actions">
                      <button
                        type="button"
                        className="btn"
                        data-testid="seek-again"
                        onClick={() => void startSeek()}
                      >
                        再玩一次
                      </button>
                      <button
                        type="button"
                        className="btn ghost"
                        data-testid="seek-close"
                        onClick={() => setSeekOpen(false)}
                      >
                        回小院
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="pet-seek-hintline">
                      诗签藏在三处之一，前两次没找到我会指给你
                    </p>
                    <div className="pet-seek-spots">
                      {HIDE_SPOTS.map((sp) => {
                        const url = decorUrl(`decor-${sp.id}`);
                        const hinted = shouldHint(seekRound) && seekRound.spot === sp.id;
                        return (
                          <button
                            key={sp.id}
                            type="button"
                            className={`pet-spot${hinted ? ' pet-hinted' : ''}`}
                            data-testid={`spot-${sp.id}`}
                            data-hinted={hinted ? 'true' : 'false'}
                            onClick={() => onSpot(sp.id)}
                          >
                            {url ? <img src={url} alt="" /> : null}
                            <span>{sp.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      {tab === 'growth' && <GrowthTab days={days} onReplay={() => play('bloom')} />}
      {tab === 'decor' && (
        <div className="pet-home-tab">
          <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 24 }}>
            <GardenScene
              personality={personality}
              stage={stageId}
              expression={nightScene ? 'sleepy' : 'default'}
              palette={(settings.petAccessoryColor ?? 'cinnabar') as PetAccessoryColor}
              pattern={settings.petAccessoryPattern ?? ''}
              motion={snapshot}
              reducedMotion={reducedMotion}
              decorations={decorations}
              size={260}
            />
            <CustomTab settings={settings} stageId={stageId} onSaved={saveCustom} />
          </div>
          <DecorTab
            settings={settings}
            stageId={stageId}
            days={days}
            decorations={decorations}
            motion={snapshot}
            reducedMotion={reducedMotion}
            onPlace={place}
            onRemove={remove}
          />
        </div>
      )}
    </div>
  );
}
