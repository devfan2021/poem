import { Link } from 'react-router-dom';
import type { Poem, ReviewState } from '../data/types';
import { isMastered } from '../lib/srs';

interface Props {
  poems: Poem[];
  reviews: ReviewState[];
}

/** 今日页的「点亮进度」马赛克：每首一格，颜色表示状态 */
export default function CollectionProgress({ poems, reviews }: Props) {
  const map = new Map(reviews.map((r) => [r.poemId, r]));
  const mastered = reviews.filter(isMastered).length;
  const sorted = [...poems].sort((a, b) => a.level - b.level || a.title.localeCompare(b.title, 'zh'));

  return (
    <section className="card p-4">
      <div className="flex items-center justify-between">
        <h2 className="section-title">点亮进度</h2>
        <span className="text-xs text-muted">
          已点亮 <span className="font-semibold text-jade">{mastered}</span> / {poems.length}
        </span>
      </div>
      <div className="mt-3 flex max-h-60 flex-wrap content-start gap-1 overflow-y-auto pr-1">
        {sorted.map((p) => {
          const st = map.get(p.id);
          const cls = isMastered(st) ? 'bg-jade' : st ? 'bg-cinnabar/70' : 'bg-line';
          return (
            <Link
              key={p.id}
              to={`/learn/${p.id}`}
              title={p.title}
              aria-label={p.title}
              className={`h-3.5 w-3.5 shrink-0 rounded-[3px] ${cls} transition active:scale-90`}
            />
          );
        })}
      </div>
      <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
        <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-jade align-middle" /> 已掌握　
        <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-cinnabar/70 align-middle" /> 复习中　
        <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-line align-middle" /> 还没学。去诗库把它们一点点点亮吧。
      </p>
    </section>
  );
}
