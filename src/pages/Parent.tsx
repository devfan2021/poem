import { useEffect, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, LOCAL_KEY_PREFIX } from '../db/db';
import { SHOW_ADMIN_TOOLS } from '../lib/features';
import type { Poem, SchoolGrade, Settings } from '../data/types';
import { addDaysStr, todayStr } from '../lib/date';
import { isMastered } from '../lib/srs';
import { importPoems, parsePoemCsv } from '../lib/csv';
import { backupFilename, downloadBlob, exportBackup, restoreBackup } from '../lib/backup';
import { PET_REMINDER_MINUTES } from '../lib/petProgress';
import type { PetSessionReminderMinutes } from '../data/types';
import { isVerificationPassed } from '../lib/recitation';
import { hashPin } from '../lib/pin';
import { setSoundEnabled } from '../lib/sound';
import { canSpeak, getChineseVoices, speak } from '../lib/tts';

export default function Parent() {
  const settings = useLiveQuery(() => db.settings.get('app'), []);
  const [unlocked, setUnlocked] = useState(false);

  if (!settings) {
    return <p className="py-24 text-center text-sm text-muted">正在打开…</p>;
  }

  if (!settings.pinHash) {
    return <PinSetup settings={settings} onDone={() => setUnlocked(true)} />;
  }

  if (!unlocked) {
    return <PinGate settings={settings} onUnlock={() => setUnlocked(true)} />;
  }

  return <ParentPanel settings={settings} onLock={() => setUnlocked(false)} />;
}

function PinSetup({ settings, onDone }: { settings: Settings; onDone: () => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  async function submit() {
    if (!/^\d{4}$/.test(pin)) {
      setError('请输入 4 位数字');
      return;
    }
    await db.settings.put({ ...settings, pinHash: await hashPin(pin) });
    onDone();
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm text-muted">家长页</p>
        <h1 className="mt-1 font-poem text-3xl">设置家长密码</h1>
      </header>
      <section className="card p-5">
        <p className="text-sm leading-relaxed text-muted">
          第一次进入，先设一个 4 位数字密码。密码只保存在本机，用来挡住孩子误改设置。
        </p>
        <input
          type="password"
          inputMode="numeric"
          maxLength={4}
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, ''));
            setError('');
          }}
          placeholder="4 位数字"
          className="mt-4 w-full text-center text-lg tracking-[0.5em]"
        />
        {error && <p className="mt-2 text-xs text-cinnabar">{error}</p>}
        <button type="button" className="btn btn-primary mt-4 w-full" onClick={submit}>
          设置并进入
        </button>
      </section>
      <Link to="/" className="btn btn-ghost w-full">
        先回今日页
      </Link>
    </div>
  );
}

function PinGate({ settings, onUnlock }: { settings: Settings; onUnlock: () => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  async function submit() {
    if ((await hashPin(pin)) === settings.pinHash) {
      onUnlock();
    } else {
      setError('密码不对，再试一次');
      setPin('');
    }
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm text-muted">家长页</p>
        <h1 className="mt-1 font-poem text-3xl">输入密码</h1>
      </header>
      <section className="card p-5">
        <input
          type="password"
          inputMode="numeric"
          maxLength={4}
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, ''));
            setError('');
          }}
          placeholder="4 位数字"
          className="w-full text-center text-lg tracking-[0.5em]"
        />
        {error && <p className="mt-2 text-xs text-cinnabar">{error}</p>}
        <button type="button" className="btn btn-primary mt-4 w-full" onClick={submit}>
          进入
        </button>
      </section>
      <Link to="/" className="btn btn-ghost w-full">
        回今日页
      </Link>
    </div>
  );
}

