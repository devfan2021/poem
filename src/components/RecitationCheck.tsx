import { useState } from 'react';
import QuizQuestion from './QuizQuestion';
import type { QuizQuestion as Question } from '../lib/quiz';
import type { VerificationRecord } from '../data/types';

interface Props {
  questions: Question[];
  /** 全部答完后回调，correct 为第一次作答正确的题数 */
  onFinished: (result: VerificationRecord) => void;
  /** 可选的跳过入口（学新诗不传，复习作为兜底） */
  onSkip?: () => void;
  skipLabel?: string;
}

/**
 * 背诵抽查：逐题作答，答完把整组结果交回给页面。
 * 页面据此决定推荐档位、是否锁住「脱口而出」，并把结果随练习记录写入。
 */
export default function RecitationCheck({
  questions,
  onFinished,
  onSkip,
  skipLabel = '跳过抽查，直接看原文',
}: Props) {
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const total = questions.length;
  const question = questions[index];

  if (!question) return null;

  function handleAnswered(correct: boolean) {
    const next = [...results, correct];
    setResults(next);
    if (index + 1 >= total) {
      onFinished({
        total,
        correct: next.filter(Boolean).length,
        kinds: questions.map((item) => item.kind),
      });
    } else {
      setIndex(index + 1);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="chip chip-active">
          🎤 背诵抽查 · 第 {index + 1} / {total} 题
        </span>
        <span className="text-[11px] text-muted">凭记忆作答</span>
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">
        {questions.map((_, i) => {
          const done = i < results.length;
          const passed = done && results[i];
          return (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full ${
                passed ? 'bg-jade' : done ? 'bg-cinnabar' : i === index ? 'bg-cinnabar/40' : 'bg-line'
              }`}
            />
          );
        })}
      </div>
      <div className="mt-4">
        <QuizQuestion
          key={index}
          question={question}
          onAnswered={handleAnswered}
          timeLabel="背诵抽查"
        />
      </div>
      {onSkip && (
        <button
          type="button"
          className="mt-4 block w-full text-center text-xs text-muted underline underline-offset-2"
          onClick={onSkip}
        >
          {skipLabel}
        </button>
      )}
    </div>
  );
}
