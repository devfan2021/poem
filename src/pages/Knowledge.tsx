import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { KnowledgeProgress, Poem, PoemKnowledge } from '../data/types';
import { formatCn, todayStr } from '../lib/date';
import { isRecallDue, listKnowledge } from '../lib/knowledge';

interface LessonEntry {
  knowledge: PoemKnowledge;
  poem: Poem;
  progress?: KnowledgeProgress;
  learned: boolean;
}

/** 诗词小课堂总览：按「待回想 → 已会未探索 → 已探索 → 其他」排列，不排名、不显示连续打卡 */
export default function Knowledge() {
  const poems = useLiveQuery(() => db.poems.toArray(), []);
  const reviews = useLiveQuery(() => db.reviews.toArray(), []);
  const progressList = useLiveQuery(() => db.knowledgeProgress.toArray(), []);
  const today = todayStr();

  if (!poems || !reviews || !progressList) {
    return <p className="py-24 text-center text-sm text-muted">正在打开小课堂…</p>;
  }

  const poemMap = new Map(poems.map((poem) => [poem.id, poem]));
  const learnedIds = new Set(reviews.map((review) => review.poemId));
  const progressMap = new Map(progressList.map((progress) => [progress.poemId, progress]));

  const entries: LessonEntry[] = listKnowledge().flatMap((knowledge) => {
    const poem = poemMap.get(knowledge.poemId);
    if (!poem) return [];
    return [
      {
        knowledge,
        poem,
        progress: progressMap.get(poem.id),
        learned: learnedIds.has(poem.id),
      },
    ];
  });

  const rank = (entry: LessonEntry): number => {
    const progress = entry.progress;
    if (progress && progress.nextRecallDate <= today) return 0;
    if (!progress && entry.learned) return 1;
    if (progress) return 2;
    return 3;
  };

  entries.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      (a.progress?.nextRecallDate ?? '').localeCompare(b.progress?.nextRecallDate ?? '') ||
      a.poem.level - b.poem.level ||
      a.poem.title.localeCompare(b.poem.title, 'zh'),
  );

  const exploredCount = entries.filter((entry) => !!entry.progress).length;
  const dueCount = entries.filter((entry) => isRecallDue(entry.progress, today)).length;
  const learnedCoveredCount = entries.filter((entry) => entry.learned).length;

  return (
    <div className="space-y-4">
      <header className="flex items-end justify-between gap-2">
        <div>
          <p className="text-sm text-muted">诗词素养 · 和背诗复习分开记</p>
          <h1 className="mt-1 font-poem text-3xl">诗词小课堂</h1>
        </div>
        <span className="chip whitespace-nowrap">已探索 {exploredCount} 首</span>
      </header>

      <section className="card space-y-1 p-4">
        <p className="text-sm leading-relaxed">
          每次用 1–2 分钟，从一首熟悉的诗里发现一件小事。看卡片、听一听、再轻轻回想一想。
        </p>
        <p className="text-xs leading-relaxed text-muted">
          {dueCount > 0
            ? `有 ${dueCount} 首到了回想时间，没到时间也可以提前看。`
            : '不限时、不排名、不扣分；不会改动背诗复习、到期日或宠物打卡。'}
        </p>
      </section>

      {learnedCoveredCount === 0 && (
        <section className="card space-y-2.5 p-4">
          <p className="text-sm font-medium">先从哪里开始？</p>
          <p className="text-xs leading-relaxed text-muted">
            {reviews.length === 0
              ? '还没有录入已会背的诗。可以在家长页用入学摸底勾选已经会背的诗，首页就会从这些熟悉的诗里每天推荐一首小课堂；也可以直接在下面任选一首先看看。'
              : '你已会的诗里暂时还没有小课堂内容（首批覆盖 30 首常见诗）。可以在下面任选一首先看看。'}
          </p>
          <div className="flex flex-wrap gap-2">
            {reviews.length === 0 && (
              <Link to="/parent" className="btn btn-primary min-h-[40px] px-3 py-1.5 text-sm">
                去家长页摸底
              </Link>
            )}
            <Link to="/library" className="btn btn-ghost min-h-[40px] px-3 py-1.5 text-sm">
              去诗库
            </Link>
          </div>
        </section>
      )}

      <section className="space-y-2.5" aria-label="小课堂列表">
        {entries.map(({ knowledge, poem, progress, learned }) => {
          const due = isRecallDue(progress, today);
          const explored = !!progress;
          return (
            <Link
              key={poem.id}
              to={`/knowledge/${poem.id}`}
              className="card flex items-center justify-between gap-3 p-3.5 transition active:scale-[0.99]"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="font-poem text-xl">{poem.title}</p>
                  {learned && <span className="chip chip-active chip-sm">已会</span>}
                  {due && (
                    <span className="rounded-full bg-cinnabar-soft px-2 py-0.5 text-[11px] text-cinnabar">
                      待回想
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs text-muted">
                  {poem.dynasty ? `${poem.dynasty} · ` : ''}
                  {poem.author} · {knowledge.cards.length} 张知识卡
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  {explored
                    ? due
                      ? '到了回想时间，点开先想一想'
                      : `已探索 · 下次回想 ${formatCn(progress.nextRecallDate)}`
                    : learned
                      ? '从会的诗里发现一个新知识点'
                      : '还没探索 · 不要求先背过'}
                </p>
              </div>
              <span className="shrink-0 text-sm text-cinnabar">{explored ? '再看' : '去看看'} →</span>
            </Link>
          );
        })}
      </section>

      <p className="text-center text-[11px] leading-relaxed text-muted">
        小课堂每次 1–2 分钟，不限时、不排名。探索和回想只记在这里，不会改背诗复习或宠物打卡。
      </p>
    </div>
  );
}
