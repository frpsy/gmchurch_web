#!/usr/bin/env bash
# scripts/ship.sh 흐름 시험. 가짜 gh·가짜 merge-when-green·가짜 release-official로 네트워크 없이 경우마다 돌린다.
# 사용: bash scripts/test-ship-flow.sh   (실패하면 종료 코드 1)
set -u
SRC="$(cd "$(dirname "$0")" && pwd)"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
pass=0; fail=0
expect() { # expect <이름> <기대 종료 코드> <실제 종료 코드> [로그에 있어야 할 말]...
    local name="$1" want="$2" got="$3"; shift 3
    local bad=""
    [ "$want" = "$got" ] || bad="종료 코드 $got(기대 $want)"
    for s in "$@"; do grep -qF -- "$s" "$T/out" "$T/calls" 2>/dev/null || bad="$bad / 없음: $s"; done
    if [ -z "$bad" ]; then pass=$((pass+1)); echo "통과: $name"; else fail=$((fail+1)); echo "실패: $name — $bad"; sed 's/^/    /' "$T/out" | tail -15; fi
}

# 가짜 원격(이름에 frpsy/gmchurch_web가 들어가야 ship.sh가 받아들인다)과 작업 저장소
mkdir -p "$T/remote/frpsy" && git init -q --bare -b main "$T/remote/frpsy/gmchurch_web.git"
git clone -q "$T/remote/frpsy/gmchurch_web.git" "$T/repo" 2>/dev/null
cd "$T/repo" && git config user.email t@t && git config user.name t
mkdir -p scripts/lib && cp "$SRC/ship.sh" scripts/ && cp "$SRC/lib/ship-lib.sh" scripts/lib/
printf '<link href="style.css?v=0000000">\n' > index.html; echo a > style.css; echo a > app.js; echo a > data.js
git add -A && git commit -q -m base && git push -q origin main
echo b >> style.css && git add -A && git commit -q -m "css (#9)" && M=$(git rev-parse HEAD)
printf '<link href="style.css?v=%s">\n' "$(git rev-parse --short "$M")" > index.html
git add -A && git commit -q -m "chore: cache-bust asset refs → x" && git push -q origin main
NOCOVER=$M   # 아래 「누락」 경우에 쓸 커밋: cache-bust 없이 css만 바꾼 커밋을 따로 만든다
git checkout -q -b nocover && echo c >> style.css && git add -A && git commit -q -m "css2 (#10)" && NOCOVER=$(git rev-parse HEAD) && git push -q origin nocover && git checkout -q main

# 가짜 도구
BIN="$T/bin"; mkdir -p "$BIN"
cat > "$BIN/gh" <<'EOF'
#!/usr/bin/env bash
echo "gh $*" >> "$CALLS"
case "$*" in
  "pr "*) echo "GraphQL(gh pr) 금지: $*" >&2; exit 1 ;;
  "api repos/frpsy/gmchurch_web/pulls/9 --jq if .merged"*) [ "${PR_STATE:-OPEN}" = MERGED ] && echo MERGED || echo OPEN ;;
  "api repos/frpsy/gmchurch_web/pulls/9 --jq .merge_commit_sha") echo "$MERGE_SHA" ;;
  "api repos/lmkhkm/GMSKH_Homepage/pulls -f head="*) : > "$T/pr_created"; echo 77 ;;
  "api -X PATCH repos/lmkhkm/GMSKH_Homepage/pulls/"*) : ;;
  "api repos/frpsy/gmchurch_web --jq .full_name"|"api repos/lmkhkm/GMSKH_Homepage --jq .full_name") echo ok ;;
  "api repos/frpsy/gmchurch_web/actions/workflows/cache-bust.yml/runs"*) echo 0 ;;
  "api -X POST repos/frpsy/gmchurch_web/actions/workflows/cache-bust.yml/dispatches"*) : ;;
  "api repos/lmkhkm/GMSKH_Homepage/branches?per_page=100"*) printf 'merge/official-old\nmerge/official-open\n' ;;
  "api repos/lmkhkm/GMSKH_Homepage/pulls?head=lmkhkm:merge/official-old&state=closed"*) echo 1 ;;
  "api repos/lmkhkm/GMSKH_Homepage/pulls?head=lmkhkm:merge/official-open&state=closed"*) echo 0 ;;
  "api -X DELETE repos/lmkhkm/GMSKH_Homepage/git/refs/heads/merge/official-old") [ -z "${DELETE_DENIED:-}" ] ;;
  "api -X DELETE repos/lmkhkm/GMSKH_Homepage/git/refs/heads/"*) : ;;
  "api repos/lmkhkm/GMSKH_Homepage/pulls?head="*) [ -f "$T/pr_open" ] && cat "$T/pr_open"; : ;;
  "api repos/lmkhkm/GMSKH_Homepage/contents/"*)
      f="${2#repos/lmkhkm/GMSKH_Homepage/contents/}"; f="${f%%\?*}"
      if [ -n "${BLOB_MISMATCH:-}" ]; then echo 0000000000; else git -C "$REPO" rev-parse "origin/main:$f"; fi ;;
  *) echo "모르는 gh 호출: $*" >&2; exit 1 ;;
