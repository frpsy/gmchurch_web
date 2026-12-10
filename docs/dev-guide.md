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
| `news.html` | 옛 주소 — `bulletin.html`로 이동(2026-12-08 통합) | — |
| `sermons.html` | 설교 말씀 — `CHURCH_DATA.sermons` 목록(날짜·제목·설교자), 제목을 누르면 독립 읽기 페이지로 이동하며 최신순·오래된순·제목순으로 정렬 (noindex, 미디어 메뉴) | SermonsRenderer |
| `newcomer.html` | 옛 참여 안내 주소(이동만) | 없음 |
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
  예배 안내(#guide) / 예배 참여 방법(#firsttime, 2026-12-10 추가) / 자주 묻는 질문(faq.html) / 어린이 예배 / 주보·소식(bulletin.html) / 감사성찬례 순서 / 공동기도서와 성가(예배 자료 포함, #resources) / 성무일과

교회력 (sundays.html)
  이달의 교회력 / 전례독서(sundays.html#lectionary) / 절기 안내(sundays.html#seasons) / 특별 주일(sundays.html#special)

(참여 안내는 폐지, 예배와 기도의 「예배 안내」로 합침 2026-12-09)
  예배 안내(worship.html#guide: 시간·주소·참여 방법·전례 공간, 교통·주차·전화는 오시는 길 페이지에만, 영성체 안내는 감사성찬례 순서 뒤 #communion) / 자주 묻는 질문(faq.html) / 문의하기(visit.html#contact)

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
- 「주보·소식」은 「예배와 기도」의 하위 페이지라 스와이프 순서에 들지 않는다(2026-12-08). 교회 소식은 2026-12-08에 주보 화면으로 합쳤다. 날짜를 펼치면 소식, 주보 이미지, PDF 순이다.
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
- [ ] 배치를 바꿨으면 `node scripts/site-check.mjs layout` → 히어로 그림 잘림·본문 선 넘침·제목과 버튼 선 어긋남 0건. `?` 격자 빈칸 후보는 화면을 보고 판단한다(2026-12-08)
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
> 사이트는 기본으로 늘 밝은 화면이다. 휴대폰·브라우저가 다크 모드여도 따라가지 않는다. 머리글의 화면 모드 단추(`#nav-theme-toggle`, 달·해 아이콘)를 누르면 `html[data-theme="dark"]`가 붙고, 고른 값은 `localStorage`의 `gm-theme`에 저장된다. 각 페이지 `<head>` 첫 스크립트가 그리기 전에 이 값을 다시 붙인다(2026-12-07 사용자 지시 「네이버 앱처럼 기본은 흰 화면, 다크는 단추로」, 검사 `tests/themeMode.test.js`). 다크 전용 규칙은 `@media (prefers-color-scheme: dark)` 대신 `html[data-theme="dark"] 선택자`로 쓴다. 순서지(`jubo/`)와 발표 화면(`presentation/`)은 따로 만든 화면이라 이 규칙 밖이다. **어느 모드에서든 모든 텍스트가 항상 읽혀야 한다.**

- **색은 반드시 CSS 변수로** — 배경/텍스트 모두 `var(--white)`, `var(--cream)`, `var(--text)`, `var(--heading)`, `var(--green-light)` 등 다크모드에서 자동 전환되는 토큰을 쓴다. 이 변수들은 라이트/다크에서 짝을 이뤄 대비가 보장된다.
- **하드코딩 색상(`#rrggbb`) 금지** — 특히 `background`에 밝은 hex(`#fff`, `#dce8dd`, 파스텔)를 직접 쓰면 다크모드에서 밝은 글자와 겹쳐 사라진다. 불가피하면 `html[data-theme="dark"]` 규칙으로 다크 대응값을 **반드시 함께** 추가한다(예: `.btn-hero-primary`, `.page-hero`).
- **`:hover`/`:focus` 상태도 검사** — 호버 시 배경만 밝은 hex로 바꾸는 패턴(`.about-brief-award:hover`)도 다크모드에서 글자가 사라진다. 상태 색도 변수 또는 다크 오버라이드로.
- **JS로 주입하는 색 주의** — `app.js`가 `--season`/`--season-light`(전례력 절기색, `data.js`의 하드코딩 hex)를 `:root` 인라인 스타일로 주입한다. 인라인 변수는 미디어쿼리로 못 덮으므로, 그 변수를 쓰는 요소는 다크 블록에서 `background`/`color` **속성 자체**를 재선언(`color-mix(in srgb, var(--season) N%, var(--white)/(--heading))`)해 덮는다.
- **대비 검증** — 새 색 조합은 본문 텍스트 기준 WCAG AA(4.5:1) 지향. 라이트·다크 양쪽에서 실제로 확인할 것.

### 디자인 취향 (사용자 선호)
- **최우선 기준(2026-11-30 사용자 지시): 디자인 완성도·균형미·사용자 경험(UX).** 특정 연령층을 위한 과도한 글자·버튼·여백 확대보다 전체 화면의 완성도를 우선한다. 기본 가독성·대비·키보드 조작은 유지한다.
- 레이아웃은 시각적 무게, 정렬, 여백의 리듬, 제목과 본문의 위계, 색과 아이콘의 통일성으로 평가한다. 불필요한 구분선·장식·중복 요소는 제거하고, 실제 정보 탐색과 조작 흐름을 개선한다.
- 기존 녹색 테마와 디자인 시스템을 유지하되 수치나 컴포넌트 규격을 기계적으로 적용하지 않는다. 모바일과 데스크톱, 라이트·다크모드에서 변경 전후 화면과 전체 페이지의 조화를 비교한다. 화면 검증을 못 했다면 보고에 명시한다.
- **사진 캡션과 한 줄 설명글은 가운데 정렬 + 연한 진회색.** 두 줄을 넘는 설명글은 아래 「정렬」 규칙대로 왼쪽으로 읽힌다. 본문색을 `color-mix(in srgb, var(--text) 72%, var(--white))`로 섞어 쓴다(예: `.children-photo-grid figcaption`). 색 변수라 다크모드에서도 자동 전환되며 대비는 AA 이상이다.
- **홈 카드는 제목·날짜·설교자까지만.** 봉독 구절 같은 덧붙임 줄은 지저분해 보인다(2026-12-09 사용자 지시, #1219 되돌림). 세부는 목록·본문 쪽에 둔다.
- **본문 문단과 버튼은 붙이지 않는다.** 문단 바로 뒤에 버튼이 오면 위 여백(약 1.25rem)을 둔다(예: `.worship-services-grid .info-row + .btn-next`).
- **한 단락의 제목과 본문은 같은 칼럼 폭에 둔다.** 예배 페이지 단락은 760px 가운데 칼럼이다. 새 단락을 만들 때 제목만 컨테이너 왼쪽에 붙고 본문이 칼럼 안에 들어가는 어긋남이 생기기 쉽다(공동기도서 단락 `#worship-bcp` 사례, PR #531 → `max-width: 760px; margin: 0 auto;`로 수정). 단락 컨테이너에 칼럼 폭을 직접 준다.
- 취향 판단이 필요한 시각 조정(색 농도·간격)은 "미학적으로 나은 쪽"을 직접 골라 적용하고, 고른 값을 한 줄로 알린다.

### 첫 화면은 AI 일러스트를 유지한다 (2026-12-06 사용자 확정)
같은 날 홈과 하위 쪽 첫 화면을 글자 구성(#1179~#1182), 실제 사진(#1183), 사진 판·글자 판(#1184), 아치 창 선 일러스트(#1185)로 연달아 바꿨다. 사용자가 모두 「최악」이라며 되돌리게 했다(#1187). 지금 기준은 #1178 직후의 AI 히어로 일러스트다(아래 「첫 화면 그림」).
- **다시 시도하지 않을 것**: 글자·도형·선 아이콘 위주 첫 화면, 사진 판, 홈 전체 사진 배경. 먼저 제안하지도 않는다.
- **홈 첫 화면 그림 배경(2026-12-07 사용자 확정)**: 사용자가 교회 사진을 첫 화면 배경으로 쓰자고 해서 시안 17개(사진 그대로·흐림·물 빼기·색 입히기·액자·일러스트)를 비교했다. 숲속 야외 감사성찬례 사진을 종이 공예풍으로 다시 그린 판(L5)으로 정했다. 사진 그대로는 쓰지 않는다.
  - **2026-12-08 v9·배치 조정(사용자 지시)**: 그림 `eucharist-paper-v9-{960,1536}.webp`. 종이 바탕만 `#f0ebdf`(노란 베이지)→`#f3f4ed`(세이지와 어울리는 밝은 베이지, 하위 쪽 히어로 바탕 `--cream`과 밝기 같음)로 옮겼다. 바탕과의 색 거리 6 이하는 완전히, 40 이상(숲·사람·초)은 그대로 두고 그사이는 부드럽게 옮긴다. 후보 A `#f5f3ec`(노란 기 남음)·B `#f2f3ec`·C `#f6f4ef`를 Gemini와 교차 비교해 B를 조금 밝혔다. 배치는 「좌우폭에 그림이 다 들어오게」「PC에서 창 끝까지 넘치지 않게」「높이는 하위 쪽과 균형」에 맞췄다. 휴대폰은 폭 가득(3:2 그대로, 자르지 않음), 태블릿은 30rem에 양옆을 녹이고, PC는 아래 카드와 같은 61rem 선 안 오른쪽에 둥근 그림 480×320. 히어로 높이 390px 584→540, 1280px 580→485, 1920px 644→485(하위 쪽 479·421). 그림은 `.hero-content` 안에 두고 휴대폰에서는 컨테이너를 `position: static`으로 둬 히어로 전체 폭 기준으로 깐다.
  - 그림 `images/hero/home-forest/eucharist-paper-v8-{960,1536}.webp`(3:2, v9 이전·파일은 지웠다). v8은 v7의 노란 연두를 다른 쪽 히어로와 같은 차분한 초록으로 맞춘 판이다(2026-12-08 사용자 지적 「다른 히어로에 비해 너무 노랗다」). 잎의 색상각 73°→107°, 채도 62→38(다른 히어로 대부분 105~137°, 채도 40 안팎). 장백의·제대보의 노란 기운도 조금 줄였고, 초·불꽃·성작 금빛 마디·독서대·하늘 바탕은 그대로 두었다. 초와 밝은 잎의 색상각이 가까워(45°, 60°) 초는 자리를 지정해 보호했다. 화소마다 색을 옮기면 잎 결에 노란 점이 남으니 흐린 가중치로 옮긴다. v7은 원본 사진의 제대 십자고상을 다시 넣은 판이다(2026-12-08 사용자 지시 「원본 사진대로, 안 튀게, 크기는 비슷하게」). 사진처럼 어두운 청동색 십자가·몸상과 높은 사다리꼴 받침이고, 크기는 성작 높이의 약 2.7배(사진 2.8배)다. v4처럼 나무색 십자가에 크림색 몸상을 그리면 밝게 튀었고(v5 축소, v6 제외를 거쳤다), 숲과 비슷한 어두운 톤이어야 묻힌다. 십자가 둘레만 Codex로 그려 붙였고 나머지 화소는 v6와 같다. 2026-12-07 같은 날 수채풍 시안도 봤지만 다른 쪽 그림과 화풍이 따로 놀아 거절됐다. 종이 공예풍을 유지한다. 십자가 색만 흐리게 하면 회색 유령처럼 떠 보였고, 손으로 숲을 메우면 확대했을 때 얼룩이 남았다. 사용자 요청으로 사진에 더 가깝게(밝은 연두빛 숲) 하고 잔잎·꽃·작은 소품을 덜어낸 판이다. 바탕색 `--hero-paper`는 그림 하늘색에 맞춘다. 생성 그림의 복숭아빛 하늘은 밝고 옅은 부분만 중성 아이보리(약 #f0ebdf)로 보정했다(숲·초 색은 그대로). 휴대폰은 글자 아래쪽, PC는 오른쪽에 통째로 두고 맞닿는 가장자리를 종이색으로 녹인다. 그림을 꽉 채우면 성체와 사제가 글자 뒤에 가리거나 위가 잘렸다.
  - 사제는 실제 집전자(민숙희 사제)처럼 여성·단발·안경으로 그린다. 얼굴은 원본 사진이 기준이다: 성체를 든 팔이 코와 입을 가리고 단발·안경·옆얼굴이 살짝 보인다. 얼굴이 다 드러난 판(닮지 않을 수 있음)도, 소매로 완전히 덮은 판(「너무 안 보이는 것도」)도 고르지 않았다.
  - 예복은 사진대로 검수한다: 소매 넓은 크림색 장백의, 무늬 없는 연두색 넓은 영대를 앞으로 늘어뜨림, 제의 없음. 제대는 유리 갓 씌운 노란 초 둘, 금빛 마디의 은빛 성작 둘, 어두운 청동 십자고상(높은 사다리꼴 받침), 적갈색 독서대. 그림을 다시 만들면 이 목록과 대조한다.
  - 그림이 밝은 종이색이라 다크 모드에서도 첫 화면 안의 글자·버튼은 밝은 화면 색을 쓴다.
- **큰 인상 변화는 시안 먼저**: 사이트에 올리기 전에 시안 한 장으로 보여 주고 확정을 받는다. 외부 AI 검수와 자동 점검(넘침·충돌 0건)이 통과해도 취향 판단을 대신하지 못한다. 하루에 여러 단계를 연달아 병합하지 않는다.
- **되돌리는 법**: 되돌릴 기준 커밋(`git log`로 확인)을 정하고 `git checkout <기준> -- <파일>`로 파일을 복원한다. 기준 이후 새로 생긴 파일은 `git rm`. 커밋 하나씩 `git revert`하지 말고 한 번에 복원해 PR 하나로 낸다. 되돌린 뒤 개발과 공식을 같은 기준 커밋과 직접 비교한다.

### 첫 화면 그림 (2026-12-05 사용자 지시)
홈페이지는 미학과 기능을 함께 본다. **그림을 줄이거나 낮추는 것이 목표가 아니다.** 휴대폰에서 무엇을 그렸는지 바로 보이고, 숨 쉴 여백이 있어야 한다.
- **크기**: 3:2(`images/hero/wide/<쪽>.webp` 1080×720과 `-800.webp`). 390px 휴대폰 약 239px, PC 384×256px. 높이를 바꿀 때는 그림이 얼마나 작아 보이는지부터 확인한다.
- **그림을 바꾸면 파일 경로도 바꾼다**: 공식 서버는 이미지를 30일 캐시하고 `?v=`는 이미지에 붙지 않는다. 같은 이름으로 덮어쓰면 방문한 적 있는 사람에게 옛 그림이 남는다.
- **구도**: 주제 하나를 가운데에 크게 둔다. 물건 그림은 주제가 가로·세로의 약 80% 이내, 네 변 여백 8% 이상. 둥근 모서리에 아무것도 닿지 않는다. 언덕·제대처럼 장면이 이어지는 바닥은 가장자리까지 가도 된다.
- **톤**: 밝은 중성 아이보리 바탕(약 #EBE6DE), 왼쪽 위의 부드러운 빛, 종이 공예 화풍. 어린이 예배만 수채 인물 그림을 쓴다.
  - 바탕 종이색은 세트 중앙값 (235,230,222)에 채널마다 ±8 안으로 맞춘다. CI가 `python3 scripts/hero-tone.py check`로 막는다. 벗어나면 `scripts/hero-tone.py fix <입력> <출력>`으로 종이 화소만 옮기고(소재·초록 천·아주 흰 부분은 그대로) 파일 이름을 바꾼다. 2026-12-10 사용자 실기기 지적(「이 그림만 어둡다」)으로 공동체(`community-v2`)를 먼저 고쳤고, 「모든 그림 톤 조정」 지시로 예배와 기도(`worship-v2`)·미디어(`media-v3`)·오시는 길(`visit-v2`, 회색빛)을 맞췄다. 홈 그림은 세이지 바탕(#f3f4ed)이라 어둡지 않은지만 본다.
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
검사: `tests/alignment.test.js`(CI)가 읽는 글 클래스에 `text-align: center`가 다시 생기지 않게 막는다. 화면 전수 점검은 `node scripts/audit-alignment.js --list`로 한다(서버는 스크립트가 띄운다. Playwright 경로는 `PW_MODULE`, 없으면 이 기기의 영구 설치 경로). 「가운데 세 줄 이상」이 0건이어야 한다.

### 로고 글자
- 메뉴·푸터 로고 서체는 로고 글자 11자만 담은 서브셋(`fonts/brand-serif.woff2`)이다. `info.name`·`info.tagline`을 바꾸면 서브셋을 다시 만들어야 한다(없는 글자는 기본 서체로 보임).

### CSS 우선순위 함정: 미디어 쿼리는 점수를 올리지 않는다 (2026-12-08, 하루 두 번 걸림)
- `@media` 안의 규칙은 선택자 점수가 같으면 **파일에서 뒤에 있는 공용 규칙에 진다.** 넓은 화면 규칙을 넣었는데 화면이 안 바뀌면 먼저 뒤쪽에 같은 선택자가 있는지 본다(`grep -n '선택자' style.css`).
- 사례: PC 첫 화면 버튼 `margin-inline: 0`이 뒤쪽 `auto`에 져 32px 밀림(#1214). 최근 설교 두 편 규칙이 뒤쪽 좁은 화면 숨김에 져 PC에서도 한 편만 보임(#1216 작업 중 측정으로 잡음).
- 고치는 법: 이웃 규칙과 같은 앞붙임(`.home .hero`, `#recent-sermon`)으로 점수를 올린다. 규칙을 옮기는 것보다 영향이 작다. 고친 뒤에는 꼭 폭별 좌표로 잰다.

### PC 화면 점검 (2026-12-08)
- 사용자는 PC로도 본다. 휴대폰만 보고 끝내지 않는다. 폭 800·1024·1280·1920에서 첫 화면과 카드 선을 잰다.
- 「본문 선」은 첫 쪽 홈 카드 바깥 선이다: 800~1056px은 창 끝에서 2.5rem, 그보다 넓으면 61rem 가운데. 첫 화면 제목 왼쪽·그림 오른쪽이 이 선에 선다.
- 격자 열 수는 항목 개수로 정한다(6칸이면 3열). 개수가 바뀌는 목록은 `:has(> li:nth-child(n))`로 열 수를 잇는다.

### 첫 화면은 자바스크립트를 기다리지 않는다 (2026-12-09)
- 홈 첫 화면(제목·소개·예배 시각·두 버튼)은 `index.html`에 미리 들어 있다. `data.js`의 슬로건·비전·예배 시각·버튼 문구를 바꾸면 `node scripts/build-home-static.js`를 돌린다. 안 돌리면 `tests/firstPaint.test.js`가 실패한다. 휴대폰 첫 표시 2.25초 → 1.33초, 네이버처럼 JS를 덜 돌리는 검색엔진도 첫 화면 글을 읽는다.
- 자바스크립트가 넣는 첫 그림(어린이·희망터)은 `<head>`에 같은 `imagesrcset`·`imagesizes`로 preload를 둔다. 희망터 3.4초 → 1.9초.
- JS가 채우는 빈 섹션에 패딩·테두리가 있으면 비어 있는 동안 맨 위에 떴다가 밀려난다(흔들림). `:empty { display: none; }`으로 숨긴다(「다음 걸음」).

### 새신자 흐름 기준 (2026-12-10 사용자 요청·승인, #1257~#1263)
처음 온 사람이 홈에서 예배에 참여하기까지 **끊김 없이, 읽기 쉽게** 이어져야 한다. 사용자 대부분이 휴대폰을 쓰지만 PC도 뒤로 미루지 않는다. 휴대폰을 먼저 보고 PC는 같은 비중으로 확인한다.
- **홈 순서**: 최근 설교 → 예배 안내 → 광명교회. PC는 최근 설교가 위에 가로로 오고 그 아래에 예배 안내·광명교회가 나란히 선다(`style.css` `.home main > #worship`·`#about-brief`의 `grid-row: 3`). 예배 안내를 첫 화면 바로 아래에 두면 첫 화면의 「주일 예배 오전 11:00」과 시간이 두 번 나온다(12-10 사용자가 실기기 화면으로 지적). `tests/homeRecentSermon.test.js`가 순서를 검사한다.
- **예배 페이지 읽는 순서**: 예배 안내(시간·소요·어린이 예배·주소, 버튼은 어린이 예배 안내·지도·길찾기) → 예배 참여 방법 → 전례 공간 안내 → 감사성찬례란 → 감사성찬례 순서 → **영성체 안내** → 성공회 전례 → 기도서와 성가 → 성무일과. 영성체 안내는 순서를 읽은 뒤에 보이게 `_eucharist()` 안(`#communion`)에 둔다. 앞 단계를 모르는 채 뒤 단계가 먼저 나오지 않게 한다.
- **자주 묻는 질문 순서**: 「첫 방문과 예배」 묶음이 맨 앞이다(`data.js` `faq.categories`의 첫 항목 `join`). 처음 온 사람이 가장 먼저 궁금해할 질문이기 때문이다.
- **메뉴**: 「예배와 기도」 아래 둘째 항목이 「예배 참여 방법」(`worship.html#firsttime`)이다. 앵커 항목이라 형제 페이지 탭은 바뀌지 않는다.
- **오시는 길 내용은 예배 페이지에 두지 않는다**: 버스·주차·전화는 오시는 길 페이지(`visit.html#location`)에만 두고, 예배 카드에는 주소와 「지도·길찾기」 버튼만 둔다(12-10 사용자 지적, #1265). 같은 내용이 두 곳에 나오면 어색하다.
- **카드 글 폭**: 휴대폰(480px 이하)에서는 예배 참여 방법·전례 공간 타일의 아이콘을 이름 옆에 두고 설명은 카드 폭을 모두 쓴다(`#firsttime`·`#worship-space`). 전례 공간은 600px 이상에서 모두 2열(2+2+1, 마지막 칸 가운데)이다. 3열로 돌리지 않는다. 설명이 한 줄에 대여섯 자씩 끊긴다.
- **바꾸면 안 되는 주소**: `#guide`·`#firsttime`·`#communion`·`#worship-space`는 메뉴·옛 `newcomer.html` 이동·FAQ 링크가 쓴다. 구역을 옮겨도 id는 그대로 둔다.
- **다음에 이 흐름을 점검할 때**: 홈 → 예배와 기도 → 자주 묻는 질문 → 오시는 길을 새신자 순서로 390px·1280px, 라이트·다크로 본다. 문구와 전례 용어는 바꾸지 않는다(AGENTS.md 9번). 한 PR에 한 가지만 고친다.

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
| 홈, 교회홈 | 홈페이지 전체(모든 쪽). 첫 쪽만 뜻하면 「첫 페이지」라고 한다 | 2026-12-08 사용자 확인 |
| 첫 히어로(이미지), 첫페이지 히어로 | `index.html` 첫 화면 `.home .hero`, 그림 `.home-hero-bg` | `style.css` 「첫 화면 그림은」 블록 |
| (그림이) 흘러넘친다 | PC에서 그림이 본문 선을 지나 창 끝까지 닿음, 휴대폰에서 양옆이 잘림 | `site-check layout`이 잡는다 |
| 예배 참여 방법 | `worship.html#firsttime` 타일 4개(앉고 서기·주보와 기도서·성가·반려동물). 메뉴 항목 이름도 같다 | `data.js` `worship.firstVisit.tips` |
| 영성체 안내 | 감사성찬례 순서 바로 뒤 카드 2개(세례받으신 분·아직 세례를 받지 않으신 분) | `worship.html#communion`, `data.js` `worship.communion` |
| 세이지 톤 | 사이트의 옅은 회녹색 `--green-light #e7eee8`, `--green-soft #c8d7c9`, 홈 바탕 | `style.css` 토큰 |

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
