// 校验「诗词小课堂」内容与独立进度逻辑：
// 1) 内容：poemId/卡片/类别/长度/来源/问题答案/审核状态/首批覆盖数；
// 2) 进度：探索 +3 天、想起来了 +7 天、再看一次 +1 天，且纯函数不修改入参；
// 3) 推荐：每天最多主动推荐一首，优先待回想 / 已会未探索，不涉及背诵任务；
// 4) 备份合并：合并本地与备份进度，不丢本地、不回退到更旧的回想结果。
// 运行：npx tsx scripts/validate-knowledge.ts

import { seedPoems } from '../src/data/seedPoems';
import { knowledgeByPoemId, poemKnowledge } from '../src/data/poemKnowledge';
import type { KnowledgeProgress, ReviewState } from '../src/data/types';
import {
  KNOWLEDGE_CATEGORIES,
  applyKnowledgeRecall,
  buildKnowledgeToday,
  createKnowledgeProgress,
  isRecallDue,
  mergeKnowledgeProgress,
  touchKnowledgeProgress,
} from '../src/lib/knowledge';

const errors: string[] = [];
const warnings: string[] = [];

function fail(message: string) {
  errors.push(message);
}

function assert(condition: unknown, message: string) {
  if (!condition) fail(message);
}

function countHan(text: string): number {
  return (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
}

function isValidDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y, m, d] = text.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

const poemIds = new Set(seedPoems.map((p) => p.id));
const categorySet = new Set<string>(KNOWLEDGE_CATEGORIES);
const kindSet = new Set(['fact', 'interpretation']);
const statusSet = new Set(['reviewed', 'draft']);
const INTERPRETATION_MARKERS = ['可以理解为', '可以想象', '想象', '你觉得', '也许', '可能', '不妨'];
const SOURCE_ID_RE = /^[a-z0-9-]+$/;
const CARD_ID_RE = /^[a-z0-9-]+$/;

/* 1) 内容校验 */

const seenPoemIds = new Set<string>();
const seenCardIds = new Set<string>();
let totalCards = 0;
let factCards = 0;
let interpretationCards = 0;
const categoryCounts = new Map<string, number>();

if (poemKnowledge.length < 28) {
  fail(`首批知识卡应覆盖约 30 首诗（至少 28 首），当前只有 ${poemKnowledge.length} 首`);
}

