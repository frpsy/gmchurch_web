#!/usr/bin/env bash
#
# 개발 PR 머지부터 공식 반영 확인까지 한 번에 한다. 단계를 손으로 이어 붙이다 생기던 실수를 막는다.
#
# 사용:
#   scripts/ship.sh <개발 PR 번호>      개발 PR 머지 → cache-bust 대기 → 공식 반영 PR → 머지 → 확인
#   scripts/ship.sh --official          개발은 이미 머지됨. 개발 main을 공식에 반영만 한다
#   scripts/ship.sh --dev-only <번호>    개발 PR 머지와 cache-bust 대기까지만(공식 반영 안 함)
#
# 단계와 판정(2026-12-10)
#   1. 개발 PR: merge-when-green.sh(이미 머지됐으면 건너뜀). 머지 커밋 M을 GitHub에서 읽는다.
#   2. cache-bust: M이 js·css·svg를 바꿨으면, 개발 main index.html의 ?v= 커밋이 M을 포함할 때까지 기다린다.
#      해시 문자열이 아니라 git 조상 관계로 본다(짧은 해시 길이 비교로 10분 헛기다린 일). 3분이 지나도
#      진행 중인 cache-bust 실행이 없으면 한 번 손으로 실행한다(push 이벤트가 빠진 일, #1196). 최대 12분.
#   3. 공식: release-official.sh를 RELEASE_RESULT_FILE과 함께 돌려 브랜치 이름을 파일에서 읽는다(화면 grep 금지).
#      PR 번호는 URL을 자르지 않고 REST(pulls?head=)로 읽는다.
#   4. merge-when-green.sh로 공식 PR 머지. 충돌(3)이면 PR을 닫고 반영을 한 번 다시 한다.
#   5. 확인: 공식 main의 style.css·app.js·data.js가 반영한 개발 커밋과 같은지(blob 해시) 본다.
#   PR 조회·생성·닫기는 REST(gh api)만 쓴다. gh pr view·create·close는 GraphQL이라 클라우드 세션에서 막힌다(2026-12-19).
#   맥 클로드 코드와 클라우드 세션(워크) 모두에서 같은 명령으로 돈다. 클라우드는 브랜치 삭제가 막혀 있으므로
#   삭제는 실패해도 넘어가고, 권한이 있는 환경(맥)에서 돌 때 머지가 끝난 공식 반영 브랜치를 한꺼번에 정리한다.
#
# 종료 코드: 0 끝남 | 1 검사 실패 | 2 검사가 뜨지 않음 | 3 충돌 | 4 그 밖의 오류 | 5 cache-bust 시간 초과 | 6 반영 확인 실패
set -uo pipefail

DEV_REPO="frpsy/gmchurch_web"
OFFICIAL_REPO="lmkhkm/GMSKH_Homepage"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
# shellcheck source=lib/ship-lib.sh
. "$HERE/lib/ship-lib.sh"

CB_DISPATCH_AFTER="${CB_DISPATCH_AFTER:-180}"   # 초
CB_TIMEOUT="${CB_TIMEOUT:-720}"
POLL="${SHIP_POLL:-10}"

say() { printf '\n== %s\n' "$*"; }
die() { local code="$1"; shift; echo "중단: $*" >&2; exit "$code"; }
retry() { local n=0 out; while :; do if out=$("$@" 2>&1); then printf '%s' "$out"; return 0; fi
    n=$((n+1)); [ "$n" -ge 4 ] && { printf '%s\n' "$out" >&2; return 1; }; sleep $((n*5)); done; }

MODE="full"; PR=""
case "${1:-}" in
    --official) MODE="official" ;;
    --dev-only) MODE="dev"; PR="${2:-}" ;;
    *) PR="${1:-}" ;;
esac
if [ "$MODE" != "official" ]; then
    ship_is_pr_number "$PR" || die 4 "개발 PR 번호가 숫자가 아닙니다: '${PR}'"
fi

cd "$ROOT" || die 4 "저장소 폴더로 갈 수 없습니다"
command -v gh >/dev/null 2>&1 || die 4 "gh가 없습니다. 설치 후 gh auth login 하세요"
for r in "$DEV_REPO" ${MODE:+"$OFFICIAL_REPO"}; do
    [ "$MODE" = "dev" ] && [ "$r" = "$OFFICIAL_REPO" ] && continue
    retry gh api "repos/$r" --jq .full_name >/dev/null ||
        die 4 "$r에 닿지 않습니다. 맥: gh auth status 확인 / 클라우드 세션: 저장소를 세션에 연결(add_repo, 쓰기 권한)"
