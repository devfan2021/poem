# 古诗小书童

给小学生用的古诗学习与复习工具：每天只做「到期复习 + 少量新诗」，靠间隔重复把已背的诗留住，而不是背完就忘。

纯静态 PWA，无后端：诗库、复习记录、录音全部保存在本机浏览器，可安装到平板主屏，离线可用。

## 功能

- **今日任务**：自动算出今天到期的复习诗与 1–2 首新诗，做完即止，不做无限内容流。
- **学诗页**：逐字拼音开关、点句朗读（浏览器 TTS）、白话译文、画面记忆提示、录音回放。
- **复习**：先默背，再显示原文对照，按「脱口而出 / 想了一下 / 卡住了」三档自评。
- **间隔重复**：间隔 1 → 3 → 7 → 15 → 30 → 60 → 120 天；卡住回退两档，当天重来。
- **诗库**：按级别、状态筛选，支持搜索标题、作者、诗句。
- **家长页**：4 位 PIN 保护，查看已学 / 已掌握 / 待复习，导入 CSV，导出与恢复 JSON 备份。

「已掌握」的口径是复习间隔超过 60 天仍能背出，不看「今天背过多少首」。

## 本地运行

需要 Node 20 及以上。

```bash
npm install
npm run dev        # 本地开发
npm run validate   # 校验内置诗库
npm run build      # 类型检查 + 生产构建
```

## 把已背的诗导入

1. 打开「家长」页，设置 4 位密码。
2. 下载 CSV 模板（`public/poem-import-template.csv`），每首诗一行。
3. 正文一栏用 `|` 分隔句子，主题用 `|` 分隔。
4. 勾选「这些诗已经会背，标记为已掌握」，复习日期会平摊到 30 天里，避免第一天的复习队列爆掉。
5. 选择文件或直接粘贴 CSV，点击导入。

列名支持中文：`标题, 作者, 朝代, 级别, 年级, 来源, 主题, 正文, 译文, 提示`。`id` 可省略，会自动按标题与作者生成。

内置诗库覆盖部编版一上至六下共 109 首（`src/data/seedPoems.ts`、`src/data/remainingPoems.ts`），可用 `npm run validate` 检查重复与缺字段。诗库版本升级后，已有设备下次打开会自动补齐新诗，不会清掉学习记录。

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

默认发布分支为 `trae/agent-pvLvgm`（`main` 目前只有 README），可用 `BRANCH=xxx`、`WEBROOT=/path` 覆盖。入口与 Service Worker 不缓存、带 hash 的 `assets/` 长缓存，升级后浏览器能拿到新版本。

## 目录

```text
src/
├─ data/       诗库类型与内置种子诗
├─ db/         Dexie 表结构与首次播种
├─ lib/        日期、间隔重复、拼音、CSV、备份、TTS
├─ components/ 诗卡、自评按钮、录音、底部导航
└─ pages/      今日 / 学诗 / 复习 / 诗库 / 家长
scripts/       诗库校验
```
