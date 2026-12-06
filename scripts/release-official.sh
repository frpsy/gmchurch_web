#!/usr/bin/env bash
#
# 개발 저장소(frpsy/gmchurch_web) main을 공식 저장소(lmkhkm/GMSKH_Homepage)에
# 반영할 머지 브랜치를 만들어 push 합니다. 절차 설명은 docs/REPO-STRUCTURE.md.
#
# 사용:  scripts/release-official.sh [작업폴더]
#   작업폴더 기본값: 임시 폴더. 끝나거나 실패하면 자동으로 지운다(용량 누적 방지, 2026-11-22).
#   작업폴더를 직접 준 경우는 남겨 둔다.
#
# 모든 홈페이지 작업(주보·교회소식 포함)은 개발 저장소에 머지한 뒤 같은 작업 안에서 이 스크립트로 공식에도 반영합니다(2026-11-05).

set -euo pipefail

DEV_URL="${DEV_URL:-https://github.com/frpsy/gmchurch_web}"
OFFICIAL_URL="${OFFICIAL_URL:-https://github.com/lmkhkm/GMSKH_Homepage}"
OFFICIAL_SITE="https://gmskh.or.kr"
DEV_SITE="https://frpsy.github.io/gmchurch_web"

if [ -n "${1:-}" ]; then
  WORK="$1"
else
  WORK="$(mktemp -d)"
  # 기본 임시 폴더는 성공·실패와 관계없이 종료 때 지운다. npm ci 한 번에 수백 MB가 든다.
  trap 'rm -rf "$WORK"' EXIT
fi
BRANCH="merge/official-$(date +%Y%m%d-%H%M)"

say() { printf '\n== %s\n' "$*"; }

say "공식 저장소 받기 → $WORK/official"
if [ -d "$WORK/official/.git" ]; then
  git -C "$WORK/official" fetch --quiet origin main
else
  git clone --quiet "$OFFICIAL_URL" "$WORK/official"
fi
cd "$WORK/official"
git fetch --quiet "$DEV_URL" main
DEV_SHA="$(git rev-parse --short FETCH_HEAD)"
git checkout --quiet -B "$BRANCH" origin/main

if git merge-base --is-ancestor FETCH_HEAD HEAD; then
  echo "공식 저장소에 이미 개발 main($DEV_SHA)이 들어 있습니다. 할 일이 없습니다."
  exit 0
fi

say "개발 main($DEV_SHA) 머지"
git merge --no-ff --no-commit FETCH_HEAD >/dev/null 2>&1 || true

# 원본은 개발 저장소이므로 충돌은 모두 개발 쪽을 채택한다.
# (?v= 값·도메인·주보 자동 커밋 차이 — 아래에서 도메인을 다시 입힌다)
CONFLICTS="$(git diff --name-only --diff-filter=U)"
if [ -n "$CONFLICTS" ]; then
  echo "충돌 $(echo "$CONFLICTS" | wc -l)개 → 개발 쪽 채택"
  while IFS= read -r f; do
    if git cat-file -e "FETCH_HEAD:$f" 2>/dev/null; then
      git checkout --theirs -- "$f" && git add -- "$f"
    else
      # 개발 쪽에서 삭제된 파일
      git rm --quiet -- "$f"
    fi
  done <<< "$CONFLICTS"
fi

# 공식 PR은 squash 머지라 병합 기준점이 오래전 개발 커밋에 머문다. 그래서 개발에서 되돌리거나
# 지운 줄·파일이 「공식 쪽 변경」으로 오인돼 조용히 남는다(2026-12-06 #1185: 지운 사진 판 14개와
# 테스트 한 줄이 남아 테스트 실패). 개발에 있는 파일은 모두 개발 쪽 내용으로 맞추고,
# 개발 이력에서 지워진 파일은 지운다. 개발 이력에 없는 공식 전용 파일(404.html, deploy/ 등)은 둔다.
say "개발 main과 내용 맞추기"
git checkout FETCH_HEAD -- .
STALE=0
while IFS= read -r f; do
  if ! git cat-file -e "FETCH_HEAD:$f" 2>/dev/null && [ -n "$(git log -1 --format=%H FETCH_HEAD -- "$f")" ]; then
    git rm --quiet -- "$f"; STALE=$((STALE+1))
  fi
done < <(git ls-files)
echo "개발에서 지워진 파일 $STALE개 정리"

say "공식 robots.txt 적용 (개발 robots.txt는 검색 차단용이라 공식에는 쓰지 않는다)"
cp scripts/robots.official.txt robots.txt

say "공식 도메인 적용"
node scripts/set-site-url.js "$OFFICIAL_SITE" --from "$DEV_SITE"
git add -u

say "검증"
if grep -qE '^Disallow:[[:space:]]*/[[:space:]]*$' robots.txt || ! grep -q '^Allow: /' robots.txt; then
  echo "공식 robots.txt가 검색을 막고 있습니다. scripts/robots.official.txt를 확인하세요." >&2
  exit 1
fi
if ! grep -q "^Sitemap: $OFFICIAL_SITE/sitemap.xml" robots.txt; then
  echo "공식 robots.txt의 Sitemap 주소가 $OFFICIAL_SITE 가 아닙니다." >&2
  exit 1
fi
LEFT="$(grep -l "$DEV_SITE" -- *.html *.xml *.txt 2>/dev/null || true)"
if [ -n "$LEFT" ]; then
  echo "개발 주소가 남은 파일이 있습니다: $LEFT" >&2
  exit 1
fi
if [ -n "$(git diff --name-only --diff-filter=U)" ]; then
  echo "해결되지 않은 충돌이 있습니다." >&2
  exit 1
fi
npm ci --silent
# 성가 웹 공개 목록(_config.yml exclude)은 생성 파일이다. 공식 쪽 목록과 줄 단위로 합쳐지면 옛 값이 남으므로
# 머지 뒤 생성기로 다시 만든다(2026-11-29, 순서지 성가를 단성판으로 바꾼 뒤 webExposure 검사가 실패한 사례)
node scripts/hymnal-web-exclude.js
git add _config.yml scripts/hymnal-web-exclude.txt
npm test

git commit --quiet -m "chore: 개발 저장소 main($DEV_SHA) 공식 반영

- 충돌은 개발 저장소 쪽 채택 (?v= 값·도메인·주보 자동 커밋 차이)
- 절대주소를 $OFFICIAL_SITE 로 재적용
- npm test 통과"

say "push"
git push --quiet -u origin "$BRANCH"

echo
echo "완료: $BRANCH"
echo "PR 만들기: $OFFICIAL_URL/compare/main...$BRANCH?expand=1"
echo "머지 후 서버가 2시간 안에 gmskh.or.kr에 반영합니다."
