import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import PoemText from '../components/PoemText';
import RatingButtons from '../components/RatingButtons';
import Recorder from '../components/Recorder';
import { useCelebration, useMilestoneCheck } from '../components/CelebrationProvider';
import { DEFAULT_SETTINGS, db } from '../db/db';
import type { Rating, ReviewState } from '../data/types';
import { poemImageUrl } from '../data/poemImages';
import { daysUntil, formatCn, todayStr } from '../lib/date';
import { buildTodayPlan } from '../lib/plan';
import { isMastered, nextState, stageText } from '../lib/srs';
import { canSpeak, speak } from '../lib/tts';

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
  const pinyinInitialized = useRef(false);

  useEffect(() => {
    if (!pinyinInitialized.current && settings) {
      setShowPinyin(settings.showPinyin);
      pinyinInitialized.current = true;
    }
  }, [settings]);

  // 从一首诗直接跳到下一首时路由复用同一个组件，需要清掉上一首的练习结果
  useEffect(() => {
    setResult(null);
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
    const prev = await db.reviews.get(poem.id);
    const next = nextState(poem.id, prev, rating);
    await db.reviews.put(next);
    await db.sessions.add({
      poemId: poem.id,
      mode: prev ? 'review' : 'learn',
      rating,
      date: todayStr(),
      createdAt: Date.now(),
    });
    celebrate(rating === 'easy' ? 'great' : rating === 'ok' ? 'good' : 'soft');
    setResult(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const allReviews = await db.reviews.toArray();
    void milestoneCheck(allReviews.filter(isMastered).length);
  }

  const days = state ? daysUntil(state.dueDate) : 0;
  const dueText = days <= 0 ? '今天' : days === 1 ? '明天' : `${days} 天后`;
  const speechSupported = canSpeak();
  const image = poemImageUrl(poem.id, 'full');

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
        <button
          type="button"
          className={`chip ${showPinyin ? 'chip-active' : ''}`}
          onClick={togglePinyin}
        >
          拼音{showPinyin ? '开' : '关'}
        </button>
      </header>

      <section className="card overflow-hidden bg-paper">
        {image ? (
          <>
            <div className="relative">
              <img src={image} alt="" className="block w-full" />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-paper via-paper/85 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-paper via-paper/95 to-transparent" />
              <div className="absolute inset-x-0 top-0 px-4 pt-4">{titleBlock}</div>
            </div>
            <div className="relative -mt-32 px-4 pb-7">{poemBody}</div>
          </>
        ) : (
          <>
            <div className="px-4 pt-6">{titleBlock}</div>
            <div className="px-4 pb-7 pt-5">{poemBody}</div>
          </>
        )}
      </section>

      <button
        type="button"
        className="btn btn-ghost w-full"
        disabled={!speechSupported}
        onClick={() => speak(poem.lines.join(''), { voice: settings?.ttsVoice })}
      >
        {speechSupported ? '听全文（慢速）' : '这台设备暂不支持朗读'}
      </button>

      <details className="card px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">这句诗是什么意思</summary>
        <p className="mt-2 text-sm leading-relaxed text-muted">{poem.translation || '暂未填写译文'}</p>
      </details>

      <details className="card px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">怎么记住它</summary>
        <p className="mt-2 text-sm leading-relaxed text-muted">{poem.hint || '先读三遍，再闭上眼睛想画面'}</p>
      </details>

      <Recorder key={poem.id} poemId={poem.id} />

      {state && !result && (
        <p className="text-center text-xs text-muted">
          已学 · {days <= 0 ? '今天还要再练一次' : `下次复习${dueText}`}
        </p>
      )}

      {result ? (
        <section className="card p-5 text-center fade-up">
          <p className="text-lg font-medium text-jade">这一次练习记下了</p>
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
              onClick={() => setResult(null)}
            >
              再背一遍
            </button>
          </div>
        </section>
      ) : (
        <section>
          <RatingButtons
            heading={state ? '再背一遍，给自己打个分' : '背完了？给自己打个分'}
            onRate={handleRate}
          />
          <p className="mt-2.5 text-center text-[11px] leading-relaxed text-muted">
            打得诚实一点没关系，复习间隔会自动帮你安排。
          </p>
        </section>
      )}
    </div>
  );
}
