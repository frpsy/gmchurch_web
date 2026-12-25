#!/usr/bin/env bash
#
# 개발 저장소(frpsy/gmchurch_web) main을 공식 저장소(lmkhkm/GMSKH_Homepage)에
# 반영할 머지 브랜치를 만들어 push 합니다. 절차 설명은 docs/REPO-STRUCTURE.md.
#
# 사용:  scripts/release-official.sh [작업폴더]
#   작업폴더 기본값: 임시 폴더. 끝나거나 실패하면 자동으로 지운다(용량 누적 방지, 2026-11-22).
#   작업폴더를 직접 준 경우는 남겨 둔다.
#   DRY_RUN=1  커밋까지만 하고 push하지 않는다(스크립트를 시험할 때).
#   OFFICIAL_REF=<공식 저장소 로컬 복제>  있으면 그 객체를 빌려 받는다(기본 ~/Claude/gmskh_homepage).
#   RELEASE_RESULT_FILE=<파일>  결과를 KEY=값 줄로 남긴다(STATUS=pushed|noop|dry, BRANCH, DEV_SHA).
#     다른 스크립트(scripts/ship.sh)는 화면 출력을 grep 하지 말고 이 파일을 읽는다(2026-12-10: 「완료: 」를
#     grep 하다 「생성 완료: 비공개」 줄이 걸려 PR 만들기가 실패했다).
#
# 속도와 용량(2026-12-10)
#   - 두 저장소 main을 전용 캐시(~/.cache/gmchurch-release/repo.git, 약 440MB)에 두고 바뀐 것만 받는다
#     (2026-12-24, 매번 통째로 받아 26초 → 3초). 지워도 다음에 다시 만든다. RELEASE_CACHE=off면 쓰지 않는다.
#     개발 로컬 저장소는 얕은 복제라 이 용도로 쓸 수 없다.
#   - 복제할 때는 로컬 복제의 객체를 빌려(--reference-if-able) 바뀐 것만 받는다.
#   - 개발 저장소 package-lock.json이 같으면 개발 폴더의 node_modules를 링크해 쓴다. 다를 때만 npm ci.
#
# 모든 홈페이지 작업(주보·교회소식 포함)은 개발 저장소에 머지한 뒤 같은 작업 안에서 이 스크립트로 공식에도 반영합니다(2026-11-05).

set -euo pipefail

DEV_URL="${DEV_URL:-https://github.com/frpsy/gmchurch_web}"
OFFICIAL_URL="${OFFICIAL_URL:-https://github.com/lmkhkm/GMSKH_Homepage}"
OFFICIAL_SITE="https://gmskh.or.kr"
DEV_LOCAL="$(cd "$(dirname "$0")/.." && pwd)"
OFFICIAL_REF="${OFFICIAL_REF:-$HOME/Claude/gmskh_homepage}"
DRY_RUN="${DRY_RUN:-0}"
CACHE="${RELEASE_CACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/gmchurch-release/repo.git}"
DEV_SITE="https://frpsy.github.io/gmchurch_web"

if [ -n "${1:-}" ]; then
  WORK="$1"
else
  WORK="$(mktemp -d)"
  # 기본 임시 폴더는 성공·실패와 관계없이 종료 때 지운다. npm ci 한 번에 수백 MB가 든다.
  trap 'rm -rf "$WORK"' EXIT
fi
# 초까지 넣는다. 같은 분에 두 번 돌리면 이미 있는 원격 브랜치에 push가 거절됐다.
BRANCH="merge/official-$(date +%Y%m%d-%H%M%S)"
RESULT="${RELEASE_RESULT_FILE:-}"
result() { [ -z "$RESULT" ] || printf '%s=%s\n' "$1" "$2" >> "$RESULT"; }
[ -z "$RESULT" ] || : > "$RESULT"

say() { printf '\n== %s\n' "$*"; }

