#!/usr/bin/env bash
#
# PR의 `test` 검사가 실제로 통과한 것을 확인한 뒤에만 squash 머지한다.
# 개발(frpsy/gmchurch_web)·공식(lmkhkm/GMSKH_Homepage) 저장소 모두에 쓴다.
#
# 사용:  scripts/merge-when-green.sh <PR번호> [저장소]
#   저장소 기본값: frpsy/gmchurch_web
#
# 막는 실수(2026-11-26):
#  - PR을 만든 직후에는 검사가 아직 잡히지 않는다. 그때 결과를 보면 실패로 오인하거나
#    검사 없이 머지하게 된다 → `test` 검사가 뜰 때까지 기다린다.
#  - Netlify 검사는 끝나지 않고 남을 수 있다(서비스 종료) → `test` 검사만 본다.
#  - 다시 push한 직후에는 이전 커밋의 통과 결과가 보일 수 있다 → PR 머리 커밋의 검사만 본다(#835).
#  - 그사이 다른 세션이 먼저 머지하면 충돌(CONFLICTING)한다 → 머지하지 않고 멈춘다.
#    공식 반영 PR이면 그 PR을 닫고 scripts/release-official.sh를 다시 실행한다.
#  - 네트워크가 잠깐 끊기면(TLS 시간 초과 등) gh 호출을 몇 번 다시 시도한다.
#  - gh pr view·merge·checks는 GraphQL을 쓴다. 클라우드 세션(Claude Code 원격)에서는 GraphQL이 막혀
#    검사 결과를 끝내 못 읽고 10분 뒤 멈췄다(2026-12-19, #1385) → REST(gh api)만 쓴다.
#  - 머지 뒤 브랜치는 저장소 설정(delete_branch_on_merge)이 지운다. 직접 지우는 호출은 막힐 수 있으므로
#    실패해도 머지 결과는 그대로 두고, 브랜치가 실제로 남았는지 확인해 알린다.
#
# 종료 코드: 0 머지함 | 1 test 실패 | 2 검사가 시작되지 않음 | 3 충돌 | 4 그 밖의 오류
set -uo pipefail

PR="${1:?PR 번호를 주세요}"
REPO="${2:-frpsy/gmchurch_web}"
CHECK="test"
POLL="${MWG_POLL:-5}"   # 시험에서만 줄인다

pr_field() { # PR의 REST 필드 하나를 읽는다(GraphQL 금지)
    retry gh api "repos/$REPO/pulls/$PR" --jq "$1"
}

mergeable_of() { # MERGEABLE / CONFLICTING / UNKNOWN (GraphQL mergeable 값과 같은 이름으로 돌려준다)
    pr_field 'if .mergeable == null then "UNKNOWN" elif .mergeable then "MERGEABLE"
              elif .mergeable_state == "dirty" then "CONFLICTING" else "UNKNOWN" end'
}

retry() { # 네트워크 오류에 대비해 최대 4번 시도
    local n=0 out
    while :; do
        if out=$("$@" 2>&1); then printf '%s' "$out"; return 0; fi
        n=$((n + 1))
        [ "$n" -ge 4 ] && { printf '%s' "$out" >&2; return 1; }
        sleep $((n * 5))
    done
}

state_of_test() { # PR 머리 커밋의 test 검사 결과(pass/fail/pending)를 돌려준다. 아직 없으면 빈 문자열
    # 다시 push한 직후 이전 커밋의 통과 결과를 읽지 않도록, 지금 머리 커밋(SHA)의 검사만 본다.
    local sha
    sha=$(pr_field .head.sha) || return 0
    retry gh api "repos/$REPO/commits/$sha/check-runs" --jq \
        ".check_runs | map(select(.name == \"$CHECK\")) | sort_by(.started_at) | last
         | if . == null then \"\" elif .status != \"completed\" then \"pending\"
           elif .conclusion == \"success\" then \"pass\"
           elif (.conclusion == \"cancelled\" or .conclusion == \"skipped\") then \"cancel\" else \"fail\" end" 2>/dev/null
}

conflict_exit() {
    echo "  충돌(CONFLICTING). 충돌한 PR에는 GitHub가 검사를 돌리지 않습니다. 머지하지 않습니다."
    if [ "$REPO" = "frpsy/gmchurch_web" ]; then
        echo "  해결: 브랜치에서 git merge origin/main → 생성 HTML은 main 쪽을 받아 생성기로 다시 만든 뒤 push"
    else
        echo "  공식 반영 PR이면: gh api -X PATCH repos/$REPO/pulls/$PR -f state=closed 후 scripts/release-official.sh 다시 실행"
    fi
    exit 3
}

# 시작 전 점검: GitHub에 닿지 않으면 10분 헛돌지 말고 바로 이유를 알린다(맥 클로드 코드·클라우드 공통)
command -v gh >/dev/null 2>&1 || { echo "  gh가 없습니다. 설치 후 gh auth login 하세요."; exit 4; }
if ! retry gh api "repos/$REPO/pulls/$PR" --jq .number >/dev/null; then
    echo "  $REPO PR #$PR을 읽지 못했습니다."
    echo "  맥: gh auth status로 로그인 확인 / 클라우드 세션: 이 저장소가 세션에 연결됐는지(add_repo) 확인"
    exit 4
fi

echo "[$REPO #$PR] '$CHECK' 검사를 기다립니다."
bucket=""
for n in $(seq 1 120); do           # 최대 약 10분
    bucket=$(state_of_test || true)
    # 검사가 아직 없으면 충돌 여부를 먼저 본다. 충돌이면 검사가 끝내 뜨지 않으니 10분을 기다리지 않는다(2026-12-09, #1237)
    if [ -z "$bucket" ] && [ $((n % 6)) -eq 1 ]; then
        [ "$(mergeable_of || true)" = "CONFLICTING" ] && conflict_exit
    fi
    case "$bucket" in
        pass) break ;;
        fail|cancel) echo "  '$CHECK' 검사가 실패했습니다. 머지하지 않습니다."; \
                     retry gh api "repos/$REPO/commits/$(pr_field .head.sha)/check-runs" \
                         --jq '.check_runs[] | "  \(.name): \(.conclusion // .status) \(.html_url)"' || true; exit 1 ;;
    esac
    sleep "$POLL"
