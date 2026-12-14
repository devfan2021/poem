import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';

// 首页右下角的企鹅小助手：纯装饰，不参与布局，也不遮住底部导航。
// 每隔几秒随机做一个「小技能」，点它也会即时表演一个。

type Skill = 'wave' | 'hop' | 'spin' | 'blink' | 'bubble' | 'heart' | 'sleep' | 'talk';

const AUTO_SKILLS: Skill[] = ['wave', 'hop', 'spin', 'blink', 'bubble', 'heart', 'sleep', 'talk'];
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
};

const LINES = [
  '今天想背哪首呀？',
  '跟我一起念一遍吧～',
  '背完记得打个分哦',
  '你比昨天更厉害啦',
  '累了就歇一会儿',
  '哇，你又来啦！',
];

type ParticleKind = 'bubble' | 'heart' | 'zzz';

const PARTICLE_TEXT: Record<ParticleKind, string> = {
  bubble: '○',
  heart: '♥',
  zzz: 'Z',
};

interface Particle {
  id: number;
  kind: ParticleKind;
  left: number;
  size: number;
  delay: number;
  drift: number;
}

export default function PenguinPet() {
  const [skill, setSkill] = useState<Skill | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [line, setLine] = useState<string | null>(null);

  const resetTimer = useRef<number | null>(null);
  const particleSeq = useRef(0);

  const run = useCallback((next: Skill, say = next === 'talk') => {
    if (resetTimer.current) window.clearTimeout(resetTimer.current);

    setSkill(next);
    setLine(say ? LINES[Math.floor(Math.random() * LINES.length)] : null);

    if (next === 'bubble' || next === 'heart' || next === 'sleep') {
      const kind: ParticleKind = next === 'sleep' ? 'zzz' : next;
      const count = next === 'sleep' ? 3 : 4;
      setParticles(
        Array.from({ length: count }, (_, i) => ({
          id: ++particleSeq.current,
          kind,
          left: 26 + Math.random() * 44,
          size: kind === 'zzz' ? 10 + i * 3 : 9 + Math.random() * 5,
          delay: i * 160,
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

  // 自动循环：进页面 1.8s 先打个招呼，之后每 3.2~6.4s 随机一个技能
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let cancelled = false;
    let handle = 0;

    const schedule = () => {
      handle = window.setTimeout(() => {
        if (cancelled) return;
        run(AUTO_SKILLS[Math.floor(Math.random() * AUTO_SKILLS.length)]);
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
  }, [run]);

  useEffect(() => {
    return () => {
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
    };
  }, []);

  const onTap = () => {
    // 点一下：随机一个动作，并配一句话
    run(TAP_SKILLS[Math.floor(Math.random() * TAP_SKILLS.length)], true);
  };

  return (
    <div className="pet-dock">
      <button
        type="button"
        onClick={onTap}
        aria-label="和企鹅小助手互动"
        data-skill={skill ?? 'idle'}
        className="pointer-events-auto relative block h-[88px] w-[76px] outline-none"
      >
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
            {/* 围巾 */}
            <path d="M28 68q22 9 44 0 1 7-22 8-23-1-22-8z" fill="#B5462F" />
            <path d="M72 72q9 6 5 14-6-2-8-9z" fill="#9E3A26" />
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
  );
}
