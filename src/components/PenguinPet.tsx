import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { todayStr } from '../lib/date';
import PetPanel from './PetPanel';
import {
  levelFromDays,
  levelRewardText,
  stageOf,
  unlockedSkills,
  type PetSkill,
} from '../lib/pet';

// 首页右下角的企鹅小助手：纯装饰，不参与布局，也不遮住底部导航。
// 宠物成长：打卡天数 → 等级 → 阶段/技能。等级由 sessions + petDays 派生。

type Skill = PetSkill;

const AUTO_SKILLS: Skill[] = ['talk', 'blink', 'wave', 'hop', 'spin', 'bubble', 'heart', 'sleep'];
const TAP_SKILLS: Skill[] = ['talk', 'wave', 'hop', 'heart', 'bubble', 'spin'];

// 每个技能持续时长（毫秒），到点回到待机状态
const DURATION: Record<Skill, number> = {
  blink: 800,
  wave: 1500,
  hop: 700,
  spin: 900,
  bubble: 2000,
  heart: 2000,
  sleep: 3400,
  talk: 2800,
  star: 1500,
  firework: 1800,
};

const LINES = [
  '今天想背哪首呀？',
  '跟我一起念一遍吧～',
  '背完记得打个分哦',
  '你比昨天更厉害啦',
  '累了就歇一会儿',
  '哇，你又来啦！',
];

type ParticleKind = 'bubble' | 'heart' | 'zzz' | 'star' | 'firework';

const PARTICLE_TEXT: Record<ParticleKind, string> = {
  bubble: '○',
  heart: '♥',
  zzz: 'Z',
  star: '✦',
  firework: '✳',
};

interface Particle {
  id: number;
  kind: ParticleKind;
  left: number;
  size: number;
  delay: number;
  drift: number;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default function PenguinPet() {
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const stats = useLiveQuery(async () => {
    const [sessions, petDays] = await Promise.all([db.sessions.toArray(), db.petDays.toArray()]);
    const dates = new Set(sessions.map((s) => s.date));
    petDays.forEach((d) => {
      if (d.completed) dates.add(d.date);
    });
    const today = todayStr();
    return {
      days: dates.size,
      checkedToday: petDays.some((d) => d.date === today && d.completed),
    };
  }, []);

  const [skill, setSkill] = useState<Skill | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [line, setLine] = useState<string | null>(null);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [adoptName, setAdoptName] = useState('小诗鹅');
  const [panelOpen, setPanelOpen] = useState(false);

  const resetTimer = useRef<number | null>(null);
  const particleSeq = useRef(0);
  const levelUpShown = useRef(false);
  const greetedRef = useRef<string | null>(null);

  const level = levelFromDays(stats?.days ?? 0);
  const unlocked = unlockedSkills(level);
  const levelUpReward = levelUp ? levelRewardText(levelUp) : null;
  const needAdopt = !!settings && !settings.petAdoptedAt;

  const run = useCallback((next: Skill, say = next === 'talk', customLine?: string) => {
    if (resetTimer.current) window.clearTimeout(resetTimer.current);

    setSkill(next);
    setLine(say ? (customLine ?? pick(LINES)) : null);

    if (next === 'bubble' || next === 'heart' || next === 'sleep' || next === 'star' || next === 'firework') {
      const kind: ParticleKind =
        next === 'sleep' ? 'zzz' : next === 'star' ? 'star' : next === 'firework' ? 'firework' : next;
      const count = next === 'sleep' ? 3 : next === 'firework' ? 6 : 4;
      setParticles(
        Array.from({ length: count }, (_, i) => ({
          id: ++particleSeq.current,
          kind,
          left: 26 + Math.random() * 44,
          size: kind === 'zzz' ? 10 + i * 3 : kind === 'star' || kind === 'firework' ? 11 + Math.random() * 6 : 9 + Math.random() * 5,
          delay: i * 140,
          drift: (Math.random() - 0.5) * 22,
        })),
      );
    } else {
      setParticles([]);
    }

    // 说了话就把气泡留久一点，动作结束后气泡再消失
    const hold = say ? Math.max(DURATION[next], 2400) : DURATION[next];
    resetTimer.current = window.setTimeout(() => {
      setSkill(null);
      setParticles([]);
      setLine(null);
    }, hold);
  }, []);

  // 自动循环：进页面 1.8s 先打个招呼，之后每 3.2~6.4s 随机一个已解锁技能
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const pool = AUTO_SKILLS.filter((s) => unlocked.includes(s));
    if (pool.length === 0) return;

    let cancelled = false;
    let handle = 0;

    const schedule = () => {
      handle = window.setTimeout(() => {
        if (cancelled) return;
        run(pick(pool));
        schedule();
      }, 3200 + Math.random() * 3200);
    };

    handle = window.setTimeout(() => {
      if (cancelled) return;
      run('talk');
      schedule();
    }, 1800);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [run, unlocked.join(',')]);