function ParentPanel({ settings, onLock }: { settings: Settings; onLock: () => void }) {
  const [migrated, setMigrated] = useState(
    () => typeof localStorage !== 'undefined' && localStorage.getItem(LOCAL_KEY_PREFIX + 'poem-migrated') === '1',
  );
  const poems = useLiveQuery(() => db.poems.toArray(), []) ?? [];
  const reviews = useLiveQuery(() => db.reviews.toArray(), []) ?? [];
  const sessions = useLiveQuery(() => db.sessions.toArray(), []) ?? [];

  const [newPerDay, setNewPerDay] = useState(settings.newPerDay);
  const [reviewPerDay, setReviewPerDay] = useState(settings.reviewPerDay);
  const [csvText, setCsvText] = useState('');
  const [markMastered, setMarkMastered] = useState(true);
  const [spreadDays, setSpreadDays] = useState(30);
  const [newPin, setNewPin] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [soundOn, setSoundOnState] = useState(settings.soundOn ?? true);
  const [quizOn, setQuizOnState] = useState(settings.quizOn !== false);
  const [petReminder, setPetReminder] = useState<PetSessionReminderMinutes>(
    settings.petSessionReminderMinutes ?? 0,
  );
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string | undefined>(settings.ttsVoice);

  // 入学摸底：勾选「已经会背」的诗，写入复习队列（stage 4），不再作为新诗出现
  const [probeOpen, setProbeOpen] = useState(false);
  const [probeSelected, setProbeSelected] = useState<Set<string>>(new Set());
  const [probeSpread, setProbeSpread] = useState(30);

  useEffect(() => {
    setNewPerDay(settings.newPerDay);
    setReviewPerDay(settings.reviewPerDay);
    setSoundOnState(settings.soundOn ?? true);
    setQuizOnState(settings.quizOn !== false);
    setSelectedVoice(settings.ttsVoice);
    setPetReminder(settings.petSessionReminderMinutes ?? 0);
  }, [
    settings.newPerDay,
    settings.reviewPerDay,
    settings.soundOn,
    settings.quizOn,
    settings.ttsVoice,
    settings.petSessionReminderMinutes,
  ]);

  // 语音列表异步加载：进入页面时取一次，并监听 voiceschanged 刷新
  useEffect(() => {
    const refresh = () => setVoices(getChineseVoices());
    refresh();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', refresh);
      return () => window.speechSynthesis.removeEventListener('voiceschanged', refresh);
    }
  }, []);

  async function toggleSound() {
    const next = !soundOn;
    setSoundOnState(next);
    setSoundEnabled(next);
    await db.settings.put({ ...settings, soundOn: next });
    setMessage(next ? '练习音效已开启' : '练习音效已关闭');
  }

  async function savePetReminder(minutes: PetSessionReminderMinutes) {
    const latest = (await db.settings.get('app')) ?? settings;
    await db.settings.put({ ...latest, petSessionReminderMinutes: minutes });
    setPetReminder(minutes);
    setMessage(
      minutes === 0 ? '小院时长提醒已关闭' : `已在后台保存：小院玩满 ${minutes} 分钟会轻声提醒休息`,
    );
  }

  async function toggleQuiz() {
    const next = !quizOn;
    setQuizOnState(next);
    const latest = (await db.settings.get('app')) ?? settings;
    await db.settings.put({ ...latest, quizOn: next });
    setMessage(next ? '复习前背诵抽查已开启' : '复习前背诵抽查已关闭');
  }

  const today = todayStr();
  const weekStart = addDaysStr(-6);
  const dueToday = reviews.filter((r) => r.dueDate <= today).length;
  const mastered = reviews.filter(isMastered).length;
  const weekSessions = sessions.filter((s) => s.date >= weekStart);
  const weekCount = weekSessions.length;
  const weekVerified = weekSessions.filter((s) => s.verification).length;
  const weekPassed = weekSessions.filter((s) => isVerificationPassed(s.verification)).length;

  const learnedIds = new Set(reviews.map((r) => r.poemId));

  const sortProbePoems = (list: Poem[]) =>
    list.sort(
      (a, b) =>
        a.grade.localeCompare(b.grade) ||
        a.level - b.level ||
        a.title.localeCompare(b.title, 'zh'),
    );

  const probeGrades: SchoolGrade[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const probeGroups: { label: string; poems: Poem[] }[] = [
    ...probeGrades.map((g) => ({
      label: `${g}年级`,
      poems: sortProbePoems(poems.filter((p) => p.schoolGrade === g)),
    })),
    {
      label: '未分年级',
      poems: sortProbePoems(poems.filter((p) => p.schoolGrade === null)),
    },
  ].filter((g) => g.poems.length > 0);

  function toggleProbePoem(id: string) {
    if (learnedIds.has(id)) return;
    setProbeSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleProbeGroup(ids: string[]) {
    const usable = ids.filter((id) => !learnedIds.has(id));
    if (usable.length === 0) return;
    setProbeSelected((prev) => {
      const next = new Set(prev);
      const allOn = usable.every((id) => next.has(id));
      usable.forEach((id) => (allOn ? next.delete(id) : next.add(id)));
      return next;
    });
  }

  async function saveProbe() {
    const ids = [...probeSelected].filter((id) => !learnedIds.has(id));
    if (ids.length === 0) {
      setMessage('先勾选几首已经会背的诗');
      return;
    }
    setBusy(true);
    try {
      await db.transaction('rw', db.reviews, async () => {
        for (let i = 0; i < ids.length; i++) {
          const offset = Math.floor((i * probeSpread) / Math.max(ids.length, 1));
          await db.reviews.put({
            poemId: ids[i],
            stage: 4,
            dueDate: addDaysStr(offset),
            learnedAt: Date.now(),
            lapses: 0,
          });
        }
      });
      setProbeSelected(new Set());
      setMessage(`摸底完成：${ids.length} 首标为「已会」，复习已分散到 ${probeSpread} 天内`);
    } finally {
      setBusy(false);
    }
  }

  async function saveSettings() {
    const nextNew = Math.min(Math.max(Math.round(newPerDay) || 1, 1), 5);
    const nextReview = Math.min(Math.max(Math.round(reviewPerDay) || 10, 5), 60);
    await db.settings.put({ ...settings, newPerDay: nextNew, reviewPerDay: nextReview });
    setNewPerDay(nextNew);
    setReviewPerDay(nextReview);
    setMessage('每日计划已保存');
  }

  async function handleCsvFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setCsvText(await file.text());
  }

  async function handleImport() {
    setBusy(true);
    setMessage('');
    try {
      const { poems: parsed, errors } = parsePoemCsv(csvText);
      if (parsed.length === 0) {
        setMessage(errors[0] ?? '没有读到可以导入的诗');
        return;
      }
      const result = await importPoems(parsed, { markMastered, spreadDays });
      setMessage(
        `导入完成：新增 ${result.added} 首，更新 ${result.updated} 首，标记已掌握 ${result.mastered} 首` +
          (errors.length > 0 ? `；${errors[0]}` : ''),
      );
      setCsvText('');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '导入失败');
    } finally {
      setBusy(false);
    }
  }

  async function handleExport() {
    downloadBlob(await exportBackup(), backupFilename());
    setMessage('备份文件已生成，建议存到网盘或发给自己');
  }

  async function handleRestore(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const result = await restoreBackup(await file.text());
      setMessage(
        `恢复完成：诗 ${result.poems} 首，复习记录 ${result.reviews} 条，练习记录 ${result.sessions} 条，小课堂进度 ${result.knowledgeProgress} 条` +
          (result.petStatus === 'new'
            ? `；宠物相伴日已恢复（${result.petDays} 天）`
            : '；备份是旧版格式，宠物已重新从新版默认开始（学习记录不受影响）') +
          (result.settings > 0 ? '，设置与家长密码以备份为准' : ''),
      );
      localStorage.setItem(LOCAL_KEY_PREFIX + 'poem-migrated', '1');
      setMigrated(true);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '恢复失败');
    }
  }

  function dismissMigration() {
    localStorage.setItem(LOCAL_KEY_PREFIX + 'poem-migrated', '1');
    setMigrated(true);
  }

  async function changePin() {
    if (!/^\d{4}$/.test(newPin)) {
      setMessage('新密码需要 4 位数字');
      return;
    }
    await db.settings.put({ ...settings, pinHash: await hashPin(newPin) });
    setNewPin('');
    setMessage('家长密码已更新');
  }

  async function resetAll() {
    if (!window.confirm('会清空诗库、复习记录、小课堂进度和录音，且无法恢复。建议先导出备份。确定继续吗？')) return;
    await db.delete();
    window.location.hash = '#/';
    window.location.reload();
  }

  const templateHref = `${import.meta.env.BASE_URL}poem-import-template.csv`;

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted">家长页</p>
          <h1 className="mt-1 font-poem text-3xl">学习报告</h1>
        </div>
        <button type="button" className="chip" onClick={onLock}>
          锁定
        </button>
      </header>

      {message && (
        <p className="rounded-xl border border-jade/30 bg-jade-soft px-4 py-2.5 text-xs leading-relaxed text-jade">
          {message}
        </p>
      )}

      <section className="grid grid-cols-2 gap-2.5">
        <div className="card px-4 py-3.5">
          <p className="text-2xl font-semibold tabular-nums">{poems.length}</p>
          <p className="mt-1 text-xs text-muted">诗库总数</p>
        </div>
        <div className="card px-4 py-3.5">
          <p className="text-2xl font-semibold tabular-nums">{reviews.length}</p>
          <p className="mt-1 text-xs text-muted">已学</p>
        </div>
        <div className="card px-4 py-3.5">
          <p className="text-2xl font-semibold tabular-nums text-jade">{mastered}</p>
          <p className="mt-1 text-xs text-muted">已掌握（60 天以上）</p>
        </div>
        <div className="card px-4 py-3.5">
          <p className="text-2xl font-semibold tabular-nums">{dueToday}</p>
          <p className="mt-1 text-xs text-muted">今日待复习</p>
        </div>
      </section>
      <p className="-mt-3 text-xs text-muted">
        近 7 天共练习 {weekCount} 次
        {weekVerified > 0
          ? `，背诵抽查 ${weekVerified} 次、全对 ${weekPassed} 次。`
          : '，还没有背诵抽查记录。'}
      </p>

      <section>
        <h2 className="section-title mb-2.5">每日计划</h2>
        <div className="card divide-y divide-line px-4">
          <label className="flex items-center justify-between gap-4 py-3">
            <span className="text-sm">每日新诗</span>
            <span className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={5}
                value={newPerDay}
                onChange={(e) => setNewPerDay(Number(e.target.value))}
                className="w-16 text-center"
              />
              <span className="text-xs text-muted">首</span>
            </span>
          </label>
          <label className="flex items-center justify-between gap-4 py-3">
            <span className="text-sm">每日复习上限</span>
            <span className="flex items-center gap-2">
              <input
                type="number"
                min={5}
                max={60}
                value={reviewPerDay}
                onChange={(e) => setReviewPerDay(Number(e.target.value))}
                className="w-16 text-center"
              />
              <span className="text-xs text-muted">首</span>
            </span>
          </label>
          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <p className="text-sm">练习音效</p>
              <p className="text-[11px] text-muted">自评完成时的撒花与音效</p>
            </div>
            <button
              type="button"
              onClick={toggleSound}
              className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                soundOn ? 'bg-jade' : 'bg-line'
              }`}
              aria-pressed={soundOn}
            >
              <span
                className={`absolute top-0.5 h-6 w-6 rounded-full bg-card shadow transition-all ${
                  soundOn ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <p className="text-sm">复习前背诵抽查</p>
              <p className="text-[11px] text-muted">
                接龙 / 填空 / 拼句；关闭后复习可直接自评（学新诗仍会抽查）
              </p>
            </div>
            <button
              type="button"
              onClick={toggleQuiz}
              className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                quizOn ? 'bg-jade' : 'bg-line'
              }`}
              aria-pressed={quizOn}
            >
              <span
                className={`absolute top-0.5 h-6 w-6 rounded-full bg-card shadow transition-all ${
                  quizOn ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <p className="text-sm">朗读音色</p>
              <p className="text-[11px] text-muted">只列中文语音，切换即试听</p>
            </div>
            <select
              value={selectedVoice ?? ''}
              onChange={(e) => {
                const v = e.target.value || undefined;
                setSelectedVoice(v);
                void db.settings.put({ ...settings, ttsVoice: v });
                if (canSpeak()) speak('床前明月光，疑是地上霜。', { voice: v });
              }}
              className="max-w-[55%] text-sm"
              disabled={!canSpeak() || voices.length === 0}
            >
              {voices.length === 0 ? (
                <option value="">暂无中文语音</option>
              ) : (
                <>
                  <option value="">自动（默认）</option>
                  {voices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                </>
              )}
            </select>
          </div>
          {canSpeak() && voices.length === 0 && (
            <p className="pb-3 text-[11px] leading-relaxed text-muted">
              暂无中文语音：请到 系统设置 → 辅助功能 → 朗读内容 → 声音 里下载中文语音。
            </p>
          )}
        </div>
        <button type="button" className="btn btn-ghost mt-2.5 w-full" onClick={saveSettings}>
          保存每日计划
        </button>
      </section>

      <section>
        <h2 className="section-title mb-2.5">入学摸底</h2>
        <div className="card p-4">
          <p className="text-xs leading-relaxed text-muted">
            把已经会背的诗在这里勾上。系统不再把它当新诗教，而是排进复习慢慢抽查：背得出来升档，卡住就回退。
            已经学过的诗会自动跳过，不会覆盖原有复习进度。
          </p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-xs text-muted">
              已录入 {reviews.length} / {poems.length} 首
            </p>
            <button
              type="button"
              className="chip"
              onClick={() => setProbeOpen((v) => !v)}
              aria-expanded={probeOpen}
            >
              {probeOpen ? '收起' : '开始摸底'}
              {probeSelected.size > 0 && (
                <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-cinnabar px-1 text-[10px] font-medium text-white">
                  {probeSelected.size}
                </span>
              )}
            </button>
          </div>

          {probeOpen && (
            <div className="mt-3 space-y-3">
              {probeGroups.map((g) => {
                const usable = g.poems.filter((p) => !learnedIds.has(p.id));
                const allOn = usable.length > 0 && usable.every((p) => probeSelected.has(p.id));
                return (
                  <div key={g.label}>
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium">
                        {g.label}
                        <span className="ml-1.5 text-xs font-normal text-muted">{g.poems.length} 首</span>
                      </p>
                      <button
                        type="button"
                        className="chip shrink-0"
                        onClick={() => toggleProbeGroup(g.poems.map((p) => p.id))}
                        disabled={usable.length === 0}
                      >
                        {usable.length === 0 ? '全部已学' : allOn ? '取消全选' : '全选已会'}
                      </button>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {g.poems.map((p) => {
                        const learned = learnedIds.has(p.id);
                        const active = probeSelected.has(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            disabled={learned}
                            onClick={() => toggleProbePoem(p.id)}
                            className={`chip ${active ? 'chip-active' : ''} ${learned ? 'opacity-40' : ''}`}
                            title={learned ? '已经学过，无需重复标记' : p.translation}
                          >
                            {p.title}
                            {learned ? ' ✓' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <label className="flex items-center justify-between gap-4 pt-1 text-sm">
                <span>复习摊到</span>
                <span className="flex items-center gap-2">
                  <input
                    type="number"
                    min={7}
                    max={90}
                    value={probeSpread}
                    onChange={(e) => setProbeSpread(Number(e.target.value))}
                    className="w-16 text-center"
                  />
                  <span className="text-xs text-muted">天</span>
                </span>
              </label>
              <button
                type="button"
                className="btn btn-primary w-full"
                disabled={busy || probeSelected.size === 0}
                onClick={saveProbe}
              >
                {busy ? '正在保存…' : `确认 ${probeSelected.size} 首已会`}
              </button>
            </div>
          )}
        </div>
      </section>

      {!migrated && (
        <section>
          <h2 className="section-title mb-2.5">旧版数据迁移</h2>
          <div className="card space-y-2.5 p-4">
            {window.location.protocol === 'http:' ? (
              <>
                <p className="text-xs leading-relaxed text-muted">
                  当前是旧版 HTTP 地址：浏览器在 HTTP 下不开放麦克风，录音需要改用 HTTPS 地址。
                  先点下面「导出旧版数据」保存学习记录，再去 HTTPS 地址打开应用并用「从旧版备份恢复」导入。
                </p>
                <button type="button" className="btn btn-ghost w-full" onClick={handleExport}>
                  导出旧版数据（JSON）
                </button>
              </>
            ) : (
              <>
                <p className="text-xs leading-relaxed text-muted">
                  如果之前在旧版 HTTP 地址用过，选择刚才导出的 JSON 备份，把学习记录迁到当前 HTTPS 地址（录音不包含在备份里）。
                </p>
                <label className="btn btn-ghost w-full cursor-pointer">
                  从旧版备份恢复
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleRestore}
                    className="sr-only"
                  />
                </label>
                <button type="button" className="block w-full text-center text-xs text-muted underline" onClick={dismissMigration}>
                  不用迁移，隐藏这块
                </button>
              </>
            )}
          </div>
        </section>
      )}

      <section>
        <h2 className="section-title mb-2.5">小诗鹅相伴</h2>
        <div className="card space-y-3 p-4">
          <p className="text-xs leading-relaxed text-muted">
            可选：孩子在<code className="rounded bg-paper px-1">小院</code>连续待满一定时间后，
            小诗鹅会轻声提醒休息（不是弹窗，不打断）。默认关闭。
          </p>
          <div className="space-y-1.5">
            {PET_REMINDER_MINUTES.map((minutes) => (
              <label key={minutes} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="pet-session-reminder"
                  data-testid={`reminder-${minutes}`}
                  checked={petReminder === minutes}
                  onChange={() => void savePetReminder(minutes)}
                  className="h-4 w-4 accent-[#B5462F]"
                />
                {minutes === 0 ? '不提醒（默认）' : `玩满 ${minutes} 分钟提醒一次`}
              </label>
            ))}
          </div>
        </div>
      </section>

      <section>
        <h2 className="section-title mb-2.5">备份与恢复</h2>
        <div className="card space-y-2.5 p-4">
          <p className="text-xs leading-relaxed text-muted">
            备份包含诗库、复习进度、练习记录、打卡、诗词小课堂进度和设置，<strong>不包含录音</strong>（录音只在本机）。
            建议每周导出一次，存到网盘或发给自己；恢复是合并导入，不会清空现有数据，小课堂进度也会一并合并。
          </p>
          <button type="button" className="btn btn-ghost w-full" onClick={handleExport}>
            导出备份（JSON）
          </button>
          <label className="btn btn-ghost w-full cursor-pointer">
            从备份恢复
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleRestore}
              className="sr-only"
            />
          </label>
        </div>
      </section>

      {SHOW_ADMIN_TOOLS && (
        <>
      <section>
        <h2 className="section-title mb-2.5">导入诗库</h2>
        <div className="card space-y-3 p-4">
          <p className="text-xs leading-relaxed text-muted">
            第一次使用：把已经会背的诗整理成 CSV 导入，并勾选「标记为已掌握」，系统会把复习日期平摊到
            30 天里，不会第一天空出一大堆。正文一栏用 <code className="rounded bg-paper px-1">|</code> 分隔句子。
          </p>
          <a href={templateHref} download className="btn btn-ghost w-full">
            下载 CSV 模板
          </a>
          <input type="file" accept=".csv,text/csv" onChange={handleCsvFile} className="w-full text-sm" />
          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="也可以直接粘贴 CSV 内容"
            className="w-full text-sm"
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={markMastered}
              onChange={(e) => setMarkMastered(e.target.checked)}
              className="h-4 w-4 accent-[#B5462F]"
            />
            这些诗已经会背，标记为已掌握
          </label>
          <label className="flex items-center justify-between gap-4 text-sm">
            <span>复习日期摊到</span>
            <span className="flex items-center gap-2">
              <input
                type="number"
                min={7}
                max={90}
                value={spreadDays}
                onChange={(e) => setSpreadDays(Number(e.target.value))}
                className="w-16 text-center"
              />
              <span className="text-xs text-muted">天</span>
            </span>
          </label>
          <button
            type="button"
            className="btn btn-primary w-full"
            disabled={busy || csvText.trim().length === 0}
            onClick={handleImport}
          >
            {busy ? '正在导入…' : '导入'}
          </button>
        </div>
      </section>

        </>
      )}

      <section>
        <h2 className="section-title mb-2.5">安全</h2>
        <div className="card space-y-3 p-4">
          <div className="flex gap-2.5">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
              placeholder="新的 4 位密码"
              className="min-w-0 flex-1 text-center tracking-[0.3em]"
            />
            <button type="button" className="btn btn-ghost shrink-0 whitespace-nowrap px-4" onClick={changePin}>
              修改
            </button>
          </div>
          <p className="text-[11px] leading-relaxed text-muted">
            清空数据会同时删除诗库、复习记录、小课堂进度和录音，操作不可恢复。
          </p>
          <button
            type="button"
            className="btn w-full border border-cinnabar/30 bg-cinnabar-soft text-cinnabar"
            onClick={resetAll}
          >
            清空全部数据
          </button>
        </div>
      </section>

      <p className="pt-1 text-center text-[11px] text-muted">
        古诗小书童 v{__APP_VERSION__} · {__GIT_SHA__} · {__BUILD_TIME__}
      </p>
    </div>
  );
}
