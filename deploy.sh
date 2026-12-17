#!/usr/bin/env bash
# 构建「古诗小书童」并发布到 poem.devfan.club（根路径部署，base=/）
# 用法: bash deploy.sh            （可用 BRANCH=xxx WEBROOT=/path 覆盖默认值）
set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WEBROOT="${WEBROOT:-/var/www/poem-devfan}"
BRANCH="${BRANCH:-main}"
REMOTE="${REMOTE:-github}"
CONF="/etc/nginx/conf.d/poem-devfan-ssl.conf"
SITE_URL="${SITE_URL:-https://poem.devfan.club/}"

cd "$SRC"

# 构建完成后回到原来的分支，避免把工作区留在 deploy 分支上
ORIG_BRANCH="$(git rev-parse --abbrev-ref HEAD)"
trap 'git checkout -q "$ORIG_BRANCH" 2>/dev/null || true' EXIT

echo "==> 拉取代码 (${REMOTE}/${BRANCH})"
git fetch --depth 1 "$REMOTE" "$BRANCH"
git checkout -B deploy FETCH_HEAD

echo "==> 安装依赖"
npm install --no-audit --no-fund

echo "==> 校验诗库"
npm run validate

echo "==> 构建 (base=/)"
# 根路径部署：取消 GITHUB_ACTIONS，避免 vite 把 base 设成 /poem-study/
env -u GITHUB_ACTIONS npm run build

echo "==> 发布到 ${WEBROOT}"
install -d "$WEBROOT"
rsync -a --delete "${SRC}/dist/" "${WEBROOT}/"   # 只替换本目录，不影响 /var/www/scratch
find "$WEBROOT" -type f \( -name '*.js' -o -name '*.css' -o -name '*.html' \
  -o -name '*.webmanifest' -o -name '*.svg' -o -name '*.csv' \) -exec gzip -9 -kf {} \;
chown -R nginx:nginx "$WEBROOT"
chmod -R a+rX "$WEBROOT"

if [ ! -f "$CONF" ]; then
  echo "缺少 nginx 站点配置: ${CONF}" >&2
  exit 1
fi

echo "==> 重载 nginx"
/usr/sbin/nginx -t
systemctl reload nginx

echo "==> 完成: ${SITE_URL}"