for (const knowledge of poemKnowledge) {
  const { poemId } = knowledge;
  const label = `知识卡「${poemId}」`;

  if (!poemIds.has(poemId)) fail(`${label}：poemId 在诗库中不存在`);
  if (seenPoemIds.has(poemId)) fail(`${label}：poemId 重复`);
  seenPoemIds.add(poemId);

  if (knowledgeByPoemId.get(poemId) !== knowledge) {
    fail(`${label}：knowledgeByPoemId 索引与 poemKnowledge 不一致`);
  }

  if (knowledge.cards.length < 2 || knowledge.cards.length > 3) {
    fail(`${label}：卡片数应为 2–3 张，实际 ${knowledge.cards.length} 张`);
  }

  // 审核状态
  const review = knowledge.reviewStatus;
  if (!review || typeof review !== 'object') {
    fail(`${label}：缺少 reviewStatus`);
  } else {
    if (!statusSet.has(review.status)) fail(`${label}：reviewStatus.status 非法「${review.status}」`);
    if (review.status !== 'reviewed') fail(`${label}：内容尚未审核通过（status=${review.status}）`);
    if (!review.reviewer?.trim()) fail(`${label}：缺少审核人 / 编辑整理者`);
    if (!isValidDate(review.reviewedAt ?? '')) {
      fail(`${label}：reviewStatus.reviewedAt 不是合法 YYYY-MM-DD 日期`);
    }
  }

  // 来源
  if (!Array.isArray(knowledge.sources) || knowledge.sources.length === 0) {
    fail(`${label}：至少需要一条资料来源`);
  }
  const sourceIds = new Set<string>();
  for (const source of knowledge.sources ?? []) {
    if (!source.id || !SOURCE_ID_RE.test(source.id)) {
      fail(`${label}：来源 id 非法「${source.id}」`);
    }
    if (sourceIds.has(source.id)) fail(`${label}：来源 id 重复「${source.id}」`);
    sourceIds.add(source.id);
    if (!source.title?.trim()) fail(`${label}：来源「${source.id}」缺少资料名称`);
    if (!source.locator?.trim()) fail(`${label}：来源「${source.id}」缺少出处 / 位置`);
    if (source.url && !/^https?:\/\//.test(source.url)) {
      fail(`${label}：来源「${source.id}」的 url 不是 http(s) 地址`);
    }
  }
  const usedSourceIds = new Set<string>();

  // 卡片
  for (const card of knowledge.cards) {
    totalCards += 1;
    const cardLabel = `${label} 卡片「${card.id || '?'}」`;
    if (!card.id || !CARD_ID_RE.test(card.id)) {
      fail(`${cardLabel}：卡片 id 缺失或非法`);
    }
    if (seenCardIds.has(card.id)) fail(`${cardLabel}：卡片 id 重复`);
    seenCardIds.add(card.id);
    if (!categorySet.has(card.category)) fail(`${cardLabel}：未知类别「${card.category}」`);
    categoryCounts.set(card.category, (categoryCounts.get(card.category) ?? 0) + 1);
    if (!kindSet.has(card.kind)) fail(`${cardLabel}：未知陈述类型「${card.kind}」`);

    const titleLen = countHan(card.title ?? '');
    if (!card.title?.trim()) fail(`${cardLabel}：缺少标题`);
    if (titleLen < 2 || titleLen > 20) fail(`${cardLabel}：标题汉字数 ${titleLen} 不在 2–20 之间`);

    const bodyLen = countHan(card.body ?? '');
    if (bodyLen < 30 || bodyLen > 80) {
      fail(`${cardLabel}：正文汉字数 ${bodyLen} 不在 30–80 之间`);
    }
    if (card.kind === 'interpretation') {
      interpretationCards += 1;
      if (!INTERPRETATION_MARKERS.some((marker) => (card.body ?? '').includes(marker))) {
        fail(`${cardLabel}：解读卡需要用开放措辞（如「可以理解为」「你觉得」「也许」）`);
      }
    } else if (card.kind === 'fact') {
      factCards += 1;
    }

    if (card.question || card.answer) {
      if (!card.question?.trim()) fail(`${cardLabel}：有答案但缺少问题`);
      if (!card.answer?.trim()) fail(`${cardLabel}：有问题但缺少参考答案`);
      if (card.question && countHan(card.question) < 4) fail(`${cardLabel}：问题过短`);
      if (card.answer && countHan(card.answer) < 2) fail(`${cardLabel}：参考答案过短`);
    }

    if (!Array.isArray(card.sourceIds) || card.sourceIds.length === 0) {
      fail(`${cardLabel}：至少需要引用一条来源`);
    } else {
      if (new Set(card.sourceIds).size !== card.sourceIds.length) {
        fail(`${cardLabel}：sourceIds 重复`);
      }
      for (const sid of card.sourceIds) {
        if (!sourceIds.has(sid)) fail(`${cardLabel}：引用了不存在的来源「${sid}」`);
        usedSourceIds.add(sid);
      }
    }
  }

  // 回想题
  const recall = knowledge.recall;
  if (!recall || !recall.prompt?.trim()) fail(`${label}：缺少回想题 prompt`);
  if (!recall?.answer?.trim()) fail(`${label}：缺少回想题参考答案`);
  if (recall && (!Array.isArray(recall.sourceIds) || recall.sourceIds.length === 0)) {
    fail(`${label}：回想题缺少来源引用`);
  } else if (recall) {
    for (const sid of recall.sourceIds) {
      if (!sourceIds.has(sid)) fail(`${label}：回想题引用了不存在的来源「${sid}」`);
      usedSourceIds.add(sid);
    }
  }

  const unusedSources = [...sourceIds].filter((id) => !usedSourceIds.has(id));
  if (unusedSources.length > 0) {
    warnings.push(`${label}：有未引用的来源 ${unusedSources.join('、')}`);
  }
}