say "공식 저장소 받기 → $WORK/official"
# 두 저장소의 main만 담는 전용 캐시. 실패하면 캐시를 쓰지 않고 예전처럼 복제한다
if [ -z "${1:-}" ] && [ "$CACHE" != "off" ] \
   && { [ -d "$CACHE/objects" ] || { mkdir -p "$CACHE" && git init --quiet --bare "$CACHE"; }; } \
   && git -C "$CACHE" fetch --quiet --no-tags "$OFFICIAL_URL" +refs/heads/main:refs/heads/official \
   && git -C "$CACHE" fetch --quiet --no-tags "$DEV_URL" +refs/heads/main:refs/heads/dev \
   && git clone --quiet --shared --no-checkout "$CACHE" "$WORK/official" 2>/dev/null; then
  # 이 폴더는 끝나면 지우므로 캐시의 객체를 빌려 써도 안전하다. 받기·올리기 주소는 공식 저장소다
  git -C "$WORK/official" remote set-url origin "$OFFICIAL_URL"
  git -C "$WORK/official" fetch --quiet --no-tags origin main:refs/remotes/origin/main
  git -C "$WORK/official" checkout --quiet --detach origin/main
elif [ -d "$WORK/official/.git" ]; then
  git -C "$WORK/official" fetch --quiet origin main
else
  if [ -d "$OFFICIAL_REF/.git" ]; then
    git clone --quiet --reference-if-able "$OFFICIAL_REF" "$OFFICIAL_URL" "$WORK/official"
  else
    git clone --quiet "$OFFICIAL_URL" "$WORK/official"
  fi
fi
cd "$WORK/official"
# 임시 폴더일 때만 개발 로컬 저장소의 객체도 빌린다(지울 폴더라 빌린 객체에 오래 묶이지 않는다)
if [ -z "${1:-}" ] && [ -d "$DEV_LOCAL/.git/objects" ] && [ ! -f .git/objects/info/alternates ]; then
  echo "$DEV_LOCAL/.git/objects" >> .git/objects/info/alternates
fi
git fetch --quiet "$DEV_URL" main
DEV_SHA="$(git rev-parse --short FETCH_HEAD)"
result DEV_SHA "$(git rev-parse FETCH_HEAD)"
git checkout --quiet -B "$BRANCH" origin/main

if git merge-base --is-ancestor FETCH_HEAD HEAD; then
  echo "공식 저장소에 이미 개발 main($DEV_SHA)이 들어 있습니다. 할 일이 없습니다."
  result STATUS noop
  exit 0
fi

say "개발 main($DEV_SHA) 머지"
git merge --no-ff --no-commit FETCH_HEAD >/dev/null 2>&1 || true

# 원본은 개발 저장소이므로 충돌은 모두 개발 쪽을 채택한다.
# (?v= 값·도메인·주보 자동 커밋 차이 — 아래에서 도메인을 다시 입힌다)
CONFLICTS="$(git -c core.quotepath=off diff --name-only --diff-filter=U)"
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
# 「개발 끝 커밋에는 없고 개발 이력에는 있던 파일」을 한 번에 구한다(파일마다 git을 부르지 않는다).
# 이력에 있었는데 끝에 없다면 어느 커밋에선가 지워졌다는 뜻이다(이름 바꾸기도 지움으로 센다).
# 한글 파일 이름이 \354… 꼴로 바뀌지 않게 core.quotepath=off로 읽는다.
OFFICIAL_ONLY="$(LC_ALL=C comm -23 <(git -c core.quotepath=off ls-files | LC_ALL=C sort -u) <(git -c core.quotepath=off ls-tree -r --name-only FETCH_HEAD | LC_ALL=C sort -u))"
DELETED_IN_DEV="$(git -c core.quotepath=off log --no-renames --diff-filter=D --format= --name-only FETCH_HEAD | LC_ALL=C sort -u)"
STALE_LIST="$(LC_ALL=C comm -12 <(printf '%s\n' "$OFFICIAL_ONLY") <(printf '%s\n' "$DELETED_IN_DEV"))"
STALE=0
if [ -n "$STALE_LIST" ]; then
  while IFS= read -r f; do
    [ -n "$f" ] || continue
    git rm --quiet -- "$f"; STALE=$((STALE+1))
  done <<< "$STALE_LIST"
