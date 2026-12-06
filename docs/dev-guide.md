# 개발 가이드 (페이지·내비·검증·코드 규칙·영상)

> AGENTS.md에서 옮긴 상세 참조다(2026-11-07 지침 정리, 내용 변경 없음). 필요한 작업일 때만 읽는다.

## 프로젝트 스택

| 항목 | 내용 |
|---|---|
| 방식 | 바닐라 HTML + CSS + JS, 빌드 없음 |
| 배포 | 개발: GitHub Pages (`main` 자동 배포, 1~2분) · 공식(gmskh.or.kr): 공식 저장소 `main` → 서버가 2시간마다 반영 (`docs/REPO-STRUCTURE.md`) — **Netlify는 사용하지 않음** (아래 참고) |
| 로드 순서 | `data.js` → `app.js` (CHURCH_DATA 전역 변수) |
| 테스트 | `npm test` (Vitest) |
| CI | `cache-bust.yml` — main 머지 시 `?v=` 자동 갱신 · `bulletin-sync.yml` — 주보 이미지 push 시 + 매일 03:00(KST) 주보·교회소식 갱신/만료 삭제 |

> **Netlify 미사용**: 예전에 쓰던 Netlify는 종료되었다. PR에 `netlify[bot]`의 "Deploy Preview" 코멘트나 `deploy-preview-N--gmchurchweb.netlify.app` 링크가 보여도 **무시한다** — 확인·재시도·수정 대상이 아니고, 미리보기는 로컬(`python3 -m http.server 8000`)로 한다. 이 봇 알림만으로 PR 대응(푸시·코멘트)을 시작하지 않는다. (저장소에는 Netlify 설정 파일이 없다. 봇이 계속 뜨면 GitHub 쪽 Netlify 앱 연결을 해제해야 한다.)

## 전체 페이지 & 렌더러

| 파일 | 역할 | 렌더러 (app.js) |
|---|---|---|
| `index.html` | 홈 | IndexRenderer |
| `about.html` | 교회 소개 (교회 이야기 `#philosophy` 안 정적 HTML 포함) | AnglicanRenderer, ClergyRenderer, HistoryRenderer, AboutNavRenderer, PressRenderer |
| `faq.html` | 자주 묻는 질문 (성공회 오해·궁금증) | FaqRenderer |
| `worship.html` | 예배 | WorshipRenderer |
| `bulletin.html` | 주일 주보 (noindex, 미디어 메뉴) | BulletinRenderer |
| `news.html` | 교회 소식 — 주보 교회소식 날짜별 목록 (noindex, 미디어 메뉴) | NewsRenderer |
| `sermons.html` | 설교 말씀 — `CHURCH_DATA.sermons` 목록(날짜·제목·설교자), 제목을 누르면 독립 읽기 페이지로 이동하며 최신순·오래된순·제목순으로 정렬 (noindex, 미디어 메뉴) | SermonsRenderer |
| `newcomer.html` | 처음 오신 분 | NewcomerRenderer |
| `community.html` | 공동체 | CommunityRenderer |
| `giving.html` | 헌금 | GivingRenderer |
| `media.html` | 미디어 허브 (카드 링크) | MediaHubRenderer |
| `videos.html` | 영상 갤러리 (미디어 메뉴) | MediaRenderer |
| `gallery.html` | 사진 갤러리 (noindex, 미디어 메뉴) | PhotoGalleryRenderer |
| `links.html` | 관련 기관 (미디어 메뉴) | LinksRenderer |
| `sundays.html` | 교회력 허브 — 이달의 교회력·전례독서·절기·특별 주일 (교회력 메뉴) | SundaysRenderer |
| `visit.html` | 오시는 길 | VisitRenderer |
| `hopecenter.html` | 광명 희망터 상세 | HopeCenterRenderer |
| `emmaus.html` | 엠마우스 코스 상세 | — |
| `smallgroup.html` | 소그룹 모임 상세 | SmallGroupRenderer |
| `greenchurch.html` | 녹색교회 상세 (교회 소개 메뉴) | — |
| `privacy.html` | 개인정보처리방침 (noindex) | — |
| `jubo/index.html` | 모바일 주보 (noindex, 단독 페이지 — 홈페이지에서 연결하지 않고 교우에게만 주소 안내, 데이터 `data/jubo/`) | 페이지 안 스크립트 |

