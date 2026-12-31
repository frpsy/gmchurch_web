# 대한성공회 광명교회 웹사이트 — 프로젝트 구조

## 개요

| 항목 | 내용 |
|------|------|
| 저장소 | `frpsy/gmchurch_web` (GitHub) |
| 배포 | GitHub Pages — `https://frpsy.github.io/gmchurch_web` |
| 방식 | 빌드 없는 순수 정적 사이트 (HTML + CSS + Vanilla JS) |
| 브랜치 전략 | 작업 브랜치 → PR → main 머지 → GitHub Pages 자동 배포 |
| 성능·리팩토링 | `docs/perf-refactor-plan.md`, 점검 도구 `scripts/site-check.mjs` |

---

## 파일 구조

```
gmchurch_web/
├── index.html        메인 페이지
├── about.html       교회 소개 (성공회·사제·철학·교회 이야기·연혁·로고·언론)
├── faq.html          자주 묻는 질문 (성공회 오해·궁금증 FAQ)
├── worship.html      예배 안내 (주일 예배 카드·감사성찬례란·순서·공동기도서와 성가·예배 자료·성무일과)
├── newcomer.html     옛 참여 안내 주소(예배 안내·오시는 길로 이동만 함, 2026-12-09)
├── community.html    공동체 (희망터·엠마우스·소그룹·녹색교회)
├── sundays.html      교회력 허브 (이달의 교회력·전례독서·절기·특별 주일)
├── bulletin.html     주일 주보 (noindex, 이미지·PDF 목록)
├── news.html         옛 주소 (bulletin.html로 이동)
├── emmaus.html       엠마우스 코스 상세 페이지
├── hopecenter.html   광명 희망터 상세 페이지
├── smallgroup.html   소그룹 모임 상세 페이지
├── greenchurch.html  녹색교회 상세 페이지
├── links.html        관련 기관 상세 페이지
├── visit.html        오시는 길 (지도·교통·주차)
├── giving.html       헌금 (헌금 계좌·영수증 안내)
├── media.html        미디어 허브 (영상·사진·언론보도·관련 기관 카드 링크)
├── videos.html       영상 갤러리 상세 페이지
├── press.html        언론보도 목록 페이지
├── gallery.html      사진 갤러리 상세 페이지 (noindex)
├── privacy.html      개인정보 처리방침 (noindex)
├── daily-office/     성무일과 앱 (변주연 카타리나 제작, 빌드된 파일. 새 판을 받으면 폴더째 바꾸고 scripts/prepare-daily-office.mjs를 돌린다. 자료(data/)만 고쳐도 돌려야 쓰던 분에게 새 글이 간다)
├── data.js           ★ 단일 콘텐츠 소스 — CHURCH_DATA
├── app.js            렌더러 모음 + App bootstrap
├── style.css         전체 스타일
├── images/icons.svg  ★ 아이콘 팩 — 사이트 전체 아이콘 SVG 스프라이트 (이모티콘 대신 사용)
├── favicon.svg       교회 로고 방패 네 칸(주홍·연두)
├── apple-touch-icon.png  180×180 (scripts/brand/icon.html에서 생성)
├── images/brand/og-image-v8.png  소셜 공유 OG 이미지 1200×630 (scripts/brand/og.html에서 생성)
├── images/clergy/   성직자 초상 (원본 webp(jpg는 보관) + 목록용 `-450` 썸네일, data.js `photoThumb`) · images/hero/ 페이지 상단 이미지(home.webp 포함) · images/gallery/ 갤러리 사진(영문 소문자·하이픈 파일명)
├── i18n-en.js       영어 화면(문장 바꾸기). i18n-en-dict.js가 사전. 영어를 고른 사람만 받는다
├── fonts/            본문 서체 Pretendard (로고 글자는 app.js 벡터)
├── robots.txt
├── sitemap.xml
├── docs/             위원회 audit 보고서 · 작업 지시서
└── ARCHITECTURE.md   (이 파일)
```

**스크립트 로드 순서**: 모든 HTML 공통 — `data.js` → `app.js`  
`data.js`가 먼저 로드되어 `CHURCH_DATA` / `LiturgicalCalendar` 전역 변수를 정의하고, `app.js`가 이를 참조해 렌더링함.

**아이콘 팩 (`images/icons.svg`)**: 사이트의 모든 그림 아이콘은 이 스프라이트 하나로 통일한다 — **이모티콘 직접 사용 금지**(테스트 `tests/icons.test.js`가 검사).
- 스타일: 24px 격자 · 1.7 단색 선(글자색 `currentColor`)만 쓰는 미니멀 아이콘. 색면·다색 금지.
- 크기: `.ico`가 `1em`이라 아이콘 자리의 `font-size`가 곧 크기다. 카드 속 큰 아이콘 자리(`.story-value-icon`, `.resource-icon`, `.card-icon` 등)는 가는 원 테두리 배지(1.7em) 안에 테마색 선으로 놓인다 — 규칙은 style.css 맨 끝.
- 사용: `data.js`의 `icon`/`symbol` 값은 **심볼 이름**(예: `"church"`), `app.js`에서는 `icon('name')`, 정적 HTML에서는 `<svg class="ico" aria-hidden="true" focusable="false"><use href="images/icons.svg?v=…#name"/></svg>`.
- 새 아이콘: 같은 스타일로 `<symbol id="이름">`을 추가한다(XML 주석 안에 `--` 금지 — 스프라이트 전체가 깨진다).
- 목록(46개): `church`, `dove`, `map`, `people`, `hands-heart`, `leaf`, `palm`, `cross`, `book`, `books`, `calendar`, `candle`, `star`, `sparkle`, `sunrise`, `sun`, `sunset`, `moon`, `flame`, `bulb`, `pillar`, `mitre`, `cap`, `globe`, `scales`, `drop`, `chalice`, `tabernacle`, `music`, `sprout`, `bowl`, `dish`, `house`, `film`, `camera`, `link`, `footsteps`, `pen`, `veg`, `paw`, `leaf-fall`, `phone`, `mail`, `boat`, `parking`, `question`
- UI 조작용 SVG(화살표·검색·닫기·PDF)와 로고(`SHIELD_*`·`WORDMARK_*`)는 팩에 넣지 않고 그대로 둔다. →·↗·✓·✕ 같은 글자 기호도 이모티콘이 아니므로 허용.

