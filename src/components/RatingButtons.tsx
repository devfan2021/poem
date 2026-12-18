import type { Rating } from '../data/types';
import { RATING_LABELS } from '../lib/srs';

interface Props {
  onRate: (rating: Rating) => void;
  disabled?: boolean;
  heading?: string;
  /** 背诵抽查给出的建议档位，只做提示，不强制 */
  recommended?: Rating;
  /** 背诵抽查没全对时锁住「脱口而出」 */
  disabledRatings?: Rating[];
}

const STYLES: Record<Rating, string> = {
  easy: 'border-jade/40 bg-jade-soft text-jade',
  ok: 'border-[#E2CF9B] bg-[#FBF2DC] text-[#8A6415]',
  hard: 'border-cinnabar/30 bg-cinnabar-soft text-cinnabar',
};

const ORDER: Rating[] = ['easy', 'ok', 'hard'];

export default function RatingButtons({ onRate, disabled, heading, recommended, disabledRatings }: Props) {
  return (
    <div className="space-y-2.5">
      {heading && <p className="text-center text-sm text-muted">{heading}</p>}
      {ORDER.map((rating) => (
        <button
          key={rating}
          type="button"
          disabled={disabled || disabledRatings?.includes(rating)}
          onClick={() => onRate(rating)}
          className={`flex min-h-[56px] w-full items-center justify-between rounded-2xl border px-4 transition active:scale-[0.99] disabled:opacity-40 ${STYLES[rating]} ${
            recommended === rating ? 'ring-2 ring-cinnabar/25' : ''
          }`}
        >
          <span className="flex items-center gap-2 text-base font-medium">
            {RATING_LABELS[rating].label}
            {recommended === rating && (
              <span className="rounded-full bg-card/70 px-1.5 py-0.5 text-[10px] font-normal text-muted">
                抽查推荐
              </span>
            )}
          </span>
          <span className="text-xs opacity-80">{RATING_LABELS[rating].sub}</span>
        </button>
      ))}
    </div>
  );
}