done
git remote get-url origin | grep -q "$DEV_REPO" || die 4 "개발 저장소($DEV_REPO)에서 실행하세요"

# ── 1. 개발 PR ──────────────────────────────────────────
if [ "$MODE" != "official" ]; then
    say "개발 PR #$PR"
    state="$(retry gh api "repos/$DEV_REPO/pulls/$PR" --jq 'if .merged then "MERGED" else (.state | ascii_upcase) end')" || die 4 "PR 상태를 읽지 못했습니다"
    case "$state" in
        MERGED) echo "이미 머지됨" ;;
        OPEN) "$HERE/merge-when-green.sh" "$PR" "$DEV_REPO"; rc=$?; [ "$rc" -eq 0 ] || exit "$rc" ;;
        *) die 4 "PR이 열려 있지 않습니다($state)" ;;
    esac
    M="$(retry gh api "repos/$DEV_REPO/pulls/$PR" --jq .merge_commit_sha)" || die 4 "머지 커밋을 읽지 못했습니다"
    [ -n "$M" ] && [ "$M" != "null" ] || die 4 "머지 커밋이 없습니다"
else
    retry git fetch -q origin main >/dev/null || die 4 "git fetch 실패"
    # cache-bust 커밋이 아닌 마지막 커밋
    M="$(git log -1 --format=%H --invert-grep --grep='^chore: cache-bust asset refs' origin/main)"
fi
echo "기준 커밋: $(git log -1 --format='%h %s' "$M" 2>/dev/null || echo "$M")"

# ── 2. cache-bust ──────────────────────────────────────
say "cache-bust(?v=) 확인"
start=$(date +%s); dispatched=0
while :; do
    retry git fetch -q origin main >/dev/null || die 4 "git fetch 실패"
    git merge-base --is-ancestor "$M" origin/main 2>/dev/null || die 4 "개발 main에 기준 커밋이 없습니다"
    if ! ship_touches_assets "$M"; then echo "js·css·svg 변경 없음: 기다리지 않습니다"; break; fi
    if ship_version_covers "$M" origin/main; then echo "?v= 갱신 확인: $(git log -1 --format='%h %s' origin/main)"; break; fi
    waited=$(( $(date +%s) - start ))
    [ "$waited" -ge "$CB_TIMEOUT" ] && die 5 "cache-bust가 ${CB_TIMEOUT}초 안에 끝나지 않았습니다. gh run list -R $DEV_REPO -w cache-bust.yml 확인"
    if [ "$dispatched" -eq 0 ] && [ "$waited" -ge "$CB_DISPATCH_AFTER" ]; then
        running="$(retry gh api "repos/$DEV_REPO/actions/workflows/cache-bust.yml/runs?per_page=5" \
            --jq '[.workflow_runs[] | select(.status != "completed")] | length' || echo 0)"
        if [ "${running:-0}" = "0" ]; then
            echo "진행 중인 cache-bust가 없어 한 번 실행합니다(push 이벤트 누락 대비)"
            retry gh api -X POST "repos/$DEV_REPO/actions/workflows/cache-bust.yml/dispatches" -f ref=main >/dev/null ||
                echo "  실행 요청 실패(계속 기다림)"
            dispatched=1
        fi
    fi
    sleep "$POLL"
done
[ "$MODE" = "dev" ] && { echo; echo "개발 머지·cache-bust 끝(공식 반영 안 함)."; exit 0; }

