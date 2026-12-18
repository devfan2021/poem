# 古诗小书童

给小学生用的古诗学习与复习工具：每天只做「到期复习 + 少量新诗」，靠间隔重复把已背的诗留住，而不是背完就忘。

纯静态 PWA，无后端：诗库、复习记录、录音全部保存在本机浏览器，可安装到平板主屏，离线可用。

## 功能

- **今日任务**：自动算出今天到期的复习诗与 1–2 首新诗，做完即止，不做无限内容流。
- **应景计划**：新诗按当天节气、传统节日与季节加权（清明优先《清明》、中秋优先望月诗、大雪优先《江雪》《梅花》），节日/节气诗可跨级插队；无应景加权时仍按级别（短诗）、年级、标题排序。只调整新诗顺序，不动复习队列与每日额度，离线可用。
- **学诗页**：逐字拼音开关、点句朗读（浏览器 TTS）、白话译文、画面记忆提示、录音回放；读完合上原文背一遍，随机抽 2–3 题（接龙 / 填空 / 拼句），答完对照原文自评。
- **复习**：先合上原文默背，点「开始背诵抽查」答题，再显示原文对照，按「脱口而出 / 想了一下 / 卡住了」三档自评。
- **背诵验证闭环**：抽查结果随练习记录一起保存；抽查全对才能选「脱口而出」，没全对或跳过抽查时只能选「想了一下 / 卡住了」；家长页显示近 7 天背诵抽查次数与全对次数。
- **间隔重复**：间隔 1 → 3 → 7 → 15 → 30 → 60 → 120 天；卡住回退两档，当天重来。
- **诗库**：按级别、题材、季节、诗人、状态多维筛选，支持搜索标题、作者、题材、诗句。
- **家长页**：4 位 PIN 保护，查看已学 / 已掌握 / 待复习、近 7 天背诵抽查通过情况，按年级入学摸底，切换朗读音色与音效；随时导出 / 恢复 JSON 备份；底部显示版本号（`v版本 · git 短 SHA · 构建时间`）。CSV 导入入口暂时隐藏（见 `src/lib/features.ts` 的 `SHOW_ADMIN_TOOLS`，后续作为超级管理员功能开放）。

「已掌握」的口径是复习间隔超过 60 天仍能背出，不看「今天背过多少首」。

## 本地运行

需要 Node 20 及以上。

```bash
npm install
npm run dev        # 本地开发
npm run validate   # 校验内置诗库、逐字多音字、复习题目与应景计划
npm run build      # 类型检查 + 生产构建
```

## 把已背的诗导入

1. 打开「家长」页，设置 4 位密码。
2. 下载 CSV 模板（`public/poem-import-template.csv`），每首诗一行。
3. 正文一栏用 `|` 分隔句子，主题用 `|` 分隔。
4. 勾选「这些诗已经会背，标记为已掌握」，复习日期会平摊到 30 天里，避免第一天的复习队列爆掉。
5. 选择文件或直接粘贴 CSV，点击导入。

列名支持中文：`标题, 作者, 朝代, 级别, 年级, 来源, 主题, 季节, 题材, 正文, 译文, 提示`。`id` 可省略，会自动按标题与作者生成；`季节`、`题材` 的填法见下方「录入新诗的标签规范（强制）」。

内置诗库 142 首：小学课内 114 首（部编版一上至六下，含书外名篇）+ 扩展 28 首（初中名篇 / 课外名篇，`src/data/seedPoems.ts`、`src/data/remainingPoems.ts`、`src/data/expansionPoems.ts`），可用 `npm run validate` 检查重复与缺字段。诗库版本升级后，已有设备下次打开会自动补齐新诗，不会清掉学习记录。

## 应景计划规则