  // 升级：和上次看过的等级对比，只弹一次
  useEffect(() => {
    if (!settings?.petAdoptedAt || levelUpShown.current) return;
    const last = settings.lastSeenLevel ?? 1;
    if (level > last) {
      levelUpShown.current = true;
      setLevelUp(level);
      void db.settings.put({ ...settings, lastSeenLevel: level });
    }
  }, [settings, level]);

  // 今天打卡成功后，企鹅冒爱心说一句
  useEffect(() => {
    if (!stats?.checkedToday) return;
    const key = todayStr();
    if (greetedRef.current === key) return;
    greetedRef.current = key;
    run('heart', true, '今天打卡成功，长大一点点！');
  }, [stats?.checkedToday, run]);

  useEffect(() => {
    return () => {
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
    };
  }, []);

  const onTap = () => {
    setPanelOpen(true);
  };

  const onPlay = () => {
    setPanelOpen(false);
    const pool = TAP_SKILLS.filter((s) => unlocked.includes(s));
    run(pick(pool.length > 0 ? pool : ['talk']), true);
  };

  async function adopt() {
    if (!settings) return;
    const name = adoptName.trim().slice(0, 8) || '小诗鹅';
    await db.settings.put({
      ...settings,
      petName: name,
      petAdoptedAt: Date.now(),
      lastSeenLevel: level,
    });
  }

