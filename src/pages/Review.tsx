import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import PoemText from '../components/PoemText';
import QuizQuestion from '../components/QuizQuestion';
import RatingButtons from '../components/RatingButtons';
import { useCelebration, useMilestoneCheck } from '../components/CelebrationProvider';
import { db, getSettings } from '../db/db';
import type { Poem, Rating } from '../data/types';
import { todayStr } from '../lib/date';
import { buildTodayPlan } from '../lib/plan';
import { QUIZ_KINDS, makeAnyQuestion, type QuizQuestion as Question } from '../lib/quiz';
import { isMastered, nextState } from '../lib/srs';

export default function Review() {
  const today = todayStr();
  const data = useLiveQuery(async () => {
    const [poems, reviews, settings, todaySessions] = await Promise.all([
      db.poems.toArray(),
      db.reviews.toArray(),
      getSettings(),
      db.sessions.where('date').equals(today).toArray(),
    ]);
    const plan = buildTodayPlan(poems, reviews, settings);
    const learnedToday = new Set(
      todaySessions.filter((s) => s.mode === 'learn').map((s) => s.poemId),
    ).size;
    const quotaLeft = learnedToday < settings.newPerDay;
    return {
      due: plan.due,
      poems,
      quizOn: settings.quizOn !== false,
      nextFresh: quotaLeft ? plan.fresh[0] ?? null : null,
    };
  }, [today]);

  const { celebrate } = useCelebration();
  const milestoneCheck = useMilestoneCheck();
  const [queue, setQueue] = useState<Poem[] | null>(null);
  const [total, setTotal] = useState(0);
  const [done, setDone] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [showPinyin, setShowPinyin] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizRound, setQuizRound] = useState(0);
  const [question, setQuestion] = useState<Question | null>(null);
  const [check, setCheck] = useState<'correct' | 'wrong' | null>(null);

  useEffect(() => {
    if (data && queue === null) {
      setQueue(data.due);
      setTotal(data.due.length);
    }
  }, [data, queue]);

  const current = queue?.[0];

  useEffect(() => {
    setRevealed(false);
    setShowPinyin(false);
    setQuizOpen(false);
    setQuestion(null);
    setCheck(null);
  }, [current?.id]);

  function startQuiz() {
    if (!current || !data) return;
    const next = makeAnyQuestion(current, data.poems, Math.random, QUIZ_KINDS[done % QUIZ_KINDS.length]);
    if (!next) {
      setRevealed(true);
      return;
    }
    setQuestion(next);
    setQuizOpen(true);
    setCheck(null);
    setQuizRound((round) => round + 1);
  }

  function handleAnswered(correct: boolean) {
    setCheck(correct ? 'correct' : 'wrong');
    setQuizOpen(false);
    setRevealed(true);
  }

  function skipQuiz() {
    setQuizOpen(false);
    setRevealed(true);
    setCheck(null);
  }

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
          {data?.nextFresh && (
            <Link to={`/learn/${data.nextFresh.id}`} className="btn btn-primary mt-4 w-full">
              去学新诗《{data.nextFresh.title}》
            </Link>
          )}
          <div className={`grid grid-cols-2 gap-2.5 ${data?.nextFresh ? 'mt-2.5' : 'mt-4'}`}>
            <Link to="/" className="btn btn-ghost">
              回到今日
            </Link>
            <Link to="/library" className={data?.nextFresh ? 'btn btn-ghost' : 'btn btn-primary'}>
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

        <div className="mt-5 border-t border-line pt-5">
          {quizOpen && question ? (
            <div>
              <QuizQuestion key={quizRound} question={question} onAnswered={handleAnswered} />
              <button
                type="button"
                className="mt-3 block w-full text-center text-xs text-muted underline underline-offset-2"
                onClick={skipQuiz}
              >
                跳过检测，直接看原文
              </button>
            </div>
          ) : revealed ? (
            <>
              {check && (
                <p
                  className={`mb-4 rounded-xl px-3 py-2 text-center text-sm ${
                    check === 'correct' ? 'bg-jade-soft text-jade' : 'bg-cinnabar-soft text-cinnabar'
                  }`}
                >
                  {check === 'correct'
                    ? '小检测答对了 · 建议选「脱口而出」'
                    : '小检测没答对 · 建议选「想了一下」'}
                </p>
              )}
              <PoemText lines={active.lines} showPinyin={showPinyin} size="md" />
              <div className="mt-4 flex items-center justify-center gap-2.5">
                <button type="button" className="chip" onClick={() => setRevealed(false)}>
                  <EyeIcon open={false} className="h-4 w-4" />
                  <span className="ml-1">隐藏原文</span>
                </button>
                {!showPinyin && (
                  <button type="button" className="chip" onClick={() => setShowPinyin(true)}>
                    显示拼音
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="flex w-full flex-col items-center gap-2.5 rounded-xl bg-paper py-10 text-muted transition hover:bg-paper/70"
                aria-label="显示原文"
              >
                <EyeIcon open={true} className="h-12 w-12" />
                <span className="text-sm">先在心里默背一遍，点眼睛看原文</span>
              </button>
              {data?.quizOn && (
                <>
                  <button type="button" className="btn btn-ghost mt-3 w-full" onClick={startQuiz}>
                    先来个 30 秒小检测
                  </button>
                  <p className="mt-1.5 text-center text-[11px] text-muted">
                    会提示一句原文，答完再对照背诵
                  </p>
                </>
              )}
            </>
          )}
        </div>
      </section>

      <RatingButtons
        heading={revealed ? '对照一下，给自己打个分' : '背完并对照原文后再打分'}
        disabled={!revealed}
        onRate={rate}
        recommended={check === 'correct' ? 'easy' : check === 'wrong' ? 'ok' : undefined}
      />
    </div>
  );
}

function EyeIcon({ open, className }: { open: boolean; className?: string }) {
  return open ? (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    </svg>
  ) : (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
      />
    </svg>
  );
}