if (factCards === 0) fail('内容中没有任何 fact（事实）卡');
if (interpretationCards === 0) fail('内容中没有任何 interpretation（解读）卡');

/* 2) 进度纯函数校验 */

const DAY_MS = 86400000;
const base = new Date(2026, 11, 18, 12, 0, 0, 0); // 2026-12-18 12:00 本地时间
const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const p0 = createKnowledgeProgress('jingyesi', base);
assert(p0.poemId === 'jingyesi', '探索进度 poemId 应保留');
assert(p0.firstExploredAt === base.getTime(), '首次探索时间戳应为当前时间');
assert(p0.lastExploredAt === base.getTime(), '最近探索时间戳初始应为当前时间');
assert(p0.recallCount === 0, '初始回想次数应为 0');
assert(!p0.lastRecalledAt && !p0.lastRecallResult, '未回想时不应有回想结果');
assert(p0.nextRecallDate === fmt(new Date(2026, 11, 21)), `首次探索后应约 3 天后（2026-12-21）可回想，实际 ${p0.nextRecallDate}`);

const pTouched = touchKnowledgeProgress(p0, new Date(2026, 11, 19, 9, 0));
assert(pTouched.firstExploredAt === p0.firstExploredAt, '再次打开不应改首次探索时间');
assert(pTouched.nextRecallDate === p0.nextRecallDate, '再次打开不应重置下次回想日期');
assert(pTouched.lastExploredAt > p0.lastExploredAt, '再次打开应更新最近阅读时间');
assert(p0.lastExploredAt === base.getTime(), 'touchKnowledgeProgress 不应修改入参');

const beforeRecall = JSON.stringify(p0);
const pRemembered = applyKnowledgeRecall(p0, 'remembered', new Date(2026, 11, 21, 10, 0));
assert(JSON.stringify(p0) === beforeRecall, 'applyKnowledgeRecall 不应修改入参');
assert(pRemembered.recallCount === 1, '选「我想起来了」后回想次数应为 1');
assert(pRemembered.lastRecallResult === 'remembered', '应记录 lastRecallResult=remembered');
assert(pRemembered.firstExploredAt === p0.firstExploredAt, '回想不应改首次探索时间');
assert(
  pRemembered.nextRecallDate === fmt(new Date(2026, 11, 28)),
  `「我想起来了」后应 7 天后（2026-12-28）再回想，实际 ${pRemembered.nextRecallDate}`,
);

const pRevisit = applyKnowledgeRecall(pRemembered, 'revisit', new Date(2026, 11, 28, 10, 0));
assert(pRevisit.recallCount === 2, '再次回想后次数应累加');
assert(pRevisit.lastRecallResult === 'revisit', '应记录 lastRecallResult=revisit');
assert(
  pRevisit.nextRecallDate === fmt(new Date(2026, 11, 29)),
  `「再看一次」后应 1 天后（2026-12-29）再回想，实际 ${pRevisit.nextRecallDate}`,
);

assert(!isRecallDue(undefined, '2026-12-21'), '未探索不应算待回想');
assert(!isRecallDue(p0, '2026-12-20'), '未到日期不应算待回想');
assert(isRecallDue(p0, '2026-12-21'), '到日期当天应算待回想');
assert(isRecallDue(p0, '2026-12-25'), '超过日期也应算待回想');

/* 3) 备份合并校验 */

