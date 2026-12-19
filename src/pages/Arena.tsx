import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import {
  ARENA_MODES,
  buildArenaQuestion,
  isArenaAnswerCorrect,
  type ArenaMode,
  type ArenaQuestion,
} from '../lib/arena';

const ROUND_SIZE = 5;

export default function Arena() {
  const poems = useLiveQuery(() => db.poems.toArray(), []);
  const [mode, setMode] = useState<ArenaMode | null>(null);
  const [question, setQuestion] = useState<ArenaQuestion | null>(null);
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [checked, setChecked] = useState<boolean | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [gridOrder, setGridOrder] = useState<number[]>([]);
  const [flowerAnswer, setFlowerAnswer] = useState('');
  const [unavailable, setUnavailable] = useState(false);

  if (!poems) return <p className="py-24 text-center text-sm text-muted">正在准备诗词训练场…</p>;

  const phase = !mode ? 'intro' : round > ROUND_SIZE ? 'done' : 'playing';

  function start(nextMode: ArenaMode) {
    const first = buildArenaQuestion(nextMode, poems ?? []);
    setMode(nextMode);
    setQuestion(first);
    setRound(1);
    setScore(0);
    setChecked(null);
    setSelected([]);
    setGridOrder([]);
    setFlowerAnswer('');
    setUnavailable(!first);
  }

  function submit(answer: string | string[]) {
    if (!question || checked !== null) return;
    const correct = isArenaAnswerCorrect(question, answer);
    setChecked(correct);
    if (correct) setScore((value) => value + 1);
  }

  function next() {
    if (!mode) return;
    const nextRound = round + 1;
    setRound(nextRound);
    if (nextRound > ROUND_SIZE) return;
    const nextQuestion = buildArenaQuestion(mode, poems ?? []);
    setQuestion(nextQuestion);
    setUnavailable(!nextQuestion);
    setChecked(null);
    setSelected([]);
    setGridOrder([]);
    setFlowerAnswer('');
  }

  function toggleOption(option: string) {
    setSelected((current) =>
      current.includes(option) ? current.filter((value) => value !== option) : [...current, option],
    );
  }

  function toggleToken(id: number) {
    if (checked !== null) return;
    setGridOrder((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  function backToModes() {
    setMode(null);
    setQuestion(null);
    setRound(0);
    setChecked(null);
    setUnavailable(false);
  }

  const modeInfo = ARENA_MODES.find((item) => item.mode === mode);
  const answerText = question?.type === 'choice'
    ? question.answers.join('、')
    : question?.type === 'grid'
      ? question.answer
      : '';

  if (phase === 'done') {
    return (
      <div className="space-y-4 fade-up">
        <header className="text-center">
          <p className="text-sm text-muted">本轮训练结束 · {modeInfo?.label}</p>
          <h1 className="mt-1 font-poem text-3xl">答对 {score} / {ROUND_SIZE} 题</h1>
        </header>
        <section className="card space-y-3 p-5 text-center">
          <p className="text-sm leading-relaxed text-muted">
            训练场成绩只用于本轮练习，不会影响背诗复习、已掌握状态或宠物成长。
          </p>
          <button type="button" className="btn btn-primary w-full" onClick={() => mode && start(mode)}>
            再练一轮
          </button>
          <button type="button" className="btn btn-ghost w-full" onClick={backToModes}>
            选择其他题型
          </button>
        </section>
      </div>
    );
  }

  if (phase === 'playing') {
    return (
      <div className="space-y-4 fade-up">
        <header className="flex items-center justify-between">
          <button type="button" className="chip" onClick={backToModes}>← 题型</button>
          <span className="text-sm text-muted">{modeInfo?.group} · {round}/{ROUND_SIZE}</span>
          <span className="chip">得分 {score}</span>
        </header>

        <section className="card space-y-4 p-4">
          <div>
            <p className="section-title">{modeInfo?.label}</p>
            <p className="mt-2 whitespace-pre-line text-lg font-medium leading-relaxed">
              {question?.type === 'grid'
                ? `《${question.title}》：把字排成正确的诗句`
                : question?.type === 'flower'
                  ? `飞花令：请说出一句含有「${question.character}」的诗句`
                  : question?.prompt}
            </p>
          </div>

          {unavailable || !question ? (
            <div className="rounded-xl bg-paper p-4 text-sm leading-relaxed text-muted">
              这类题暂时没有足够素材，请返回选择其他题型。
            </div>
          ) : question.type === 'choice' ? (
            <>
              {question.multi && <p className="text-xs text-muted">可多选，选好后提交答案。</p>}
              <div className="grid gap-2.5">
                {question.options.map((option) => {
                  const active = selected.includes(option);
                  const correct = checked !== null && question.answers.includes(option);
                  const wrong = checked !== null && active && !correct;
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={checked !== null}
                      onClick={() => question.multi ? toggleOption(option) : submit(option)}
                      className={`min-h-[52px] rounded-xl border px-3 py-2 text-left text-base transition ${
                        correct ? 'border-jade bg-jade-soft text-jade'
                          : wrong ? 'border-cinnabar bg-cinnabar-soft text-cinnabar'
                            : active ? 'border-cinnabar bg-cinnabar-soft'
                              : 'border-line bg-card'
                      }`}
                    >
                      {active ? '✓ ' : ''}{option}
                    </button>
                  );
                })}
              </div>
              {question.multi && checked === null && (
                <button
                  type="button"
                  className="btn btn-primary w-full"
                  disabled={selected.length === 0}
                  onClick={() => submit(selected)}
                >
                  确认答案
                </button>
              )}
              {checked !== null && (
                <p role="status" className={`rounded-xl p-3 text-sm leading-relaxed ${checked ? 'bg-jade-soft text-jade' : 'bg-cinnabar-soft text-cinnabar'}`}>
                  {checked ? '答对了！' : `参考答案：${answerText}。`}{' '}{question.explanation}
                </p>
              )}
            </>
          ) : question.type === 'grid' ? (
            <>
              <div className="flex min-h-14 flex-wrap items-center justify-center gap-1.5 rounded-xl bg-paper p-3" aria-live="polite">
                {gridOrder.length
                  ? gridOrder.map((id) => <span key={id} className="font-poem text-2xl">{question.tokens.find((token) => token.id === id)?.char}</span>)
                  : <span className="text-xs text-muted">按顺序点字组成诗句</span>}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {question.tokens.map((token) => {
                  const active = gridOrder.includes(token.id);
                  return (
                    <button
                      key={token.id}
                      type="button"
                      disabled={checked !== null || active}
                      onClick={() => toggleToken(token.id)}
                      className={`grid min-h-12 place-items-center rounded-xl border font-poem text-xl ${active ? 'border-line bg-paper text-muted/40' : 'border-line bg-card'}`}
                    >
                      {token.char}
                    </button>
                  );
                })}
              </div>
              {checked === null && (
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" className="btn btn-ghost" onClick={() => setGridOrder([])}>重排</button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={gridOrder.length !== question.targetLength}
                    onClick={() => submit(gridOrder.map((id) => question.tokens.find((token) => token.id === id)?.char ?? '').join(''))}
                  >
                    确认
                  </button>
                </div>
              )}
              {checked !== null && (
                <p role="status" className={`rounded-xl p-3 text-sm ${checked ? 'bg-jade-soft text-jade' : 'bg-cinnabar-soft text-cinnabar'}`}>
                  {checked ? '顺序正确！' : `正确诗句：${question.answer}`}
                </p>
              )}
            </>
          ) : (
            <>
              <p className="text-sm text-muted">输入你记得的一句诗（标点可省略）。</p>
              <input
                type="text"
                value={flowerAnswer}
                disabled={checked !== null}
                onChange={(event) => setFlowerAnswer(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') submit(flowerAnswer);
                }}
                placeholder="写出含指定字的一句诗"
                className="w-full"
              />
              {checked === null ? (
                <button type="button" className="btn btn-primary w-full" disabled={!flowerAnswer.trim()} onClick={() => submit(flowerAnswer)}>
                  提交
                </button>
              ) : (
                <p role="status" className={`rounded-xl p-3 text-sm leading-relaxed ${checked ? 'bg-jade-soft text-jade' : 'bg-cinnabar-soft text-cinnabar'}`}>
                  {checked ? '答对了！' : `诗库中的参考句：${question.acceptedLines.slice(0, 3).join('；')}`}
                </p>
              )}
            </>
          )}

          {checked !== null && (
            <button type="button" className="btn btn-primary w-full" onClick={next}>
              {round === ROUND_SIZE ? '查看本轮结果' : '下一题'}
            </button>
          )}
        </section>
        <p className="text-center text-[11px] leading-relaxed text-muted">
          训练记录不会更改每日背诗计划；诗眼和诗人称号题以导入资料为准。
        </p>
      </div>
    );
  }

  const groups = ['必答题', '抢答题', '飞花令'] as const;
  return (
    <div className="space-y-4 fade-up">
      <header>
        <Link to="/play" className="chip">← 返回小游戏</Link>
        <p className="mt-4 text-sm text-muted">比赛准备 · 诗库 {poems.length} 首</p>
        <h1 className="mt-1 font-poem text-3xl">诗词训练场</h1>
      </header>
      <section className="card p-4">
        <p className="text-sm leading-relaxed">
          按比赛题型练习，每轮 5 题。答错会显示参考答案；这里的成绩与日常背诗复习分开记录。
        </p>
      </section>
      {groups.map((group) => (
        <section key={group} className="space-y-2.5">
          <h2 className="section-title">{group}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {ARENA_MODES.filter((item) => item.group === group).map((item) => (
              <button
                key={item.mode}
                type="button"
                onClick={() => start(item.mode)}
                className="card p-3.5 text-left transition hover:border-cinnabar/40 active:scale-[0.99]"
              >
                <span className="font-medium">{item.label}</span>
                <span className="mt-1 block text-xs text-muted">{item.tip}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