**교회 로고 단일 소스(2026-12-24, BI 원안)**: `app.js` 상단의 `SHIELD_*`(방패·상징)와 `WORDMARK_*`(글자 도안)를 `shieldSVG()`·`wordmarkSVG()`·`brandLockup()`이 그린다.
머리글과 교회 소개가 함께 쓴다. 푸터는 이름을 글자로만 적는다. 주홍 `#F14624`는 고정이고, 연두는 `--logo-green`(`#59c134`)이다. 둘 다 BI 원안이고 화면 모드와 관계없이 같다. 글자는 `currentColor`다. 글꼴 파일은 쓰지 않는다.
머리글(전체 메뉴 창 포함) 방패만 절기에 따라 바뀐다(2026-12-25). `seasonShieldColors()`가 서울 날짜로 `LiturgicalCalendar.compute()`의 절기를 구해 `SEASON_SHIELDS`에서 색을 고른다. 대림·사순은 자색 자리(원안 03 자주·주황), 성탄·부활은 금색(새 gold.svg), 성주간·성령강림주일은 홍색(새 red.svg)이고, 연중 시기와 오류 때는 기본형이다. 교회 소개·favicon·공유 이미지는 늘 기본형이다. 자동 전환을 끄려면 `SEASON_SHIELDS`를 `{}`로 비운다.
favicon.svg는 작은 크기에서 뭉개지지 않게 상징을 빼고 네 칸 색만 남겼다. apple-touch-icon·OG 이미지는 `scripts/brand/`에서 만든다.

---

## data.js 구조

### LiturgicalCalendar (CHURCH_DATA 선언 전에 정의)

부활절 날짜를 Meeus/Jones/Butcher 알고리즘으로 계산하고, 오늘 날짜 기준 절기·색·심볼을 자동 반환하는 IIFE 모듈.

```javascript
const LiturgicalCalendar = (() => {
    easterDate(year)     // 부활절 계산
    addDays(date, days)
    startOfDay(date)
    adventStart(year)    // 대림 1주일 계산
    compute(today = new Date())  // 절기 객체 반환
    return { compute, easterDate, adventStart };
})();
```

`compute()` 반환 shape:
```javascript
{
    name,        // "성령강림 후 연중 시기"
    colorName,   // "녹색"
    color,       // "#3d6b4a"
    colorLight,  // "#eef2ec"
    symbol,      // "🌿"
    note,        // "그리스도인의 일상"
    year,        // 2026
    dateLabel    // "2026년 5월"
}
```

#### 절기 / 색 매핑 (대한성공회 기도서 기준)

| 절기 | 색 | HEX | 기간 |
|------|----|-----|------|
| 대림절 | 자색 | `#6b4f8f` | 대림 1주일 ~ 12/24 |
| 성탄절 | 백색 | `#b8860b` | 12/25 ~ 1/5 |
| 공현 후 연중 시기 | 녹색 | `#3d6b4a` | 1/6 ~ 재의 수요일 전날 |
| 사순절 | 자색 | `#6b4f8f` | 재의 수요일 ~ 고난주일(성지주일) 전날 |
| 성주간 | 홍색 | `#c0390f` | 고난주일(성지주일) ~ 부활 전야 |
| 부활절 | 백색 | `#b8860b` | 부활 대축일 ~ 성령강림 전날 |
| 성령강림주일 | 홍색 | `#c0390f` | 성령강림주일 당일 |
| 성령강림 후 연중 시기 | 녹색 | `#3d6b4a` | 성령강림 다음날 ~ 대림 전날 |

---

### CHURCH_DATA 스키마

```javascript
const CHURCH_DATA = {

  info: {
    name: "대한성공회 광명교회",
    subName: "성 디모테오 성당",
    slogan: "모든 생명을 환대하는 교회",
    vision: "하느님 나라를 살아가는 사랑의 공동체",   // 교구 표어
    motto: "함께 배우고, 함께 돌보는 교회",         // 교회 표어
    established: "1990년 2월 11일",
    address: "경기도 광명시 아방리 2길 10",
    addressShort: "경기도 광명시 아방리 2길 10",
    postalCode: "14335",
    addressJibun: "경기도 광명시 노온사동 373-1",
    addressDetail: { sido, sigungu, eupmyeondong, jibun, road },
    geo: { latitude: 37.442936, longitude: 126.845818 },
    phone: "02-2686-0091",
    fax: "02-2686-0092",
    email: "bsyg2000@hanmail.net"
  },

  ui: { copyAddress: { success, failure } }, // 공통 동작 안내

  home: {                           // index.html 전용 문구 (예배 시간·위치는 worship.main/info에서 파생)
    heroActions: [{ label, href, primary? }],
    about:   { eyebrow, title, facts: [{ label, key }], more },  // key = info의 필드명
    worship: { eyebrow, title, sub, more },     // 카드는 worship.main[].summary
    thisSunday: { title, labels: { season, first, second, gospel }, more, bulletin },  // 다가오는 주일 카드
    guide:   { eyebrow, title, sub, cards: [{ icon, title, desc, href, action }] },
    visit:   { eyebrow, title, sub, phoneLabel, more }
  },

  visit: {                          // visit.html 교통·주차 문구 ({phone} → info.phone 치환)
    locationTitle, transportTitle, labels: { postal, phone, fax, car, bus, parking },
    car, bus: { stopLabel, stop, routes: [{ no, type: "blue"|"green" }], note }, parking, note
  },

  anglican: {
    welcome: "…인사 문구…",
    welcomeSub: "…보조 문구…",
    what: {                         // 성공회란? 섹션
      eyebrow, title,
      paras: [String, String],
      pillars: [{ icon, title, desc }],  // 성서·이성·전통 3기둥
      pillarNote: String
    },
    korea: {                        // 대한성공회 섹션
      eyebrow, title,
      founded: "1890",
      paras: [String, String],
      highlights: [{ icon, text }]  // 4개 하이라이트
    }
  },

  logo: {                           // 로고 소개 (about.html#logo-intro)
    eyebrow, title,
    church: { lead, desc[], elements[{mark,label,desc}], colors[{name,hex,desc}], variants[{type,label,desc}] },  // 교회 로고(BI 방패)
  },

  ministerSection: {
    categories: [
      { id: "성직자", title: "성직자" },
      { id: "사역자", title: "사역자" },
      { id: "교회위원", title: "교회위원" }
    ]
  },

  clergy: [
    {
      category: "성직자",
      name: "민숙희(마가렛)",
      title: "관할사제 · 서울교구 서부교무구 총사제",
      ordained: "2005년 서품",
      quote: String,
      desc: String,
      contact: "bsyg2000@hanmail.net",  // @ 포함 시 mailto:, 아니면 tel: 링크
      bio: {
        milestones: [{ year, text, first? }],  // first=true → '최초' 배지
        roles: [String],
        externalRoles: [String],               // 교회 밖 활동 태그
        ministryNote: String,
        source: { title, author, publisher, year }
      }
    },
    {
      category: "성직자",
      name: "이남호(사도요한)",
      title: "협동사제",
      ordained: "", quote: "", desc: String,
      contact: "",
      kyoboUrl: "https://www.aladin.co.kr/…",  // 저서 링크
      blogUrl: "https://m.blog.naver.com/…"    // 블로그 링크
    }
  ],

  // 평신도 임원진 — category로 ministerSection.categories와 매칭, 경량 명단(officer-card)으로 렌더
  officers: [
    { category: "교회위원", role: "신자회장", members: [String] }  // members 1+ 명, ', '로 표시
  ],

  philosophy: {
    title: "우리가 지향하는 교회",
    intro: [String, String],           // 2개 문단 소개
    values: [{ icon, title, desc }],   // 4개: 녹색·열린·평등·전례
    closing: String                     // 마무리 문구
  },

  worship: {
    liturgicalSeason: LiturgicalCalendar.compute(),  // 자동 산출
    main: [
      { id: "main",     title: "주일 감사성찬례", time, summary },
      { id: "children", title: "어린이 예배",     time, place, summary }
    ],
    guide: String,        // 안내 배너 한 줄 (빈 문자열이면 미표시)
    spaceGuide: {         // 전례 공간 안내 (worship.html#worship-space)
      intro: String,
      items: [{ icon, name, en, desc }]  // 성수대·독서대·제대·성막·부활초 5개
    },
    resources: [          // 예배 자료 — 외부 앱 링크 카드. 「공동기도서와 성가」 구역 안에 그린다 (worship.html#resources)
      { icon, title, desc, url }   // 기도서·성가·공동번역 성서
    ]
  },

  community: {
    groups: [
      { id: "hopecenter", title: "광명 희망터",  desc, icon, detailUrl },
      { id: "emmaus",     title: "엠마우스 코스", desc, icon, detailUrl },
      { id: "smallgroup", title: "소그룹 모임",  desc, icon, detailUrl },
    ]
  },

  giving: {
    bankName: "국민은행",
    bank: "2680-100-14008",
    holder: "대한성공회 광명교회",
    report: String,
    receiptInfo: String    // 기부금 영수증 안내
  },

  sns: {
    youtube, instagram, "naver blog", diocesan
  },

  liveUrl: "https://youtu.be/5tTJvrTX4aA",

  media: {
    intro: String,
    channelUrl: String,
    videos: [
      { id, title, desc, category }  // 5개 이상의 유튜브 영상
    ]
  },

  press: [
    { year, media, title, date, url }  // 4건 (2025·2021·2016·2005)
  ],

  navigation: [...]  // 아래 참조
};
```