const incomingOlder: KnowledgeProgress = {
  poemId: 'jingyesi',
  firstExploredAt: base.getTime() - DAY_MS,
  lastExploredAt: base.getTime() + 1000,
  lastRecalledAt: new Date(2026, 11, 20, 9, 0).getTime(),
  lastRecallResult: 'revisit',
  nextRecallDate: '2026-12-21',
  recallCount: 1,
};
const localNewer: KnowledgeProgress = {
  poemId: 'jingyesi',
  firstExploredAt: base.getTime(),
  lastExploredAt: new Date(2026, 11, 25, 9, 0).getTime(),
  lastRecalledAt: new Date(2026, 11, 24, 9, 0).getTime(),
  lastRecallResult: 'remembered',
  nextRecallDate: '2027-01-01',
  recallCount: 3,
};
const mergedLocal = mergeKnowledgeProgress(localNewer, incomingOlder);
assert(mergedLocal.firstExploredAt === incomingOlder.firstExploredAt, '合并后首次探索应取更早时间');
assert(mergedLocal.lastExploredAt === localNewer.lastExploredAt, '合并后最近阅读应取更晚时间');
assert(mergedLocal.lastRecalledAt === localNewer.lastRecalledAt, '合并后回想字段应保留更近的一份');
assert(mergedLocal.lastRecallResult === 'remembered', '合并后不应回退到旧的回想结果');
assert(mergedLocal.nextRecallDate === '2027-01-01', '合并后下次回想日期应以更近的回想为准');
assert(mergedLocal.recallCount === 3, '合并后回想次数应取较大值');

const incomingNewer: KnowledgeProgress = {
  poemId: 'jingyesi',
  firstExploredAt: base.getTime(),
  lastExploredAt: new Date(2026, 11, 30, 9, 0).getTime(),
  lastRecalledAt: new Date(2026, 11, 29, 9, 0).getTime(),
  lastRecallResult: 'revisit',
  nextRecallDate: '2026-12-30',
  recallCount: 4,
};
const mergedIncoming = mergeKnowledgeProgress(localNewer, incomingNewer);
assert(mergedIncoming.lastRecallResult === 'revisit', '备份更新时应采用备份的回想结果');
assert(mergedIncoming.nextRecallDate === '2026-12-30', '备份更新时应采用备份的下次回想日期');
assert(mergedIncoming.recallCount === 4, '合并后回想次数应取较大值');
assert(mergedIncoming.lastExploredAt === incomingNewer.lastExploredAt, '合并后最近阅读取更晚时间');
assert(mergeKnowledgeProgress(undefined, incomingNewer).poemId === 'jingyesi', '本地没有记录时应直接采用备份');
assert(mergeKnowledgeProgress(undefined, incomingNewer) !== incomingNewer, '合并返回的新对象不应与入参同一引用');

/* 4) 每日推荐校验（与背诵任务无关，每天最多主动推荐一首） */

function reviewFor(ids: string[]): ReviewState[] {
  return ids.map((poemId, index) => ({
    poemId,
    stage: 4,
    dueDate: '2027-01-0' + ((index % 7) + 1),
    learnedAt: base.getTime() - index * DAY_MS,
    lapses: 0,
  }));
}

const learnedIds = ['yonge', 'jingyesi', 'chunxiao'];
const reviews = reviewFor(learnedIds);

// 新用户：没有已学记录
const noneSummary = buildKnowledgeToday(seedPoems, [], [], '2026-12-18');
assert(noneSummary.hasLearned === false, '没有已学记录时 hasLearned 应为 false');
assert(noneSummary.pick === null, '新用户没有已会诗时不应主动推荐');
assert(noneSummary.exploredCount === 0, '新用户已探索数应为 0');

// 有已会诗但没有进度：推荐一首已会的诗，且不是「待回想」
const freshSummary = buildKnowledgeToday(seedPoems, reviews, [], '2026-12-18');
assert(freshSummary.hasLearned === true, '有已会诗时 hasLearned 应为 true');
assert(freshSummary.learnedCoveredCount === 3, `已会且有小课堂的诗应为 3 首，实际 ${freshSummary.learnedCoveredCount}`);
assert(
  !!freshSummary.pick && learnedIds.includes(freshSummary.pick.poem.id),
  `应推荐已会诗中小课堂里的一首，实际 ${freshSummary.pick?.poem.id ?? '无'}`,
);
assert(freshSummary.pick?.due === false, '未探索诗推荐不应标记为待回想');