esac
EOF
cat > "$T/repo/scripts/merge-when-green.sh" <<'EOF'
#!/usr/bin/env bash
echo "mwg $*" >> "$CALLS"
n=$(grep -c "^mwg .*$2" "$CALLS")
if [ "$2" = "lmkhkm/GMSKH_Homepage" ] && [ -n "${OFFICIAL_CONFLICT_ONCE:-}" ] && [ "$n" -eq 1 ]; then exit 3; fi
exit "${MWG_RC:-0}"
EOF
cat > "$T/repo/scripts/release-official.sh" <<'EOF'
#!/usr/bin/env bash
echo "release" >> "$CALLS"
echo "생성 완료: 비공개 626개, 순서지용 공개 39쪽"; echo "완료: merge/official-20261210-1647"
[ -n "${RELEASE_RESULT_FILE:-}" ] || exit 9
: > "$RELEASE_RESULT_FILE"
echo "DEV_SHA=$(git -C "$REPO" rev-parse origin/main)" >> "$RELEASE_RESULT_FILE"
case "${RELEASE_MODE:-pushed}" in
  pushed) printf 'BRANCH=merge/official-20261210-1647%02d\nSTATUS=pushed\n' "$(grep -c '^release' "$CALLS")" >> "$RELEASE_RESULT_FILE" ;;
  noop) echo "STATUS=noop" >> "$RELEASE_RESULT_FILE" ;;
  broken) echo "BRANCH=비공개" >> "$RELEASE_RESULT_FILE"; echo "STATUS=pushed" >> "$RELEASE_RESULT_FILE" ;;
  empty) : ;;
esac
EOF
chmod +x "$BIN/gh" "$T/repo/scripts/"*.sh
git add -A >/dev/null; git commit -q -m tools >/dev/null; git push -q origin main 2>/dev/null
# 도구 커밋이 마지막이 되면 기준 커밋이 바뀌므로 M은 PR 머지 커밋 그대로 둔다(origin/main의 조상)
export PATH="$BIN:$PATH" CALLS="$T/calls" REPO="$T/repo" T
run() { : > "$CALLS"; rm -f "$T/pr_open" "$T/pr_created"; ( cd "$T/repo" && env "$@" SHIP_POLL=1 bash scripts/ship.sh ${ARGS[@]+"${ARGS[@]}"} ) > "$T/out" 2>&1; echo $?; }

