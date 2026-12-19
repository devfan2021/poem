import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import QuizQuestion from '../components/QuizQuestion';
import { useCelebration } from '../components/CelebrationProvider';
import { db, getSettings } from '../db/db';
import { formatCn, todayStr } from '../lib/date';
import {
  QUIZ_META,
  buildDailyQuiz,
  dailyKind,
  quizSeed,
  type QuizQuestion as Question,
} from '../lib/quiz';

const QUESTION_COUNT = 5;
const GAME_SECONDS = 60;

type Phase = 'intro' | 'playing' | 'done';

export default function Play() {
  const poems = useLiveQuery(() => db.poems.toArray(), []);
  const reviews = useLiveQuery(() => db.reviews.toArray(), []);
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const { celebrate } = useCelebration();

  const today = todayStr();
  const kind = dailyKind(today);
  const meta = QUIZ_META[kind];

  const [phase, setPhase] = useState<Phase>('intro');
  const [deck, setDeck] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [seconds, setSeconds] = useState(GAME_SECONDS);
  const [run, setRun] = useState(0);
  const [best, setBest] = useState(0);
  const [finalScore, setFinalScore] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const finished = useRef(false);

  const learnedCount = reviews?.length ?? 0;

  useEffect(() => {
    if (settings?.quizDate === today && typeof settings.quizBest === 'number') {
      setBest(settings.quizBest);
    }
  }, [settings?.quizDate, settings?.quizBest, today]);

  async function finish(scoreNow: number, outOfTime: boolean) {
    if (finished.current) return;
    finished.current = true;
    setPhase('done');
    setFinalScore(scoreNow);
    setTimedOut(outOfTime);

    const latest = settings ?? (await getSettings());
    const prevBest = latest.quizDate === today ? latest.quizBest ?? 0 : 0;
    const nextBest = Math.max(prevBest, scoreNow);
    setBest(nextBest);
    await db.settings.put({ ...latest, quizDate: today, quizBest: nextBest });
    celebrate(scoreNow >= 4 ? 'great' : 'good');
  }

  useEffect(() => {
    if (phase !== 'playing') return;
    if (seconds <= 0) {
      void finish(score, true);
      return;
    }
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
    // finish/score 仅在秒数归零时读取一次，故意不放进依赖里，避免每秒重建定时器
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, seconds]);

  function start(nextRun = run) {
    if (!poems) return;
    const learned = new Set((reviews ?? []).map((review) => review.poemId));
    const questions = buildDailyQuiz({
      poems,
      learnedIds: learned,
      kind,
      count: QUESTION_COUNT,
      seed: quizSeed(today) + nextRun * 7919,
    });
    if (questions.length === 0) return;

    finished.current = false;
    setDeck(questions);
    setIndex(0);
    setScore(0);
    setSeconds(GAME_SECONDS);
    setRun(nextRun);
    setFinalScore(0);
    setTimedOut(false);
    setPhase('playing');
  }

  function handleAnswered(correct: boolean) {
    if (finished.current) return;
    const nextScore = score + (correct ? 1 : 0);
    setScore(nextScore);
    if (index + 1 >= deck.length) {
      void finish(nextScore, false);
    } else {
      setIndex((value) => value + 1);
    }
  }

  if (!poems || !reviews) {
    return <p className="py-24 text-center text-sm text-muted">正在准备小游戏…</p>;
  }

  if (phase === 'playing' && deck[index]) {
    return (
      <div className="space-y-4 fade-up">
        <header className="space-y-2">
          <div className="flex items-center justify-between text-sm text-muted">
            <button type="button" className="chip" onClick={() => void finish(score, false)}>
              ← 结束
            </button>
            <span>
              {index + 1} / {deck.length}
            </span>
            <span className="chip">{seconds}s</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full bg-cinnabar transition-[width] duration-1000 ease-linear"
              style={{ width: `${(seconds / GAME_SECONDS) * 100}%` }}
            />
          </div>
        </header>

        <section className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs text-muted">
              今日小游戏 · {meta.icon} {meta.label}
            </p>
            <p className="text-xs font-medium text-cinnabar">得分 {score}</p>
          </div>
          <QuizQuestion
            key={`${run}-${index}`}
            question={deck[index]}
            onAnswered={handleAnswered}
            timeLabel="每日挑战"
          />
        </section>
      </div>
    );
  }

  if (phase === 'done') {
    const stars = finalScore >= 5 ? '⭐⭐⭐' : finalScore >= 3 ? '⭐⭐' : finalScore >= 1 ? '⭐' : '💪';
    const comment =
      finalScore >= 5
        ? '全对！今天这首诗你记得很牢'
        : finalScore >= 3
          ? '不错，错的那一句明天复习时留意一下'
          : '没关系，明天再玩一次就熟了';
    return (
      <div className="space-y-4 fade-up">
        <header className="text-center">
          <p className="text-sm text-muted">{timedOut ? '时间到' : '今日小游戏结束'}</p>
          <h1 className="mt-1 font-poem text-3xl">
            {meta.icon} {meta.label}
          </h1>
        </header>

        <section className="card p-6 text-center">
          <p className="text-4xl">{stars}</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-cinnabar">
            {finalScore} / {deck.length}
          </p>
          <p className="mt-2 text-sm text-muted">{comment}</p>
          <p className="mt-3 text-xs text-muted">今天最好成绩 {best} / {deck.length}</p>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <Link to="/" className="btn btn-ghost">
              回今日
            </Link>
            <button type="button" className="btn btn-primary" onClick={() => start(run + 1)}>
              再来一局
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4 fade-up">
      <header>
        <p className="text-sm text-muted">{formatCn(today)} · 每天换一种玩法</p>
        <h1 className="mt-1 font-poem text-3xl">今日小游戏</h1>
      </header>

      <section className="card p-6 text-center">
        <p className="text-5xl leading-none">{meta.icon}</p>
        <h2 className="mt-3 font-poem text-2xl">{meta.label}</h2>
        <p className="mt-1 text-sm text-muted">{meta.tip}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <span className="chip">5 题</span>
          <span className="chip">60 秒</span>
          <span className="chip">从学过的诗里出题</span>
        </div>
        {learnedCount < 3 ? (
          <p className="mt-3 text-xs leading-relaxed text-muted">
            学过的诗还不多，先用低年级的诗陪你玩；等背得多了，题目都会从你学过的诗里来。
          </p>
        ) : (
          <p className="mt-3 text-xs leading-relaxed text-muted">
            优先从你学过的 {learnedCount} 首诗里抽题，答对不改变复习计划，放心玩。
          </p>
        )}
        <button type="button" className="btn btn-primary mt-5 w-full" onClick={() => start(run)}>
          开始 · 60 秒
        </button>
        {best > 0 && (
          <p className="mt-2 text-xs text-jade">
            今天最好成绩 {best} / {QUESTION_COUNT}
          </p>
        )}
      </section>

      <Link to="/arena" className="card flex items-center justify-between gap-3 p-4">
        <div>
          <p className="font-medium">诗词训练场</p>
          <p className="mt-1 text-xs text-muted">接句、诗人称号、诗眼、多选、飞花令等比赛题型</p>
        </div>
        <span className="shrink-0 text-sm text-cinnabar">开始训练 →</span>
      </Link>

      <Link to="/" className="btn btn-ghost w-full">
        回今日
      </Link>
    </div>
  );
}