---

### 내비게이션 구조 (`navigation` 배열)

`(JS)` = JS 렌더러가 동적으로 생성하는 ID. nav item에 `badge` 필드가 있으면 하위 메뉴에 칩(.nav-badge) 표시.

```
교회 소개  about.html
  └ 성공회란?          about.html#what-is-anglican
  └ 대한성공회         about.html#ack
  └ 섬기는 이들        about.html#priest-section       (JS)
  └ 교회 이야기        about.html#philosophy   (비전 소개와 다섯 가지 이야기를 한 섹션에)
  └ 교회 연혁          about.html#history              (JS, data.js history)
  └ 녹색교회           greenchurch.html                 (상세 페이지로 직접 이동)

예배와 기도  worship.html
  └ 주일 감사성찬례    worship.html#main                (JS)
  └ 주보·소식          bulletin.html                    (상세 페이지로 직접 이동)
  └ 어린이 예배        children.html                    (상세 페이지로 직접 이동)
  └ 감사성찬례 순서    worship.html#eucharist-order     (JS)
  └ 공동기도서와 성가  worship.html#bcp-hymnal          (JS)
  └ 성무일과 worship.html#daily-office        (JS)

교회력  sundays.html
  └ 이달의 교회력      sundays.html#monthly             (JS)
  └ 전례독서           sundays.html#lectionary          (JS)
  └ 절기 안내          sundays.html#seasons             (JS)
  └ 특별 주일          sundays.html#special             (JS)

(참여 안내는 2026-12-09에 폐지: 예배 안내로 합침. 옛 newcomer.html 주소와 앵커는 worship.html·visit.html로 이동한다)
예배와 기도 하위: 예배 안내(worship.html#guide) · 자주 묻는 질문(faq.html) · 어린이 예배 · 주보·소식 · 감사성찬례 순서 · 공동기도서와 성가 · 성무일과
  └ 예배 참여 방법     worship.html#firsttime           (JS)
  └ 영성체 안내        worship.html#communion           (JS)
  └ 전례 공간 안내     worship.html#worship-space       (JS)  성수대·독서대·제대·성막·부활초
오시는 길 하위: 주소·교통 · 주차 안내 · 문의하기(visit.html#contact, JS)

공동체  community.html
  └ 광명 희망터        hopecenter.html                  (상세 페이지로 직접 이동)
  └ 엠마우스 코스      emmaus.html                      (상세 페이지로 직접 이동)
  └ 소그룹 모임        smallgroup.html                  (상세 페이지로 직접 이동)

미디어  media.html                                  (허브 — MediaHubRenderer가 카드 렌더)
  └ 영상 갤러리        videos.html                      (상세 페이지로 직접 이동)
  └ 사진 갤러리        gallery.html                     (상세 페이지로 직접 이동)
  └ 언론보도           press.html                       (기사 최신순)
  └ 관련 기관          links.html                       (상세 페이지로 직접 이동)

오시는 길  visit.html
  └ 주소·교통          visit.html#location              (JS)
  └ 주차 안내          visit.html#parking               (JS)

※ Footer 전용 링크: giving.html(헌금 안내), privacy.html(개인정보처리방침)
```

---

## app.js 렌더러 구조

렌더러 모듈 여럿과 유틸리티(ScrollReveal, ScrollProgress 등), App 부트스트랩으로 이루어진다. 줄 수·모듈 수는 자주 바뀌므로 적지 않는다.

**오류 격리**: `App.init()`과 `App.renderMain()`은 렌더러와 초기화를 `App._run(이름, 함수)`으로 하나씩 실행한다. 하나가 던지거나 비동기 렌더러가 실패해도 콘솔에 `[광명교회] 이름 실행 중 오류`를 남기고 다음으로 넘어간다. 새 렌더러도 `run('이름', () => X.render())` 형태로 넣는다(`tests/appBootstrap.test.js`가 검사). 페이지 전환(`PageSwitch`) 때는 `<main>`만 바꾸고 `renderMain(false)`를 다시 부른다.

