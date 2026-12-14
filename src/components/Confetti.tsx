import { useMemo, type CSSProperties } from 'react';

interface Props {
  count?: number;
}

const COLORS = ['#B5462F', '#B98A2F', '#3F7D6E', '#E2CF9B', '#7A7065'];

/** 纯 CSS 撒花：固定全屏、不拦截点击，动画结束即透明 */
export default function Confetti({ count = 36 }: Props) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.4,
        duration: 1.4 + Math.random() * 0.9,
        dx: (Math.random() - 0.5) * 180,
        size: 6 + Math.random() * 6,
        color: COLORS[i % COLORS.length],
      })),
    [count],
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {pieces.map((p) => {
        const style = {
          left: `${p.left}%`,
          width: `${p.size}px`,
          height: `${p.size * 0.5}px`,
          background: p.color,
          animationDelay: `${p.delay}s`,
          animationDuration: `${p.duration}s`,
          '--dx': `${p.dx}px`,
        } as CSSProperties;
        return <span key={p.id} className="confetti-piece" style={style} />;
      })}
    </div>
  );
}
