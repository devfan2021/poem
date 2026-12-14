import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import PoemText from '../components/PoemText';
import RatingButtons from '../components/RatingButtons';
import { useCelebration, useMilestoneCheck } from '../components/CelebrationProvider';
import { db, getSettings } from '../db/db';
import type { Poem, Rating } from '../data/types';
import { todayStr } from '../lib/date';
import { buildTodayPlan } from '../lib/plan';
import { isMastered, nextState } from '../lib/srs';

export default function Review() {
  const due = useLiveQuery(async () => {
    const [poems, reviews, settings] = await Promise.all([
      db.poems.toArray(),
      db.reviews.toArray(),
      getSettings(),
    ]);
    return buildTodayPlan(poems, reviews, settings).due;
  }, []);

  const { celebrate } = useCelebration();
  const milestoneCheck = useMilestoneCheck();
  const [queue, setQueue] = useState<Poem[] | null>(null);
  const [total, setTotal] = useState(0);
  const [done, setDone] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [showPinyin, setShowPinyin] = useState(false);

  useEffect(() => {
    if (due && queue === null) {
      setQueue(due);
      setTotal(due.length);
    }
  }, [due, queue]);

  const current = queue?.[0];

  useEffect(() => {
    setRevealed(false);
    setShowPinyin(false);
  }, [current?.id]);

  async function rate(rating: Rating) {
    if (!current) return;
    const prev = await db.reviews.get(current.id);
    const next = nextState(current.id, prev, rating);
    await db.reviews.put(next);
    await db.sessions.add({
      poemId: current.id,
      mode: 'review',
      rating,
      date: todayStr(),
      createdAt: Date.now(),
    });
    const wasLast = queue.length === 1;
    setQueue((q) => (q ? q.slice(1) : q));
    setDone((d) => d + 1);
    celebrate(wasLast ? 'great' : 'good');
    const allReviews = await db.reviews.toArray();
    void milestoneCheck(allReviews.filter(isMastered).length);
  }

  if (!queue) {
    return <p className="py-24 text-center text-sm text-muted">正在整理复习清单…</p>;
  }

  if (queue.length === 0) {
    return (
      <div className="space-y-5 fade-up">
        <header className="text-center">
          <p className="text-sm text-muted">复习结束</p>
          <h1 className="mt-1 font-poem text-3xl">今天复习了 {done} 首</h1>
        </header>
        <section className="card p-6 text-center">
          <p className="text-base text-muted">
            {done > 0 ? '一次不需要背太多，明天再见到它们就好。' : '今天没有到期的复习，去学一首新诗吧。'}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link to="/" className="btn btn-ghost">
              回到今日
            </Link>
            <Link to="/library" className="btn btn-primary">
              去诗库看看
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const progress = total > 0 ? (done / total) * 100 : 0;
  const active = queue[0];

  return (
    <div className="space-y-4 fade-up">
      <header className="space-y-2">
        <div className="flex items-center justify-between text-sm text-muted">
          <Link to="/" className="chip">
            ← 退出
          </Link>
          <span>
            {done + 1} / {total}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-cinnabar transition-[width] duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <section className="card px-4 py-6">
        <div className="text-center">
          <h1 className="font-poem text-3xl">{active.title}</h1>
          <p className="mt-1.5 text-sm text-muted">
            {active.dynasty ? `${active.dynasty} · ` : ''}
            {active.author}
          </p>
        </div>

        {revealed ? (
          <div className="mt-5 border-t border-line pt-5">
            <PoemText lines={active.lines} showPinyin={showPinyin} size="md" />
            {showPinyin === false && (
              <button
                type="button"
                className="btn btn-ghost mt-4 w-full"
                onClick={() => setShowPinyin(true)}
              >
                显示拼音
              </button>
            )}
          </div>
        ) : (
          <div className="mt-6 rounded-xl bg-paper px-4 py-8 text-center">
            <p className="text-sm text-muted">先在心里默背一遍</p>
            <button type="button" className="btn btn-primary mt-4 w-full" onClick={() => setRevealed(true)}>
              显示原文对照
            </button>
          </div>
        )}
      </section>

      <RatingButtons
        heading={revealed ? '对照一下，给自己打个分' : '背完并对照原文后再打分'}
        disabled={!revealed}
        onRate={rate}
      />
    </div>
  );
}
