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
      <div className="mt-3 flex max-h-64 flex-wrap content-start gap-1.5 overflow-y-auto pr-1">
        {sorted.map((p) => {
          const st = map.get(p.id);
          const mastered = isMastered(st);
          const cls = mastered ? 'bg-jade' : st ? 'bg-cinnabar/70' : 'bg-line';
          const status = mastered ? '已掌握' : st ? '复习中' : '还没学';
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
      <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
        <span className="inline-block h-3 w-3 rounded-[3px] bg-jade align-middle" /> 已掌握　
        <span className="inline-block h-3 w-3 rounded-[3px] bg-cinnabar/70 align-middle" /> 复习中　
        <span className="inline-block h-3 w-3 rounded-[3px] bg-line align-middle" /> 还没学。点格子直接去学，把诗库一点点点亮吧。
      </p>
    </section>
  );
}