// 每日轮换确定性：同一天结果相同，不同天可能不同；不超过 1 首
const freshAgain = buildKnowledgeToday(seedPoems, reviews, [], '2026-12-18');
assert(freshAgain.pick?.poem.id === freshSummary.pick?.poem.id, '同一天推荐应稳定');
assert(freshSummary.pick !== null, '每天只返回一首推荐');

// 有到期回想：优先推荐待回想诗，且标记 due
const dueProgress: KnowledgeProgress = {
  ...createKnowledgeProgress('jingyesi', base),
  lastExploredAt: new Date(2026, 11, 15, 12, 0).getTime(),
  nextRecallDate: '2026-12-18',
};
const dueSummary = buildKnowledgeToday(seedPoems, reviews, [dueProgress], '2026-12-18');
assert(dueSummary.dueCount === 1, '待回想数应为 1');
assert(dueSummary.pick?.poem.id === 'jingyesi', '有到期回想时应优先推荐该诗');
assert(dueSummary.pick?.due === true, '到期回想推荐应标记 due=true');
assert(dueSummary.exploredCount === 1, '已探索数应为 1');

// 多首到期时优先最早到期
const dueProgress2: KnowledgeProgress = {
  ...createKnowledgeProgress('chunxiao', base),
  lastExploredAt: new Date(2026, 11, 14, 12, 0).getTime(),
  nextRecallDate: '2026-12-16',
};
const due2Summary = buildKnowledgeToday(seedPoems, reviews, [dueProgress, dueProgress2], '2026-12-18');
assert(due2Summary.pick?.poem.id === 'chunxiao', '多首到期应优先最早到期的诗');
assert(due2Summary.dueCount === 2, '待回想数应为 2');

// 今天已经探索过：不再主动推荐第二首，保证「每天最多主动推荐一首」
const exploredToday: KnowledgeProgress = {
  ...createKnowledgeProgress('chunxiao', base),
  lastExploredAt: base.getTime(),
  nextRecallDate: '2026-12-21',
};
const doneTodaySummary = buildKnowledgeToday(seedPoems, reviews, [exploredToday], '2026-12-18');
assert(doneTodaySummary.exploredToday === true, '今天打开过应标记 exploredToday');
assert(doneTodaySummary.pick === null, '今天已探索后不应再主动推荐第二首');

// 三首都探索过且都未到期：不推荐，给出下次回想日期
const allFuture: KnowledgeProgress[] = learnedIds.map((id, index) => ({
  ...createKnowledgeProgress(id, base),
  lastExploredAt: new Date(2026, 11, 15, 12, 0).getTime() - index * 1000,
  nextRecallDate: index === 0 ? '2027-01-02' : '2027-01-05',
}));
const allDoneSummary = buildKnowledgeToday(seedPoems, reviews, allFuture, '2026-12-18');
assert(allDoneSummary.pick === null, '全部探索且未到期时不再推荐');
assert(allDoneSummary.dueCount === 0, '未到期时待回想数应为 0');
assert(allDoneSummary.nextRecallDate === '2027-01-02', `应给出最近的下次回想日期，实际 ${allDoneSummary.nextRecallDate}`);

/* 输出 */

if (warnings.length > 0) {
  console.log(`⚠️ 诗词小课堂提示 ${warnings.length} 条：`);
  warnings.forEach((w) => console.log(`  - ${w}`));
}
if (errors.length > 0) {
  console.error(`❌ 诗词小课堂校验失败 ${errors.length} 条：`);
  errors.slice(0, 60).forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}

const categorySummary = KNOWLEDGE_CATEGORIES.map((cat) => `${cat}:${categoryCounts.get(cat) ?? 0}`).join(' · ');
console.log(
  `✅ 诗词小课堂校验通过：${poemKnowledge.length} 首诗、${totalCards} 张知识卡（事实 ${factCards} / 解读 ${interpretationCards}），` +
    `覆盖 ${categorySummary}；进度间隔 +3/+7/+1 天、每日最多推荐 1 首、备份合并逻辑均正确`,
);
