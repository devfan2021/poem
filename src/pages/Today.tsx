import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import CollectionProgress from '../components/CollectionProgress';
import PenguinPet from '../components/PenguinPet';
import { useMilestoneCheck } from '../components/CelebrationProvider';
import { DEFAULT_SETTINGS, db } from '../db/db';
import { formatCn, todayStr, weekdayCn } from '../lib/date';
import { buildKnowledgeToday } from '../lib/knowledge';
import { buildTodayPlan } from '../lib/plan';
import { QUIZ_META, dailyKind } from '../lib/quiz';
import { isMastered } from '../lib/srs';
import { computeStreak } from '../lib/streak';

export default function Today() {
  const poems = useLiveQuery(() => db.poems.toArray(), []);
  const reviews = useLiveQuery(() => db.reviews.toArray(), []);
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const allSessions = useLiveQuery(() => db.sessions.toArray(), []);
  const knowledgeProgress = useLiveQuery(() => db.knowledgeProgress.toArray(), []);
  const today = todayStr();
  const milestoneCheck = useMilestoneCheck();
  const milestoneChecked = useRef(false);

  const loaded = !!poems && !!reviews && !!allSessions && !!knowledgeProgress;
  const mastered = reviews ? reviews.filter(isMastered).length : 0;

  // 进入今日页时检查一次里程碑（覆盖导入标记已掌握等场景），只跑一次。
  // 注意：所有 hook 必须在条件 return 之前调用，否则会触发 hooks 数量不一致。
  useEffect(() => {
    if (!loaded || milestoneChecked.current) return;
    milestoneChecked.current = true;
    void milestoneCheck(mastered);
  }, [loaded, mastered, milestoneCheck]);

  if (!loaded) {
    return <p className="py-24 text-center text-sm text-muted">正在打开诗库…</p>;
  }

  const activeSettings = settings ?? DEFAULT_SETTINGS;
  const plan = buildTodayPlan(poems, reviews, activeSettings);
  // 诗词小课堂：独立于背诵计划，每天最多主动推荐一首
  const knowledgeToday = buildKnowledgeToday(poems, reviews, knowledgeProgress, today);
  const knowledgePick = knowledgeToday.pick;
  const todaySessions = allSessions.filter((s) => s.date === today);
  const todayLearned = todaySessions.filter((s) => s.mode === 'learn').length;
  const todayReviewed = todaySessions.filter((s) => s.mode === 'review').length;
  const streak = computeStreak(allSessions);
  const nextDue = reviews
    .filter((r) => r.dueDate > today)
    .map((r) => r.dueDate)
    .sort()[0];

  const nothingToday = plan.due.length === 0 && plan.fresh.length === 0;
  const dailyKindToday = dailyKind(today);
  const dailyMeta = QUIZ_META[dailyKindToday];
  const quizBest = activeSettings.quizDate === today ? activeSettings.quizBest ?? 0 : 0;

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-sm text-muted">
              {formatCn(today)} · {weekdayCn()}
            </p>
            <h1 className="mt-1 font-poem text-3xl">今日古诗</h1>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            {streak > 0 ? (
              <span className="chip whitespace-nowrap">
                <span className="flame">🔥</span>
                <span className="ml-1">连续 {streak} 天</span>
              </span>
            ) : (
              <span className="chip whitespace-nowrap">今天开始吧</span>
            )}
            <span className="chip whitespace-nowrap">诗库 {poems.length} 首</span>
          </div>
        </div>
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
          <span className="chip chip-active">
            {plan.occasion.icon} 应景 · {plan.occasion.label}
          </span>
          <span>{plan.occasion.subtitle}</span>
        </p>
      </header>

      <section className="card overflow-hidden">
        <div className="flex items-stretch divide-x divide-line">
          <div className="flex-1 px-5 py-4">
            <p className="text-3xl font-semibold tabular-nums text-cinnabar">{plan.dueTotal}</p>
            <p className="mt-1 text-xs text-muted">首待复习</p>
          </div>
          <div className="flex-1 px-5 py-4">
            <p className="text-3xl font-semibold tabular-nums">{plan.fresh.length}</p>
            <p className="mt-1 text-xs text-muted">首新诗</p>
          </div>
          <div className="flex-1 px-5 py-4">
            <p className="text-3xl font-semibold tabular-nums">{todayReviewed + todayLearned}</p>
            <p className="mt-1 text-xs text-muted">今日已练</p>
          </div>
        </div>

        <div className="space-y-2.5 border-t border-line bg-paper/60 p-4">
          {plan.due.length > 0 && (
            <Link to="/review" className="btn btn-primary w-full">
              开始复习 · {plan.due.length} 首
            </Link>
          )}
          {plan.fresh.length > 0 && (
            <Link to={`/learn/${plan.fresh[0].id}`} className="btn btn-ghost w-full">
              学新诗《{plan.fresh[0].title}》
            </Link>
          )}
          {nothingToday && (
            <div className="py-2 text-center">
              <p className="text-base font-medium text-jade">今天的任务都完成啦</p>
              <p className="mt-1 text-xs text-muted">
                {nextDue
                  ? `下次复习在 ${formatCn(nextDue)}`
                  : plan.freshTotal > 0
                    ? '今日新诗额度已用完，明天继续'
                    : '诗库都学过一遍了，去诗库挑一首重读吧'}
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="card p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="section-title">今日小游戏</p>
            <p className="mt-1 font-poem text-xl">
              {dailyMeta.icon} {dailyMeta.label}
            </p>
            <p className="mt-0.5 text-xs text-muted">{dailyMeta.tip} · 5 题 60 秒</p>
            {quizBest > 0 && <p className="mt-1 text-xs text-jade">今天最好 {quizBest} / 5</p>}
          </div>
          <Link to="/play" className="btn btn-primary shrink-0 px-4">
            去玩
          </Link>
        </div>
      </section>

      <section className="card p-4" aria-labelledby="knowledge-title">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p id="knowledge-title" className="section-title">诗词小课堂</p>
            {knowledgePick ? (
              <>
                <p className="mt-1 font-poem text-xl">{knowledgePick.poem.title}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {knowledgePick.poem.dynasty ? `${knowledgePick.poem.dynasty} · ` : ''}
                  {knowledgePick.poem.author}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed">
                  {knowledgePick.due
                    ? '到了回想时间，先用自己的话说说上次的小知识。'
                    : '今天发现一件诗里的小事，1–2 分钟就够。'}
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm leading-relaxed">
                {knowledgeToday.learnedCoveredCount === 0
                  ? knowledgeToday.exploredToday
                    ? '今天的小课堂已经探索过啦。去家长页做个入学摸底，首页就能从你会的诗里每天推荐一首；想再看也可以打开小课堂。'
                    : knowledgeToday.hasLearned
                      ? '你已会的诗里，小课堂内容还在陆续补充，可以从全部小课堂里挑一首看看。'
                      : '还没有已会背的诗。先去家长页做个入学摸底，首页就会从你会的诗里每天推荐一首；也可以直接打开小课堂。'
                  : knowledgeToday.exploredToday
                    ? '今天的小课堂已经探索过啦，想再看一首也可以。'
                    : knowledgeToday.nextRecallDate
                      ? `大都是还没到期的小知识，下次回想在 ${formatCn(knowledgeToday.nextRecallDate)}。`
                      : '小课堂都探索过啦，想再复习哪一首都行。'}
              </p>
            )}
          </div>
          {knowledgePick && (
            <Link to={`/knowledge/${knowledgePick.poem.id}`} className="btn btn-primary shrink-0 px-4">
              {knowledgePick.due ? '去回想' : '去看看'}
            </Link>
          )}
        </div>

        {!knowledgePick && (
          <div className="mt-3 flex flex-wrap gap-2">
            {knowledgeToday.learnedCoveredCount === 0 && !knowledgeToday.hasLearned && (
              <Link to="/parent" className="btn btn-primary min-h-[40px] px-3 py-1.5 text-sm">
                去家长页摸底
              </Link>
            )}
            <Link
              to="/knowledge"
              className={`btn min-h-[40px] px-3 py-1.5 text-sm ${
                knowledgeToday.learnedCoveredCount === 0 && !knowledgeToday.hasLearned
                  ? 'btn-ghost'
                  : 'btn-primary'
              }`}
            >
              打开小课堂
            </Link>
          </div>
        )}

        <p className="mt-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] leading-relaxed text-muted">
          <span>已探索 {knowledgeToday.exploredCount} 首 · 和背诗复习分开记</span>
          {knowledgeToday.dueCount > 0 && <span>· 待回想 {knowledgeToday.dueCount} 首</span>}
          {knowledgeToday.nextRecallDate && (
            <span>· 下次回想 {formatCn(knowledgeToday.nextRecallDate)}</span>
          )}
          {knowledgePick && (
            <Link to="/knowledge" className="text-cinnabar underline underline-offset-2">
              全部小课堂
            </Link>
          )}
        </p>
      </section>

      <CollectionProgress poems={poems} reviews={reviews} />

      {plan.fresh.length > 0 && (
        <section>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="section-title">今天的新诗</h2>
            <span className="text-[11px] text-muted">
              {plan.occasion.icon} {plan.occasion.label} 应景优先
            </span>
          </div>
          <div className="card divide-y divide-line">
            {plan.fresh.map((poem) => (
              <Link
                key={poem.id}
                to={`/learn/${poem.id}`}
                className="flex items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="font-poem text-xl">{poem.title}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {poem.dynasty} · {poem.author}
                    {poem.grade ? ` · ${poem.grade}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <div className="flex flex-wrap justify-end gap-1">
                    {(plan.freshReasons[poem.id] ?? []).slice(0, 3).map((reason) => (
                      <span key={reason} className="chip chip-active chip-sm">
                        {reason}
                      </span>
                    ))}
                  </div>
                  <span className="text-[11px] text-muted">L{poem.level}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="section-title mb-2.5">学习进度</h2>
        <div className="grid grid-cols-3 gap-2.5">
          <div className="card px-3 py-3 text-center">
            <p className="text-xl font-semibold tabular-nums">{reviews.length}</p>
            <p className="mt-1 text-[11px] text-muted">已学</p>
          </div>
          <div className="card px-3 py-3 text-center">
            <p className="text-xl font-semibold tabular-nums text-jade">{mastered}</p>
            <p className="mt-1 text-[11px] text-muted">已掌握</p>
          </div>
          <div className="card px-3 py-3 text-center">
            <p className="text-xl font-semibold tabular-nums">{plan.dueTotal}</p>
            <p className="mt-1 text-[11px] text-muted">待复习</p>
          </div>
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-muted">
          已掌握 = 间隔超过 60 天仍能背出。数字不必每天涨，复习不塌才重要。
        </p>
      </section>

      <PenguinPet />
      <CheckinWatcher
        learnedToday={new Set(todaySessions.filter((s) => s.mode === 'learn').map((s) => s.poemId)).size}
        newPerDay={activeSettings.newPerDay}
        remainingUnseen={plan.freshTotal}
        dueIds={plan.due.map((p) => p.id)}
        doneIds={todaySessions.map((s) => s.poemId)}
      />
    </div>
  );
}

/**
 * 完成今日计划后自动打卡（一天一条，重复写入无副作用）。
 * 判定：今日新诗额度用完（或已无未学的诗）+ 今天到期的复习都做过。
 * 计划为空（没到期、没新诗额度）时也算打卡，休息日不惩罚。
 */
function CheckinWatcher({
  learnedToday,
  newPerDay,
  remainingUnseen,
  dueIds,
  doneIds,
}: {
  learnedToday: number;
  newPerDay: number;
  remainingUnseen: number;
  dueIds: string[];
  doneIds: string[];
}) {
  const dueKey = dueIds.join(',');
  const doneKey = doneIds.join(',');

  useEffect(() => {
    const done = new Set(doneKey ? doneKey.split(',') : []);
    const freshDone = remainingUnseen === 0 || learnedToday >= newPerDay;
    const dueDone = (dueKey ? dueKey.split(',') : []).every((id) => done.has(id));
    if (!freshDone || !dueDone) return;
    void db.petDays.put({ date: todayStr(), completed: true, source: 'auto' });
  }, [learnedToday, newPerDay, remainingUnseen, dueKey, doneKey]);

  return null;
}
