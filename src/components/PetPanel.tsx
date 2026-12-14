import { daysForLevel, levelProgress, levelRewardText, MAX_LEVEL, STAGES, stageOf } from '../lib/pet';

interface Props {
  name: string;
  level: number;
  days: number;
  onClose: () => void;
  onPlay: () => void;
}

/** 成长图鉴：点企鹅展开，能看到全部 30 级、每级解锁什么、还差几天。 */
export default function PetPanel({ name, level, days, onClose, onPlay }: Props) {
  const progress = levelProgress(days);
  const stage = STAGES.find((s) => level >= s.min && level <= s.max) ?? STAGES[STAGES.length - 1];
  const levels = Array.from({ length: MAX_LEVEL }, (_, i) => i + 1);
  const maxed = level >= MAX_LEVEL;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={`${name}的成长图鉴`}
      onClick={onClose}
    >
      <div
        className="pop-in flex max-h-[85vh] w-full max-w-md flex-col rounded-t-3xl border border-line bg-card shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <span className="text-3xl leading-none">🐧</span>
          <div className="min-w-0 flex-1">
            <p className="font-poem text-xl">
              {name}
              <span className="ml-2 rounded-full bg-jade-soft px-2 py-0.5 text-[11px] font-semibold text-jade">
                Lv.{level}
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-muted">
              {stage.name} · 已打卡 {days} 天
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted"
          >
            ✕
          </button>
        </div>

        <div className="border-b border-line px-5 py-3">
          {maxed ? (
            <p className="text-center text-xs text-jade">已经满级啦，是真正的诗仙鹅</p>
          ) : (
            <>
              <div className="flex items-baseline justify-between text-[11px] text-muted">
                <span>距离 Lv.{level + 1}（{stageOf(level + 1).name}）</span>
                <span className="font-semibold text-ink">还差 {Math.max(progress.next - days, 0)} 天</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink/5">
                <div className="h-full rounded-full bg-jade transition-all" style={{ width: `${progress.ratio * 100}%` }} />
              </div>
            </>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3">
          {levels.map((lv) => {
            const stageHead = STAGES.find((s) => s.min === lv);
            const reward = levelRewardText(lv);
            const need = daysForLevel(lv);
            const reached = level >= lv;
            const isCurrent = lv === level;
            const icon = reward?.startsWith('学会') ? '✨' : reward?.startsWith('进化') ? '🎀' : '🌱';

            return (
              <div key={lv}>
                {stageHead && (
                  <p className="px-2 pb-1 pt-3 text-[10px] font-medium tracking-wide text-muted">
                    {stageHead.name} · L{stageHead.min}–L{stageHead.max}
                  </p>
                )}
                <div
                  className={`flex items-center gap-2 rounded-xl px-2 py-2 ${
                    isCurrent ? 'bg-jade-soft' : reached ? '' : 'opacity-60'
                  }`}
                >
                  <span className={`w-9 shrink-0 text-[11px] font-semibold ${isCurrent ? 'text-jade' : 'text-muted'}`}>
                    Lv.{lv}
                  </span>
                  <span className="w-4 shrink-0 text-center text-[11px]">{icon}</span>
                  <p className="min-w-0 flex-1 text-xs leading-snug">{reward ?? '又长大一点点'}</p>
                  <div className="shrink-0 text-right">
                    {isCurrent ? (
                      <span className="text-[11px] font-semibold text-jade">当前</span>
                    ) : reached ? (
                      <span className="text-[11px] text-jade">✓</span>
                    ) : (
                      <>
                        <p className="text-[10px] text-muted">第 {need} 天</p>
                        <p className="text-[10px] text-muted">还差 {need - days} 天</p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="border-t border-line p-4">
          <button type="button" className="btn btn-primary w-full" onClick={onPlay}>
            逗它玩一下
          </button>
        </div>
      </div>
    </div>
  );
}
