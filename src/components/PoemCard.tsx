import { Link } from 'react-router-dom';
import type { Comprehension, Poem, ReviewState } from '../data/types';
import { poemImageUrl } from '../data/poemImages';
import { isMastered } from '../lib/srs';
import { GENRE_ICON } from '../lib/tags';

interface Props {
  poem: Poem;
  state?: ReviewState;
}

const COMPREHENSION_LABEL: Record<Comprehension, string> = { easy: '易', mid: '中', hard: '难' };

/** 诗库「诗卡」视图：已掌握=金玉点亮，复习中=半亮，未学=暗淡 */
export default function PoemCard({ poem, state }: Props) {
  const mastered = isMastered(state);
  const learning = !!state && !mastered;
  const image = poemImageUrl(poem.id, 'card');

  return (
    <Link
      to={`/learn/${poem.id}`}
      className={`card relative flex aspect-[3/4] flex-col justify-between overflow-hidden p-2.5 transition active:scale-[0.97] ${
        mastered
          ? 'card-glow border-gold/50 bg-gradient-to-br from-[#FFFBF0] to-[#FBF2DC]'
          : learning
            ? 'border-cinnabar/30 bg-cinnabar-soft/40'
            : 'opacity-60'
      }`}
    >
      {image && (
        <>
          <img
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#FDF8EC] via-[#FDF8EC]/70 to-transparent" />
        </>
      )}
      <div className="relative flex items-start justify-between">
        <span className="text-[10px] text-muted">
          L{poem.level} · {COMPREHENSION_LABEL[poem.comprehension]}
        </span>
        {mastered ? (
          <span className="text-base leading-none">⭐</span>
        ) : learning ? (
          <span className="mt-1 h-2 w-2 rounded-full bg-cinnabar/70" />
        ) : (
          <span className="text-[10px] text-muted">未学</span>
        )}
      </div>
      <p
        className={`relative truncate text-center font-poem ${
          mastered || learning ? 'text-ink' : 'text-muted'
        }`}
      >
        {poem.title}
      </p>
      <div className="relative text-center">
        <p className="truncate text-[10px] text-muted">{poem.author}</p>
        <p className="truncate text-[9px] text-muted/80">
          {GENRE_ICON[poem.genre]} {poem.genre}
        </p>
      </div>
    </Link>
  );
}