ARGS=(9);          rc=$(run MERGE_SHA="$M");                          expect "정상: 개발 머지→cache-bust 확인→공식 PR→머지→확인" 0 "$rc" "mwg 9 frpsy/gmchurch_web" "?v= 갱신 확인" "GMSKH_Homepage/pulls -f head=" "mwg 77 lmkhkm/GMSKH_Homepage" "같음 style.css" "끝:"
ARGS=(9);          rc=$(run MERGE_SHA="$M");                          expect "정리: 머지된 반영 브랜치만 지움" 0 "$rc" "지움 1개" "DELETE repos/lmkhkm/GMSKH_Homepage/git/refs/heads/merge/official-old"
grep -q "refs/heads/merge/official-open" "$CALLS" && { fail=$((fail+1)); echo "실패: 머지 안 된 브랜치를 지우려 함"; }
ARGS=(9);          rc=$(run MERGE_SHA="$M" DELETE_DENIED=1);          expect "클라우드(삭제 막힘): 실패 없이 남김 알림" 0 "$rc" "남김 1개" "끝:"
ARGS=(9);          rc=$(run MERGE_SHA="$M" PR_STATE=MERGED);          expect "개발 PR이 이미 머지됨: 개발 머지 건너뜀" 0 "$rc" "이미 머지됨"
grep -q "^mwg 9" "$CALLS" && { fail=$((fail+1)); echo "실패: 이미 머지된 PR을 다시 머지하려 함"; }
ARGS=(9);          rc=$(run MERGE_SHA="$M" OFFICIAL_CONFLICT_ONCE=1); expect "공식 충돌: 닫고 한 번 다시" 0 "$rc" "pulls/77 -f state=closed" "충돌:"
[ "$(grep -c '^release' "$CALLS")" = 2 ] || { fail=$((fail+1)); echo "실패: 충돌 뒤 반영을 다시 하지 않음"; }
ARGS=(9);          rc=$(run MERGE_SHA="$M" MWG_RC=1);                 expect "개발 검사 실패: 그대로 멈춤(1)" 1 "$rc"
grep -q "^release" "$CALLS" && { fail=$((fail+1)); echo "실패: 검사 실패 뒤에도 공식 반영을 시작함"; }
ARGS=(9);          rc=$(run MERGE_SHA="$M" RELEASE_MODE=noop);        expect "공식에 이미 있음: PR 안 만들고 확인만" 0 "$rc" "이미 반영돼" "같음 app.js"
[ -f "$T/pr_created" ] && { fail=$((fail+1)); echo "실패: 할 일이 없는데 PR을 만듦"; }
ARGS=(9);          rc=$(run MERGE_SHA="$M" RELEASE_MODE=broken);      expect "결과 파일의 브랜치 이름이 이상함: 멈춤(4)" 4 "$rc" "브랜치 이름이 이상합니다"
ARGS=(9);          rc=$(run MERGE_SHA="$M" RELEASE_MODE=empty);       expect "결과 파일이 빔: 멈춤(4)" 4 "$rc" "결과를 읽지 못했습니다"
ARGS=(9);          rc=$(run MERGE_SHA="$M" BLOB_MISMATCH=1);          expect "공식 파일이 다름: 확인 실패(6)" 6 "$rc" "다름 style.css"
# ship.sh는 매번 fetch하므로 원격 main 자체를 nocover로 잠시 바꿔 시험한다
( cd "$T/repo" && git push -q -f origin nocover:main ) 2>/dev/null
ARGS=(9);          rc=$(run MERGE_SHA="$NOCOVER" CB_DISPATCH_AFTER=0 CB_TIMEOUT=3); expect "cache-bust 누락: 한 번 손으로 실행 후 시간 초과(5)" 5 "$rc" "cache-bust.yml/dispatches" "끝나지 않았습니다"
[ "$(grep -c 'dispatches' "$CALLS")" = 1 ] || { fail=$((fail+1)); echo "실패: 손 실행이 한 번이 아님($(grep -c 'dispatches' "$CALLS"))"; }
ARGS=("비공개");   rc=$(run MERGE_SHA="$M");                          expect "PR 번호가 숫자가 아님: 멈춤(4)" 4 "$rc" "숫자가 아닙니다"
ARGS=();           rc=$(run MERGE_SHA="$M");                          expect "PR 번호 없음: 멈춤(4)" 4 "$rc" "숫자가 아닙니다"

echo "ship 흐름 시험: 통과 $pass, 실패 $fail"
[ "$fail" -eq 0 ]
