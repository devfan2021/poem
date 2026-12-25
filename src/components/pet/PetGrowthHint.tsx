// 学习完成页的可忽略升级提示（§6.5）：不弹全屏框，只给一行非模态文字。
// 未查看的等级变化只在进入小院时标记为已看，所以这里不会「点一下就算看过」。
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { db } from '../../db/db';
import { getPetProgress, unseenBondChanges } from '../../lib/pet';
import { countCompanionDays } from '../../lib/petProgress';

export function PetGrowthHint() {
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const days = useLiveQuery(() => countCompanionDays(), []);
  if (settings == null || days == null) return null;

  const level = getPetProgress(days).level;
  const changes = unseenBondChanges(settings.petLastSeenBondLevel ?? null, level);
  if (changes.length === 0) return null;

  return (
    <p className="mt-2 text-xs text-muted" data-testid="pet-growth-hint" role="status">
      小诗鹅有新变化，
      <Link to="/pet" className="text-cinnabar underline underline-offset-2">
        去看看
      </Link>
    </p>
  );
}