---

## 설교 등록

설교 항목(날짜·제목·설교자·`quote` 등)은 `data.js`의 `sermons.items`에, 본문(`paragraphs`·`footnotes`)은 `data/sermon-bodies.json`에 같은 `pageId` 키로 넣는다. 본문 파일은 사이트 검색 창에서 검색어를 처음 입력할 때만 받는다. `pageId`에는 최초 공개 때의 날짜를 쓰고 표시 날짜를 정정할 때도 주소는 유지한다. 본문에 절 제목이 없으면 `toc`에 문단 위치(0부터 시작)와 편집자 목차 문구를 넣는다. 수정 뒤 `node scripts/build-sermons.js`를 실행하고 생성된 HTML과 원본 데이터를 함께 검토한다. 개별 HTML은 직접 편집하지 않는다.

## 내비게이션 구조 (현재)

실제 소스: `data.js` → `CHURCH_DATA.navigation`

```
교회 소개 (about.html)
  성공회란? / 대한성공회 / 섬기는 이들 / 교회 이야기(about.html#philosophy — 철학·이야기 두 섹션을 하나로) / 교회 연혁(about.html#history) / 녹색교회(greenchurch.html)

예배와 기도 (worship.html)
  주일 감사성찬례 / 어린이 예배 / 감사성찬례 순서 / 성무일과 / 예배 자료 / 공동기도서와 성가

주보·소식 (bulletin.html)
  주일 주보(bulletin.html) / 교회 소식(news.html)

교회력 (sundays.html)
  이달의 교회력 / 전례독서(sundays.html#lectionary) / 절기 안내(sundays.html#seasons) / 특별 주일(sundays.html#special)

처음 오신 분 (newcomer.html)
  인사말 / 참여 안내 / 성공회 전례란? / 전례 공간 안내 / 영성체 안내 / 자주 묻는 질문(faq.html) / 문의하기

공동체 (community.html)
  광명 희망터 / 엠마우스 코스 / 소그룹 모임

미디어 (media.html, 허브 — 카드 링크만)
  영상 갤러리(videos.html) / 사진 갤러리(gallery.html) / 관련 기관(links.html)

오시는 길 (visit.html)
  주소·교통 / 주차 안내
```

Footer 전용 링크: `giving.html`(헌금 안내), `privacy.html`