```
window DOMContentLoaded
└── App.init()
      ├── NavRenderer.render()        → #main-nav (모든 페이지)
      │     로고: 투명 배경 + 흰색 캔터베리 십자가 SVG + 교회명
      │     _bindTheme()  화면 모드 단추 #nav-theme-toggle → html[data-theme="dark"], localStorage gm-theme
      │                   (기본은 밝은 화면, 시스템 다크 설정은 따르지 않음 2026-12-07)
      │     _bindEvents()
      │       • scroll → .nav-header.scrolled
      │       • hamburger toggle → .nav-menu.open
      │       • .nav-chevron click → .nav-item.mobile-open 토글
      │         (nav-link는 e.preventDefault() 없이 항상 이동)
      │       • .dropdown a click → 모바일 메뉴 자동 닫힘
      │     하위 메뉴 item에 badge 필드 → .nav-badge 칩 렌더 (예: "임시")
      │
      ├── FooterRenderer.render()     → #main-footer (모든 페이지)
      ├── Analytics.init()            → Cloudflare Web Analytics 비콘 주입 (주소별 토큰, data.js analytics)
      ├── VisitorCounter.render()     → #footer-visitors (오늘·누적 방문자, Abacus 외부 카운터, data.js visitorCounter)
      │     info + clergy[0] + sns 4개 링크
      │     하단 바: 헌금 안내(→ giving.html) + 개인정보 처리방침 링크
      │     주소 → 네이버지도 링크로 렌더됨 (MapHelper.naverUrl)
      │
      ├── IndexRenderer.render()      → index.html 전용
      │     _hero()    → #hero-title, #hero-sub (이름 + 슬로건)
      │     _about()   → #about-brief-content (lead = info.vision)
      │     _worship() → #worship-grid, #worship-guide (시각·주소·예배 소개·함께 예배하기/오시는 길/전화)
      │     _sermon()  → #recent-sermon-content (강연을 뺀 최근 주일 설교 한 편, 없으면 구역 숨김)
      │
      ├── WorshipRenderer.render()    → #worship-full (worship.html)
      │     예배 카드 그리드(id="main"·"children") + guide-banner
      │     liturgy-guide (liturgy-season-badge)
      │       (감사성찬례란?)        감사성찬례 소개 + 인용
      │       id="eucharist-order"  감사성찬례 순서 4단계 (구역 id는 "eucharist")
      │       id="resources"        예배 자료 (기도서·성가·성서 외부 링크 카드)
      │     ※ liturgicalSeason(s).color / s.colorLight 인라인 style 적용
      │
      ├── WorshipRenderer._services()  → #worship-services (worship.html, 예배 안내)
      │     구역(.section)을 흰색·연회색으로 번갈아 놓는다. 부품은 사이트 공통(.info-card·.info-row·.bus-chip·.space-item)
      │       id="guide"            예배 안내 (예배 카드(시간·소요·어린이 예배·주소, 지도·길찾기 버튼) · 전례 절기. 오시는 길 카드는 없음)
      │       id="firsttime"        예배 참여 방법 (타일 4개 + 감사성찬례 순서)
      │       id="worship-space"    전례 공간 안내 (성수대·독서대·제대·성막·부활초, 모두 펼침)
      │     ※ 영성체 안내(id="communion", 카드 2개)는 _eucharist()가 감사성찬례 순서 바로 뒤에 그린다(2026-12-10)
      │     문의는 VisitRenderer가 #visit-contact(visit.html)에 그린다
      │     ※ 데이터 출처: CHURCH_DATA.worship.firstVisit / communion / spaceGuide, visit
      │
      ├── CommunityRenderer.render()  → #community-full (community.html)
      │     groups 카드 (id=각 그룹). detailUrl 있으면 '자세히 보기' 링크.
      │
      ├── SmallGroupRenderer.render() → #smallgroup-full (smallgroup.html)
      │     소그룹 모임 상세 콘텐츠. detailUrl 유무 확인 후 렌더.
      │
      ├── GivingRenderer.render()     → #giving-full (giving.html)
      │     id="offering" div 내 봉헌 계좌 카드
      │     receiptInfo → ". " 기준 <br> 삽입하여 두 줄 렌더
      │
      ├── VisitRenderer.render()      → #visit-full (visit.html)
      │     id="location" : Google Maps iframe + 주소
      │     id="parking"  : 버스 칩(505 파랑 / 5627·5633·6637 녹색) + 주차
      │
      ├── AnglicanRenderer.render()   → about.html 전용
      │     _welcome() → #anglican-welcome-banner
      │     _what()    → #anglican-what  (성공회란? + 3기둥 pillars)
      │     _korea()   → #anglican-korea (2단 레이아웃: 텍스트 + 배지)
      │
      ├── ClergyRenderer.render()     → about.html 전용
      │     _logo()       → #logo-content  (교회 로고: 방패, 상징 넷, 색, 조합 셋)
      │     _clergy()     → #clergy-full   (카테고리별 성직자 clergy-card / 임원진 officer-card + 맨 끝에 주교)
      │       _bioSection(bio) → 타임라인 + 소임 태그 + 교회 밖 활동 + 출처
      │     _philosophy() → #philosophy-full  (비전 소개 두 문단 + 맺음말)
      │
      ├── AboutNavRenderer.render()   → about.html 전용
      │     #about-section-nav → sticky 섹션 내비(gc-page-nav 재사용) + 스크롤 스파이
      │     .side-nav-host는 display: contents라 목차가 첫 화면 바로 아래 가로 탭으로 붙는다(PC도 같음)
      │     데이터원: navigation[0].items, aboutJourney
      │
      ├── MediaRenderer.render()      → #media-full (videos.html)
      │     유튜브 영상 소개 섹션 헤더
      │     video-grid: 5개+ 영상 카드 (썸네일 + 카테고리 + 제목 + 설명)
      │     각 카드는 유튜브 링크로 이동
      │     shorts: 대표 쇼츠 가로 목록(.shorts-track/.shorts-card) + 전체 보기(.shorts-all), 데이터 media.shorts
      │     video-channel-cta: 유튜브 채널 전체 보기 버튼
      │
      ├── MediaHubRenderer.render()   → #media-hub (media.html)
      │     data.media.hub.cards 기준. 공동체와 같은 hubCards(resource-grid--hub)로 그린다
      │
      ├── PhotoGalleryRenderer.render() → #gallery-full (gallery.html)
      │     CHURCH_DATA.photoGallery 기준 카테고리별 사진 갤러리
      │
      ├── BulletinRenderer.render()   → #bulletin-full (bulletin.html)
      │     CHURCH_DATA.bulletins 목록 (5개씩 페이지) · 행 클릭 시 이미지·PDF 펼침
      │     bulletins.items[].verse(sync가 data/bulletin-verses.json에서 합침): 첫 쪽 맨 위에 최신 주보의 '이번 주 말씀' 카드(.bulletin-verse), 나머지 주보는 펼침 영역 맨 앞에 표시
      ├── NewsRenderer                → 교회소식 모양 (BulletinRenderer가 사용)
      │     bulletins.items[].news(sync가 data/bulletin-news.json에서 합침)를 게시판 목록으로 렌더 (주보 목록(bulletin-list) 스타일 재사용, 날짜 클릭 시 그 주 소식 펼침·최신 주 기본 펼침·#news-날짜 딥링크, "일시 : …" 줄은 항목표로 렌더)
      │     한 주 소식은 .news-grid 카드 그리드(_gridHtml): 짧은 글 둘은 나란히(.news-post--half), 나머지는 한 줄 전체(.news-post--wide), 순서는 인쇄 순서 그대로
      │     배지(한국 날짜 기준): 오늘~6일 뒤 '이번 주', 지난 7일 '지난주', 그 밖의 최신 항목 '최근 등록'
      │
      ├── SermonsRenderer.render()    → #sermons-full (sermons.html)
      │     최신 1편 .sermon-card--feature, 지난 글은 모두 .sermon-list 목록 줄(최신순), 편집 안내문은 맨 끝
      │     카드 인용은 편집자 강조(**…**) 첫 문장(_quote), 정렬 버튼은 지난 글 영역을 다시 그린다
      ├── SermonShare.render()      → 읽기 페이지 글 끝 .sermon-actions의 공유 버튼(공유 창, 없으면 주소 복사)
      ├── SermonReading.render()      → 설교 읽기 페이지(sermon-*.html, scripts/build-sermons.js 생성)
      │     70rem 이상에서 목차(.sermon-toc) 펼침 + 지금 읽는 절 강조(AboutNavRenderer.bindSpy 재사용)
      │     봉독 구절(.sermon-scripture-ref)을 SundaysRenderer._bibleUrl로 공동번역 본문 링크로 바꾼다(약어는 _bibleBooks에 추가)
      │     글 끝 .sermon-pager(이전·다음 글)는 생성기가 날짜 순서로 만든다
      │     sermon-bodies.json의 extras(선택)가 있으면 본문 앞 .sermon-context(말씀 배경, 접힘)와 본문 뒤 .sermon-reflect(함께 읽을 책)를 넣는다
      │     설교 본문은 data/sermon-bodies.json. MenuOverlay._loadSermonBodies가 검색어 첫 입력 때 받아 설교 색인에 문단을 붙인다(_applySermonBodies)
      │
      ├── LinksRenderer.render()      → #links-full (links.html)
      │     관련 기관 목록.
      │
      ├── HistoryRenderer.render()    → #history-full (about.html)
      │     history.items { year, date, text, key?, first? } — 약력 타임라인(.bio-timeline) 재사용,
      │     같은 해 둘째 항목부터 연도 칸 비움. .history-timeline/.history-date
      │     기본은 key: true 항목(#history-key)만, .more-toggle 버튼으로 전체(#history-all) 전환
      │     (labels: history.moreLabel/lessLabel, Ctrl+F·인쇄 시 자동 펼침)
      │
      ├── PressRenderer.render()      → #press-table (press.html)
      │     press-group: 연도별 묶음(최신순). 기사 카드마다 분류·매체·월·요약(summary)
      │     각 항목: 제목(링크) | 언론사 · 날짜
      │
      ├── FaqRenderer.render()        → #faq-full (faq.html)
      │     guide-banner(안내문) + faq-cat × 4 (첫 방문·정체성·신앙·사회참여)
      │     각 항목: <details.faq-item> → .faq-q(summary) / .faq-a / .faq-refs(출처)
      │
      ├── SundaysRenderer.render()    → #sundays-full (sundays.html)
      │     이달의 교회력(#monthly) · 전례독서(#lectionary) · 절기 안내(#seasons) · 특별 주일(#special)
      │     ※ worship.html의 #worship-calendar / #worship-special 위젯도 담당
      │
      ├── MoreToggle.init()           (clergy 사제 이력 / worship 공동기도서와 성가 / sundays 특별 주일 / 휴대폰: 녹색교회 본문·참고 자료, 주교 약력)
      │     _TARGETS 목록의 블록에 토글 버튼(.more-toggle) 하나를 붙여 보조 설명을 접음
      │     버튼은 항상 보이는 부분 바로 아래·숨긴 부분(.more-body) 바로 위 → 눌러도 제자리에서 아래로 펼침
      │     text 모드: 앞 keep개 자식만 보이고 나머지를 블록 안 .more-body[hidden=until-found]로 묶음 (Ctrl+F로 찾으면 자동 펼침)
      │     items 모드: 그리드 앞 items개만 보이고 나머지는 같은 클래스의 형제 컨테이너(.more-body)로 옮김
      │     숨길 부분이 120px 미만이면 접지 않음 · 앵커 이동(_scrollToHash)·인쇄 시 자동 펼침
      │
      ├── ScrollReveal.init()         (설교 원고를 뺀 페이지)
      │     .reveal 클래스 요소들을 scroll 시 페이드인
      │     Intersection Observer 사용, 애니메이션 감소 설정 존중
      │
      ├── ScrollProgress.init()       (모든 페이지)
      │     페이지 스크롤 진행도를 시각화 (막대 또는 스타일 적용)
      │
      ├── TapFeedback.init()          (모든 페이지)
      │     iOS :active(눌림 색)용 touchstart 리스너만 — 이동 지연 없음. 터치 기기 hover 이동 제거는 style.css 끝 @media (hover: none)
      │
      └── MenuOverlay.init()          (모든 페이지)
            nav-menu-trigger 버튼으로 여는 전체 메뉴 + 검색 오버레이
            CHURCH_DATA.navigation을 사이트맵으로 펼침
            검색 인덱스 = nav 라벨 + CHURCH_DATA 본문 자동 추출
              + 정적 HTML 페이지(story·emmaus·greenchurch) 런타임 fetch 파싱
            본문 일치 시 발췌 스니펫 표시, 첫 검색 시 정적 페이지 1회 로드
            
      └── App._handleHashScroll()
            window.location.hash 존재 시:
            document.fonts.ready → requestAnimationFrame → _scrollToHash()
            오프셋: --nav-h(68px) + 16px
            hashchange 이벤트도 동일 처리
```

