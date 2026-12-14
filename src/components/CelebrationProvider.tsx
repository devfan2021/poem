import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import Confetti from './Confetti';
import { db } from '../db/db';
import { MILESTONES, reachedMilestone } from '../lib/milestone';
import { playGood, playGreat, playMilestone, playSoft, setSoundEnabled } from '../lib/sound';

type Kind = 'great' | 'good' | 'soft';

interface CelebrationState {
  key: number;
  kind: Kind;
  text: string;
}

interface MilestoneState {
  key: number;
  count: number;
}

interface Ctx {
  celebrate: (kind?: Kind, text?: string) => void;
  celebrateMilestone: (count: number) => void;
}

const CelebrationContext = createContext<Ctx | null>(null);

const PRAISE: Record<Kind, string[]> = {
  great: ['太棒了！', '记得真牢！', '脱口而出！', '你是小诗仙！', '完美！', '真厉害！'],
  good: ['不错哦！', '继续保持！', '又进了一步！', '好样的！', '加油！'],
  soft: ['没关系，再来一次！', '多读几遍就记住啦', '别灰心，你可以的！', '慢慢想，你能行'],
};

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const KIND_COLOR: Record<Kind, string> = {
  great: 'text-cinnabar',
  good: 'text-jade',
  soft: 'text-muted',
};

export function CelebrationProvider({ children }: { children: ReactNode }) {
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const [burst, setBurst] = useState<CelebrationState | null>(null);
  const [milestone, setMilestone] = useState<MilestoneState | null>(null);
  const burstTimer = useRef<number | null>(null);
  const milestoneTimer = useRef<number | null>(null);

  useEffect(() => {
    setSoundEnabled(settings?.soundOn ?? true);
  }, [settings?.soundOn]);

  const dismissMilestone = useCallback(() => {
    if (milestoneTimer.current) window.clearTimeout(milestoneTimer.current);
    setMilestone(null);
  }, []);

  const celebrate = useCallback((kind: Kind = 'good', text?: string) => {
    if (burstTimer.current) window.clearTimeout(burstTimer.current);
    setBurst({ key: Date.now(), kind, text: text ?? pick(PRAISE[kind]) });
    if (kind === 'great') playGreat();
    else if (kind === 'soft') playSoft();
    else playGood();
    burstTimer.current = window.setTimeout(() => setBurst(null), 1800);
  }, []);

  const celebrateMilestone = useCallback(
    (count: number) => {
      setMilestone({ key: Date.now(), count });
      playMilestone();
      if (milestoneTimer.current) window.clearTimeout(milestoneTimer.current);
      milestoneTimer.current = window.setTimeout(dismissMilestone, 6000);
    },
    [dismissMilestone],
  );

  useEffect(
    () => () => {
      if (burstTimer.current) window.clearTimeout(burstTimer.current);
      if (milestoneTimer.current) window.clearTimeout(milestoneTimer.current);
    },
    [],
  );

  const value = useMemo(() => ({ celebrate, celebrateMilestone }), [celebrate, celebrateMilestone]);
  const next = milestone ? MILESTONES.find((m) => m > milestone.count) ?? null : null;

  return (
    <CelebrationContext.Provider value={value}>
      {children}

      {burst && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
          <Confetti count={burst.kind === 'great' ? 48 : 28} />
          <div className="pop-in rounded-3xl border border-line bg-card/95 px-8 py-6 text-center shadow-xl backdrop-blur">
            <p className={`font-poem text-3xl ${KIND_COLOR[burst.kind]}`}>{burst.text}</p>
          </div>
        </div>
      )}

      {milestone && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-sm"
          onClick={dismissMilestone}
          role="dialog"
          aria-modal="true"
          aria-label="解锁新成就"
        >
          <Confetti count={64} />
          <div
            className="pop-in mx-4 w-full max-w-sm rounded-3xl border border-gold/50 bg-card p-7 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-4xl">🏆</p>
            <p className="mt-2 font-poem text-2xl text-cinnabar">解锁新成就</p>
            <p className="mt-2 text-base text-ink">
              你已经掌握了{' '}
              <span className="text-xl font-semibold text-gold">{milestone.count}</span> 首诗！
            </p>
            <p className="mt-1 text-xs text-muted">
              {next ? `下一个目标：${next} 首` : '太厉害了，全部里程碑都达成啦！'}
            </p>
            <button type="button" className="btn btn-primary mt-5 w-full" onClick={dismissMilestone}>
              太棒了，继续
            </button>
          </div>
        </div>
      )}
    </CelebrationContext.Provider>
  );
}

export function useCelebration(): Ctx {
  const ctx = useContext(CelebrationContext);
  if (!ctx) throw new Error('useCelebration must be used within CelebrationProvider');
  return ctx;
}

/**
 * 检查「已掌握首数」是否跨过新里程碑，若是则庆祝并写入 settings.lastMilestone。
 * 每次调用都读最新 settings，避免闭包陈旧导致重复弹窗。
 */
export function useMilestoneCheck() {
  const { celebrateMilestone } = useCelebration();
  return useCallback(
    async (masteredCount: number) => {
      const settings = await db.settings.get('app');
      const last = settings?.lastMilestone ?? 0;
      const m = reachedMilestone(masteredCount, last);
      if (m && settings) {
        celebrateMilestone(m);
        await db.settings.put({ ...settings, lastMilestone: m });
      }
    },
    [celebrateMilestone],
  );
}