- **节日**：春节、除夕、元宵、寒食、清明、端午、七夕、中秋、重阳、腊八、冬至。节前 3 天到节后 3 天都算应景窗口，当天加权最高（100 分），每远一天少 15 分；节日关联写在 `src/data/poemOccasions.ts`。
- **节气**：24 节气按北京时间用太阳视黄经近似计算（不联网）；当前节气命中诗中显式节气标签（如清明→《清明》，小雪至大寒→雪/梅诗）+50 分；没有专属标签的节气通过季节加权覆盖。
- **季节**：诗的季节 `season` 与当前季节一致 +20 分；当前季节由最近一个已交节气决定（立春起春、立夏起夏、立秋起秋、立冬起冬）。
- **童趣生活**：题材为 `童趣生活` +5 分，照顾低龄孩子的可读性。
- **排序**：`应景分 + 级别偏置（L1 40 / L2 25 / L3 10 / L4–L5 0）` 从高到低，并列时按级别、年级、标题稳定排序；新诗仍只取 `newPerDay` 首，到期复习队列保持不变。
- **农历节日**：用浏览器内置 `Intl` 中国农历历法计算（闰月不算节日）；浏览器不支持中国历法时自动退化为只按节气与季节加权。`npm run validate` 会校验节气锚点、农历节日、窗口、闰月与应景排序。

## 文档

- [`docs/README.md`](docs/README.md)：文档分类约定与索引。
- [`docs/review/2026-12-18-review.md`](docs/review/2026-12-18-review.md)：2026-12-18 产品与代码 review 的 13 条问题与 7 项路线图（含当前状态）。
- [`docs/design/occasion-plan.md`](docs/design/occasion-plan.md)：应景计划的设计、算法、评分与校验说明。

## 录入新诗的标签规范（强制）

后续所有录入或新增的诗（无论是内置到 `src/data/`，还是通过家长页 CSV 导入），**都必须补齐以下两个标签**，缺一不可：

- **题材 `genre`**：必填，只能是以下 8 类之一 —— `山水田园`、`边塞征战`、`咏物言志`、`羁旅思乡`、`赠友送别`、`节日民俗`、`童趣生活`、`哲理励志`。
- **季节 `season`**：诗中有明确季节的必填 `春` / `夏` / `秋` / `冬`；纯叙事、说理、咏物等无季节指向的诗留空（即「不限季节」）。

内置诗的标签集中维护在 `src/data/poemMeta.ts`（按诗的 `id` 索引），改标签只动这一个文件；CSV 导入时在模板里填「季节」「题材」两列。`npm run validate` 会校验每首诗的 `genre` 是否在允许范围内，缺失或非法会直接报错，因此新增诗后务必跑一次校验。

## 数据与升级规范（强制）

本应用所有用户进度只存在用户本机的 IndexedDB（库名 `poem-study`），无后端、无云端副本。**任何一次代码或数据变更的线上升级，都绝对不能丢失用户的打卡记录、已背过的诗、复习进度、练习记录和录音。** 这是不可逾越的红线。

### 哪些是用户数据（升级时碰都不能碰）

| 表 | 内容 | 升级时 |
|---|---|---|
| `petDays` | 宠物打卡记录（每天是否完成计划） | ❌ 只读 |
| `reviews` | 每首诗的复习进度（哪些诗背过、间隔档位、到期日） | ❌ 只读 |
| `sessions` | 练习历史 | ❌ 只读 |
| `recordings` | 孩子的录音（Blob） | ❌ 只读 |
| `settings` | 家长设置、宠物名、补签卡、里程碑等 | ⚠️ 只允许改 `seedVersion`，其余字段必须 `{...settings}` 原样保留 |
| `poems` | 内置诗库种子数据（无用户态字段） | ✅ 升级时可重种 |

### 升级允许做的事

1. **改诗库 / 给 `Poem` 加字段**（如加 `comprehension`、`schoolGrade`）：bump `src/db/db.ts` 的 `SEED_VERSION`，让老设备在 `ensureSeeded()` 里走 `db.poems.bulkPut(seedPoems)` 增量重种。只写 `poems` 表 + 更新 `settings.seedVersion`。
2. **加新表**（如宠物 `petDays`）：Dexie schema `version` 递增，在 `stores()` 里声明新表；**不得在 `upgrade()` 里删除或清空任何已有表的数据**。
3. **改字段类型 / 数据迁移**：写在 `ensureSeeded()` 或 Dexie `upgrade()` 里，只做「补」不做「删」；涉及用户表的迁移必须先读出现有数据、转换后写回，禁止 `clear()` 后重建。

### 升级禁止做的事

