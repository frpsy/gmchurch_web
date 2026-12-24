#!/usr/bin/env bash
# scripts/merge-when-green.sh 시험. 가짜 gh(REST만 받음)로 네트워크 없이 경우마다 돌린다.
# gh pr view·merge·checks(GraphQL)를 부르면 실패로 본다 — 클라우드 세션에서 막혀 머지가 멈춘 일(2026-12-19, #1385).
# 사용: bash scripts/test-merge-when-green.sh   (실패하면 종료 코드 1)
set -u
SRC="$(cd "$(dirname "$0")" && pwd)"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
pass=0; fail=0
BIN="$T/bin"; mkdir -p "$BIN"
cat > "$BIN/gh" <<'GH'
#!/usr/bin/env bash
echo "gh $*" >> "$CALLS"
case "$*" in
  "pr "*) echo "GraphQL(gh pr) 금지: $*" >&2; exit 1 ;;
  "api repos/o/r/pulls/5 --jq .number") echo 5 ;;
  "api repos/o/r/pulls/5 --jq .head.sha") echo abc123 ;;
  "api repos/o/r/pulls/5 --jq .head.ref") echo "${HEAD_REF:-feat/x}" ;;
  "api repos/o/r/pulls/5 --jq .head.repo.full_name == .base.repo.full_name") echo true ;;
  "api repos/o/r/pulls/5 --jq if .mergeable == null"*) echo "${MERGEABLE:-MERGEABLE}" ;;
  "api repos/o/r/pulls/5 --jq .merged") [ -f "$T/merged" ] && echo true || echo false ;;
  "api repos/o/r/pulls/5 --jq .state") echo open ;;
  "api repos/o/r/commits/abc123/check-runs --jq .check_runs | map"*) echo "${CHECK_STATE-pass}" ;;
  "api repos/o/r/commits/abc123/check-runs --jq .check_runs[]"*) echo "  test: failure" ;;
  "api -X PUT repos/o/r/pulls/5/merge -f merge_method=squash -f sha=abc123") : > "$T/merged" ;;
  "api repos/o/r/branches/"*) [ -n "${BRANCH_STAYS:-}" ] && echo "${BRANCH_TIP:-abc123}" ;;
  "api -X DELETE repos/o/r/git/refs/heads/"*) [ -z "${DELETE_DENIED:-}" ] ;;
  *) echo "모르는 gh 호출: $*" >&2; exit 1 ;;
esac
GH
chmod +x "$BIN/gh"
export PATH="$BIN:$PATH" CALLS="$T/calls" T
run() { : > "$CALLS"; rm -f "$T/merged"; env "$@" MWG_POLL=0 bash "$SRC/merge-when-green.sh" 5 o/r > "$T/out" 2>&1; echo $?; }
expect() { # expect <이름> <기대 종료 코드> <실제> [출력에 있어야 할 말]...
    local name="$1" want="$2" got="$3"; shift 3; local bad=""
    [ "$want" = "$got" ] || bad="종료 코드 $got(기대 $want)"
    for s in "$@"; do grep -qF -- "$s" "$T/out" || bad="$bad / 없음: $s"; done
    grep -q "^gh pr " "$CALLS" && bad="$bad / GraphQL 호출 있음"
    if [ -z "$bad" ]; then pass=$((pass+1)); echo "통과: $name"; else fail=$((fail+1)); echo "실패: $name — $bad"; sed 's/^/    /' "$T/out" | tail -10; fi
}
rc=$(run);                                    expect "통과 → 머지 → 브랜치 자동 정리" 0 "$rc" "머지했습니다" "정리됨"
rc=$(run BRANCH_STAYS=1);                     expect "브랜치가 남으면 지운다" 0 "$rc" "정리됨"
rc=$(run BRANCH_STAYS=1 DELETE_DENIED=1);     expect "삭제가 막혀도 머지는 성공, 남았다고 알림" 0 "$rc" "머지했습니다" "남아 있습니다"
rc=$(run BRANCH_STAYS=1 BRANCH_TIP=def456);   expect "병합 뒤 새 커밋이 있는 브랜치는 남긴다" 0 "$rc" "지우지 않았습니다"
grep -q "DELETE" "$CALLS" && { fail=$((fail+1)); echo "실패: 새 커밋이 있는 브랜치를 지우려 함"; }
rc=$(run CHECK_STATE=fail);                   expect "검사 실패: 머지 안 함(1)" 1 "$rc" "실패했습니다"
[ -f "$T/merged" ] && { fail=$((fail+1)); echo "실패: 검사 실패인데 머지함"; }
rc=$(run CHECK_STATE= MERGEABLE=CONFLICTING); expect "충돌: 멈춤(3)" 3 "$rc" "충돌"
rc=$(run BRANCH_STAYS=1 DELETE_DENIED=1 HEAD_REF=merge/official-x); expect "공식 반영 브랜치는 맥 정리 안내" 0 "$rc" "함께 정리됩니다"
echo "merge-when-green 시험: 통과 $pass, 실패 $fail"
[ "$fail" -eq 0 ]
