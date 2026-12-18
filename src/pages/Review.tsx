import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import PoemText from '../components/PoemText';
import RecitationCheck from '../components/RecitationCheck';
import RatingButtons from '../components/RatingButtons';
import { useCelebration, useMilestoneCheck } from '../components/CelebrationProvider';
import { db, getSettings } from '../db/db';
import type { Poem, Rating, VerificationRecord } from '../data/types';
import { todayStr } from '../lib/date';
import { buildTodayPlan } from '../lib/plan';
import { buildRecitationQuestions, type QuizQuestion as Question } from '../lib/quiz';
import { canChooseEasy, isVerificationPassed, recommendRating } from '../lib/recitation';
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
  const [questions, setQuestions] = useState<Question[]>([]);
  const [verification, setVerification] = useState<VerificationRecord | null>(null);
  const [quizUnavailable, setQuizUnavailable] = useState(false);
  const [sessionVerified, setSessionVerified] = useState(0);
  const [sessionPerfect, setSessionPerfect] = useState(0);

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
    setQuestions([]);
    setVerification(null);
    setQuizUnavailable(false);
  }, [current?.id]);

  function startQuiz() {
    if (!current || !data) return;
    const qs = buildRecitationQuestions(current, data.poems);
    if (qs.length === 0) {
      // 极端兜底：出不了题时直接看原文自评
      setQuizUnavailable(true);
      setQuizOpen(false);
      setRevealed(true);
      return;
    }
    setQuestions(qs);
    setVerification(null);
    setRevealed(false);
    setQuizOpen(true);
  }

  function finishQuiz(result: VerificationRecord) {
    setVerification(result);
    setQuizOpen(false);
    setRevealed(true);
  }

  function skipQuiz() {
    setQuizOpen(false);
    setVerification(null);
    setRevealed(true);
  }

  async function rate(rating: Rating) {
    if (!current) return;
    const quizEnabled = data?.quizOn !== false && !quizUnavailable;
    if (rating === 'easy' && quizEnabled && !canChooseEasy(verification)) return;
    const prev = await db.reviews.get(current.id);
    const next = nextState(current.id, prev, rating);
    await db.reviews.put(next);
    await db.sessions.add({
      poemId: current.id,
      mode: 'review',
      rating,
      date: todayStr(),
      createdAt: Date.now(),
      ...(verification ? { verification } : {}),
    });
    if (verification) {
      setSessionVerified((count) => count + 1);
      if (isVerificationPassed(verification)) setSessionPerfect((count) => count + 1);
    }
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
          {sessionVerified > 0 && (
            <p className="mt-2 text-xs text-muted">
              其中 {sessionVerified} 首完成了背诵抽查，{sessionPerfect} 首全对。
            </p>
          )}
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
  const quizEnabled = data?.quizOn !== false && !quizUnavailable;
  const easyLocked = quizEnabled && !canChooseEasy(verification);
  const passed = isVerificationPassed(verification);
  const recommended = recommendRating(verification);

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
          {quizOpen && questions.length > 0 ? (
            <RecitationCheck
              questions={questions}
              onFinished={finishQuiz}
              onSkip={skipQuiz}
              skipLabel="跳过抽查，直接看原文"
            />
          ) : revealed ? (
            <>
              {verification && (
                <p
                  className={`mb-4 rounded-xl px-3 py-2 text-center text-sm ${
                    passed ? 'bg-jade-soft text-jade' : 'bg-cinnabar-soft text-cinnabar'
                  }`}
                >
                  {passed
                    ? `背诵抽查 ${verification.correct}/${verification.total} 全部答对 · 可以选「脱口而出」`
                    : `背诵抽查 ${verification.correct}/${verification.total} · 建议选「${
                        recommended === 'hard' ? '卡住了' : '想了一下'
                      }」`}
                </p>
              )}
              <PoemText lines={active.lines} showPinyin={showPinyin} size="md" />
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button type="button" className="chip" onClick={() => setRevealed(false)}>
                  <EyeIcon open={false} className="h-4 w-4" />
                  <span className="ml-1">隐藏原文</span>
                </button>
                {!showPinyin && (
                  <button type="button" className="chip" onClick={() => setShowPinyin(true)}>
                    显示拼音
                  </button>
                )}
                {quizEnabled && !verification && (
                  <button type="button" className="chip" onClick={startQuiz}>
                    补做背诵抽查
                  </button>
                )}
              </div>
            </>
          ) : quizEnabled && !verification ? (
            <>
              <button type="button" className="btn btn-primary w-full" onClick={startQuiz}>
                背完了，开始背诵抽查
              </button>
              <p className="mt-1.5 text-center text-[11px] text-muted">
                按整首诗随机出 2–3 题，答完再对照原文
              </p>
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="mx-auto mt-3 flex items-center gap-1.5 text-xs text-muted underline underline-offset-2"
              >
                <EyeIcon open={true} className="h-4 w-4" />
                想不起来？直接看原文对照
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="flex w-full flex-col items-center gap-2.5 rounded-xl bg-paper py-10 text-muted transition hover:bg-paper/70"
              aria-label="显示原文"
            >
              <EyeIcon open={true} className="h-12 w-12" />
              <span className="text-sm">
                {verification ? '查看原文' : '先在心里默背一遍，点眼睛看原文'}
              </span>
            </button>
          )}
        </div>
      </section>

      <RatingButtons
        heading={revealed ? '对照一下，给自己打个分' : '背完并对照原文后再打分'}
        disabled={!revealed}
        onRate={rate}
        recommended={recommended}
        disabledRatings={easyLocked ? ['easy'] : []}
      />
      {revealed && easyLocked && (
        <p className="text-center text-[11px] leading-relaxed text-muted">
          {verification
            ? `「脱口而出」要抽查全对才能选；这次答对 ${verification.correct}/${verification.total}，按建议档位记更准。`
            : '还没做背诵抽查；完成抽查且全对才能选「脱口而出」，其余档位正常记录。'}
        </p>
      )}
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