  return (
    <>
      <div className="pet-dock">
        <button
          type="button"
          data-testid="pet-dock"
          onClick={onTap}
          aria-label={`查看${settings?.petName ?? '小诗鹅'}的成长图鉴`}
          data-skill={skill ?? 'idle'}
          className="pointer-events-auto relative block h-[88px] w-[76px] outline-none"
        >
          <span className="pet-badge">Lv.{level}</span>
          <span className="pet-shadow" aria-hidden="true" />
          <span className="pet-wrap" aria-hidden="true">
            <svg viewBox="0 0 100 112" className="h-full w-full">
              {/* 脚 */}
              <ellipse cx="39" cy="101" rx="9" ry="4.5" fill="#E9A23B" />
              <ellipse cx="61" cy="101" rx="9" ry="4.5" fill="#E9A23B" />
              {/* 身体 */}
              <ellipse cx="50" cy="64" rx="29" ry="36" fill="#33414D" />
              {/* 肚皮 */}
              <ellipse cx="50" cy="78" rx="20" ry="20" fill="#FFFDF8" />
              {/* 翅膀 */}
              <ellipse cx="23" cy="68" rx="8" ry="16" fill="#2A3843" transform="rotate(18 23 68)" />
              <ellipse cx="77" cy="68" rx="8" ry="16" fill="#2A3843" transform="rotate(-18 77 68)" />
              {/* 围巾（少年鹅起） */}
              {level >= 5 && (
                <>
                  <path d="M28 68q22 9 44 0 1 7-22 8-23-1-22-8z" fill="#B5462F" />
                  <path d="M72 72q9 6 5 14-6-2-8-9z" fill="#9E3A26" />
                </>
              )}
              {/* 眼睛（睁） */}
              <g className="pet-eyes-open">
                <circle cx="40" cy="50" r="4.6" fill="#1E252C" />
                <circle cx="60" cy="50" r="4.6" fill="#1E252C" />
                <circle cx="41.4" cy="48.5" r="1.5" fill="#FFFFFF" />
                <circle cx="61.4" cy="48.5" r="1.5" fill="#FFFFFF" />
              </g>
              {/* 眼睛（闭） */}
              <g className="pet-eyes-closed">
                <path d="M35.5 50q4.5 3.4 9 0" stroke="#1E252C" strokeWidth="2" fill="none" strokeLinecap="round" />
                <path d="M55.5 50q4.5 3.4 9 0" stroke="#1E252C" strokeWidth="2" fill="none" strokeLinecap="round" />
              </g>
              {/* 嘴 */}
              <path d="M50 56l-7 5.5q7 6.5 14 0z" fill="#E9A23B" />
              {/* 腮红 */}
              <circle cx="32" cy="60" r="4" fill="#F2B5A7" opacity="0.55" />
              <circle cx="68" cy="60" r="4" fill="#F2B5A7" opacity="0.55" />
              {/* 学士帽（学士鹅起） */}
              {level >= 10 && (
                <>
                  <path d="M50 20 74 30 50 40 26 30z" fill="#2B2B2B" />
                  <path d="M50 40 38 35v9q12 5 24 0v-9z" fill="#2B2B2B" opacity="0.85" />
                  <path d="M50 40v9" stroke="#B98A2F" strokeWidth="1.6" />
                </>
              )}
            </svg>
          </span>

          {line && <span className="pet-bubble">{line}</span>}

          {particles.map((p) => (
            <span
              key={p.id}
              className={`pet-particle pet-particle-${p.kind}`}
              style={
                {
                  left: p.left,
                  fontSize: p.size,
                  animationDelay: `${p.delay}ms`,
                  '--dx': `${p.drift}px`,
                } as CSSProperties
              }
              aria-hidden="true"
            >
              {PARTICLE_TEXT[p.kind]}
            </span>
          ))}
        </button>
      </div>

      {needAdopt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 px-4 backdrop-blur-sm">
          <div className="pop-in w-full max-w-sm rounded-3xl border border-line bg-card p-6 text-center shadow-2xl">
            <p className="text-4xl">🐧</p>
            <p className="mt-2 font-poem text-2xl">领养一只小诗鹅</p>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              每天完成今日计划，它就长大一点。
              <br />
              完成得越多天，它学会的本领越多。
            </p>
            <input
              type="text"
              value={adoptName}
              maxLength={8}
              onChange={(e) => setAdoptName(e.target.value)}
              placeholder="给它起个名字"
              className="mt-4 w-full text-center"
            />
            <button type="button" className="btn btn-primary mt-4 w-full" onClick={adopt}>
              就你了，领养
            </button>
          </div>
        </div>
      )}

      {levelUp !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 px-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="宠物升级"
        >
          <div className="pop-in w-full max-w-sm rounded-3xl border border-gold/50 bg-card p-7 text-center shadow-2xl">
            <p className="text-4xl">🐧</p>
            <p className="mt-2 font-poem text-2xl text-cinnabar">
              {settings?.petName ?? '小诗鹅'}升到 Lv.{levelUp}
            </p>
            <p className="mt-1 text-sm text-muted">现在是「{stageOf(levelUp).name}」啦</p>
            {levelUpReward && (
              <p className="mt-3 rounded-xl bg-jade-soft px-4 py-2.5 text-sm text-jade">{levelUpReward}</p>
            )}
            <p className="mt-3 text-[11px] leading-relaxed text-muted">继续打卡，它还会解锁更多本事</p>
            <button type="button" className="btn btn-primary mt-5 w-full" onClick={() => setLevelUp(null)}>
              好耶
            </button>
          </div>
        </div>
      )}

      {panelOpen && settings?.petAdoptedAt && (
        <PetPanel
          name={settings.petName ?? '小诗鹅'}
          level={level}
          days={stats?.days ?? 0}
          onClose={() => setPanelOpen(false)}
          onPlay={onPlay}
        />
      )}
    </>
  );
}
