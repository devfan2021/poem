import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import CollectionProgress from '../components/CollectionProgress';
import PoemCard from '../components/PoemCard';
import { db } from '../db/db';
import type { Comprehension, Genre, Level, SchoolGrade, Season } from '../data/types';
import { hasKnowledge, listKnowledge } from '../lib/knowledge';
import { isMastered } from '../lib/srs';
import { GENRES, SEASONS, GENRE_ICON, SEASON_ICON } from '../lib/tags';

type StatusKey = 'new' | 'learning' | 'mastered';
type StatusFilter = 'all' | StatusKey;
type GenreFilter = 'all' | Genre;
type SeasonFilter = 'all' | Season | 'none';
type SchoolGradeFilter = 'all' | SchoolGrade | 'none';
const SCHOOL_GRADES: SchoolGrade[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const SCHOOL_GRADE_LABEL: Record<SchoolGrade, string> = { 1: '一年级', 2: '二年级', 3: '三年级', 4: '四年级', 5: '五年级', 6: '六年级', 7: '七年级', 8: '八年级', 9: '九年级' };
type ComprehensionFilter = 'all' | Comprehension;
const COMPREHENSIONS: Comprehension[] = ['easy', 'mid', 'hard'];
const COMPREHENSION_LABEL: Record<Comprehension, string> = { easy: '易', mid: '中', hard: '难' };
const COMPREHENSION_DESC: Record<Comprehension, string> = {
  easy: '画面直给，一看就懂',
  mid: '大意能懂，需稍讲解',
  hard: '哲理/用典/背景，暂缓',
};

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
  const [genre, setGenre] = useState<GenreFilter>('all');
  const [season, setSeason] = useState<SeasonFilter>('all');
  const [schoolGrade, setSchoolGrade] = useState<SchoolGradeFilter>('all');
  const [comprehension, setComprehension] = useState<ComprehensionFilter>('all');
  const [author, setAuthor] = useState<string>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'list' | 'grid'>('grid');
  const [moreOpen, setMoreOpen] = useState(false);

  // 折叠区（年级/理解难度/题材/季节/诗人/状态）里有激活条件时自动展开，避免用户看不到生效中的筛选
  const collapsedActiveCount =
    (schoolGrade !== 'all' ? 1 : 0) +
    (comprehension !== 'all' ? 1 : 0) +
    (genre !== 'all' ? 1 : 0) +
    (season !== 'all' ? 1 : 0) +
    (author !== 'all' ? 1 : 0) +
    (status !== 'all' ? 1 : 0);

  useEffect(() => {
    if (collapsedActiveCount > 0) setMoreOpen(true);
  }, [collapsedActiveCount]);

  const reviewMap = useMemo(() => new Map((reviews ?? []).map((r) => [r.poemId, r])), [reviews]);

  const levels = useMemo(
    () => [...new Set((poems ?? []).map((p) => p.level))].sort((a, b) => a - b),
    [poems],
  );

  const authors = useMemo(() => {
    const counts = new Map<string, number>();
    (poems ?? []).forEach((p) => counts.set(p.author, (counts.get(p.author) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh'));
  }, [poems]);

  const filtered = useMemo(() => {
    const q = query.trim();
    return (poems ?? [])
      .filter((poem) => {
        if (level !== 'all' && poem.level !== level) return false;
        if (genre !== 'all' && poem.genre !== genre) return false;
        if (season === 'none') {
          if (poem.season) return false;
        } else if (season !== 'all' && poem.season !== season) {
          return false;
        }
        if (schoolGrade === 'none') {
          if (poem.schoolGrade != null) return false;
        } else if (schoolGrade !== 'all' && poem.schoolGrade !== schoolGrade) {
          return false;
        }
        if (comprehension !== 'all' && poem.comprehension !== comprehension) return false;
        if (author !== 'all' && poem.author !== author) return false;
        const state = reviewMap.get(poem.id);
        const key: StatusKey = !state ? 'new' : isMastered(state) ? 'mastered' : 'learning';
        if (status !== 'all' && status !== key) return false;
        if (q) {
          const haystack = [poem.title, poem.author, poem.dynasty, poem.genre, ...poem.lines, ...poem.themes].join('');
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.level - b.level || a.title.localeCompare(b.title, 'zh'));
  }, [poems, reviewMap, level, genre, season, schoolGrade, comprehension, author, status, query]);

  if (!poems || !reviews) {
    return <p className="py-24 text-center text-sm text-muted">正在打开诗库…</p>;
  }

  const shown = filtered;
  const anyFilter = level !== 'all' || genre !== 'all' || season !== 'all' || schoolGrade !== 'all' || comprehension !== 'all' || author !== 'all' || status !== 'all' || !!query.trim();
  const clearAll = () => {
    setLevel('all');
    setGenre('all');
    setSeason('all');
    setSchoolGrade('all');
    setComprehension('all');
    setAuthor('all');
    setStatus('all');
    setQuery('');
  };

  return (
    <div className="space-y-4">
      <header className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted">共 {poems.length} 首 · 已学 {reviews.length} 首</p>
          <h1 className="mt-1 font-poem text-3xl">诗库</h1>
        </div>
      </header>

      <CollectionProgress poems={poems} reviews={reviews} collapsible />

      <Link
        to="/knowledge"
        className="card flex items-center justify-between gap-3 p-3.5 transition active:scale-[0.99]"
      >
        <div className="min-w-0">
          <p className="section-title">诗词小课堂</p>
          <p className="mt-1 text-sm font-medium">发现诗背后的故事</p>
          <p className="mt-0.5 text-xs text-muted">
            {listKnowledge().length} 首常见诗有知识卡 · 和背诗复习分开记
          </p>
        </div>
        <span className="shrink-0 text-sm text-cinnabar">去小课堂 →</span>
      </Link>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="搜标题、作者、题材或诗句"
        className="w-full"
      />

      <FilterLabel>级别</FilterLabel>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`chip ${level === 'all' ? 'chip-active' : ''}`} onClick={() => setLevel('all')}>
          全部
        </button>
        {levels.map((lv) => (
          <button key={lv} type="button" className={`chip ${level === lv ? 'chip-active' : ''}`} onClick={() => setLevel(lv)}>
            L{lv}
          </button>
        ))}
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          className="chip"
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
        >
          {moreOpen ? '收起筛选' : '更多筛选'}
          {collapsedActiveCount > 0 && (
            <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-cinnabar px-1 text-[10px] font-medium text-white">
              {collapsedActiveCount}
            </span>
          )}
          <span className="ml-1 text-[10px]">{moreOpen ? '▴' : '▾'}</span>
        </button>
      </div>

      {moreOpen && (
        <>
          <FilterLabel>年级</FilterLabel>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`chip ${schoolGrade === 'all' ? 'chip-active' : ''}`} onClick={() => setSchoolGrade('all')}>
          全部
        </button>
        {SCHOOL_GRADES.map((g) => (
          <button key={g} type="button" className={`chip ${schoolGrade === g ? 'chip-active' : ''}`} onClick={() => setSchoolGrade(g)}>
            {SCHOOL_GRADE_LABEL[g]}
          </button>
        ))}
        <button type="button" className={`chip ${schoolGrade === 'none' ? 'chip-active' : ''}`} onClick={() => setSchoolGrade('none')}>
          未标年级
        </button>
      </div>

      <FilterLabel>理解难度</FilterLabel>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`chip ${comprehension === 'all' ? 'chip-active' : ''}`} onClick={() => setComprehension('all')}>
          全部
        </button>
        {COMPREHENSIONS.map((c) => (
          <button
            key={c}
            type="button"
            className={`chip ${comprehension === c ? 'chip-active' : ''}`}
            onClick={() => setComprehension(c)}
            title={COMPREHENSION_DESC[c]}
          >
            {COMPREHENSION_LABEL[c]}（{COMPREHENSION_DESC[c]}）
          </button>
        ))}
      </div>

      <FilterLabel>题材</FilterLabel>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`chip ${genre === 'all' ? 'chip-active' : ''}`} onClick={() => setGenre('all')}>
          全部
        </button>
        {GENRES.map((g) => (
          <button key={g} type="button" className={`chip ${genre === g ? 'chip-active' : ''}`} onClick={() => setGenre(g)}>
            {GENRE_ICON[g]} {g}
          </button>
        ))}
      </div>

      <FilterLabel>季节</FilterLabel>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`chip ${season === 'all' ? 'chip-active' : ''}`} onClick={() => setSeason('all')}>
          全部
        </button>
        {SEASONS.map((s) => (
          <button key={s} type="button" className={`chip ${season === s ? 'chip-active' : ''}`} onClick={() => setSeason(s)}>
            {SEASON_ICON[s]} {s}
          </button>
        ))}
        <button type="button" className={`chip ${season === 'none' ? 'chip-active' : ''}`} onClick={() => setSeason('none')}>
          不限季节
        </button>
      </div>

      <FilterLabel>诗人</FilterLabel>
      <select
        value={author}
        onChange={(e) => setAuthor(e.target.value)}
        className="w-full sm:w-auto"
      >
        <option value="all">全部诗人</option>
        {authors.map(([name, n]) => (
          <option key={name} value={name}>
            {name}（{n}）
          </option>
        ))}
      </select>

      <FilterLabel>状态</FilterLabel>
      <div className="flex flex-wrap gap-2">
        {(['all', 'new', 'learning', 'mastered'] as StatusFilter[]).map((key) => (
          <button key={key} type="button" className={`chip ${status === key ? 'chip-active' : ''}`} onClick={() => setStatus(key)}>
            {key === 'all' ? '全部' : STATUS_LABEL[key]}
          </button>
        ))}
      </div>
        </>
      )}

      <div className="flex items-center justify-between">
        <p className="text-xs text-muted">找到 {filtered.length} 首</p>
        <div className="flex items-center gap-3">
          {anyFilter && (
            <button type="button" className="text-xs text-cinnabar underline-offset-2 hover:underline" onClick={clearAll}>
              清除筛选
            </button>
          )}
          <div className="inline-flex rounded-xl border border-line bg-card p-0.5">
            <button
              type="button"
              className={`rounded-lg px-3 py-1 text-xs transition ${view === 'list' ? 'bg-cinnabar-soft text-cinnabar' : 'text-muted'}`}
              onClick={() => setView('list')}
            >
              列表
            </button>
            <button
              type="button"
              className={`rounded-lg px-3 py-1 text-xs transition ${view === 'grid' ? 'bg-cinnabar-soft text-cinnabar' : 'text-muted'}`}
              onClick={() => setView('grid')}
            >
              诗卡
            </button>
          </div>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="card px-4 py-10 text-center text-sm text-muted">没有找到符合条件的诗</div>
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
              <div key={poem.id} className="flex items-center gap-2 px-4 py-3.5">
                <Link
                  to={`/learn/${poem.id}`}
                  className="flex min-w-0 flex-1 items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-poem text-xl">{poem.title}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5 truncate text-xs text-muted">
                      {poem.dynasty ? `${poem.dynasty} · ` : ''}
                      {poem.author}
                      {poem.grade ? ` · ${poem.grade}` : ''}
                      <span className="inline-flex items-center rounded-full bg-[#F3EBDD] px-1.5 py-0.5 text-[10px] text-[#8A6415]">
                        {GENRE_ICON[poem.genre]} {poem.genre}
                      </span>
                      {poem.season && (
                        <span className="inline-flex items-center rounded-full bg-[#F3EBDD] px-1.5 py-0.5 text-[10px] text-[#8A6415]">
                          {SEASON_ICON[poem.season]} {poem.season}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs text-muted">L{poem.level}</span>
                    <span className={STATUS_STYLE[key]}>{STATUS_LABEL[key]}</span>
                  </div>
                </Link>
                {hasKnowledge(poem.id) && (
                  <Link
                    to={`/knowledge/${poem.id}`}
                    aria-label={`${poem.title}的小课堂`}
                    className="inline-flex min-h-[40px] shrink-0 items-center rounded-full border border-cinnabar/30 bg-cinnabar-soft px-2.5 text-[11px] text-cinnabar"
                  >
                    小课堂
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}

function FilterLabel({ children }: { children: ReactNode }) {
  return <p className="text-xs font-medium text-muted">{children}</p>;
}