done
if [ "$bucket" != "pass" ]; then
    echo "  '$CHECK' 검사가 ${bucket:-시작되지 않았습니다}. 머지하지 않습니다."; exit 2
fi
echo "  '$CHECK' 통과."

# 머지 가능 여부: GitHub가 계산을 마칠 때까지(UNKNOWN) 잠시 기다린다
mergeable=""
for _ in $(seq 1 12); do
    mergeable=$(mergeable_of || true)
    [ "$mergeable" != "UNKNOWN" ] && [ -n "$mergeable" ] && break
    sleep "$((POLL > 5 ? 5 : POLL))"
done
[ "$mergeable" = "CONFLICTING" ] && conflict_exit
if [ "$mergeable" != "MERGEABLE" ]; then
    echo "  머지 가능 여부를 확인하지 못했습니다($mergeable)."; exit 4
fi

# 머지: 통과를 확인한 머리 커밋(sha)일 때만 squash 머지한다(그사이 새 push가 있으면 GitHub가 거절)
head=$(pr_field .head.sha || true)
ref=$(pr_field .head.ref || true)
same_repo=$(pr_field '.head.repo.full_name == .base.repo.full_name' || true)
retry gh api -X PUT "repos/$REPO/pulls/$PR/merge" -f merge_method=squash -f sha="$head" >/dev/null 2>&1 || true
if [ "$(pr_field .merged || true)" != "true" ]; then
    echo "  머지되지 않았습니다(상태: $(pr_field .state || echo 알 수 없음))."; exit 4
fi
echo "  머지했습니다."

# 브랜치 정리: 기다리지 않고 바로 지운다(공식 저장소는 자동 삭제가 꺼져 있어 30초를 헛기다렸다, 2026-12-24).
# 저장소 설정이 먼저 지웠거나 삭제가 막힌 환경이면 남았는지 확인해 그대로 알린다
if [ "$same_repo" = "true" ] && [ -n "$ref" ]; then
    gone=""; moved=""
    for _ in 1 2 3; do
        tip=$(gh api "repos/$REPO/branches/$ref" --jq .commit.sha 2>/dev/null) || { gone=1; break; }
        # 병합 뒤 새 커밋이 올라온 브랜치는 지우지 않는다
        [ "$tip" = "$head" ] || { moved=1; break; }
        gh api -X DELETE "repos/$REPO/git/refs/heads/$ref" >/dev/null 2>&1 && { gone=1; break; }
        sleep "$((POLL > 2 ? 2 : POLL))"
    done
    if [ -n "$gone" ]; then echo "  브랜치 $ref 정리됨."
    elif [ -n "$moved" ]; then echo "  브랜치 $ref에 병합 뒤 새 커밋이 있어 지우지 않았습니다."
    else
        case "$ref" in
            # 공식 반영 브랜치는 ship.sh 끝 정리 단계가 지운다(권한 있는 맥 클로드 코드에서 쌓인 것까지)
            merge/official-*) echo "  브랜치 $ref는 이 환경에서 지울 수 없어 남겨 둡니다. 맥 클로드 코드에서 반영할 때 함께 정리됩니다." ;;
            *) echo "  브랜치 $ref가 남아 있습니다(이 환경은 삭제 권한 없음). GitHub에서 지워 주세요." ;;
        esac
    fi
fi
exit 0
