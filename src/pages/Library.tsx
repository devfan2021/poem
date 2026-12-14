import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import PoemCard from '../components/PoemCard';
import { db } from '../db/db';
import type { Level } from '../data/types';
import { isMastered } from '../lib/srs';

type StatusKey = 'new' | 'learning' | 'mastered';
type StatusFilter = 'all' | StatusKey;

const STATUS_LABEL: Record<StatusKey, string> = {
  new: '未学',
  learning: '复习中',
  mastered: '已掌握',
};

const STATUS_STYLE: Record<StatusKey, string> = {
  new: 'chip',
  learning: 'inline-flex items-center rounded-full border border-[#E2CF9B] bg-[#FBF2DC] px-3 py-1 text-xs text-[#8A6415]',
  mastered: 'inline-flex items-center rounded-full border border-jade/40 bg-jade-soft px-3 py-1 text-xs text-jade',
};

export default function Library() {
  const poems = useLiveQuery(() => db.poems.toArray(), []);
  const reviews = useLiveQuery(() => db.reviews.toArray(), []);
  const [level, setLevel] = useState<'all' | Level>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'list' | 'grid'>('grid');

  const reviewMap = useMemo(() => new Map((reviews ?? []).map((r) => [r.poemId, r])), [reviews]);

  const levels = useMemo(
    () => [...new Set((poems ?? []).map((p) => p.level))].sort((a, b) => a - b),
    [poems],
  );

  const filtered = useMemo(() => {
    const q = query.trim();
    return (poems ?? [])
      .filter((poem) => {
        if (level !== 'all' && poem.level !== level) return false;
        const state = reviewMap.get(poem.id);
        const key: StatusKey = !state ? 'new' : isMastered(state) ? 'mastered' : 'learning';
        if (status !== 'all' && status !== key) return false;
        if (q) {
          const haystack = [poem.title, poem.author, poem.dynasty, ...poem.lines, ...poem.themes].join('');
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.level - b.level || a.title.localeCompare(b.title, 'zh'));
  }, [poems, reviewMap, level, status, query]);

  if (!poems || !reviews) {
    return <p className="py-24 text-center text-sm text-muted">正在打开诗库…</p>;
  }

  const shown = filtered.slice(0, 200);

  return (
    <div className="space-y-4">
      <header className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted">共 {poems.length} 首 · 已学 {reviews.length} 首</p>
          <h1 className="mt-1 font-poem text-3xl">诗库</h1>
        </div>
      </header>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="搜标题、作者或诗句"
        className="w-full"
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`chip ${level === 'all' ? 'chip-active' : ''}`}
          onClick={() => setLevel('all')}
        >
          全部级别
        </button>
        {levels.map((lv) => (
          <button
            key={lv}
            type="button"
            className={`chip ${level === lv ? 'chip-active' : ''}`}
            onClick={() => setLevel(lv)}
          >
            L{lv}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {(['all', 'new', 'learning', 'mastered'] as StatusFilter[]).map((key) => (
          <button
            key={key}
            type="button"
            className={`chip ${status === key ? 'chip-active' : ''}`}
            onClick={() => setStatus(key)}
          >
            {key === 'all' ? '全部状态' : STATUS_LABEL[key]}
          </button>
        ))}
      </div>

      <div className="flex justify-end">
        <div className="inline-flex rounded-xl border border-line bg-card p-0.5">
          <button
            type="button"
            className={`rounded-lg px-3 py-1 text-xs transition ${
              view === 'list' ? 'bg-cinnabar-soft text-cinnabar' : 'text-muted'
            }`}
            onClick={() => setView('list')}
          >
            列表
          </button>
          <button
            type="button"
            className={`rounded-lg px-3 py-1 text-xs transition ${
              view === 'grid' ? 'bg-cinnabar-soft text-cinnabar' : 'text-muted'
            }`}
            onClick={() => setView('grid')}
          >
            诗卡
          </button>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="card px-4 py-10 text-center text-sm text-muted">
          没有找到符合条件的诗
        </div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {shown.map((poem) => (
            <PoemCard key={poem.id} poem={poem} state={reviewMap.get(poem.id)} />
          ))}
        </div>
      ) : (
        <div className="card divide-y divide-line">
          {shown.map((poem) => {
            const state = reviewMap.get(poem.id);
            const key: StatusKey = !state ? 'new' : isMastered(state) ? 'mastered' : 'learning';
            return (
              <Link
                key={poem.id}
                to={`/learn/${poem.id}`}
                className="flex items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate font-poem text-xl">{poem.title}</p>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {poem.dynasty ? `${poem.dynasty} · ` : ''}
                    {poem.author}
                    {poem.grade ? ` · ${poem.grade}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-xs text-muted">L{poem.level}</span>
                  <span className={STATUS_STYLE[key]}>{STATUS_LABEL[key]}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {filtered.length > shown.length && (
        <p className="text-center text-xs text-muted">
          先显示前 {shown.length} 首，用搜索缩小范围更快
        </p>
      )}
    </div>
  );
}
