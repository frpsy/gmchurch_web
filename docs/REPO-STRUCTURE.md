# 저장소 2개 운영 구조 — 개발 저장소와 공식 저장소

> 이 문서는 **두 저장소에 똑같이** 들어 있습니다. 고칠 때는 개발 저장소에서 고치고,
> 공식 저장소에는 다음 반영 때 함께 넘어갑니다. (2026-10-24 작성)

광명교회 홈페이지는 저장소 두 개로 운영합니다. **개발은 한 곳에서만** 하고, 다른 한 곳은
교회 공식 주소로 내보내는 출구 역할만 합니다.

| | 개발 저장소 | 공식 저장소 |
|---|---|---|
| 저장소 | [`frpsy/gmchurch_web`](https://github.com/frpsy/gmchurch_web) | [`lmkhkm/GMSKH_Homepage`](https://github.com/lmkhkm/GMSKH_Homepage) |
| 사이트 주소 | https://frpsy.github.io/gmchurch_web/ (테스트·미리보기용) | https://gmskh.or.kr/ (교회 공식 주소) |
| 배포 방식 | GitHub Pages가 `main`을 바로 배포 | 네이버 클라우드 서버가 `main`을 받아 가서 nginx로 서비스 |
| 반영 시점 | `main` 머지 후 **보통 1~2분 안** | 공식 `main` 반영 후 **최대 2시간 안** (서버 타이머) |
| 하는 일 | 모든 수정·주보 등록·문서 작업 | 개발 저장소 `main`을 머지 (개발 병합 뒤 바로, 큰 디자인 개편은 사용자가 말할 때) |
| 직접 커밋 | 함 (작업 브랜치 → PR → squash 머지) | **하지 않음** (머지 브랜치 PR만) |

## 흐름

```
작업 브랜치 (claude/…, chatgpt/…)
      │  PR → squash 머지
      ▼
frpsy/gmchurch_web  main ──── GitHub Pages (1~2분) ─▶ frpsy.github.io/gmchurch_web   ← 먼저 여기서 확인
      │
      │  개발 병합 뒤 바로 공식 반영 (큰 디자인 개편은 사용자가 말할 때)
      │  scripts/release-official.sh → 머지 브랜치 PR → 머지
      ▼
lmkhkm/GMSKH_Homepage  main
      │  서버가 2시간마다 git fetch (deploy/gmchurch-publish.timer)
      ▼
네이버 클라우드 서버 /srv/gmchurch ──rsync──▶ /var/www/gmchurch ──▶ nginx ──▶ gmskh.or.kr
```

## 자동으로 도는 작업과 주기

| 작업 | 어디서 | 언제 | 하는 일 |
|---|---|---|---|
| GitHub Pages 배포 | 개발 | `main`에 push될 때마다 | frpsy.github.io에 바로 반영 (보통 1~2분) |
| Auto Cache Bust (`cache-bust.yml`) | 두 저장소 각각 | `main`에 `.js`·`.css`·`.svg` 변경이 push될 때 | 모든 HTML의 `?v=`를 그 커밋 SHA로 바꿔 커밋 |
| Sync Sunday Bulletins (`bulletin-sync.yml`) | 두 저장소 각각 | `bulletins/`에 이미지 push 시 + **매일 03:00(한국시간)** | 주보 PDF·목록 갱신, 8주 지난 주보·교회소식 삭제 후 커밋 |
| 서버 배포 타이머 (`deploy/gmchurch-publish.timer`) | 공식 서버 | 서버 부팅 1분 뒤, 이후 **2시간마다** | 공식 `main`이 바뀌었으면 받아서 웹 폴더에 복사 |

- GitHub의 예약 실행(03:00)은 GitHub 사정으로 늦어질 수 있습니다. 2026-10 기록상 실제 실행은 05:47·05:58(한국시간)이었습니다.
- 급할 때(주일 아침 등)는 서버 관리자가 `sudo systemctl start gmchurch-publish.service`로 바로 반영할 수 있습니다.
  서버 접속·설정은 공식 저장소의 [`docs/DEPLOY-NCP.md`](https://github.com/lmkhkm/GMSKH_Homepage/blob/main/docs/DEPLOY-NCP.md)를 봅니다.
- 반영 확인: gmskh.or.kr 첫 화면 소스의 `app.js?v=값`이 공식 `main`의 최신 cache-bust 값과 같으면 배포된 것입니다.

## 공식 저장소에 반영하는 방법

개발에 병합한 변경은 **묻지 않고 공식까지 반영**합니다(2026-12-06 사용자 지시 「늘 싱크해」). 사용자가 개발에만 두라고 했거나 시안을 고르는 중인 큰 디자인 개편은 사용자가 말할 때 반영합니다(2026-12-24). 권한이 없는 환경에서는 개발까지만 합니다. 주보 운영은 별도 규칙을 따릅니다. 개발 저장소 `main`이 frpsy.github.io에서 문제없는지 먼저 확인합니다.

**기본은 `scripts/ship.sh`로 한 번에 한다(2026-12-10).** 단계를 손으로 이어 붙이다 cache-bust를 헛기다리거나 화면 출력에서 브랜치 이름을 잘못 뽑은 일이 있었다.

```bash
scripts/ship.sh <개발 PR 번호>     # 개발 머지 → ?v= 갱신 대기 → 공식 반영 PR → 머지 → 공식 파일 비교
scripts/ship.sh --official         # 개발은 이미 머지됨, 공식 반영만
scripts/ship.sh --dev-only <번호>   # 개발 머지와 ?v= 대기까지만
```

- cache-bust 대기는 개발 `index.html`의 `?v=` 커밋이 기준 커밋을 포함하는지 git 조상 관계로 본다. js·css·svg를 안 바꿨으면 기다리지 않는다. 3분 넘게 실행이 없으면 한 번 손으로 돌리고, 12분이면 멈춘다(종료 코드 5).
- 브랜치 이름은 `release-official.sh`의 결과 파일(`RELEASE_RESULT_FILE`)에서 읽는다. 공식 main과 `?v=`만 다르면 반영하지 않는다.
- 끝에 공식 main의 `style.css`·`app.js`·`data.js`가 반영한 개발 커밋과 같은지 본다(다르면 종료 코드 6).
- 시험: `bash scripts/test-ship-lib.sh`, `bash scripts/test-ship-flow.sh`(가짜 gh, `npm test`에 포함).
- 오래 걸리므로(5~10분) 도구 호출 제한이 있는 환경에서는 백그라운드로 돌린다.

손으로 할 때:

```bash
# 개발 저장소 클론 안에서 (공식 저장소 push 권한 필요)
scripts/release-official.sh
# → 공식 저장소에 merge/official-YYYYMMDD-HHMMSS 브랜치를 올림
# → 안내되는 주소에서 PR을 만든 뒤 아래로 머지(test 통과·충돌 없음 확인 후에만 머지)
scripts/merge-when-green.sh <PR번호> lmkhkm/GMSKH_Homepage
```

스크립트가 하는 일 (손으로 할 때도 같은 순서):

1. 공식 저장소 `main`을 받아 `merge/official-…` 브랜치를 만든다
2. 개발 저장소 `main`을 머지한다 (`--no-ff`)
3. **충돌은 전부 개발 저장소 쪽을 채택**한다 — 원본은 개발 저장소이기 때문
4. 개발 `robots.txt`(검색 차단)를 `scripts/robots.official.txt`로 바꾼 뒤 `node scripts/set-site-url.js https://gmskh.or.kr`로 HTML·sitemap·robots의 절대주소를 공식 도메인으로 바꾼다. 공식 robots가 검색을 막고 있으면 스크립트가 멈춘다
5. 루트 `.html`·`.xml`·`.txt`에 `frpsy.github.io/gmchurch_web`이 남지 않았는지 확인한다
6. `npm ci && npm test`가 통과해야 커밋·push 한다
7. `scripts/merge-when-green.sh <PR번호> lmkhkm/GMSKH_Homepage`로 머지한다. `test` 검사가 뜨고 통과할 때까지 기다리고, 충돌이면 머지하지 않고 멈춘다(종료 코드 3 → PR을 닫고 이 스크립트를 다시 실행) → 공식 저장소 cache-bust가 `?v=` 갱신 → 2시간 안에 서버가 받아 감
   - 속도(2026-12-24): CI는 단위 테스트와 화면 점검 세 묶음(`site-check.mjs smoke --part pages-1|pages-2|rest`)을 동시에 돌리고, 모두 통과해야 `test`가 통과한다. 공식 저장소는 `~/.cache/gmchurch-release`(약 440MB)에 두고 바뀐 것만 받는다.

### 매번 생기는 충돌 (정상)

| 충돌 | 이유 | 처리 |
|---|---|---|
| 모든 HTML의 `?v=` | 두 저장소의 cache-bust가 각자 SHA를 넣음 | 개발 쪽 채택 → 머지 후 공식 cache-bust가 다시 갱신 |
| HTML·sitemap·robots의 주소 | 공식은 `gmskh.or.kr`, 개발은 `frpsy.github.io` | 개발 쪽 채택 → 4단계에서 공식 도메인으로 재적용 |
| `data.js`·주보 파일 (가끔) | 두 저장소의 bulletin-sync가 각자 커밋 | 개발 쪽 채택 → 같은 규칙이라 다음 날 03:00에 다시 맞춰짐 |

### 공식 저장소에만 있는 파일 (건드리지 않음)

`deploy/`(서버 배포 스크립트·타이머·nginx 설정), `404.html`, `docs/DEPLOY-NCP.md`.
개발 저장소에는 없으므로 머지해도 그대로 남습니다. 이 파일을 고칠 일이 생기면 서버 관리자와 상의합니다.

## 지킬 것

- 공식 저장소에서 기능·콘텐츠를 직접 고치지 않는다. 고쳐야 하면 개발 저장소에서 고치고 다시 반영한다.
  (공식에서 직접 고친 내용은 다음 반영 때 충돌이 나면 개발 쪽으로 덮인다)
- 주보 등록도 개발 저장소에서 작업한다. 단 **주보·교회소식은 개발 저장소에 머지한 직후 항상 공식 저장소에도 바로 반영**한다(2026-11-01 사용자 지시). 다른 변경도 개발 병합 뒤 바로 반영한다(위 예외 제외).
- 이 구조를 바꾸면 이 문서, `README.md`, `AGENTS.md`(저장소 2개 운영), `docs/dev-guide.md`를 함께 고친다.

## 개발 주소는 검색에서 제외, 성가 스캔은 순서지용 쪽만 공개 (2026-11-07)

- **개발 주소(frpsy.github.io)**: `robots.txt`가 `Disallow: /`로 검색을 막는다. 공식 주소용 원본은 `scripts/robots.official.txt`이고 `release-official.sh`가 공식 반영 때만 바꿔 넣는다. 개발 `robots.txt`를 공식에 그대로 올리지 않는다.
- **성가 스캔(`data/hymnal-2015/`)**: 저장소에는 전부 보관하지만 웹(두 사이트)에는 순서지(`jubo/`)가 쓰는 쪽(`data/worship/*.book.json`이 가리키는 이미지)만 올린다. 원본 PDF `sources/`와 쓰지 않는 쪽은 개발은 `_config.yml`의 자동 생성 구간으로, 공식은 `scripts/hymnal-web-exclude.txt`를 `deploy/publish.sh`가 읽어 막는다.
- **공동번역 성서 PDF(`bible/`)**: 교정 대조용이라 저장소에만 두고 웹에는 올리지 않는다. 같은 스크립트(`hymnal-web-exclude.js`)가 목록에 넣는다(2026-12-22).
- **공식 반영 뒤 반드시 비교한다(2026-12-06)**: 공식 PR은 squash 머지라 병합 기준점이 옛 개발 커밋에 머문다. 개발에서 지우거나 되돌린 파일·줄이 「공식 쪽 변경」으로 오인돼 공식에 남는다(#1185 반영 때 지운 사진 판 14개와 테스트 한 줄). `release-official.sh`는 병합 뒤 개발 파일을 개발 내용으로 맞추고 개발 이력에서 지워진 파일을 지운다. 개발에 없는 공식 전용 파일(`404.html`, `deploy/`)은 둔다. 반영 뒤 `git diff <개발 main> <공식 main>`에서 도메인·robots·sitemap·공식 전용 파일 외 차이가 없는지 본다.
- **스크립트 시험 실행 주의**: `release-official.sh`는 끝에 공식 저장소로 브랜치를 push한다. 시험으로 돌리면 `merge/official-*` 브랜치가 올라가므로 끝나면 지운다.
- **공식 반영 때(2026-11-29)**: `release-official.sh`가 개발 main을 합친 뒤 `hymnal-web-exclude.js`로 공개 목록을 다시 만든다. 공식 `_config.yml`과 줄 단위로 합쳐지면 옛 값이 남아 `webExposure` 검사가 실패하기 때문이다(#1012).
- **주보제작 때**: `book.json`을 만든 뒤 `node scripts/hymnal-web-exclude.js`를 실행한다. 안 하면 `npm test`가 실패한다(새로 쓰는 악보가 비공개 목록에 있으면 순서지에서 깨지기 때문).
- 저장소 자체가 공개라 GitHub에서는 여전히 내려받을 수 있다. 이 조치는 두 홈페이지 주소에서의 노출만 줄인다.