- ❌ 禁止在升级（自动）路径里调用 `db.delete()` 或 `db.<表>.clear()`。全仓库唯一允许 `db.delete()` 的地方是家长页「重置全部」按钮（`Parent.tsx` 的 `resetAll`），且必须带 `window.confirm` 二次确认——那是用户主动行为，不是升级。
- ❌ 禁止在 `Poem` 对象上挂任何用户态字段（如「是否收藏」「已掌握」标记）。`bulkPut(seedPoems)` 重种时会整条覆盖 poem，挂在上面的用户数据会被抹掉。用户态必须放在独立表（`reviews` / `petDays` / …）。
- ❌ 禁止从 `seedPoems` 里删除已有诗的 `id`。重种是 upsert，不会自动清理设备上残留的旧诗及其复习记录，删 `id` 会留下孤儿数据。确需下架某首诗，要单独写迁移逻辑并说明。
- ❌ 禁止在 Dexie `version(N)` 的 `upgrade()` 里对已有表做 `clear()` / 删表 / 重建。

### 每次变更上线前的检查清单

- [ ] 改动只影响 `poems` 表的种子数据，或新增独立表；没有读写 `petDays` / `reviews` / `sessions` / `recordings`。
- [ ] 若改了诗库或给 `Poem` 加字段：已 bump `SEED_VERSION`，且 `ensureSeeded()` 的增量分支只 `bulkPut(seedPoems)` + 更新 `seedVersion`。
- [ ] `settings` 更新用 `{...settings, seedVersion: SEED_VERSION}` 展开，不丢 `petName` / `repairCards` / `lastMilestone` 等已有字段。
- [ ] `npm run validate`、`npm run typecheck`、`npm run build` 全绿。
- [ ] 推送后 `git rev-list --left-right --count origin/main...main` 确认为 `0  0`。

### 备份兜底

升级前提醒用户在家长页导出一次 JSON 备份（`src/lib/backup.ts`）。「备份与恢复」入口始终显示在家长页（不受 `SHOW_ADMIN_TOOLS` 影响）。导出包含 `poems` / `reviews` / `sessions` / `settings` / `petDays`，**不包含录音**（Blob 无法序列化进 JSON）。恢复备份是 `bulkPut` 增量合并，会把设置（含家长密码）和打卡记录一并恢复，但不会清空未在备份里的表。

## 数据与隐私

- 进度存在 IndexedDB（库名 `poem-study`），录音存在同一浏览器的 IndexedDB，不上传任何服务器。
- 导出的 JSON 备份包含诗库、复习记录和练习记录，**不包含录音**。
- 清理浏览器数据会丢失进度，建议每周在家长页导出一次备份。
- iOS 长期不打开可能回收站点数据，备份尤其重要。

## 部署

推送到 `main` 后由 GitHub Actions 构建并发布到 GitHub Pages：

1. 仓库 Settings → Pages → Source 选择 **GitHub Actions**。
2. 构建时自动使用 `/poem-study/` 作为 base 路径（见 `vite.config.ts`）。
3. 访问 `https://<用户名>.github.io/poem-study/`。

### 自建 nginx（可选）

不想用 GitHub Pages 时，可直接发布到自己的 nginx 的二级目录 `/poem-study/`：

```bash
sudo bash deploy.sh
```

脚本会拉取代码、`npm run validate`、以 `/poem-study/` 为 base 构建、`rsync` 到 `/var/www/poem-study`、预压缩 gzip 生成 `.gz` 静态文件并 reload nginx；站点配置 `nginx/poem-study.conf` 在首次运行时自动装到 `/etc/nginx/default.d/`。

默认发布分支为 `main`，可用 `BRANCH=xxx`、`WEBROOT=/path` 覆盖。入口与 Service Worker 不缓存、带 hash 的 `assets/` 长缓存，升级后浏览器能拿到新版本。

## 目录

```text
src/
├─ data/       诗库类型与内置种子诗
├─ db/         Dexie 表结构与首次播种
├─ lib/        日期、间隔重复、拼音、CSV、备份、TTS
├─ components/ 诗卡、自评按钮、录音、底部导航
└─ pages/      今日 / 学诗 / 复习 / 诗库 / 家长
scripts/       诗库、拼音、出题、应景校验
docs/          专项文档（review 归档与功能设计，见 docs/README.md）
```