fi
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
LEFT="$(grep -l "$DEV_SITE" -- *.html *.xml *.txt jubo/index.html 2>/dev/null || true)"
if [ -n "$LEFT" ]; then
  echo "개발 주소가 남은 파일이 있습니다: $LEFT" >&2
  exit 1
fi
if [ -n "$(git diff --name-only --diff-filter=U)" ]; then
  echo "해결되지 않은 충돌이 있습니다." >&2
  exit 1
fi
# 같은 의존성이면 개발 폴더의 node_modules를 링크해 쓴다(npm ci 한 번에 수백 MB·수십 초, 2026-12-10)
if [ -d "$DEV_LOCAL/node_modules" ] && cmp -s package-lock.json "$DEV_LOCAL/package-lock.json"; then
  ln -sfn "$DEV_LOCAL/node_modules" node_modules
  echo "node_modules: 개발 폴더 것을 링크($DEV_LOCAL)"
else
  npm ci --silent
fi
# 성가 웹 공개 목록(_config.yml exclude)은 생성 파일이다. 공식 쪽 목록과 줄 단위로 합쳐지면 옛 값이 남으므로
# 머지 뒤 생성기로 다시 만든다(2026-11-29, 순서지 성가를 단성판으로 바꾼 뒤 webExposure 검사가 실패한 사례)
node scripts/hymnal-web-exclude.js
git add _config.yml scripts/hymnal-web-exclude.txt

# 공식 main과 ?v= 번호만 다르면 반영할 것이 없다. 공식 저장소는 자기 커밋 번호로 ?v=를 따로 갱신하므로
# 그대로 올리면 내용이 같은데도 PR이 생긴다(2026-12-10 공식 #354: HTML 34개 ?v=만 바뀜).
# 파일 추가·삭제·이름 바꾸기·종류 바뀜이 없고, 실행 권한 변경(:100644 100755)도 없을 때만 내용을 견준다.
if [ -z "$(git diff --cached --name-only --diff-filter=ADRT origin/main)" ] \
   && [ -z "$(git diff --cached --raw origin/main | awk '{ sub(/^:/, "", $1); if ($1 != $2) print }')" ]; then
  ONLY_VERSION=1
  while IFS= read -r f; do
    [ -n "$f" ] || continue
    if ! cmp -s <(git show "origin/main:$f" | sed -E 's/\?v=[A-Za-z0-9_-]+/?v=_/g') \
                <(git show ":$f" | sed -E 's/\?v=[A-Za-z0-9_-]+/?v=_/g'); then ONLY_VERSION=0; break; fi
  done <<< "$(git -c core.quotepath=off diff --cached --name-only origin/main)"
  if [ "$ONLY_VERSION" = "1" ]; then
    echo "공식 main과 ?v= 번호 말고는 같습니다. 반영할 것이 없습니다(개발 $DEV_SHA)."
    result STATUS noop
    exit 0
  fi
fi
npm test

git commit --quiet -m "chore: 개발 저장소 main($DEV_SHA) 공식 반영

- 충돌은 개발 저장소 쪽 채택 (?v= 값·도메인·주보 자동 커밋 차이)
- 절대주소를 $OFFICIAL_SITE 로 재적용
- npm test 통과"

if [ "$DRY_RUN" = "1" ]; then
  echo
  echo "DRY_RUN: 커밋까지 했고 push하지 않았습니다($BRANCH, $(git rev-parse --short HEAD))."
  result BRANCH "$BRANCH"
  result STATUS dry
  exit 0
fi

say "push"
git push --quiet -u origin "$BRANCH"
result BRANCH "$BRANCH"
result STATUS pushed

echo
echo "완료: $BRANCH"
echo "PR 만들기: $OFFICIAL_URL/compare/main...$BRANCH?expand=1"
echo "머지 후 서버가 2시간 안에 gmskh.or.kr에 반영합니다."
