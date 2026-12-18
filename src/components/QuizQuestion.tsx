import { useEffect, useRef, useState } from 'react';
import type { QuizQuestion as Question } from '../lib/quiz';
import { QUIZ_META, answerText } from '../lib/quiz';

interface Props {
  question: Question;
  /** 答完并展示完反馈后调用一次；correct 表示第一次作答是否正确 */
  onAnswered: (correct: boolean) => void;
  /** 右上角的小标签，复习里是 30 秒小检测，游戏里可换成别的 */
  timeLabel?: string;
}

/**
 * 一道 30 秒轻检测题。
 * 接龙/填空：四选一；拼句：按顺序点字，错了可以重排一次。
 * 组件用 key 重新挂载来重置状态，所以内部不需要监听 question 变化。
 */
export default function QuizQuestion({ question, onAnswered, timeLabel = '30 秒小检测' }: Props) {
  const [picked, setPicked] = useState<number | null>(null);
  const [order, setOrder] = useState<number[]>([]);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [retry, setRetry] = useState(false);
  const attempts = useRef(0);
  const done = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );

  function finish(correct: boolean) {
    if (done.current) return;
    done.current = true;
    const delay = correct ? 900 : 1700;
    timers.current.push(window.setTimeout(() => onAnswered(correct), delay));
  }

  function choose(index: number) {
    if (status !== 'idle' || question.kind === 'order') return;
    setPicked(index);
    const correct = index === question.answer;
    setStatus(correct ? 'correct' : 'wrong');
    finish(correct);
  }

  function tapToken(id: number) {
    if (status !== 'idle' || question.kind !== 'order') return;
    const next = [...order, id];
    setOrder(next);
    if (next.length < question.tokens.length) return;

    const text = next
      .map((tokenId) => question.tokens.find((token) => token.id === tokenId)?.char ?? '')
      .join('');
    if (text === question.answer) {
      setStatus('correct');
      finish(true);
      return;
    }

    attempts.current += 1;
    setRetry(true);
    timers.current.push(
      window.setTimeout(() => {
        setRetry(false);
        if (attempts.current >= 2) {
          setStatus('wrong');
          finish(false);
        } else {
          setOrder([]);
        }
      }, 700),
    );
  }

  function undo() {
    if (status !== 'idle' || order.length === 0) return;
    setOrder(order.slice(0, -1));
  }

  const meta = QUIZ_META[question.kind];
  const correctText = answerText(question);
  const answered = status !== 'idle';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="chip chip-active">
          {meta.icon} {meta.label}
        </span>
        <span className="text-[11px] text-muted">{timeLabel}</span>
      </div>

      {question.kind === 'chain' && (
        <div className="rounded-2xl bg-paper px-4 py-5 text-center">
          <p className="text-[11px] text-muted">上一句</p>
          <p className="mt-1 font-poem text-xl">{question.prompt}</p>
          <p className="mt-2 text-xs text-muted">下一句是？</p>
        </div>
      )}

      {question.kind === 'blank' && (
        <div className="rounded-2xl bg-paper px-4 py-5 text-center">
          <p className="text-[11px] text-muted">补上缺的两个字</p>
          <p className="mt-1 font-poem text-xl leading-relaxed">{question.display}</p>
        </div>
      )}

      {question.kind === 'order' && (
        <div className="space-y-3">
          <div
            className={`flex min-h-[56px] flex-wrap items-center justify-center gap-1.5 rounded-2xl border px-3 py-2 ${
              retry
                ? 'animate-pulse border-cinnabar/50 bg-cinnabar-soft'
                : 'border-line bg-paper'
            }`}
            aria-live="polite"
          >
            {order.length === 0 ? (
              <span className="text-xs text-muted">点下面的字，按顺序排成一句诗</span>
            ) : (
              order.map((id) => {
                const token = question.tokens.find((item) => item.id === id);
                return (
                  <span key={id} className="font-poem text-2xl">
                    {token?.char}
                  </span>
                );
              })
            )}
          </div>
          {retry && <p className="text-center text-xs text-cinnabar">顺序不太对，再试一次</p>}
          <div className="flex flex-wrap justify-center gap-2">
            {question.tokens.map((token) => {
              const used = order.includes(token.id);
              return (
                <button
                  key={token.id}
                  type="button"
                  disabled={used || answered}
                  onClick={() => tapToken(token.id)}
                  className={`grid h-11 w-11 place-items-center rounded-xl border font-poem text-xl transition active:scale-95 ${
                    used
                      ? 'border-line bg-paper text-muted/30'
                      : 'border-line bg-card text-ink'
                  }`}
                >
                  {token.char}
                </button>
              );
            })}
          </div>
          {order.length > 0 && !answered && (
            <button type="button" className="mx-auto block text-xs text-muted underline" onClick={undo}>
              撤销上一个
            </button>
          )}
        </div>
      )}

      {question.kind !== 'order' && (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {question.options.map((option, index) => {
            const isAnswer = index === question.answer;
            const isPicked = index === picked;
            let cls = 'border-line bg-card text-ink';
            if (answered && isAnswer) cls = 'border-jade bg-jade-soft text-jade';
            else if (answered && isPicked) cls = 'border-cinnabar bg-cinnabar-soft text-cinnabar';
            return (
              <button
                key={index}
                type="button"
                disabled={answered}
                onClick={() => choose(index)}
                className={`flex min-h-[56px] items-center justify-center rounded-2xl border px-3 py-2 text-center font-poem text-lg leading-snug transition active:scale-[0.99] disabled:opacity-100 ${cls}`}
              >
                {option}
              </button>
            );
          })}
        </div>
      )}

      {answered && (
        <div
          role="status"
          className={`rounded-xl px-3 py-2 text-center text-sm ${
            status === 'correct' ? 'bg-jade-soft text-jade' : 'bg-cinnabar-soft text-cinnabar'
          }`}
        >
          {status === 'correct' ? (
            '答对啦！'
          ) : (
            <>
              正确答案：<span className="font-poem">{correctText}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