### 모바일 스와이프 (`app.js` `SwipeNavigation`, 검사 `tests/swipeNavigation.test.js`, 2026-11-28)
- **첫 화면(히어로, `.hero`·`.page-hero`)에서 시작한 밀기만** 페이지를 넘긴다. 본문·탭에서는 밀리지 않는다(2026-12-05 사용자 지시).
- **상위 메뉴 사이만** 오간다. 왼쪽으로 밀면 다음, 오른쪽으로 밀면 앞으로 간다. 홈이 양 끝을 잇는다. 탭 사이 이동과 하위 페이지의 스와이프는 없다.
- 「주보·소식」 메뉴(주일 주보)도 순서에 든다. 교회 소식(`news.html`)은 하위 페이지라 밀리지 않고, 주보와 교회 소식 사이는 탭을 눌러 오간다.
- 42px 이상 밀거나, 20px 이상 빠르게 튕기면 넘어간다. 시작점 쪽으로 되돌리며 놓으면 취소한다. 두 번째 손가락이 닿으면 확대로 보고 멈춘다.
- 화면 양끝 12px는 브라우저 뒤로 가기 몸짓에 남긴다(#804에서 좁힌 값, 실기기 확인 전에는 넓히지 않는다).

## 작업 전 검증 — 항상 실행

```bash
# nav 링크 파일 존재 확인
node -e "
const fs=require('fs');
eval(fs.readFileSync('data.js','utf8').replace('const CHURCH_DATA','global.CHURCH_DATA'));
let ok=true;
CHURCH_DATA.navigation.forEach(item=>{
  const [p]=item.href.split('#');
  if(p&&!fs.existsSync(p)){console.log('MISSING:',p);ok=false;}
  (item.items||[]).forEach(sub=>{
    const [sp]=sub.href.split('#');
    if(sp&&!fs.existsSync(sp)){console.log('MISSING:',sp,'←',sub.label);ok=false;}
  });
});
if(ok)console.log('All nav links OK');
"

# 테스트
npm test
```

## 커밋 전 체크리스트

- [ ] `npm test` 통과
- [ ] 새 HTML 파일 → `data.js navigation` 항목 추가 또는 footer 링크 추가
- [ ] 삭제한 HTML 파일 → nav·footer 링크도 제거
- [ ] `data.js`/`app.js`/`style.css` 수정 → 모든 HTML `?v=` 날짜 갱신 (아래 커맨드)
- [ ] 새 CSS 클래스 → `style.css`에 정의 존재 확인
- [ ] 새 단락·섹션 → 데스크톱(1280px)과 모바일(390px)에서 제목·본문 시작 위치가 일치하는지 확인
- [ ] 모든 HTML에 4개 필수 요소 존재 확인

## 에셋 버전 수동 갱신

```bash
TODAY=$(date +%Y%m%d)
for f in *.html; do
  sed -i \
    "s/style\.css?v=[0-9A-Za-z_-]*/style.css?v=${TODAY}/g
     s/data\.js?v=[0-9A-Za-z_-]*/data.js?v=${TODAY}/g
     s/app\.js?v=[0-9A-Za-z_-]*/app.js?v=${TODAY}/g
     s/icons\.svg?v=[0-9A-Za-z_-]*/icons.svg?v=${TODAY}/g" "$f"
done
echo "Done: $TODAY"
```

> CI(`cache-bust.yml`)가 main 머지 후 커밋 SHA로 자동 갱신하므로, PR 작업 중 수동 갱신은 선택사항이지만 로컬 테스트에 도움이 된다.

## 모든 HTML 필수 구조

```html
<body>
  <a href="#main-content" class="skip-link">본문으로 바로가기</a>
  <nav id="main-nav" class="nav-header"></nav>
  <main id="main-content">
    <!-- 페이지 콘텐츠 -->
  </main>
  <footer id="main-footer"></footer>
  <script src="data.js?v=YYYYMMDD"></script>
  <script src="app.js?v=YYYYMMDD"></script>
</body>
```

## 새 페이지 추가 절차

1. HTML 파일 생성 (위 필수 구조 사용, 기존 페이지에서 `<head>` 복사)
2. `data.js`에 데이터 추가
3. `app.js`에 렌더러 추가 + `App.init()` 조건부 호출
   ```js
   const PageRenderer = {
       render() {
           const el = document.getElementById('page-full');
           if (!el) return;
           // ...
       }
   };
   // App.init() 안에:
   PageRenderer.render();
   ```
4. `data.js navigation`에 메뉴 항목 추가
5. `ARCHITECTURE.md` 동기화 (파일 목록, 렌더러 목록, nav 구조)

## 새 유튜브 영상 추가 (2026-11-05, 사용자 지시)

- 광명교회 유튜브 채널: `https://youtube.com/channel/UCDaJNUSrCsljsECQpKDBv7A` (`data.js`의 `media.channelUrl`과 같은 주소).
- 사용자가 "유튜브 새로 올라갔어"라고 하면 영상 갤러리(`videos.html`)에 추가한다. 영상 목록은 `data.js`의 `media.videos` 배열이며 항목은 `{ id, title, desc, category }`다. `id`는 영상 주소의 `v=` 값(영상 ID)이다.
- 영상 ID·제목·내용은 채널·영상 페이지에서 확인된 것만 쓴다(추측 금지). 클라우드 환경에서는 채널 목록이 읽히지 않을 수 있으니, 읽히지 않으면 사용자에게 영상 링크를 받는다. `desc`는 영상 설명·자막에서 확인된 내용만 담백하게 쓰고, `category`는 기존 분류(성공회 소개·공동체·설교·신앙 이야기)에서 고른다.
- 새 영상은 배열 맨 앞에 넣는다. 개발·공식 두 저장소에 모두 올린다(위 저장소 2개 운영 규칙).

- **쇼츠 대표 10개 구성 (2026-11-05, 사용자 지시)** — 영상 갤러리 아래 '대표 쇼츠' 가로 목록(`media.shorts.featured`, 조회수·중요도 기준 10개)과 '전체 보기'(`media.shorts.all`, 제목+링크 전체)가 있다. **매주 새 쇼츠가 올라오면 `all` 맨 앞에 `{ id, title }`(해시태그 제외, 확인된 내용이 있으면 `desc`)만 넣는다.** 화면은 `all[0]`을 항상 '최신' 카드로 맨 앞에 보이고, 그 뒤에 대표 10개(`featured`), 나머지는 '나머지 쇼츠 보기' 토글 목록에 자동으로 들어간다(이전 최신은 자동으로 목록으로 내려감). 대표 교체는 사용자 요청이 있을 때만 한다. 소개글(`desc`)은 자막·제목에서 확인된 내용만 쓴다(추측 금지). 목록 확보: `yt-dlp --compat-options no-certifi --ignore-no-formats-error --extractor-args "youtube:player_client=web_embedded" --flat-playlist ".../channel/UCDaJNUSrCsljsECQpKDBv7A/shorts"`. 개발·공식 두 저장소에 모두 올린다.

## 코드 규칙

### 문체 (한국어 콘텐츠)
- 정중하고 담백하게 — 과도한 수식어("아름다운", "따뜻한", "늘", "든든한") 지양
- **이모티콘 직접 사용 금지** — 아이콘은 `images/icons.svg` 아이콘 팩만 쓴다(data.js는 심볼 이름, app.js는 `icon('name')`). 없는 아이콘은 같은 스타일로 심볼을 추가 (`ARCHITECTURE.md` 아이콘 팩 참고)
- `draft-banner` 클래스 / `badge: "임시"` — 정식 전환 시 반드시 제거

### 주석
- 한국어 사용, 꼭 필요한 경우만 (WHY 중심, WHAT 설명 금지)

### 색상·다크모드 규칙 (모드·OS 무관 가독성 필수)
> 사이트는 `@media (prefers-color-scheme: dark)`로 다크모드를 지원한다. **OS/브라우저 설정과 무관하게 모든 텍스트가 항상 읽혀야 한다.**

- **색은 반드시 CSS 변수로** — 배경/텍스트 모두 `var(--white)`, `var(--cream)`, `var(--text)`, `var(--heading)`, `var(--green-light)` 등 다크모드에서 자동 전환되는 토큰을 쓴다. 이 변수들은 라이트/다크에서 짝을 이뤄 대비가 보장된다.
- **하드코딩 색상(`#rrggbb`) 금지** — 특히 `background`에 밝은 hex(`#fff`, `#dce8dd`, 파스텔)를 직접 쓰면 다크모드에서 밝은 글자와 겹쳐 사라진다. 불가피하면 `@media (prefers-color-scheme: dark)` 블록에 다크 대응값을 **반드시 함께** 추가한다(예: `.btn-hero-primary`, `.page-hero`).
- **`:hover`/`:focus` 상태도 검사** — 호버 시 배경만 밝은 hex로 바꾸는 패턴(`.about-brief-award:hover`)도 다크모드에서 글자가 사라진다. 상태 색도 변수 또는 다크 오버라이드로.
- **JS로 주입하는 색 주의** — `app.js`가 `--season`/`--season-light`(전례력 절기색, `data.js`의 하드코딩 hex)를 `:root` 인라인 스타일로 주입한다. 인라인 변수는 미디어쿼리로 못 덮으므로, 그 변수를 쓰는 요소는 다크 블록에서 `background`/`color` **속성 자체**를 재선언(`color-mix(in srgb, var(--season) N%, var(--white)/(--heading))`)해 덮는다.
- **대비 검증** — 새 색 조합은 본문 텍스트 기준 WCAG AA(4.5:1) 지향. 라이트·다크 양쪽에서 실제로 확인할 것.

### 디자인 취향 (사용자 선호)
- **최우선 기준(2026-11-30 사용자 지시): 디자인 완성도·균형미·사용자 경험(UX).** 특정 연령층을 위한 과도한 글자·버튼·여백 확대보다 전체 화면의 완성도를 우선한다. 기본 가독성·대비·키보드 조작은 유지한다.
- 레이아웃은 시각적 무게, 정렬, 여백의 리듬, 제목과 본문의 위계, 색과 아이콘의 통일성으로 평가한다. 불필요한 구분선·장식·중복 요소는 제거하고, 실제 정보 탐색과 조작 흐름을 개선한다.
- 기존 녹색 테마와 디자인 시스템을 유지하되 수치나 컴포넌트 규격을 기계적으로 적용하지 않는다. 모바일과 데스크톱, 라이트·다크모드에서 변경 전후 화면과 전체 페이지의 조화를 비교한다. 화면 검증을 못 했다면 보고에 명시한다.
- **사진 캡션과 한 줄 설명글은 가운데 정렬 + 연한 진회색.** 두 줄을 넘는 설명글은 아래 「정렬」 규칙대로 왼쪽으로 읽힌다. 본문색을 `color-mix(in srgb, var(--text) 72%, var(--white))`로 섞어 쓴다(예: `.children-photo-grid figcaption`). 색 변수라 다크모드에서도 자동 전환되며 대비는 AA 이상이다.
- **본문 문단과 버튼은 붙이지 않는다.** 문단 바로 뒤에 버튼이 오면 위 여백(약 1.25rem)을 둔다(예: `.worship-services-grid .info-row + .btn-next`).
- **한 단락의 제목과 본문은 같은 칼럼 폭에 둔다.** 예배 페이지 단락은 760px 가운데 칼럼이다. 새 단락을 만들 때 제목만 컨테이너 왼쪽에 붙고 본문이 칼럼 안에 들어가는 어긋남이 생기기 쉽다(공동기도서 단락 `#worship-bcp` 사례, PR #531 → `max-width: 760px; margin: 0 auto;`로 수정). 단락 컨테이너에 칼럼 폭을 직접 준다.
- 취향 판단이 필요한 시각 조정(색 농도·간격)은 "미학적으로 나은 쪽"을 직접 골라 적용하고, 고른 값을 한 줄로 알린다.

### 홈 첫 화면은 실제 사진이다 (2026-12-06 사용자 선택)
글자 구성(큰 원·점) 다음 단계로, 시안 세 가지(A 실제 사진, B 절기 색면, C 에디토리얼) 가운데 사용자가 **A 실제 사진**을 골랐다(「구린 디자인 말고 최신 감각」). AI 그림 느낌이 없고, 숲속 야외 감사성찬례 사진이 녹색교회를 바로 보여 준다.
- **사진**: `images/hero/home-photo/forest-eucharist-{800,1364}.webp`(원본 `images/gallery/worship/outdoor-eucharist.webp`). `<img class="home-hero-photo">`를 `index.html`에 바로 두고 미리 받는다(첫 그림 속도). 글 뒤 배경이라 `alt=""`. 사진을 바꾸면 파일 이름도 바꾼다.
- **구도**: 휴대폰은 `object-position: 36% 30%`로 들어 올린 성체가 글 오른쪽 위에 보인다. 데스크톱은 왼쪽 글, 오른쪽 사제·제대.
- **어두운 막**: `.home .hero::after`. 휴대폰은 아래쪽, 데스크톱은 왼쪽과 아래쪽을 어둡게 해 흰 글자가 라이트·다크 모두에서 읽힌다. 사진 위 글자는 모드와 무관하게 흰색이라 `--hero-ink` 등을 히어로 안에서만 정의한다.
- **글**: 맨 위 작은 한 줄은 오늘의 절기와 뜻(`LiturgicalCalendar.compute()`의 `name · note`, 새 문구 없음). 제목 첫 줄 가늘게·둘째 줄 굵게, 글꼴은 Pretendard 그대로. 버튼 아래 가는 선과 「주일 예배 … 오전 11:00」 한 줄.
- **높이**: 휴대폰 `min(35rem, 100svh - 4rem)`(390px에서 560px), 설교 카드 머리가 첫 화면에 보인다. 데스크톱 최대 40rem.
- **하위 쪽**: 같은 방식(실제 사진 + 막 + 흰 글자)으로 넓히려면 그 쪽에 맞는 실제 사진이 있어야 한다. 사진이 없는 쪽은 지금 그림을 둔다. 아래 「첫 화면 그림」 기준은 하위 쪽 그림에 해당한다.
- **시안에서 뺀 것**: B 절기 색면(자색 등 화면 전체 색), C 에디토리얼(아이보리·번호 목록). 그전의 글자 구성안(원·점)은 #1179~#1182.

### 하위 쪽 첫 화면은 글판이다 (2026-12-06 사용자 지시)
「AI 히어로 그림을 타이포그래피로 바꾸고, 교회 건물 그림은 남긴다.」 이어서 「사진이 애매하고 도형도 이상하면 일러스트를 쓰되 세련된 타이포그래피 느낌으로, 국외 사이트를 참고하고 여러 번 검수해 통일성을 갖춘다.」
- **한 가지 판**: 둥근 숲 녹색 판(`.hero-plate`, 휴대폰 16:7·두 칸 3:2) 위에 ① 가는 영문 낱말(굵기 250, 판 왼쪽 아래 기준선에 앉음) ② 오른쪽 아래에서 올라오는 아치 창 ③ 창 안의 선 픽토그램 ④ 창 꼭대기의 오늘의 절기색 점(`--season`). 20쪽이 모두 같은 틀이고 픽토그램과 낱말만 바뀐다.
- **그림은 한 파일**: `images/hero-art.svg` 스프라이트(`#arch`와 쪽 이름 id). 좌표 0 0 80 108, 그림은 x 18~62·y 42~92 안. 선 굵기는 CSS가 정한다(휴대폰 2.8, 데스크톱 3.4). 외부 `<use>`에는 페이지 클래스가 닿지 않으니 색은 상속되는 `stroke`/`currentColor`와 symbol 안 `style`의 `var(--plate-window)`·`var(--season)`으로만 준다.
- **낱말 크기는 하나**: 휴대폰 11.2cqw, 데스크톱 8cqw. 가장 긴 낱말(Directions·Community)이 아치에 닿지 않는 값이다. 낱말을 바꾸면 320·390·1280px에서 아치와 겹치지 않는지 잰다. 두 단어는 `<br>`로 두 줄(Green Church, Hope Center).
- **레퍼런스**: Hackney Church(OMSE, 아치 창을 모든 그림의 틀로), St Paul's Cathedral(Pentagram), Cathedral of St John the Divine(Selman). 공통점은 건물의 형태 하나를 틀로 삼고 같은 굵기 선만 쓰는 것. 아치는 로고의 창 비율에서 가져왔다.
- **글이 주인공**: `.page-hero--plate`는 휴대폰에서도 왼쪽 정렬, 제목을 크게(최대 3.6rem), 영문 머리말 앞에 짧은 선. 홈 첫 화면과 같은 결이다(정렬 규칙 1의 예외).
- **검수**: 보드 한 장(20판)을 Gemini(agy)·Codex에 세 차례 보내 오독되는 그림을 고쳤다. 실제 페이지 22쪽 × 320/390/1280 × 라이트/다크에서 가로 넘침·낱말과 아치 충돌 0건.
- **시험에서 뺀 것**: 사진 판(#1184, 사진마다 톤이 달라 통일이 안 됨), 낱말만 크게 자른 글자 판, 절기색 큰 원(자색이 탁함), 사진 위 도형(피사체를 가림), 판 오른쪽에서 글자 자르기(「Directior」처럼 실수로 보임), 판 위쪽에 붙은 절기색 점. 오독된 픽토그램: 따옴표(설교), 마이크(미디어), 봉투(헌금), 사람 셋(엠마우스 → 떼어 나눈 빵).
- **남긴 그림**: 교회 소개의 교회 건물 그림(`images/hero/wide/clergy.webp`). 옛 그림 파일(`images/hero/wide/`)은 되돌리기 쉽게 그대로 둔다.

### 첫 화면 그림 (2026-12-05 사용자 지시, 지금은 교회 건물 그림에만 해당)
홈페이지는 미학과 기능을 함께 본다. **그림을 줄이거나 낮추는 것이 목표가 아니다.** 휴대폰에서 무엇을 그렸는지 바로 보이고, 숨 쉴 여백이 있어야 한다.
- **크기**: 3:2(`images/hero/wide/<쪽>.webp` 1080×720과 `-800.webp`). 390px 휴대폰 약 239px, PC 384×256px. 높이를 바꿀 때는 그림이 얼마나 작아 보이는지부터 확인한다.
- **그림을 바꾸면 파일 경로도 바꾼다**: 공식 서버는 이미지를 30일 캐시하고 `?v=`는 이미지에 붙지 않는다. 같은 이름으로 덮어쓰면 방문한 적 있는 사람에게 옛 그림이 남는다.
- **구도**: 주제 하나를 가운데에 크게 둔다. 물건 그림은 주제가 가로·세로의 약 80% 이내, 네 변 여백 8% 이상. 둥근 모서리에 아무것도 닿지 않는다. 언덕·제대처럼 장면이 이어지는 바닥은 가장자리까지 가도 된다.
- **톤**: 밝은 중성 아이보리 바탕(약 #EBE6DE), 왼쪽 위의 부드러운 빛, 종이 공예 화풍. 어린이 예배만 수채 인물 그림을 쓴다.
- **만드는 순서**: ① 원본에 여백이 있으면 그대로 구도를 잡는다. ② 여백이 모자라면 잘라 키우지 말고, 지금 그림을 참조해 이미지 생성(`ai-codex.sh -g -i`)으로 3:2 구도를 새로 만든다. 소재·개수·화풍은 바꾸지 않는다. ③ 배경을 뒤집어 붙이지 않는다(반사 자국). 실제 건물 그림(`clergy`)은 다시 생성하지 않는다.
- **검수**: 전후 비교표를 눈으로 확인한 뒤, 그림 판독 AI에 보내 잘림·여백·세트 일관성을 묻는다. 390px·1280px·다크 화면을 렌더해 확인한다.

### 정렬 (2026-11-26, 계획 `docs/alignment-plan.md`)
홈(`index.html`)의 가운데·왼쪽 배합을 모든 페이지에 쓴다.
1. **머리는 가운데**: 첫 화면, 구역의 작은 머리말·제목·한 줄 소개.
2. **읽는 글은 왼쪽**: 문단, 세 줄 이상 되는 카드 설명, 목록, 표, 질문과 답.
3. **가운데 글은 휴대폰에서 두 줄까지**: 넘으면 문장을 줄이거나 왼쪽으로 바꾼다.
4. **짧은 타일은 가운데 허용**: 아이콘·번호 + 제목 + 두 줄 이하 설명. 같은 페이지 같은 종류 카드는 한 가지 정렬로 맞춘다.
5. **두 칸 배치 안은 왼쪽**: 사진 옆 글처럼 칸이 나뉘면 그 칸의 머리도 왼쪽.
6. **행동 영역·인용은 가운데**: 「다음 걸음」, 문의 상자, 표어·인용. 설명은 두 줄 이내.
7. **문서형 페이지는 왼쪽**: 교회 소식, 설교와 강연, 개인정보 처리방침, 질문 목록. 첫 화면만 가운데.
8. **손대지 않는 곳**: 순서지(`jubo/`), 설교문 양쪽 정렬.

구현 방법: 구역 머리 아래 소개 문단은 `width: fit-content; max-width: var(--content-read); margin-inline: auto; text-align: start;`로 둔다. 한 줄이면 가운데로 보이고, 여러 줄이면 가운데 칼럼 안에서 왼쪽으로 읽힌다(`.children-lead`, `.story-lead`, `.faq-lead`). 구역 소개가 줄일 수 없는 설명(세 문장 이상, 인용 포함)이면 `.section-sub--read`를 더한다.
검사: `tests/alignment.test.js`(CI)가 읽는 글 클래스에 `text-align: center`가 다시 생기지 않게 막는다. 화면 전수 점검은 `python3 -m http.server 8000`을 띄우고 `PLAYWRIGHT_MODULE=<playwright 경로> node scripts/audit-alignment.js --list`로 한다. 「가운데 세 줄 이상」이 0건이어야 한다.

### 로고 글자
- 메뉴·푸터 로고 서체는 로고 글자 11자만 담은 서브셋(`fonts/brand-serif.woff2`)이다. `info.name`·`info.tagline`을 바꾸면 서브셋을 다시 만들어야 한다(없는 글자는 기본 서체로 보임).

### 금지 사항
- HTML에 직접 콘텐츠 하드코딩 (data.js를 거쳐야 함)
- nav에 링크 없이 새 페이지 추가
- 기존 CSS 클래스 확인 없이 동일 목적의 새 클래스 추가
- `about.html`의 `id="philosophy"` 중복 사용 금지 (이미 섹션에 존재)
- 렌더러가 없는 페이지에 `id="xxx-full"` div 추가 후 렌더러 연결 누락

## 요청 해석 기준

- **끊기거나 모호한 요청**(문장이 중간에 끝남, 대상이 불분명)은 되묻지 않고 가장 합리적인 해석으로 바로 적용한 뒤, **어떻게 해석했는지 한 줄**로 알린다. 사용자가 바로잡으면 그 자리에서 다시 고친다.
- 해석이 크게 갈려 되돌리기 어렵거나(데이터 삭제, 구조 변경) 외부에 공개되는 일만 먼저 묻는다.
- 사용자가 화면을 캡처해 보내면 캡처 속 요소를 코드(`data.js` 키·`app.js` 렌더러·`style.css` 클래스)로 먼저 찾아 확인한 뒤 고친다.

### 사용자 표현 ↔ 화면 요소 (확인된 것만 기록)

| 표현 | 화면 요소 | 위치 |
|---|---|---|
| 어린이 예배 사진 설명 | `children.html` 사진 아래 캡션 | `app.js` `.children-photo-grid figcaption`, `data.js` photos `caption` |
| 예배 카드 시간·장소 | `worship.html` 카드(설명 문단 없음) | `.info-row`, `data.js` `worship.main[].time`·`place` |
| 어린이 예배 만나보기 버튼 | `worship.html`·홈 카드의 링크 | `.btn-next`(worship), `.about-brief-link`(홈), `data.js` `linkLabel` |

> 새로 표현이 확인되면 이 표에 추가한다. 확인하지 못한 대응은 적지 않는다(추측 금지).

## Git 명령 예시

```bash
# 작업 브랜치 생성 (항상 최신 main 기반)
git fetch origin main
git checkout -b claude/작업명 origin/main

# 커밋
git add 파일명...   # 절대 git add -A 사용 금지 (환경변수 파일 등 포함 위험)
git commit -m "타입: 설명"

# 푸시 후 PR 생성 → 즉시 머지
git push -u origin claude/작업명
```

커밋 타입: `feat` / `fix` / `refactor` / `chore` / `docs`
