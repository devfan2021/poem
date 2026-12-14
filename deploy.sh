#!/usr/bin/env bash
# 构建「古诗小书童」并发布到本机 nginx 的 /poem-study/ 路径
# 用法: bash deploy.sh            （可用 BRANCH=xxx WEBROOT=/path 覆盖默认值）
set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WEBROOT="${WEBROOT:-/var/www/poem-study}"
BRANCH="${BRANCH:-main}"
CONF="/etc/nginx/default.d/poem-study.conf"
URLPATH="/poem-study/"

cd "$SRC"

# 构建完成后回到原来的分支，避免把工作区留在 deploy 分支上
ORIG_BRANCH="$(git rev-parse --abbrev-ref HEAD)"
trap 'git checkout -q "$ORIG_BRANCH" 2>/dev/null || true' EXIT

echo "==> 拉取代码 (${BRANCH})"
git fetch --depth 1 origin "$BRANCH"
git checkout -B deploy FETCH_HEAD

echo "==> 安装依赖"
npm install --no-audit --no-fund

echo "==> 校验诗库"
npm run validate

echo "==> 构建 (base=${URLPATH})"
# vite.config.ts 依据 GITHUB_ACTIONS 把 base 设为 /poem-study/，与 nginx 路径保持一致
GITHUB_ACTIONS=true npm run build

echo "==> 发布到 ${WEBROOT}"
install -d "$WEBROOT"
rsync -a --delete "${SRC}/dist/" "${WEBROOT}/"   # 只替换本目录，不影响 /var/www/scratch
find "$WEBROOT" -type f \( -name '*.js' -o -name '*.css' -o -name '*.html' \
  -o -name '*.webmanifest' -o -name '*.svg' -o -name '*.csv' \) -exec gzip -9 -kf {} \;
chown -R nginx:nginx "$WEBROOT"
chmod -R a+rX "$WEBROOT"

if [ ! -f "$CONF" ]; then
  echo "==> 安装 nginx 站点配置 -> ${CONF}"
  install -m 644 "${SRC}/nginx/poem-study.conf" "$CONF"
fi

echo "==> 重载 nginx"
/usr/sbin/nginx -t
systemctl reload nginx

echo "==> 完成: http://$(hostname -I | awk '{print $1}')${URLPATH}"
