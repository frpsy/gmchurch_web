# shellcheck shell=bash
# scripts/ship.sh가 쓰는 판정 함수. 사람이 눈으로 하던 판단을 코드로 옮겨, 기다림 조건·이름 뽑기 실수를 막는다.
# 시험: scripts/test-ship-lib.sh (가짜 저장소와 가짜 gh로 경우마다 확인)
#
# 2026-12-10 실제로 난 실수
#  - 「cache-bust 커밋이 생겼는가」를 짧은 해시 길이로 비교해 조건이 끝내 맞지 않았다 → 10분 헛기다림.
#  - release-official.sh 출력에서 「완료: 」를 grep 하다 「생성 완료: 비공개 …」 줄까지 걸려 PR 만들기가 실패했다.
# 그래서 여기서는 해시 문자열을 비교하지 않고 git 조상 관계로 판정하고, 브랜치 이름은 결과 파일에서 읽는다.

SHIP_ASSET_RE='\.(js|css|svg)$'     # .github/workflows/cache-bust.yml의 paths와 같게 유지

# 정수 PR 번호인지
ship_is_pr_number() { case "${1:-}" in ''|*[!0-9]*) return 1 ;; *) return 0 ;; esac; }

# 커밋 $1이 cache-bust를 부르는 파일(js·css·svg)을 바꿨는지. 머지 커밋이 아니라 squash 커밋을 가정한다.
ship_touches_assets() {
    git diff --name-only "$1^" "$1" 2>/dev/null | grep -Eq "$SHIP_ASSET_RE"
}

# ref $2(기본 origin/main)의 index.html에 박힌 ?v= 커밋이 $1을 포함하는지(= $1 또는 그 뒤 커밋인지).
# 해시 문자열이 아니라 조상 관계로 본다. 짧은 해시 길이가 7이든 8이든 상관없다.
ship_version_covers() {
    local target="$1" ref="${2:-origin/main}" v vsha
    v="$(git show "$ref:index.html" 2>/dev/null | grep -oE '\?v=[A-Za-z0-9_-]+' | head -1 | cut -d= -f2)"
    [ -n "$v" ] || return 1
    # 짧은 해시가 여러 객체와 겹치면 rev-parse가 실패한다. 겹치는 후보 커밋 가운데 하나라도 target을 포함하면 된다
    # (cache-bust는 얕은 checkout에서 짧은 해시를 만들어 전체 저장소에서는 겹칠 수 있다).
    vsha="$(git rev-parse -q --verify "${v}^{commit}" 2>/dev/null)" && { git merge-base --is-ancestor "$target" "$vsha"; return; }
    for vsha in $(git rev-parse --disambiguate="$v" 2>/dev/null); do
        [ "$(git cat-file -t "$vsha" 2>/dev/null)" = commit ] || continue
        git merge-base --is-ancestor "$target" "$vsha" && return 0
    done
    return 1
}

# 개발 반영에 필요한 cache-bust가 끝났는지 판정: 0 끝남(또는 필요 없음) | 1 아직
ship_cache_bust_ready() {
    local target="$1" ref="${2:-origin/main}"
    ship_touches_assets "$target" || return 0
    ship_version_covers "$target" "$ref"
}

# release-official.sh가 RELEASE_RESULT_FILE에 남긴 값 읽기: ship_result_get <파일> <키>
ship_result_get() {
    local file="$1" key="$2"
    [ -f "$file" ] || return 1
    grep -E "^${key}=" "$file" | tail -1 | cut -d= -f2-
}

# 공식 반영 브랜치 이름 형식 확인
ship_is_release_branch() { printf '%s' "${1:-}" | grep -Eq '^merge/official-[0-9]{8}-[0-9]{6}$'; }
