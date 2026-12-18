import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import PoemText from '../components/PoemText';
import { db } from '../db/db';
import type { KnowledgeCard, KnowledgeRecallResult } from '../data/types';
import { formatCn, todayStr } from '../lib/date';
import {
  KNOWLEDGE_CATEGORY_ICON,
  KNOWLEDGE_CATEGORY_LABEL,
  KNOWLEDGE_KIND_LABEL,
  getPoemKnowledge,
  isRecallDue,
  markKnowledgeExplored,
  recordKnowledgeRecall,
} from '../lib/knowledge';
import { canSpeak, speak, stopSpeak } from '../lib/tts';

type Stage = 'cards' | 'recall' | 'done';

/** 单张知识卡：一次只讲一个点，支持朗读与展开参考答案 */
function CardView({
  card,
  index,
  total,
  voice,
  onPrev,
  onNext,
}: {
  card: KnowledgeCard;
  index: number;
  total: number;
  voice?: string;
  onPrev: () => void;
  onNext: () => void;
}) {
  const [showAnswer, setShowAnswer] = useState(false);
  useEffect(() => setShowAnswer(false), [card.id]);
  const isLast = index + 1 >= total;

  return (
    <article className="card space-y-3 p-4 fade-up">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="chip chip-active chip-sm">
          {KNOWLEDGE_CATEGORY_ICON[card.category]} {KNOWLEDGE_CATEGORY_LABEL[card.category]}
        </span>
        <span
          className={`chip chip-sm ${
            card.kind === 'interpretation' ? 'border-jade/40 bg-jade-soft text-jade' : ''
          }`}
        >
          {KNOWLEDGE_KIND_LABEL[card.kind]}
        </span>
      </div>

      <h2 className="text-lg font-medium leading-snug">{card.title}</h2>
      <p className="text-[15px] leading-relaxed">{card.body}</p>

      {card.kind === 'interpretation' && (
        <p className="rounded-xl bg-jade-soft/60 px-3 py-2 text-xs leading-relaxed text-jade">
          这是一种解读，不是唯一答案。你有不一样的想法，也可以说出来。
        </p>
      )}

      <button
        type="button"
        className="btn btn-ghost w-full px-3 text-sm"
        disabled={!canSpeak()}
        onClick={() => speak(`${card.title}。${card.body}`, { voice })}
      >
        {canSpeak() ? '🔊 听这张卡' : '这台设备暂不支持朗读'}
      </button>

      {card.question && (
        <div className="rounded-xl border border-line bg-paper/70 p-3">
          <p className="text-sm font-medium">💭 {card.question}</p>
          {card.answer && (
            <>
              <button
                type="button"
                className="mt-2 text-xs font-medium text-cinnabar underline underline-offset-2"
                aria-expanded={showAnswer}
                onClick={() => setShowAnswer((value) => !value)}
              >
                {showAnswer ? '收起参考答案' : '看看参考答案'}
              </button>
              {showAnswer && (
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{card.answer}</p>
              )}
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        {index > 0 ? (
          <button type="button" className="btn btn-ghost" onClick={onPrev}>
            ← 上一张
          </button>
        ) : (
          <Link to="/knowledge" className="btn btn-ghost">
            返回列表
          </Link>
        )}
        <button type="button" className="btn btn-primary" onClick={onNext}>
          {isLast ? '合上答案，先想一想' : '下一张 →'}
        </button>
      </div>
      <button
        type="button"
        className="mx-auto block min-h-[36px] text-xs text-muted underline underline-offset-2"
        onClick={onNext}
      >
        {isLast ? '跳过卡片，直接去回想' : '跳过这张'}
      </button>
    </article>
  );
}

/** 诗词小课堂单课：看 2–3 张卡 → 轻量回想 → 自评（与背诵 SRS 完全独立） */
export default function KnowledgeLesson() {
  const { id } = useParams<{ id: string }>();
  const knowledge = id ? getPoemKnowledge(id) : undefined;
  // undefined = 加载中；null = 诗库里没有这首诗
  const poem = useLiveQuery(
    async () => (id ? (await db.poems.get(id)) ?? null : null),
    [id],
  );
  const progress = useLiveQuery(
    () => (id ? db.knowledgeProgress.get(id) : undefined),
    [id],
  );
  const settings = useLiveQuery(() => db.settings.get('app'), []);

  const [showPinyin, setShowPinyin] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [stage, setStage] = useState<Stage>('cards');
  const [recallAnswerOpen, setRecallAnswerOpen] = useState(false);
  const [selectedResult, setSelectedResult] = useState<KnowledgeRecallResult | null>(null);
  const [nextRecallDate, setNextRecallDate] = useState('');
  const markedRef = useRef<string | null>(null);

  // 切换到另一首诗时重置本地步骤
  useEffect(() => {
    setCardIndex(0);
    setStage('cards');
    setRecallAnswerOpen(false);
    setSelectedResult(null);
    setNextRecallDate('');
    setShowPinyin(false);
  }, [id]);

  // 打开小课堂即记录「已探索」（首次探索后约 3 天可回想）；只写 knowledgeProgress 表
  useEffect(() => {
    if (!id || !knowledge || !poem) return;
    if (markedRef.current === id) return;
    markedRef.current = id;
    void markKnowledgeExplored(id);
  }, [id, knowledge, poem]);

  useEffect(() => () => stopSpeak(), [id]);

  if (!id || !knowledge) {
    return (
      <div className="space-y-4">
        <header>
          <p className="text-sm text-muted">诗词小课堂</p>
          <h1 className="mt-1 font-poem text-2xl">这首诗的小课堂还在准备中</h1>
        </header>
        <section className="card space-y-3 p-4">
          <p className="text-sm leading-relaxed text-muted">
            首批已为 30 首常见诗准备了知识卡，其他诗会陆续补充。先去看看别的小课堂吧。
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <Link to="/knowledge" className="btn btn-primary">
              全部小课堂
            </Link>
            <Link to="/library" className="btn btn-ghost">
              去诗库
            </Link>
          </div>
        </section>
      </div>
    );
  }

  if (poem === undefined) {
    return <p className="py-24 text-center text-sm text-muted">正在打开小课堂…</p>;
  }

  if (!poem) {
    return (
      <div className="space-y-4">
        <header>
          <p className="text-sm text-muted">诗词小课堂</p>
          <h1 className="mt-1 font-poem text-2xl">没有在诗库里找到这首诗</h1>
        </header>
        <section className="card space-y-3 p-4">
          <p className="text-sm leading-relaxed text-muted">
            可能是诗库被重置或这首诗被删除了。小课堂内容还在，可以从全部小课堂返回。
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <Link to="/knowledge" className="btn btn-primary">
              全部小课堂
            </Link>
            <Link to="/library" className="btn btn-ghost">
              去诗库
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const card = knowledge.cards[cardIndex] ?? knowledge.cards[0];
  const today = todayStr();
  const due = isRecallDue(progress, today);

  function goPrev() {
    stopSpeak();
    setCardIndex((value) => Math.max(0, value - 1));
  }

  function goNext() {
    stopSpeak();
    if (cardIndex + 1 >= knowledge!.cards.length) {
      setStage('recall');
      setRecallAnswerOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setCardIndex((value) => value + 1);
    }
  }

  function backToCards() {
    stopSpeak();
    setStage('cards');
    setCardIndex(knowledge!.cards.length - 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function finishRecall(result: KnowledgeRecallResult) {
    if (!id) return;
    const updated = await recordKnowledgeRecall(id, result);
    setSelectedResult(result);
    setNextRecallDate(updated?.nextRecallDate ?? '');
    setStage('done');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <Link to="/knowledge" className="chip min-h-[36px]">
          ← 小课堂
        </Link>
        <p className="text-right text-[11px] text-muted">诗词素养 · 和背诗复习分开记</p>
      </header>

      <section className="card space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-poem text-2xl">{poem.title}</h1>
            <p className="mt-0.5 text-xs text-muted">
              {poem.dynasty ? `${poem.dynasty} · ` : ''}
              {poem.author}
              {poem.grade ? ` · ${poem.grade}` : ''}
            </p>
          </div>
          <button
            type="button"
            className={`chip min-h-[36px] shrink-0 ${showPinyin ? 'chip-active' : ''}`}
            aria-pressed={showPinyin}
            onClick={() => setShowPinyin((value) => !value)}
          >
            拼音{showPinyin ? '开' : '关'}
          </button>
        </div>

        <PoemText lines={poem.lines} showPinyin={showPinyin} size="md" />

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="btn btn-ghost px-3 text-sm"
            disabled={!canSpeak()}
            onClick={() => speak(poem.lines.join(''), { voice: settings?.ttsVoice })}
          >
            {canSpeak() ? '🔊 听全文' : '暂不支持朗读'}
          </button>
          <Link to={`/learn/${poem.id}`} className="btn btn-ghost px-3 text-sm">
            去诗页
          </Link>
        </div>

        <div className="rounded-xl bg-paper/70 px-3 py-2 text-xs leading-relaxed text-muted">
          先背过了吗？没背过也没关系。小课堂只帮你发现诗里的小知识，不用先重新背一遍。
          {progress && (
            <span className="mt-1 block text-[11px]">
              {due
                ? '到回想时间了，看完卡片去轻轻想一想。'
                : `已探索 · 下次回想 ${formatCn(progress.nextRecallDate)}`}
            </span>
          )}
        </div>
      </section>

      {stage === 'cards' && card && (
        <>
          <div className="flex items-center justify-between text-xs text-muted" aria-live="polite">
            <span>
              第 {cardIndex + 1} / {knowledge.cards.length} 张
            </span>
            <span>一次只看一个知识点</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full bg-cinnabar transition-[width]"
              style={{ width: `${((cardIndex + 1) / knowledge.cards.length) * 100}%` }}
            />
          </div>
          <CardView
            key={card.id}
            card={card}
            index={cardIndex}
            total={knowledge.cards.length}
            voice={settings?.ttsVoice}
            onPrev={goPrev}
            onNext={goNext}
          />
        </>
      )}

      {stage === 'recall' && (
        <section className="card space-y-3 p-4 fade-up">
          <div>
            <p className="section-title">合上答案，先想一想</p>
            <h2 className="mt-1.5 text-lg font-medium leading-snug">{knowledge.recall.prompt}</h2>
          </div>
          <p className="text-sm leading-relaxed text-muted">
            先自己小声说一遍，或者讲给爸爸妈妈听。不限时，也不打分。
          </p>
          <button
            type="button"
            className="btn btn-ghost w-full"
            aria-expanded={recallAnswerOpen}
            onClick={() => setRecallAnswerOpen((value) => !value)}
          >
            {recallAnswerOpen ? '收起参考答案' : '看看参考答案'}
          </button>
          {recallAnswerOpen && (
            <div className="rounded-xl border border-line bg-paper/70 p-3 text-sm leading-relaxed">
              <p className="font-medium text-jade">参考答案</p>
              <p className="mt-1">{knowledge.recall.answer}</p>
            </div>
          )}

          <div className="space-y-2 border-t border-line pt-3">
            <p className="text-xs leading-relaxed text-muted">
              听完自己的回答，选一个最像你的感觉（只是给自己看的）：
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void finishRecall('remembered')}
              >
                我想起来了
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => void finishRecall('revisit')}
              >
                再看一次
              </button>
            </div>
            <p className="text-center text-[11px] leading-relaxed text-muted">
              「我想起来了」约 7 天后再看；「再看一次」明天再试。不会改背诗复习、到期日或打卡。
            </p>
            <button
              type="button"
              className="mx-auto block min-h-[36px] text-xs text-muted underline underline-offset-2"
              onClick={backToCards}
            >
              回去再看一遍卡片
            </button>
          </div>
        </section>
      )}

      {stage === 'done' && selectedResult && (
        <section className="card space-y-4 p-5 fade-up">
          <div className="text-center">
            <p className="text-sm text-jade">小课堂完成</p>
            <h2 className="mt-1 font-poem text-2xl">{poem.title}</h2>
            <p className="mt-2 text-sm">
              {selectedResult === 'remembered' ? '你选了「我想起来了」' : '你选了「再看一次」'}
              {nextRecallDate ? ` · 下次回想 ${formatCn(nextRecallDate)}` : ''}
            </p>
            <p className="mt-1 text-xs text-muted">
              {selectedResult === 'remembered'
                ? '约 7 天后首页会提醒你回想；想提前再看也可以。'
                : '明天可以再看一次，没记住也没关系。'}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-paper/70 p-3 text-sm leading-relaxed">
            <p className="font-medium">回想题：{knowledge.recall.prompt}</p>
            <p className="mt-1 text-muted">参考答案：{knowledge.recall.answer}</p>
          </div>

          <details className="rounded-xl border border-line bg-paper/60 px-3 py-2.5 text-xs text-muted">
            <summary className="cursor-pointer font-medium text-ink">资料来源（家长可核验）</summary>
            <ul className="mt-2 space-y-1.5">
              {knowledge.sources.map((source) => (
                <li key={source.id}>
                  <span className="text-ink">{source.title}</span> · {source.locator}
                  {source.url && (
                    <>
                      {' · '}
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-cinnabar underline underline-offset-2"
                      >
                        查看
                      </a>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </details>

          <p className="text-center text-[11px] leading-relaxed text-muted">
            背诵掌握和诗词素养分开记录。这次探索和自评不会改动背诗复习、到期日或宠物打卡。
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <Link to="/" className="btn btn-primary">
              回到今日
            </Link>
            <Link to="/knowledge" className="btn btn-ghost">
              探索另一首
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
