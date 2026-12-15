import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import PoemText from '../components/PoemText';
import RatingButtons from '../components/RatingButtons';
import Recorder from '../components/Recorder';
import { useCelebration, useMilestoneCheck } from '../components/CelebrationProvider';
import { db } from '../db/db';
import type { Rating, ReviewState } from '../data/types';
import { poemImageUrl } from '../data/poemImages';
import { daysUntil, formatCn, todayStr } from '../lib/date';
import { isMastered, nextState, stageText } from '../lib/srs';
import { canSpeak, speak } from '../lib/tts';

export default function Learn() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const poem = useLiveQuery(() => (id ? db.poems.get(id) : undefined), [id]);
  const state = useLiveQuery(() => (id ? db.reviews.get(id) : undefined), [id]);
  const settings = useLiveQuery(() => db.settings.get('app'), []);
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

  if (!poem) {
    return <p className="py-24 text-center text-sm text-muted">正在打开这首诗…</p>;
  }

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
  // 绝句字少，可以把画铺满卡片、诗叠在留白处；律诗和长诗字多，仍用上下排版，避免压住画面看不清。
  // 注意诗库数据里「一联」是一行，所以律诗也只有 4 行，必须再按字数判断。
  const charCount = poem.lines.join('').replace(/[^\u3400-\u9fa5]/g, '').length;
  const overlay = !!image && poem.lines.length <= 4 && charCount <= 28;

  const titleBlock = (
    <div className="text-center">
      <h1 className={`font-poem ${overlay ? 'text-2xl' : 'text-3xl'}`}>{poem.title}</h1>
      <p className={`mt-1.5 text-muted ${overlay ? 'text-xs' : 'text-sm'}`}>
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

      {overlay ? (
        <section className="card relative aspect-[3/4] overflow-hidden">
          <img src={image!} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#FDF8EC] via-[#FDF8EC]/80 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#FDF8EC] via-[#FDF8EC]/90 to-transparent" />
          <div className="relative flex h-full flex-col justify-between px-4 py-5">
            {titleBlock}
            <div>{poemBody}</div>
          </div>
        </section>
      ) : (
        <>
          {image && (
            <div className="flex justify-center">
              <img src={image} alt={poem.title} className="max-h-64 w-auto rounded-2xl border border-line/60" />
            </div>
          )}
          {titleBlock}
          <section className="card px-4 py-7">{poemBody}</section>
        </>
      )}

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

      <Recorder poemId={poem.id} />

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
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button type="button" className="btn btn-ghost" onClick={() => navigate('/')}>
              回到今日
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setResult(null)}>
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
