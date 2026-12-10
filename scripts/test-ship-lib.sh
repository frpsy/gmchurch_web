#!/usr/bin/env bash
# scripts/lib/ship-lib.sh 판정 함수 시험. 네트워크 없이 임시 git 저장소로 경우마다 확인한다.
# 사용: bash scripts/test-ship-lib.sh   (실패하면 종료 코드 1)
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=lib/ship-lib.sh
. "$HERE/lib/ship-lib.sh"

pass=0; fail=0
ok()  { if "$@"; then pass=$((pass+1)); else fail=$((fail+1)); echo "실패: $*"; fi; }
not() { if "$@"; then fail=$((fail+1)); echo "실패(참이면 안 됨): $*"; else pass=$((pass+1)); fi; }

T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
cd "$T" && git init -q -b main . && git config user.email t@t && git config user.name t
commit() { git add -A && git commit -q -m "$1" && git rev-parse HEAD; }
setv() { printf '<link href="style.css?v=%s">\n' "$1" > index.html; }

setv 0000000; echo a > style.css; echo x > a.txt; BASE=$(commit base)
# 1) 문서만 바꾼 커밋: cache-bust가 필요 없다
echo y >> a.txt; DOC=$(commit "docs")
not ship_touches_assets "$DOC"
ok  ship_cache_bust_ready "$DOC" HEAD
# 2) CSS를 바꾼 커밋 M: ?v=가 옛 값이면 아직
echo b >> style.css; M=$(commit "css")
ok  ship_touches_assets "$M"
not ship_version_covers "$M" HEAD
not ship_cache_bust_ready "$M" HEAD
# 3) cache-bust가 M보다 이전 커밋 번호를 넣으면 아직(짧은 해시 7자리)
setv "$(git rev-parse --short=7 "$DOC")"; commit "chore: cache-bust asset refs → old" >/dev/null
not ship_cache_bust_ready "$M" HEAD
# 4) M 번호를 넣으면 끝(짧은 해시 길이가 달라도: 7자리·9자리)
setv "$(git rev-parse --short=7 "$M")"; CB=$(commit "chore: cache-bust asset refs → x")
ok  ship_cache_bust_ready "$M" HEAD
setv "$(git rev-parse --short=9 "$M")"; commit "chore: cache-bust 9" >/dev/null
ok  ship_cache_bust_ready "$M" HEAD
# 4-2) 짧은 해시가 다른 커밋과 겹쳐도(rev-parse 실패) 후보 커밋 가운데 M을 찾아 판정한다.
#      (blob과 겹치는 것은 git이 ^{commit}으로 알아서 푼다. 위험한 것은 커밋끼리 겹칠 때다)
P4="$(git rev-parse "$M" | cut -c1-4)"
TREE="$(git rev-parse "$BASE^{tree}")"
FAKE="$(python3 -c "
import hashlib,sys
p,tree=sys.argv[1],sys.argv[2]
for i in range(10**7):
    body=('tree %s\nauthor t <t@t> 0 +0000\ncommitter t <t@t> 0 +0000\n\nfake %d\n'%(tree,i)).encode()
    if hashlib.sha1(b'commit %d\0'%len(body)+body).hexdigest().startswith(p): sys.stdout.write(body.decode()); break
" "$P4" "$TREE")"
printf '%s\n' "$FAKE" | git hash-object -t commit -w --stdin >/dev/null
setv "$P4"; commit "chore: cache-bust 4자리" >/dev/null
if git rev-parse -q --verify "${P4}^{commit}" >/dev/null 2>&1; then fail=$((fail+1)); echo "실패: 짧은 해시가 겹치지 않음(시험 준비 실패)"; else pass=$((pass+1)); fi
ok  ship_cache_bust_ready "$M" HEAD
# 5) 그 뒤 다른 커밋 N이 들어와 N 번호가 들어가도 M은 포함된 것으로 본다
echo c >> style.css; N=$(commit "css2"); setv "$(git rev-parse --short "$N")"; commit "chore: cache-bust → N" >/dev/null
ok  ship_cache_bust_ready "$M" HEAD
ok  ship_cache_bust_ready "$N" HEAD
# 6) 다른 갈래(M의 자손이 아닌) 커밋 번호는 포함으로 보지 않는다
git checkout -q -b side "$BASE"; echo s > s.svg; S=$(commit "svg on side"); git checkout -q main
setv "$(git rev-parse --short "$S")"; commit "chore: 엉뚱한 번호" >/dev/null
not ship_version_covers "$M" HEAD
# 7) 없는 번호·번호 없음
setv deadbee; commit "bad v" >/dev/null; not ship_version_covers "$M" HEAD
echo '<p>no version</p>' > index.html; commit "no v" >/dev/null; not ship_version_covers "$M" HEAD
# 8) SVG·JS도 자산으로 본다, HTML·md는 아니다
echo s > icon.svg; SV=$(commit "svg"); ok ship_touches_assets "$SV"
echo s > x.js; JS=$(commit "js"); ok ship_touches_assets "$JS"
echo s > page.html; echo s > note.md; H=$(commit "html md"); not ship_touches_assets "$H"

# PR 번호·브랜치 이름
ok  ship_is_pr_number 1252
not ship_is_pr_number ""
not ship_is_pr_number "비공개"
not ship_is_pr_number "merge/official-20261210-1647"
not ship_is_pr_number "12a"
ok  ship_is_release_branch "merge/official-20261210-164733"
not ship_is_release_branch "비공개"
not ship_is_release_branch "merge/official-20261210-1647"   # 옛 분 단위 이름(같은 분에 두 번이면 push 거절)
not ship_is_release_branch "merge/official-20261210-1647, Head"

# 결과 파일 읽기: 화면 출력의 「생성 완료: 비공개」 같은 줄에 속지 않는다
R="$T/result"
printf 'DEV_SHA=abc\n생성 완료: 비공개 626개\nBRANCH=merge/official-20261210-164733\nSTATUS=pushed\nOLD_BRANCH=wrong\n완료: merge/official-20261210-1647\n' > "$R"
ok  test "$(ship_result_get "$R" BRANCH)" = "merge/official-20261210-164733"
ok  test "$(ship_result_get "$R" STATUS)" = "pushed"
ok  test "$(ship_result_get "$R" DEV_SHA)" = "abc"
ok  test -z "$(ship_result_get "$R" NONE)"
not ship_result_get "$T/없는파일" BRANCH

echo "ship-lib 시험: 통과 $pass, 실패 $fail"
[ "$fail" -eq 0 ]