---

## HTML 페이지별 섹션 구조

### index.html
```html
<a class="skip-link" href="#main-content">  ← 접근성 skip-link
<nav id="main-nav">                         ← NavRenderer
<main id="main-content">
<header class="hero">
  #hero-title / #hero-sub                    ← IndexRenderer._hero()
<section id="worship">
  #worship-header / #worship-grid / #worship-guide / #worship-more ← IndexRenderer._worship()
<section id="about-brief">
  #about-brief-header / #about-brief-content           ← IndexRenderer._about()
<section id="recent-sermon">
  #recent-sermon-header / #recent-sermon-content       ← IndexRenderer._sermon(), 문구 home.sermon
<section class="home-end-links">
  #home-end-links (벤토 그리드 .home-end-tile, size big 2×2 / wide 2×1) ← IndexRenderer.render(), 데이터 home.endLinks
</main>
<footer id="main-footer">                   ← FooterRenderer
```

### about.html
```html
<div class="page-hero">
#about-section-nav                          ← AboutNavRenderer.render()
<section id="philosophy">                   흰 바탕
  #philosophy-full                          ← ClergyRenderer._philosophy()
  .story-values — 교회 이야기 5대 정체성 서사 블록 (정적 HTML)
  01 전례 전통  02 평등 공동체  03 부활 신앙  04 밥상 공동체  05 약자·창조 돌봄
<section id="priest-section">               크림 바탕
  #clergy-full   (id="priest" on 첫 카드)  ← ClergyRenderer._clergy()
<section id="what-is-anglican">             흰 바탕
  #anglican-welcome-banner                  ← AnglicanRenderer._welcome()
  #anglican-what                            ← AnglicanRenderer._what()
<section id="ack">                          크림 바탕
  #anglican-korea                           ← AnglicanRenderer._korea()
<section id="history">                      흰 바탕
  #history-full                             ← HistoryRenderer.render()
<section id="logo-intro">                   크림 바탕, 맨 뒤(2026-12-23)
  #logo-content                             ← ClergyRenderer._logo()
※ 흰 바탕과 크림 바탕이 번갈아 온다. 구역을 옮기면 section--white도 함께 맞춘다.
```

