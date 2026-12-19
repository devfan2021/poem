import { Link } from 'react-router-dom';
import type { Poem, ReviewState } from '../data/types';
import { isMastered } from '../lib/srs';

interface Props {
  poems: Poem[];
  reviews: ReviewState[];
  /** strip：首页窄条；wall：诗库整面马赛克 */
  variant?: 'strip' | 'wall';
  /** 诗库页默认折叠，避免遮挡筛选 */
  collapsible?: boolean;
}

/** 点亮进度：首页只留一条安静的入口，完整马赛克放在诗库 */
export default function CollectionProgress({
  poems,
  reviews,
  variant = 'wall',
  collapsible = false,
}: Props) {
  const map = new Map(reviews.map((r) => [r.poemId, r]));
  const mastered = reviews.filter(isMastered).length;
  const percent = poems.length ? Math.round((mastered / poems.length) * 100) : 0;

  if (variant === 'strip') {
    return (
      <section className="card px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="section-title">点亮进度</p>
            <p className="mt-1 text-xs text-muted">
              已学 {reviews.length} 首 · 已点亮{' '}
              <span className="font-semibold text-jade">{mastered}</span> / {poems.length}
            </p>
          </div>
          <Link to="/library" className="shrink-0 text-xs text-cinnabar">
            去诗库 →
          </Link>
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-label="已点亮诗词进度"
          aria-valuemin={0}
          aria-valuemax={poems.length}
          aria-valuenow={mastered}
        >
          <div className="h-full rounded-full bg-jade transition-all" style={{ width: `${percent}%` }} />
        </div>
      </section>
    );
  }

  const sorted = [...poems].sort((a, b) => a.level - b.level || a.title.localeCompare(b.title, 'zh'));
  const grid = (
    <div className="flex max-h-64 flex-wrap content-start gap-1.5 overflow-y-auto pr-1">
      {sorted.map((p) => {
        const st = map.get(p.id);
        const isMasteredPoem = isMastered(st);
        const cls = isMasteredPoem ? 'bg-jade' : st ? 'bg-cinnabar/70' : 'bg-line';
        const status = isMasteredPoem ? '已掌握' : st ? '复习中' : '还没学';
        return (
          <Link
            key={p.id}
            to={`/learn/${p.id}`}
            title={`${p.title} · ${status}`}
            aria-label={`${p.title}，${status}`}
            className={`h-6 w-6 shrink-0 rounded-md ${cls} transition hover:opacity-80 active:scale-90`}
          />
        );
      })}
    </div>
  );
  const legend = (
    <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
      <span className="inline-block h-3 w-3 rounded-[3px] bg-jade align-middle" /> 已掌握　
      <span className="inline-block h-3 w-3 rounded-[3px] bg-cinnabar/70 align-middle" /> 复习中　
      <span className="inline-block h-3 w-3 rounded-[3px] bg-line align-middle" /> 还没学。点格子直接去学，把诗库一点点点亮吧。
    </p>
  );

  if (collapsible) {
    return (
      <section className="card px-4 py-3">
        <details>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <span className="section-title">点亮进度</span>
            <span className="text-xs text-muted">
              已点亮 <span className="font-semibold text-jade">{mastered}</span> / {poems.length}
              <span className="ml-1.5 text-[10px]">展开 ▾</span>
            </span>
          </summary>
          <div className="mt-3">
            {grid}
            {legend}
          </div>
        </details>
      </section>
    );
  }

  return (
    <section className="card p-4">
      <div className="flex items-center justify-between">
        <h2 className="section-title">点亮进度</h2>
        <span className="text-xs text-muted">
          已点亮 <span className="font-semibold text-jade">{mastered}</span> / {poems.length}
        </span>
      </div>
      <div className="mt-3">{grid}</div>
      {legend}
    </section>
  );
}
