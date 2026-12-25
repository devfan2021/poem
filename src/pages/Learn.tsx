import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import PoemText from '../components/PoemText';
import RatingButtons from '../components/RatingButtons';
import RecitationCheck from '../components/RecitationCheck';
import Recorder from '../components/Recorder';
import { useCelebration, useMilestoneCheck } from '../components/CelebrationProvider';
import { PetGrowthHint } from '../components/pet/PetGrowthHint';
import { DEFAULT_SETTINGS, db } from '../db/db';
import type { Rating, ReviewState, VerificationRecord } from '../data/types';
import { poemImageUrl } from '../data/poemImages';
import { daysUntil, formatCn, todayStr } from '../lib/date';
import { hasKnowledge } from '../lib/knowledge';
import { buildTodayPlan } from '../lib/plan';
import { buildRecitationQuestions, type QuizQuestion as Question } from '../lib/quiz';
import { canChooseEasy, isVerificationPassed, recommendRating } from '../lib/recitation';
import { isMastered, nextState, stageText } from '../lib/srs';
import { canSpeak, speak } from '../lib/tts';

type Phase = 'study' | 'recite' | 'check' | 'compare';

export default function Learn() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const poem = useLiveQuery(() => (id ? db.poems.get(id) : undefined), [id]);
  const state = useLiveQuery(() => (id ? db.reviews.get(id) : undefined), [id]);
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const allPoems = useLiveQuery(() => db.poems.toArray(), []);
  const allReviews = useLiveQuery(() => db.reviews.toArray(), []);
  const today = todayStr();
  const todaySessions = useLiveQuery(
    () => db.sessions.where('date').equals(today).toArray(),
    [today],
  );
  const { celebrate } = useCelebration();
  const milestoneCheck = useMilestoneCheck();
  const [showPinyin, setShowPinyin] = useState(true);
  const [result, setResult] = useState<ReviewState | null>(null);
  const [phase, setPhase] = useState<Phase>('study');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [verification, setVerification] = useState<VerificationRecord | null>(null);
  const [hintStep, setHintStep] = useState(0);
  const [hintLine, setHintLine] = useState(0);
  const pinyinInitialized = useRef(false);

  useEffect(() => {
    if (!pinyinInitialized.current && settings) {
      setShowPinyin(settings.showPinyin);
      pinyinInitialized.current = true;
    }
  }, [settings]);

  // 从一首诗直接跳到下一首时路由复用同一个组件，清掉上一首的背诵、抽查与结果状态
  useEffect(() => {
    setResult(null);
    setPhase('study');
    setQuestions([]);
    setVerification(null);
    setHintStep(0);
    setHintLine(0);
  }, [id]);

  if (!poem) {
    return <p className="py-24 text-center text-sm text-muted">正在打开这首诗…</p>;
  }

  const plan =
    allPoems && allReviews
      ? buildTodayPlan(allPoems, allReviews, settings ?? DEFAULT_SETTINGS)
      : null;
  // 今日新诗额度用完就不再推「学下一首」，保持「每天少量新诗，做完即止」
  const learnedToday = new Set(
    (todaySessions ?? []).filter((s) => s.mode === 'learn').map((s) => s.poemId),
  ).size;
  const freshQuotaLeft = learnedToday < (settings ?? DEFAULT_SETTINGS).newPerDay;
  const nextPoem = freshQuotaLeft ? plan?.fresh.find((item) => item.id !== poem.id) ?? null : null;

  function togglePinyin() {
    const next = !showPinyin;
    setShowPinyin(next);
    if (settings) void db.settings.put({ ...settings, showPinyin: next });
  }

  async function handleRate(rating: Rating) {
    if (!poem) return;
    // 背诵抽查结果决定能否选「脱口而出」（抽查全对才可以）
    if (rating === 'easy' && verification && !canChooseEasy(verification)) return;
    const prev = await db.reviews.get(poem.id);
    const next = nextState(poem.id, prev, rating);
    await db.reviews.put(next);
    await db.sessions.add({
      poemId: poem.id,
      mode: prev ? 'review' : 'learn',
      rating,
      date: todayStr(),
      createdAt: Date.now(),
      ...(verification ? { verification } : {}),
    });
    celebrate(rating === 'easy' ? 'great' : rating === 'ok' ? 'good' : 'soft');
    setResult(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const allReviews = await db.reviews.toArray();
    void milestoneCheck(allReviews.filter(isMastered).length);
  }

  function startRecite() {
    setHintStep(0);
    setHintLine(0);
    setPhase('recite');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startCheck() {
    if (!poem) return;
    const pool = allPoems && allPoems.length > 0 ? allPoems : [poem];
    const qs = buildRecitationQuestions(poem, pool);
    setQuestions(qs);
    setVerification(null);
    if (qs.length === 0) {
      // 极端兜底：出不了题时直接对照原文自评
      setPhase('compare');
      setShowPinyin(false);
      return;
    }
    setPhase('check');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function finishCheck(record: VerificationRecord) {
    setVerification(record);
    setPhase('compare');
    setShowPinyin(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function retryRecite() {
    setResult(null);
    setVerification(null);
    setQuestions([]);
    setHintStep(0);
    setHintLine(0);
    setPhase('recite');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const hidePoem = phase === 'recite' || phase === 'check';
  const passed = isVerificationPassed(verification);
  const easyLocked = !!verification && !canChooseEasy(verification);
  const recommended = recommendRating(verification);

  const days = state ? daysUntil(state.dueDate) : 0;
  const dueText = days <= 0 ? '今天' : days === 1 ? '明天' : `${days} 天后`;
  const speechSupported = canSpeak();
  const image = poemImageUrl(poem.id, 'full');
  const firstChars = poem.lines
    .map((line) => line.trim().match(/[\u4e00-\u9fa5A-Za-z0-9]/)?.[0] ?? '')
    .filter(Boolean);
  const hasHint = !!poem.hint.trim();

  const titleBlock = (
    <div className="text-center">
      <h1 className="font-poem text-2xl">{poem.title}</h1>
      <p className="mt-1.5 text-xs text-muted">
        {poem.dynasty ? `${poem.dynasty} · ` : ''}
        {poem.author}
        {poem.grade ? ` · ${poem.grade}` : ''}
        {poem.source === '拓展' ? ' · 拓展' : ''}
      </p>
    </div>
  );

  const poemBody = (
    <>
      <PoemText
        lines={poem.lines}
        showPinyin={showPinyin}
        onLineClick={speechSupported ? (line) => speak(line, { voice: settings?.ttsVoice }) : undefined}
      />
      {speechSupported && (
        <p className="mt-4 text-center text-[11px] text-muted">点任意一句，可以单独听这一句</p>
      )}
    </>
  );

  return (
    <div className="space-y-4 fade-up">
      <header className="flex items-center justify-between">
        <button type="button" className="chip" onClick={() => navigate(-1)}>
          ← 返回
        </button>
        {hidePoem ? (
          <span className="chip chip-active">{phase === 'recite' ? '背诵模式' : '抽查中'}</span>
        ) : (
          <button
            type="button"
            className={`chip ${showPinyin ? 'chip-active' : ''}`}
            onClick={togglePinyin}
          >
            拼音{showPinyin ? '开' : '关'}
          </button>
        )}
      </header>

      <section className="card overflow-hidden bg-paper">
        {hidePoem ? (
          <>
            <div className="px-4 pt-6">{titleBlock}</div>
            <div className="px-4 pb-7 pt-5">
              {phase === 'recite' ? (
                <div className="py-4 text-center">
                  <p className="text-xs text-muted">合上原文 · 出声凭记忆背一遍</p>
                  <p className="mt-2 font-poem text-lg">共 {poem.lines.length} 句</p>
                  {poem.hint && (
                    <p className="mx-auto mt-4 max-w-xs text-xs leading-relaxed text-muted">
                      画面提示：{poem.hint}
                    </p>
                  )}
                </div>
              ) : (
                <RecitationCheck questions={questions} onFinished={finishCheck} />
              )}
            </div>
          </>
        ) : image ? (
          <>
            <div className="relative">
              <img src={image} alt="" className="block w-full" />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-paper via-paper/85 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-paper via-paper/95 to-transparent" />
              <div className="absolute inset-x-0 top-0 px-4 pt-4">{titleBlock}</div>
            </div>
            <div className="relative -mt-36 px-4 pb-7">{poemBody}</div>
          </>
        ) : (
          <>
            <div className="px-4 pt-6">{titleBlock}</div>
            <div className="px-4 pb-7 pt-5">{poemBody}</div>
          </>
        )}
      </section>

      {phase === 'recite' && (
        <section className="space-y-2.5">
          <button type="button" className="btn btn-primary w-full" onClick={startCheck}>
            背完了，开始抽查
          </button>

          <details
            className="card px-4 py-3"
            onToggle={(event) => {
              if (event.currentTarget.open) {
                setHintStep((step) => Math.max(step, 1));
              } else {
                setHintStep(0);
                setHintLine(0);
              }
            }}
          >
            <summary className="cursor-pointer text-sm font-medium">卡住了，给点提示</summary>
            <div className="mt-3 space-y-2.5">
              {hintStep >= 1 && (
                <>
                  <p className="text-xs text-muted">每句的第一个字</p>
                  <p className="rounded-xl bg-paper px-3 py-2.5 text-center font-poem text-lg leading-relaxed tracking-[0.3em] text-ink">
                    {firstChars.join(' · ')}
                  </p>
                </>
              )}

              {hasHint && hintStep === 1 && (
                <button
                  type="button"
                  className="btn btn-ghost w-full"
                  onClick={() => setHintStep(2)}
                >
                  还是想不起来，看画面
                </button>
              )}
              {hasHint && hintStep >= 2 && (
                <p className="rounded-xl bg-paper px-3 py-2.5 text-sm leading-relaxed text-muted">
                  {poem.hint}
                </p>
              )}

              {hintStep === (hasHint ? 2 : 1) && (
                <button
                  type="button"
                  className="btn btn-ghost w-full"
                  onClick={() => setHintStep(hasHint ? 3 : 2)}
                >
                  实在卡住，看一句原文
                </button>
              )}
              {hintStep >= (hasHint ? 3 : 2) && (
                <div className="rounded-xl bg-paper px-3 py-2.5">
                  <p className="text-center font-poem text-base leading-relaxed text-ink">
                    {poem.lines[hintLine]}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs text-muted">
                    <button
                      type="button"
                      className="px-2 py-1 disabled:opacity-30"
                      disabled={hintLine === 0}
                      onClick={() => setHintLine((line) => Math.max(0, line - 1))}
                    >
                      上一句
                    </button>
                    <span>
                      {hintLine + 1} / {poem.lines.length}
                    </span>
                    <button
                      type="button"
                      className="px-2 py-1 disabled:opacity-30"
                      disabled={hintLine >= poem.lines.length - 1}
                      onClick={() =>
                        setHintLine((line) => Math.min(poem.lines.length - 1, line + 1))
                      }
                    >
                      下一句
                    </button>
                  </div>
                </div>
              )}
            </div>
          </details>

          <button type="button" className="btn btn-ghost w-full" onClick={() => setPhase('study')}>
            再看一眼原文
          </button>
          <p className="text-center text-[11px] leading-relaxed text-muted">
            抽查会从整首诗随机出 2–3 题；答完全对才能选「脱口而出」。
          </p>
        </section>
      )}

      {phase === 'check' && (
        <p className="text-center text-[11px] leading-relaxed text-muted">
          凭记忆答完，自动对照原文；抽查结果会记入本次练习和家长的每周报告。
        </p>
      )}

      {!hidePoem && phase === 'study' && (
        <>
          <button
            type="button"
            className="btn btn-ghost w-full"
            disabled={!speechSupported}
            onClick={() => speak(poem.lines.join(''), { voice: settings?.ttsVoice })}
          >
            {speechSupported ? '听全文（慢速）' : '这台设备暂不支持朗读'}
          </button>

          {hasKnowledge(poem.id) && (
            <Link
              to={`/knowledge/${poem.id}`}
              className="card flex items-center justify-between gap-3 px-4 py-3 text-left transition active:scale-[0.99]"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium">看看诗背后的故事</p>
                <p className="mt-0.5 text-xs text-muted">
                  诗词小课堂 · 1–2 分钟，和背诗复习分开记
                </p>
              </div>
              <span className="shrink-0 text-sm text-cinnabar">去看看 →</span>
            </Link>
          )}

          <details className="card px-4 py-3">
            <summary className="cursor-pointer text-sm font-medium">这句诗是什么意思</summary>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {poem.translation || '这首诗的白话解释暂未整理。'}
            </p>
          </details>

          <Recorder key={poem.id} poemId={poem.id} />

          {state && !result && (
            <p className="text-center text-xs text-muted">
              已学 · {days <= 0 ? '今天还要再练一次' : `下次复习${dueText}`}
            </p>
          )}

          <section className="space-y-2.5">
            <button type="button" className="btn btn-primary w-full" onClick={startRecite}>
              背一遍，开始抽查
            </button>
            <p className="text-center text-[11px] leading-relaxed text-muted">
              先读熟，再合上原文背一遍；测验通过后自评更准确。
            </p>
          </section>
        </>
      )}

      {!hidePoem && phase === 'compare' && (
        result ? (
          <section className="card p-5 text-center fade-up">
            <p className="text-lg font-medium text-jade">这一次练习记下了</p>
            {verification && (
              <p className={`mt-1.5 text-xs ${passed ? 'text-jade' : 'text-muted'}`}>
                背诵抽查 {verification.correct}/{verification.total}
                {passed ? ' · 全部答对' : ' · 已对照原文'}
              </p>
            )}
            <p className="mt-2 text-sm text-muted">
              {result.dueDate <= todayStr()
                ? '今天再背一遍，明天开始拉长间隔'
                : `下次复习：${formatCn(result.dueDate)} · ${stageText(result.stage)}`}
            </p>
            {nextPoem && (
              <button
                type="button"
                className="btn btn-primary mt-4 w-full"
                onClick={() => navigate(`/learn/${nextPoem.id}`)}
              >
                学下一首《{nextPoem.title}》
              </button>
            )}
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <button type="button" className="btn btn-ghost" onClick={() => navigate('/')}>
                回到今日
              </button>
              <button
                type="button"
                className={nextPoem ? 'btn btn-ghost' : 'btn btn-primary'}
                onClick={retryRecite}
              >
                再背一遍
              </button>
            </div>
            <PetGrowthHint />
          </section>
        ) : (
          <section>
            {verification && (
              <p
                className={`mb-3 rounded-xl px-3 py-2 text-center text-sm ${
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
            <RatingButtons
              heading="对照原文，给自己打个分"
              onRate={handleRate}
              recommended={recommended}
              disabledRatings={easyLocked ? ['easy'] : []}
            />
            <p className="mt-2.5 text-center text-[11px] leading-relaxed text-muted">
              {easyLocked && verification
                ? `「脱口而出」要抽查全对才能选；这次答对 ${verification.correct}/${verification.total}，按建议档位记更准。`
                : '打得诚实一点没关系，复习间隔会自动帮你安排。'}
            </p>
          </section>
        )
      )}
    </div>
  );
}
