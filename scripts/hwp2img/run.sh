#!/usr/bin/env bash
# 주보 HWP → 쪽별 JPG·TXT. 맥·클라우드 세션 어디서나 같은 명령으로 돈다(2026-12-19).
# 사용: scripts/hwp2img/run.sh <입력.hwp> <출력폴더> [가로픽셀=1600]
# 렌더러(@rhwp/core)와 Chromium은 저장소 밖 캐시(~/.cache/gmchurch-hwp2img)에 한 번만 설치한다.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cache="${HWP2IMG_HOME:-$HOME/.cache/gmchurch-hwp2img}"
if [ ! -d "$cache/node_modules/@rhwp/core" ] || [ ! -d "$cache/node_modules/playwright" ]; then
  mkdir -p "$cache"
  printf '{"private":true,"type":"module","dependencies":{"@rhwp/core":"^0.9.1","playwright":"^1.65.1"}}\n' > "$cache/package.json"
  (cd "$cache" && npm install --no-audit --no-fund >/dev/null)
fi
(cd "$cache" && npx playwright install chromium >/dev/null 2>&1) || true
cp "$here/hwp2img.mjs" "$cache/hwp2img.mjs"
node "$cache/hwp2img.mjs" "$@"