# ── 3~4. 공식 반영 ─────────────────────────────────────
release_once() { # 반영 브랜치를 만들고 PR을 머지한다. 종료 코드는 merge-when-green.sh 것
    local res branch status opr rc
    res="$(mktemp)"
    say "공식 반영 브랜치 만들기"
    RELEASE_RESULT_FILE="$res" "$HERE/release-official.sh" || { rm -f "$res"; die 4 "release-official.sh 실패"; }
    status="$(ship_result_get "$res" STATUS)"; branch="$(ship_result_get "$res" BRANCH)"
    DEV_SHA="$(ship_result_get "$res" DEV_SHA)"; rm -f "$res"
    case "$status" in
        noop) echo "공식에 이미 반영돼 있습니다"; return 0 ;;
        pushed) ;;
        *) die 4 "release-official.sh 결과를 읽지 못했습니다(STATUS='$status')" ;;
    esac
    ship_is_release_branch "$branch" || die 4 "브랜치 이름이 이상합니다: '$branch'"

    say "공식 PR($branch)"
    # 같은 브랜치의 열린 PR이 있으면 그것을 쓴다. 없으면 빈 목록이 오는 것이 정상이다
    opr="$(retry gh api "repos/$OFFICIAL_REPO/pulls?head=${OFFICIAL_REPO%%/*}:$branch&state=open" --jq '.[0].number // empty' 2>/dev/null || true)"
    if ! ship_is_pr_number "$opr"; then
        opr="$(retry gh api "repos/$OFFICIAL_REPO/pulls" -f head="$branch" -f base=main \
            -f title="개발 반영: 개발 main(${DEV_SHA:0:7})" \
            -f body="개발 저장소 \`$DEV_REPO\` main(${DEV_SHA:0:7})을 반영합니다. \`scripts/ship.sh\`로 만들었습니다.

🤖 Generated with [Claude Code](https://claude.com/claude-code)" --jq .number)" || die 4 "공식 PR을 만들지 못했습니다"
    fi
    ship_is_pr_number "$opr" || die 4 "공식 PR 번호를 읽지 못했습니다: '$opr'"
    echo "https://github.com/$OFFICIAL_REPO/pull/$opr"
    OFFICIAL_PR="$opr"; OFFICIAL_BRANCH="$branch"
    "$HERE/merge-when-green.sh" "$opr" "$OFFICIAL_REPO"; rc=$?
    return "$rc"
}

OFFICIAL_PR=""; OFFICIAL_BRANCH=""; DEV_SHA=""
release_once; rc=$?
if [ "$rc" -eq 3 ]; then
    echo "충돌: PR #$OFFICIAL_PR을 닫고 최신 공식 main 기준으로 다시 만듭니다"
    retry gh api -X PATCH "repos/$OFFICIAL_REPO/pulls/$OFFICIAL_PR" -f state=closed >/dev/null || true
    gh api -X DELETE "repos/$OFFICIAL_REPO/git/refs/heads/$OFFICIAL_BRANCH" >/dev/null 2>&1 || true
    release_once; rc=$?
fi
[ "$rc" -eq 0 ] || exit "$rc"

# ── 5. 확인 ────────────────────────────────────────────
say "공식 main 확인"
[ -n "$DEV_SHA" ] || die 6 "반영한 개발 커밋을 모릅니다"
retry git fetch -q origin main >/dev/null || true
bad=0
for f in style.css app.js data.js; do
    want="$(git rev-parse "$DEV_SHA:$f" 2>/dev/null)"
    got="$(retry gh api "repos/$OFFICIAL_REPO/contents/$f?ref=main" --jq .sha 2>/dev/null)"
    if [ -n "$want" ] && [ "$want" = "$got" ]; then echo "  같음 $f"; else echo "  다름 $f (개발 ${want:0:7} / 공식 ${got:0:7})"; bad=1; fi
done
[ "$bad" -eq 0 ] || die 6 "공식 main이 반영한 개발 커밋과 다릅니다"

# ── 6. 정리: 머지가 끝난 공식 반영 브랜치(공식 저장소는 자동 삭제 설정이 꺼져 있다) ──
# 머지된 PR이 있는 merge/official-* 브랜치만 지운다. 삭제가 막힌 환경(클라우드)에서는 남은 수만 알리고 넘어간다.
say "공식 반영 브랜치 정리"
removed=0; kept=0
for b in $(gh api "repos/$OFFICIAL_REPO/branches?per_page=100" --jq '.[].name | select(startswith("merge/official-"))' 2>/dev/null); do
    merged="$(gh api "repos/$OFFICIAL_REPO/pulls?head=${OFFICIAL_REPO%%/*}:$b&state=closed" --jq '[.[] | select(.merged_at != null)] | length' 2>/dev/null || echo 0)"
    [ "${merged:-0}" -gt 0 ] 2>/dev/null || continue
    if gh api -X DELETE "repos/$OFFICIAL_REPO/git/refs/heads/$b" >/dev/null 2>&1; then removed=$((removed+1)); else kept=$((kept+1)); fi
done
if [ "$kept" -gt 0 ]; then
    echo "  지움 $removed개, 남김 $kept개 (이 환경은 브랜치 삭제 권한이 없습니다. 맥 클로드 코드에서 다음 반영 때 함께 정리됩니다)"
else
    echo "  지움 $removed개"
fi

echo
echo "끝: 개발 ${M:0:7} → 공식${OFFICIAL_PR:+ PR #$OFFICIAL_PR} 머지. 서버(gmskh.or.kr)는 2시간 안에 받아 갑니다."