### faq.html
```html
<div class="page-hero">                       자주 묻는 질문 (FAQ)
nav.gc-page-nav                              묶음 바로가기 4개(#faqcat-…) + 스크롤 스파이
<section id="faq"> .container--narrow
  #faq-full                                 ← FaqRenderer.render()
     guide-banner(안내문) + .faq-cat × 4 (첫 방문·정체성·신앙·사회참여)
     각 항목 <details.faq-item> → .faq-q(summary) / .faq-a / .faq-refs(출처 링크)
※ 콘텐츠는 CHURCH_DATA.faq (카테고리 4)
```

### media.html
```html
<div class="page-hero">                       미디어 허브
<section>
  #media-hub                                ← MediaHubRenderer.render()
    .resource-grid → .resource-card × 4       videos.html / gallery.html / press.html / links.html
※ 카드 콘텐츠는 CHURCH_DATA.media.hub.cards
```

### videos.html
```html
<div class="page-hero">
<nav class="gc-page-nav">                     미디어 페이지 이동 (영상/사진/언론보도/관련 기관)
<section>
  #media-full                               ← MediaRenderer.render()
    intro + 유튜브 채널 소개
    video-grid: 영상 카드들 (썸네일 + 카테고리 + 제목 + 설명)
    video-channel-cta: 채널 전체 보기 버튼
```

### worship.html
```html
<div class="page-hero">
<section>
  #worship-full                             ← WorshipRenderer
    #main / #children       예배 카드
    (감사성찬례란?)         감사성찬례 소개
    #eucharist-order        감사성찬례 순서
    #resources              예배 자료 (외부 앱 링크)
<section class="next-step-cta">           다음 걸음(어린이 예배·주보)
```

### newcomer.html
옛 참여 안내 주소. 렌더러 없이 `worship.html`(#guide·#firsttime·#communion·#worship-space)과 `visit.html#contact`로 보내는 이동 페이지다(noindex, 사이트맵에서 뺌).

### community.html / giving.html / visit.html
```html
<div class="page-hero">
<section>  #community-full / #giving-full / #visit-full
```

---

## style.css 주요 컴포넌트

### CSS 변수

```css
/* 팔레트: 화이트·회색·검정만. 강조는 명도와 굵기로 한다. 주 버튼 면은 --md-fill(밝은 회색), 글자는 --md-on-fill. 변수 이름 --green-*는 옛 초록 시절 그대로다. 로고 연두는 --logo-green이고 로고에만 쓴다 */
--green-deep:   #494848   /* 어두운 띠 */
--green-mid:    #383737   /* 짙은 회색 */
--green-light:  #ececec   /* 안쪽 면: 안내 상자·보조 버튼·바닥글 */
--green-soft:   #d5d4d4
--gold:         #bbbab9   /* 이름은 유지, 값은 회색 — 장식선·어두운 배경 위 강조 전용 (밝은 배경 글자 금지) */
--gold-bg:      #f0f0f0
--sage-ink:     #535251   /* 밝은 배경 위 보조 강조 글자 */
--cream:        #f4f4f4   /* 구역 배경 */
--white:        #ffffff
--text:         #2f2e2e
--text-muted:   #5d5c5b   /* WCAG AA(4.5:1) 충족 */
--heading:      #1b1a1a
--border:       #dcdbdb
--red:          #b53737
--nav-glass:    rgba(28, 26, 24, 0.94)  /* 네비게이션 글래스 배경 */
--surface-nav:  rgba(255, 255, 255, 0.96)
--theme:        #383737   /* 사이트 대표 색(고정 — 절기색은 --season) */
--theme-light:  #ececec
--theme-on:     #fff      /* --theme 배경 위 텍스트 */
--nav-h:        68px
--section-pad:  6rem   /* ≤768px 2.5rem */
/* Material 3 역할 토큰 (docs/design-material-plan.md). 새 컴포넌트는 색 이름보다 이 역할 토큰을 먼저 쓴다 */
--md-primary / --md-fill / --md-on-fill   /* 강조 글자 / 주 버튼 면·글자. 글자 라이트 #383737, 다크 #dbdad9. 버튼 면은 --md-fill/--md-on-fill 라이트 #d9d9d8/#1b1b1a, 다크 #4b4b4a/#f4f4f3 */
--md-secondary-container / --md-on-secondary-container  /* tonal 면 */
--md-outline                              /* outlined 버튼 테두리 (면 대비 4.5:1) */
--md-state-hover/focus/pressed            /* 상태 레이어 투명도 0.08/0.10/0.10 */
--md-elevation-1, --md-ease-standard, --md-button-height(44px)
/* 버튼 4종(.btn-next, .btn-next--primary, .btn-hero-primary, .btn-outline, .btn-live)은 알약 모양 +
   ::before 상태 레이어를 공유한다. hover 떠오름(translateY)은 쓰지 않는다 */
--md-layer-hover/focus/pressed   /* 카드 상태 레이어(inset 그림자). 누르는 카드는 "M3 카드 상호작용" 블록에 이름을 더한다.
   정보만 담은 카드는 hover에 반응시키지 않는다 */
--md-surface-container(-high), --md-elevation-2/3   /* 메뉴·대화상자·검색창 표면과 높이 */
--md-ease-emphasized-decel                 /* 나타나는 요소 곡선 (--ease-out도 같은 값) */
--md-display-l/m, --md-headline-l/m, --md-title-l/m, --md-body-l/m, --md-label-l/m  /* 글자 역할 */
--radius-sm 8 · --radius-md 12 · --radius-lg 16 · --radius-xl 28   /* M3 모양 척도 */
--content-max:  1200px
--radius-xs/sm/md/lg: 4px / 8px / 14px / 20px
--fs-label/md/sm/body/lead: 13 / 13.6 / 14.4 / 16 / 18px      /* 라벨 하한은 13px */
--fs-desc:      0.95rem   /* 문장형 카드·목록 설명 15.2px (내비용 --fs-sm과 분리) */
--lh-tight/snug/body/relaxed: 1.2 / 1.55 / 1.75 / 1.9   /* 큰 제목 / 여러 줄 제목·리드 / 본문 / 장문 */
--space-4h/6h:  1.25rem / 1.75rem
--content-read/narrow: 760px / 820px
--ink-on-light/--ink-on-sage/--brand-mid/--green-hover/--red-hover   /* 모드와 무관한 고정색 */
--on-dark-1/2/3: rgba(255,255,255,.92/.78/.70)
--lift-1/2:     -2px / -4px   /* hover 이동 */
```

디자인 기준(글자 크기·간격·색·포커스 링 규칙)은 `audit/03-design-spec.md` 참고.

### 주요 클래스 목록

| 클래스 | 용도 |
|--------|------|
| `.skip-link` | 접근성 건너뛰기 링크 (포커스 시 노출) |
| `.nav-header` | 고정 헤더 (--nav-glass), scroll 시 `.scrolled` |
| `.nav-theme-toggle` | 머리글 화면 모드 단추(달·해 아이콘). 모양은 `.nav-menu-trigger`를 같이 쓴다 |
| `.nav-chevron` | 모바일 드롭다운 토글 화살표 버튼 (desktop: hidden) |
| `.nav-item.mobile-open` | 모바일 드롭다운 열림 상태 |
| `.hero` | 이미지 없는 홈 소개와 방문 바로가기 |
| `.page-hero` | 서브 페이지 첫 화면. `--illustrated`는 눈썹글·제목·한 줄 소개 + 그림 |
| `.section` / `.section-header` | 섹션 레이아웃 |
| `.container` | 최대폭 1200px, 패딩 clamp |
| `.grid` | auto-fit minmax(280px) 그리드 |
| `.card` / `.info-card` | 콘텐츠 카드 (기본 shadow 없음, hover 시 표시) |
| `.guide-banner` | 녹색 좌측 보더 배너 |
| `.quote-block` | 골드 좌측 보더 인용 |
| `.about-brief-*` | 메인 교회 소개 블록 |
| `.clergy-card` | 사제 카드 (2단 그리드) |
| `.clergy-link` | 사제 카드 연락처·저서·블로그 링크 (누름 영역만 넓힘) |
| `.bio-timeline` / `.bio-milestone` | 사제 이력 타임라인 |
| `.bio-first` | '최초' 배지 |
| `.bio-roles` / `.bio-role-tag` | 소임 태그 그룹 |
| `.bio-source` | 출처 각주 |
| `.more-toggle` / `.more-body` | 긴 블록 접기·펼치기 토글 버튼(콘텐츠 폭 가로 막대)과 접힌 영역 (MoreToggle) |
| `.liturgy-guide` | 전례 가이드 전체 래퍼 |
| `.section--tight-bottom` | 아래 패딩을 줄인 섹션(단독 섹션 뒤에 이어지는 섹션 앞) |
| `.text-note` | 본문 아래 작은 보조 설명 문단 |
| `.sermon-context` / `.sermon-context-list` / `.sermon-reflect` / `.sermon-books` / `.sermon-book-title` / `.sermon-book-original` / `.sermon-extra-tag` / `.sermon-extra-badge` | 설교 읽기 페이지의 편집자 보충: 말씀 배경(접힘), 함께 읽을 책, 「편집자 보충」 표시(책 위 머리글, 배경 상자 꼬리표) |
| `.prose-list` | 불릿 있는 본문 목록 |
| `.privacy-doc` `.privacy-lead` `.privacy-h2` `.privacy-list` `.privacy-foot` | 개인정보처리방침 본문 |
| `.container--read` `.container--narrow` | 읽기 폭 760px / 820px 컨테이너 |
| `.section-title--sub` | 소제목 h2(1.3rem) |
| `.section-sub--read` | 세 문장 이상 구역 소개. 한 줄이면 가운데, 여러 줄이면 왼쪽(정렬 규칙 3) |
| `.nowrap` | 줄바꿈 금지 구간(날짜 등) |
| `.section.gc-section-alt` | 교차 띠 배경(emmaus·greenchurch) |
| `.sundays-page` | `sundays.html`의 `<main>` 클래스 — PC(769px~)에서 달력·전례독서 섹션을 560px 가운데 칼럼(제목·본문 같은 왼쪽선)으로, 현재 절기 카드를 760px 가운데로 배치. 제목은 좌측 정렬 유지, 모바일 변경 없음 |
| `.liturgy-season-badge` | 현재 절기 배지 (색·심볼·절기명) |
| `.liturgy-steps` / `.liturgy-step` | 감사성찬례 4단계 |
| `.newcomer-visit` / `.newcomer-communion` / `.newcomer-tips` | 참여 안내 카드·타일 배치 (모양은 `.info-card`·`.space-item`). 주일 예배 카드는 `sundayServiceCard()`로 예배와 기도와 함께 쓴다 |
| `.worship-resources` | 예배와 기도 「공동기도서와 성가」 안의 예배 자료 묶음(소제목 + `.resource-grid`) |
| `.space-grid` / `.space-item` | 전례 공간 안내 카드 (아이콘 + 국문/영문명 + 설명) |
| `.resource-grid` / `.resource-card` | 예배 자료 외부 링크 카드 (hover lift) |
| `.weekly-prayer` | 예배와 기도 매일 대도 카드(세계성공회·서울교구). 한 주만 그리고 월요일 0시에 다음 주로 바뀐다(`docs/weekly-prayer.md`) |
| `.resource-grid--pair` | 카드가 네 장일 때 2×2로 배치 (성무일과, 600px 이상) |
| `.nav-badge` | 내비 하위 메뉴 상태 칩 (골드, 예: "임시") |
| `.draft-banner` | 임시/초안 페이지 상단 안내 배너 (골드) |
| `.story-values` / `.story-value` | 교회 이야기 5대 정체성 블록 (about.html#philosophy, greenchurch.html) |
| `.faq-cat` / `.faq-item` / `.faq-q` / `.faq-a` / `.faq-refs` / `.faq-ref` | FAQ 카테고리·문답(`<details>`)·출처 링크 (faq.html) |
| `.container--narrow` | 읽기 폭 제한 컨테이너 (max 820px, faq.html) |
| `.anglican-pillars` | 성공회 3기둥 카드 그리드 |
| `.anglican-korea-inner` | 대한성공회 2단 레이아웃 |
| `.logo-intro-grid` | 로고 소개 그리드 (마크 + 설명) |
| `.logo-stage` / `.logo-swatches` | 큰 방패 로고 칸 / 로고 색 칩 |
| `.logo-seasons` / `.logo-season-list` / `.logo-season-now` | 절기별 상단 로고 묶음 / 방패 네 개 / 「지금」 표시 |
| `.logo-symbol` / `.logo-variants` / `.logo-lockup` | 상징 하나 / 조합 세 칸 / 로고 조합(`--horizontal`·`--vertical`) |
| `.press-group` / `.press-year` / `.press-list` / `.press-item` | 언론 보도: 연도 묶음과 기사 줄. press.html에서는 `.press-summary`를 담은 카드, 매체·달은 `.press-source`로 묶음. `id`가 있으면 `press.html#id` 앵커와 오른쪽 위 `.share-btn`(아이콘만) |
| `.bus-chip.bus-blue/green` | 버스 번호 칩 |
| `.bank-card` | 봉헌 계좌 카드 |
| `.video-grid` / `.video-card` | 유튜브 영상 카드 (썸네일 + 정보) |
| `.video-thumb` | 영상 썸네일 컨테이너 (재생 버튼 오버레이) |
| `.video-play-btn` | 영상 재생 버튼 아이콘 (> 기호) |
| `.video-info` / `.video-category` | 영상 카테고리·제목·설명 |
| `.video-channel-cta` | 유튜브 채널 전체 보기 CTA 버튼 |
| `.footer-inner` | 푸터 4칸 그리드 (머리글·홈 카드·하위 페이지 본문과 같은 66rem 선) |
| `.footer-links` / `.footer-ext-mark` | 자료·채널 링크 묶음(휴대폰에서 가로 배열) / 새 창 표시 아이콘 |
| `.nav-logo` | 상단과 푸터가 공유하는 아치창 마크와 교회 이름 |
| `.ico` | 아이콘 팩 SVG (`images/icons.svg` 심볼, 1em 크기·가는 단색 선) |
| `.reveal` | ScrollReveal 애니메이션 대상 (fade-in on scroll) |
| `.page-hero` | 하위 쪽 첫 화면. 흰 바탕에 제목과 한 줄만 둔다(그림 없음, 2026-12-26). 한 줄에 `data-hero-line="worship\|sundays\|media"`를 달면 `HeroLine`이 이번 주 소식으로 바꾼다. 휴대폰에서 제목이 머리글 뒤로 가면 `PageTitle`이 머리글에 제목(`.nav-page-title`)을 보인다. 홈만 `images/hero/church-{day,night}-{720,960,1120,1344}.webp`(3:2, 해가 지면 밤 그림, `ChurchSky`)를 쓴다 |
| `.hero-arrow` | 상위 메뉴 여섯 쪽의 제목 양옆 화살표(휴대폰 폭만). `HeroArrows`가 만들고, 미는 동안 `.page-hero.is-pulling`과 `.hero-arrow.is-ready`가 붙는다 |

### 반응형 브레이크포인트

```css
@media (max-width: 768px)  /* 모바일: 햄버거 메뉴, 1단 레이아웃 */
@media (max-width: 480px)  /* 소형: 버튼 전폭 */
@supports (padding: env(safe-area-inset-left))  /* iPhone 노치 대응 */
```

---

## 개발 규칙

### 콘텐츠 수정
- **텍스트·데이터**: `data.js`의 `CHURCH_DATA` 만 편집
- **레이아웃·동작**: `app.js` 렌더러 편집
- **스타일**: `style.css` 편집

### 새 섹션 추가 절차
1. HTML에 `<div id="새id"></div>` 추가
2. `data.js`에 데이터 추가
3. `app.js`에 렌더러 메서드 추가
4. `data.js navigation`에 앵커 링크 추가
5. ARCHITECTURE.md 동기화

### 앵커 / 해시 스크롤
- JS 렌더러가 생성하는 동적 ID는 `App._handleHashScroll()`이 처리
- `document.fonts.ready` → `requestAnimationFrame` → scroll (Pretendard 로딩 대기)
- 오프셋: `--nav-h`(68px) + 16px 여백

### 모바일 내비게이션
- `.nav-link` (텍스트): 항상 페이지 이동 (`e.preventDefault()` 없음)
- `.nav-chevron` (▾ 버튼): 드롭다운 토글만 담당
- 다른 드롭다운 열리면 이전 것 자동 닫힘
- 드롭다운 링크 클릭 시 모바일 메뉴 자동 닫힘

### 접근성 구조
- 모든 HTML: `<body>` 첫 자식 = `<a href="#main-content" class="skip-link">본문으로 바로가기</a>`
- 모든 HTML: `<nav>` 뒤 ~ `<footer>` 앞 = `<main id="main-content">...</main>`
- `:focus-visible` 스타일 — style.css Accessibility 섹션 참조

### 중복 ID 금지
- `about.html` 섹션 태그에 `id="philosophy"` 이미 있음
- `ClergyRenderer._philosophy()` 내부 div에 동일 ID 추가 금지
- `videos.html` 페이지에서 id="media-full" 사용

### 새 페이지 렌더러 추가 시 유의사항
1. `app.js`에 `const PageNameRenderer = { render() { ... } }` 정의
2. 해당 페이지에 `<div id="page-name-full"></div>` 마크업 준비
3. `App.init()` 메서드에서 조건부로 렌더러 호출
   - 페이지별 렌더러는 해당 HTML 페이지에서만 실행 (예: `if (document.getElementById('media-full'))`)
4. `data.js`의 `navigation` 배열에 새 메뉴 항목 추가
5. 첫 화면 규칙(`tests/heroLayout.test.js`): `page-hero` 안에 제목과 한 줄 소개만 둔다(그림 없음). 형제 페이지 탭은 첫 화면 바로 아래에 두고, 탭 이름과 순서는 상단 메뉴와 맞춘다
6. ARCHITECTURE.md와 docs/ 작업 지시서 동기화

### Git 워크플로
```bash
git fetch origin main
git checkout -b claude/작업명 origin/main
# 작업 후
git add 파일
git commit -m "설명"
git push -u origin claude/작업명
# PR 생성 → 직접 검토 후 main에 머지
```

### 전례력 자동화 참고
```javascript
// 절기 확인
LiturgicalCalendar.compute()          // 오늘
LiturgicalCalendar.compute(new Date('2026-12-25'))  // 특정일
LiturgicalCalendar.easterDate(2027)   // 부활절 날짜
LiturgicalCalendar.adventStart(2026)  // 대림 1주일
```


## 어린이 예배 소개 (2026-10-18)
- `hopecenter.html` → `HopeCenterRenderer` → `CHURCH_DATA.hopeCenter`(교회 제공 소개문 2026-10-21). 구성: 첫 화면 일러스트(`images/hero/hopecenter-basket-paper`) → 설립 요약+주방 원본 사진(`kitchenImage`) → 토요일의 나눔 3단계 → 걸어온 길 → 비전 → 함께하기(총무는 `officers`의 `희망터 총무`에서 파생). 사진 `images/hopecenter/`(배달 사진은 받는 분 얼굴·주소 표지판이 보이지 않게 잘라 씀). 검색 색인은 `_extractContent`에서 data로 추출.
- `children.html` → `ChildrenRenderer` → `CHURCH_DATA.childrenWorship`. 예배와 기도 하위 메뉴와 기존 어린이 예배 카드에서 연결. 하단에서 `smallgroup.html#parents`(어린이 예배 양육자모임)로 연결.
- 사용자가 제공한 소개문, 활동 사진 4장, 예수님과 어린이 그림을 사용. 사진 날짜·참여 연령 등 미확인 사실은 추가하지 않음.
- 시간과 영성체 안내는 `worship.main`의 어린이 예배 항목에서 파생. 장소는 교육관. 첫 화면 한 줄은 `childrenWorship.heroLead`(홈 카드의 `summary`와 따로). 이미지 `images/children/`, 반응형 스타일 `.children-*`.
