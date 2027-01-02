/**
 * [ChurchData] Single source of truth
 * SOLID: Single Responsibility — 모든 콘텐츠 데이터만 담당
 */

/**
 * 전례력 계산 — 부활절(Meeus/Jones/Butcher) 기준으로 절기와 색을 산출.
 * 대한성공회 기도서 절기 색 기준.
 */
const LiturgicalCalendar = (() => {
    function easterDate(year) {
        const a = year % 19;
        const b = Math.floor(year / 100);
        const c = year % 100;
        const d = Math.floor(b / 4);
        const e = b % 4;
        const f = Math.floor((b + 8) / 25);
        const g = Math.floor((b - f + 1) / 3);
        const h = (19 * a + b - d - g + 15) % 30;
        const i = Math.floor(c / 4);
        const k = c % 4;
        const l = (32 + 2 * e + 2 * i - h - k) % 7;
        const m = Math.floor((a + 11 * h + 22 * l) / 451);
        const month = Math.floor((h + l - 7 * m + 114) / 31);
        const day = ((h + l - 7 * m + 114) % 31) + 1;
        return new Date(year, month - 1, day);
    }
    function addDays(date, days) {
        const d = new Date(date);
        d.setDate(d.getDate() + days);
        return d;
    }
    function startOfDay(date) {
        return new Date(date.getFullYear(), date.getMonth(), date.getDate());
    }
    function baptismOfLord(year) {
        // 주의 세례주일 = 공현일(1/6) 후 첫 주일. 성탄절기는 이 주일 전까지다(기도서 교회력).
        const jan6 = new Date(year, 0, 6);
        return addDays(jan6, 7 - jan6.getDay());
    }
    function adventStart(year) {
        // 대림 1주일 = 성탄절(12/25) 이전의 네 번째 주일
        const dec25 = new Date(year, 11, 25);
        const dec25Day = dec25.getDay(); // 0 = 일요일
        const daysBack = dec25Day === 0 ? 28 : dec25Day + 21;
        return addDays(dec25, -daysBack);
    }

    const SEASONS = {
        advent:    { key: "advent",    name: "대림절",       colorName: "자색", color: "#6b4f8f", colorLight: "#f0eaf7", onColor: "#fff",     symbol: "candle", note: "주님의 오심을 기다리는 시간" },
        christmas: { key: "christmas", name: "성탄절",       colorName: "백색", color: "#b8860b", colorLight: "#fbf3df", ink: "#80600a", onColor: "#1a1a1a", symbol: "star",   note: "말씀이 사람이 되시다"   },
        epiphany:  { key: "epiphany",  name: "공현 후 연중 시기", colorName: "녹색", color: "#4a7038", colorLight: "#eaf0e6", onColor: "#fff",     symbol: "sparkle",   note: "주님이 세상에 드러나심" },
        lent:      { key: "lent",      name: "사순절",       colorName: "자색", color: "#6b4f8f", colorLight: "#f0eaf7", onColor: "#fff",     symbol: "cross",  note: "회개와 절제의 시간"     },
        holyweek:  { key: "holyweek",  name: "성주간",       colorName: "홍색", color: "#c0390f", colorLight: "#fdf2ee", onColor: "#fff",     symbol: "palm",   note: "주님의 수난을 묵상"     },
        easter:    { key: "easter",    name: "부활절",       colorName: "백색", color: "#b8860b", colorLight: "#fbf3df", ink: "#80600a", onColor: "#1a1a1a", symbol: "sunrise",   note: "다시 살아나신 주님"     },
        pentecost: { key: "pentecost", name: "성령강림주일", colorName: "홍색", color: "#c0390f", colorLight: "#fdf2ee", onColor: "#fff",     symbol: "flame",   note: "성령께서 임하시다"      },
        ordinary:  { key: "ordinary",  name: "성령강림 후 연중 시기", colorName: "녹색", color: "#4a7038", colorLight: "#eaf0e6", onColor: "#fff",     symbol: "leaf",   note: "그리스도인의 일상"      }
    };

    // 날짜를 주지 않으면 한국의 오늘로 센다(2026-12-27). 시험은 날짜를 직접 준다
    function compute(today) {
        const kst       = today || new Date(Date.now() + 9 * 3600000);
        const day       = today ? startOfDay(today) : new Date(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate());
        const y         = day.getFullYear();
        const easter    = easterDate(y);
        const ashWed    = addDays(easter, -46);
        const palmSun   = addDays(easter, -7);
        const pentecost = addDays(easter, 49);
        const dec25     = new Date(y, 11, 25);
        const baptism   = baptismOfLord(y);
        const advent    = adventStart(y);

        let season;
        if      (day <  baptism)                       season = SEASONS.christmas; // 1/1 ~ 주의 세례주일 전날
        else if (day <  ashWed)                        season = SEASONS.epiphany;
        else if (day <  palmSun)                       season = SEASONS.lent;
        else if (day <  easter)                        season = SEASONS.holyweek;
        else if (day <  pentecost)                     season = SEASONS.easter;
        else if (day.getTime() === pentecost.getTime()) season = SEASONS.pentecost;
        else if (day <  advent)                        season = SEASONS.ordinary;
        else if (day <  dec25)                         season = SEASONS.advent;
        else                                            season = SEASONS.christmas; // 12/25~12/31

        // 그날의 전례색: 연중 시기라도 주의 세례주일·삼위일체 주일·왕이신 그리스도 주일은 백색(기도서 교회력)
        const t = day.getTime();
        const white = [baptism, addDays(pentecost, 7), addDays(advent, -7)].some(d => d.getTime() === t);
        const dayColor = white
            ? { dayColor: SEASONS.christmas.color, dayInk: SEASONS.christmas.ink, dayColorName: SEASONS.christmas.colorName }
            : { dayColor: season.color, dayInk: season.ink, dayColorName: season.colorName };

        // 표시용 부가 정보
        const yearLabel = `${y}년 ${day.getMonth() + 1}월`;
        return { ...season, ...dayColor, year: y, dateLabel: yearLabel };
    }

    return { compute, easterDate, adventStart, baptismOfLord };
})();

const CHURCH_DATA = {
    info: {
        name: "대한성공회 광명교회",
        subName: "성 디모테오 성당",
        slogan: "모든 생명을 환대하는 교회",
        vision: "하느님 나라를 살아가는 사랑의 공동체",   // 교구 표어(2027년 서울교구 포스터 표기, 부제·말씀은 dioceseMotto)
        motto: "함께 배우고, 함께 돌보는 교회",         // 교회 표어(소개 화면·순서지 공통)
        diocese: "대한성공회 서울교구 서부교무구",
        award: { year: "2023", title: "녹색교회 선정", org: "기독교환경운동연대", href: "greenchurch.html#press", newsUrl: "https://www.newsis.com/view/NISX20230515_0002303502" },
        established: "1990년 2월 11일",
        mapQuery: "대한성공회 광명교회",   // 네이버·카카오 길찾기 검색어
        address: "경기도 광명시 아방리 2길 10",
        addressShort: "경기도 광명시 아방리 2길 10",
        postalCode: "14335",
        addressJibun: "경기도 광명시 노온사동 373-1",
        addressDetail: {
            sido: "경기도",
            sigungu: "광명시",
            eupmyeondong: "노온사동",
            jibun: "373-1",
            road: "아방리 2길 10"
        },
        geo: { latitude: 37.442936, longitude: 126.845818 },
        phone: "02-2686-0091",
        fax: "02-2686-0092",
        email: "bsyg2000@hanmail.net"
    },

    childrenWorship: {
        "eyebrow": "광명교회 어린이 예배",
        "heroAlt": "팔을 벌린 예수님 곁에 모인 어린이들을 그린 그림",
        "welcomeLabel": "시간·장소 보기",
        "visitLabel": "오시는 길",
        "rhythmTitle": "예배에서 하는 일",
        "rhythm": [
            {
                "title": "말씀 듣기",
                "desc": "선생님들과 함께 성서 말씀을 읽고 찬양과 활동으로 이야기를 나눕니다."
            },
            {
                "title": "묻고 이야기하기",
                "desc": "궁금한 점을 자유롭게 묻고 서로 귀 기울여 듣습니다. 함께 노는 시간도 있습니다."
            },
            {
                "title": "영성체",
                "desc": "영성체 시간에는 어른들과 함께 성체를 모십니다. 세례받은 어린이는 모두 성체를 받을 수 있습니다."
            }
        ],
        "storyEyebrow": "활동 모습",
        // 2026-12-30 교회학교에서 받은 대림절 사진과 제목
        "adventTitle": "아이들과 함께한 대림절",
        "adventPhotos": [
            {
                "src": "advent-communion",
                "alt": "영성체 시간에 성작 앞에 선 어린이와 차례를 기다리는 어린이들",
                "caption": "어린이 영성체"
            },
            {
                "src": "advent-gifts",
                "alt": "성탄 구유 앞에 선물을 놓는 어린이와 어른",
                "caption": "성탄 구유의 아기 예수님께 드리는 어려운 이웃들을 위한 선물"
            }
        ],
        "storyTitle": "아이들이 벽에 그린 그림",
        "storyIntro": "아이들이 직접 색을 고르고 붓으로 그렸습니다.",
        "photos": [
            {
                "src": "painting-joy",
                "alt": "붓을 들고 벽화 앞에서 두 팔을 펼친 어린이",
                "caption": "붓을 들고 웃는 아이"
            },
            {
                "src": "painting-together",
                "alt": "여러 색으로 칠한 벽에 붓질하는 어린이",
                "caption": "벽에 색을 칠하는 아이"
            },
            {
                "src": "mural-church",
                "alt": "푸른 하늘과 초록 들판 위에 그린 작은 교회 벽화",
                "caption": "하늘과 들판 위의 교회 그림"
            },
            {
                "src": "mural-angel",
                "alt": "여러 색의 바탕 위에 천사와 교회를 그린 벽화",
                "caption": "천사와 교회를 그린 벽화"
            }
        ],
        "cardTitle": "사제님께 드린 카드",
        "cardIntro": "어린이 예배에 참여하는 아이들이 직접 쓰고 그린 카드를 민숙희 사제님께 드렸습니다.",
        "cardPhotos": [
            {
                "src": "card-presenting",
                "alt": "분홍색 카드를 사제님께 건네는 두 어린이의 뒷모습",
                "caption": "사제님께 카드를 전하는 아이들"
            },
            {
                "src": "card-note",
                "alt": "손글씨와 교회 그림으로 채운 분홍색 카드",
                "caption": "아이들이 쓰고 그린 카드"
            }
        ],
        "joinTitle": "참여 안내",
        "placeLabel": "장소",
        "heroLead": "주일 감사성찬례와 같은 시간에 교육관에서 예배합니다.",
        "place": "교육관",
        // 셋째 주일은 찬양예배 주이자 온 가족 예배라 어린이 예배가 따로 없다(2026-12-19 사제 설명)
        "familyNote": "매월 셋째 주일에는 어린이 예배 없이 온 가족이 함께 예배합니다.",
        "timeLabel": "시간",
        "joinIntro": "궁금한 점은 교회로 문의하시면 안내해 드립니다.",
        "contactLabel": "어린이 예배 문의",
        "parentsIntro": "가정의 신앙 교육을 이야기하고 서로를 위해 기도합니다.",
        "parentsPhoto": {
            "src": "parents-class",
            "alt": "성당에 둘러앉아 사제의 이야기를 듣는 양육자들",
            "caption": "서울교구 선교교육국 한주희 사제 초청 신앙교육 특강"
        },
        "parentsScheduleLabel": "일정",
        "parentsPlaceLabel": "장소",
        "parentsPlace": "교회 내 소모임 공간",
        "parentsAudienceLabel": "대상",
        "parentsAudience": "어린이 예배에 자녀를 보내는 양육자라면 누구나",
        "parentsLinkLabel": "양육자모임 안내 보기"
    },

    // 광명 희망터(hopecenter.html) — 소개문은 교회 제공 원문(2026-10-21)
    hopeCenter: {
        // 사진을 같은 이름으로 교체하면 값을 바꿔 브라우저 캐시를 무효화한다
        imageVersion: "20261128",
        title: "광명 희망터",
        summary: "지역의 소외된 이웃과 나눔을 이어 갑니다.",
        intro: "광명교회는 2004년 3월 부설기관 광명 희망터를 세웠습니다. 하느님의 사랑을 실천하고 이웃의 필요에 귀 기울이려는 뜻이었습니다.",
        kitchenImage: { src: "kitchen", alt: "희망터 주방에서 고개 숙여 기도하는 봉사자 세 사람", width: 1440, height: 665 },
        facts: [
            { label: "설립", value: "2004년 3월" },
            { label: "지원", value: "10가정" },
            { label: "활동", value: "매주 토요일" }
        ],
        weeklyTitle: "토요일의 나눔",
        weeklyIntro: "광명 희망터는 매주 토요일 홀로 사는 어르신과 장애인 가정 등 10가정에 반찬을 전합니다.",
        steps: [
            { title: "한자리에 모입니다", desc: "봉사자들이 희망터 주방에 모입니다.", image: { src: "prayer", alt: "주방 조리대 앞에서 두 손을 모으고 기도하는 봉사자들" } },
            { title: "반찬을 만듭니다", desc: "이웃 가정에 드릴 반찬을 정성껏 준비합니다.", image: { src: "dishes", alt: "용기에 나누어 담은 오이부추무침과 양념장에 담근 달걀" } },
            { title: "가정에 전합니다", desc: "만든 반찬을 각 가정에 직접 배달합니다.", image: { src: "handoff", alt: "봉사자가 이웃에게 반찬 봉투를 건네는 모습" } }
        ],
        // 희망터에 붙어 있는 기도문을 글자 그대로 옮겼다(2026-12-30 교우 요청). 제목 「배달 할」의 띄어쓰기만 바로잡았다
        prayersTitle: "희망터의 기도",
        prayers: [
            {
                title: "음식을 만들 때 하는 기도",
                text: "생명의 하느님, 우리가 하느님의 살리심의 능력을 배워서 이웃과 함께 나눌 음식을 만듭니다. 우리는 음식을 만들지만 하느님께서는 이 음식에 사랑과 치유의 능력을 더하여 주셔서 우리 이웃들이 이 음식을 먹고 더 건강하며 행복할 수 있게 해주소서.",
                closing: "예수님의 이름으로 기도합니다."
            },
            {
                title: "배달할 때의 기도",
                text: "사랑의 하느님, 이제 이 음식을 이웃에게 전하고자 합니다. 우리는 이 음식을 전달할 뿐이지만 하느님께서는 배달하는 사람과 받는 사람 사이를 사랑으로 연결하여 주시고, 주님의 사랑을 이어가는 충실한 제자로 삼아주소서. 그리고 이 음식을 배달하는 과정을 안전하게 보호하여 주소서.",
                closing: "예수님의 이름으로 기도합니다."
            }
        ],
        historyTitle: "걸어온 길",
        historyIntro: "광명 희망터가 그동안 해 온 일입니다.",
        historyImage: { src: "delivery", alt: "나눔 물품 상자를 가득 실은 차량 앞에 선 봉사자 세 사람", caption: "나눔 물품을 싣고" },
        programs: [
            { title: "노인 일자리 사업", icon: "people" },
            { title: "노숙인 급식 사업", icon: "bowl" },
            { title: "독거노인 반찬 지원 사업", icon: "dish" }
        ],
        vision: "광명 희망터는 앞으로도 이웃의 이야기에 귀 기울이고 필요한 도움을 나누겠습니다.",
        joinTitle: "함께하기",
        joinIntro: "희망터 활동은 교우 여러분의 봉사와 봉헌으로 이어집니다. 기도로도 함께하실 수 있습니다.",
        officerRole: "희망터 총무",
        contactLabel: "희망터 문의",
        givingLabel: "헌금 안내"
    },

    ui: {
        copyAddress: { success: "복사됨", failure: "주소를 선택했습니다. 길게 누르면 복사하실 수 있습니다." },
        copyAccount: { success: "복사됨", failure: "계좌번호를 선택했습니다. 길게 누르면 복사하실 수 있습니다." }
    },

    // 홈(index.html) 전용 문구 — 예배 시간·위치 등 사실 정보는 info/worship에서 파생
    home: {
        explore: { title: "광명교회 둘러보기" },
        endLinks: [
            // 「성무일과」는 다른 칸과 같은 모양으로 앱을 바로 연다. 엠마우스 칸 자리를 대신한다(2027-01-02 사용자 지시)
            // 홈 위쪽에 없는 쪽만 고른다(2026-12-25 사용자 선택): 알아보기, 함께하기, 교회의 일상 순서.
            // 공동체는 희망터를 다시 보여 주는 쪽이라 뺐다. 영상은 전체 메뉴와 푸터 유튜브로 간다
            { label: "성공회란?", href: "about.html#what-is-anglican", icon: "church" },
            { label: "자주 묻는 질문", href: "faq.html", icon: "question" },
            { label: "성무일과", href: "daily-office/", icon: "book" },
            { label: "광명 희망터", href: "hopecenter.html", icon: "sprout" },
            { label: "교회력", href: "sundays.html", icon: "calendar" },
            { label: "사진 갤러리", href: "gallery.html", icon: "camera" }
        ],
        bulletinLabel: "주보 보기",
        heroWhen: "주일 예배",
        about: {
            // 홈에 사람과 예배의 모습을 한 장 둔다(2026-12-25 사용자 선택). 원본은 사진 갤러리의 「예배와 기도」다
            photo: { src: "images/home/outdoor-eucharist", alt: "숲속에서 드리는 감사성찬례" },
            title: "광명교회",
            // 확인된 연도만 크게(교회 설립 info.established, 희망터 hopecenter.intro, 녹색교회 award.year). 2026-12-12 발도르프 시안
            facts: [
                { value: "1990", label: "교회 설립" },
                { value: "2004", label: "광명 희망터 설립" },
                { value: "2023", label: "녹색교회 선정" }
            ],
            items: [
                { title: "녹색교회", summary: "생태 보전을 신앙의 과제로 삼습니다.", href: "greenchurch.html" },
                { title: "함께하는 식사", summary: "주일 예배 후에는 채식 위주의 식사를 나눕니다.", href: "greenchurch.html#vegan" }
            ],
            more: "교회 소개 보기"
        },
        worship: {
            title: "예배 안내",
            visitLabel: "오시는 길",
            more: "예배와 기도 보기",
            // 처음 오는 분 안내는 홈에 카드로 펼치지 않고 한 줄로 예배 페이지에 보낸다(중복 정리, 2026-12-12)
            firstTime: { title: "처음 예배에 참여할 때", summary: "예배 순서와 영성체를 미리 보실 수 있습니다.", href: "worship.html#firsttime" },
            phoneLabel: "전화하기",
            // 주일이 아닌 날의 예배. until 날짜(한국 시각)가 지나면 홈에서 저절로 빠진다(2026-12-22). 문구는 그 주 주보와 같게 쓴다
            noticeTitle: "성탄 예배",   // 첫 화면 버튼 아래 한 줄. 시각은 notices의 when을 이어 쓴다
            notices: [
                { title: "성탄 밤 감사성찬례", summary: "12월 24일(목) 저녁 8시", when: "24일(목) 저녁 8시", href: "bulletin.html#bulletin-news-2026-12-20", until: "2026-12-24" },
                { title: "성탄 대축일 감사성찬례", summary: "12월 25일(금) 오전 11시", when: "25일(금) 오전 11시", href: "bulletin.html#bulletin-news-2026-12-20", until: "2026-12-25" },
                // hero: 첫 화면 한 줄의 제목. 앞선 안내(성탄)가 끝나면 이어서 뜬다. 자세한 내용은 visit.move
                { title: "새 성당으로 이전합니다", summary: "1월 10일(주일)부터 부천시 소사구 연동로 109", when: "1월 10일(주일)부터", hero: "새 성당으로 이전합니다", href: "visit.html#new-church", until: "2027-01-24" }
            ]
        },
        sermon: { title: "최근 설교", more: "설교와 강연 보기" },
    },

    anglican: {
        what: {
            title: "성공회",
            paras: [
                "성공회(聖公會)는 '거룩하고 공번된(보편적인) 교회'라는 뜻입니다. 16세기 잉글랜드 종교개혁에 뿌리를 둡니다. 가톨릭의 전례 전통과 개신교의 성서 중심 신앙을 함께 품는 <strong>'중도의 길(Via Media)'</strong>을 걸어왔습니다.",
                "오늘날 성공회는 165개국에 신자 약 8,500만 명이 있는 세계 공동체입니다. 신경으로 같은 신앙을 고백하면서 서로 다른 생각을 존중합니다. 한 지도자에게 권위를 몰아주지 않습니다. <strong>말씀과 성찬</strong>을 신앙의 중심에 둡니다."
            ],
            pillars: [
                { icon: "book", title: "성서", desc: "하느님의 말씀인 성서는 신앙과 삶의 최고 권위입니다. 예배마다 구약·서신서·복음서를 함께 봉독합니다." },
                { icon: "bulb", title: "이성", desc: "하느님이 주신 이성으로 말씀을 해석하고, 그 신앙을 일상에서 실천합니다." },
                { icon: "pillar", title: "전통", desc: "초대교회부터 이어 온 사도적 전통과 2,000년 동안 쌓인 공동체의 지혜를 신앙의 길잡이로 삼습니다." }
            ],
            pillarNote: "이 '세 기둥'은 흔히 16세기 신학자 리처드 후커(Richard Hooker, 1554~1600)에게서 비롯되었다고 합니다. 후커는 성서를 첫째로, 이성을 둘째로, 교회의 목소리(전통)를 셋째로 따라야 한다고 가르쳤습니다.",
            mission: {
                title: "성공회 선교정신",
                intro: "성공회는 그리스도를 따르는 선교 공동체입니다. ‘교회의 선교는 그리스도의 선교(The Mission of the Church is the Mission of Christ)’라고 고백합니다.",
                marks: [
                    { num: "01", ko: "하느님 나라의 기쁜 소식을 전합니다.", en: "To proclaim the Good News of the Kingdom" },
                    { num: "02", ko: "새 신자를 가르치고, 세례 주고, 양육합니다.", en: "To teach, baptize and nurture new believers" },
                    { num: "03", ko: "사랑의 섬김으로 이웃의 필요에 응답합니다.", en: "To respond to human need by loving service" },
                    { num: "04", ko: "불의한 사회 구조를 변화시키기 위해 노력합니다.", en: "To seek to transform unjust structures of society" },
                    { num: "05", ko: "창조질서를 보전하며, 지구 생명의 회복과 유지에 힘씁니다.", en: "To strive to safeguard the integrity of creation and sustain and renew the life of the earth" }
                ],
                note: "성공회 선교정신(The Five Marks of Mission)은 세계성공회가 함께 따르는 선교 원칙입니다. 세계성공회협의회(Anglican Consultative Council)와 람베스 회의(Lambeth Conference)가 이를 확인했습니다."
            }
        },
        korea: {
            title: "대한성공회",
            founded: "1890",
            paras: [
                "1890년 영국 성공회 선교사 고요한(찰스 존 코프) 주교가 한국에 도착하면서 대한성공회의 역사가 시작되었습니다. 선교 초기부터 병원과 학교를 세워 의료와 교육에도 힘써 왔습니다.",
                "일제강점기와 민주화 시기에도 사회적 책임을 다해 왔습니다. 오늘날에도 선교·교육·사회복지 분야에서 활동하고 있습니다."
            ],
            highlights: [
                { icon: "church", text: "서울·대전·부산 3개 교구, 전국 130여 교회" },
                { icon: "cap", text: "성공회대학교 등 교육·사회 사업 운영" },
                { icon: "globe", text: "세계성공회공동체(Anglican Communion) 정식 회원 교회" },
                { icon: "scales", text: "2001년 여성 사제 서품 시작, 사회 정의와 인권 옹호" }
            ],
            ionaLink: {
                label: "강화 아이오나 순례길",
                desc: "대한성공회 선교의 모태가 된 강화를 걷는 순례길 이야기",
                url: "https://iona-ganghwa.com/25"
            },
            incheonLink: {
                label: "인천 내동교회와 랜디스 박사의 삶",
                desc: "개항장 거리의 성공회 내동교회와 '인천의 슈바이처' 랜디스 박사 이야기",
                url: "https://www.incheontoday.com/news/articleView.html?idxno=210910"
            },
            cathedralLink: {
                label: "정동 서울주교좌성당과 6·10민주항쟁 진원지",
                desc: "1987년 6월 10일 국민대회가 열린 성당과 성공회 이야기",
                url: "https://www.mindlenews.com/news/articleView.html?idxno=10937"
            }
        }
    },

    logo: {
        title: "교회 로고",
        // 이 섹션은 BI 문서(ziniz design)를 사실대로 보인다. 색은 원안, 풀이와 순서는 4쪽, 조합은 6쪽. 하트의 성령과 G의 녹색은 작가와 나눈 이야기를 홈페이지팀이 더했다(2026-12-24). 문서에 색의 뜻은 없어 어디에 쓴 색인지만 적는다
        church: {
            lead: "은혜와 사랑으로 모든 생명을 환대하는 교회",
            desc: [
                "네 가지 상징을 하나의 방패 안에 통합하여, 신앙의 전통 위에서 사랑과 환대의 가치를 실천하는 광명교회의 정체성을 표현하였습니다."
            ],
            elements: [
                { mark: "cup", label: "성찬의 잔", desc: "그리스도의 희생과 생명의 나눔을 상징합니다." },
                { mark: "cross", label: "십자가", desc: "구원과 믿음의 중심을 상징합니다." },
                { mark: "heart", label: "하트", desc: "모든 생명을 품는 그리스도의 사랑과 비둘기처럼 내리신 성령을 의미합니다." },
                { mark: "g", label: "G", desc: "광명교회의 이름과 녹색(Green), 은혜(Grace), 영광(Glory), 복음(Gospel), 선함(Goodness)을 담고 있습니다." }
            ],
            colors: [
                { name: "주홍", hex: "#F14624", desc: "성찬의 잔과 하트" },
                { name: "연두", hex: "#59C134", desc: "G와 십자가" }
            ],
            variants: [
                { type: "horizontal", label: "가로형" },
                { type: "vertical", label: "세로형" }
            ]
        },
        // 홈페이지 상단 로고의 절기별 색. BI 문서의 내용이 아니라 홈페이지 운영 설명이라 따로 둔다(2026-12-25). key의 색은 app.js SEASON_SHIELDS
        seasons: {
            title: "절기마다 달라지는 로고",
            desc: "홈페이지 맨 위 로고는 교회력에 맞춰 색이 바뀝니다. 주의&nbsp;세례주일·삼위일체&nbsp;주일·왕이신 그리스도 주일에는 성탄절과 같은 색을 씁니다.",
            items: [
                { key: "christmas", names: ["성탄절", "부활절"] },
                { key: "ordinary", names: ["연중 시기"] },
                { key: "lent", names: ["대림절", "사순절"] },
                { key: "holyweek", names: ["성주간", "성령강림주일"] }
            ]
        }
    },

    ministerSection: {
        categories: [
            { id: "성직자", title: "성직자" },
            { id: "사역자", title: "사역자", note: "세례받은 모든 신자는 일상에서 사제직을 살아가며 교회와 세상을 섬깁니다." },
            { id: "교회위원", title: "교회위원" }
        ]
    },

    clergy: [
        {
            category: "성직자",
            name: "민숙희(마가렛)",
            title: "관할사제 · 서울교구 서부교무구 총사제",
            photo: "images/clergy/priest-portrait-clear-1254.webp",
            photoThumb: "images/clergy/priest-portrait-clear-450.jpg",
            ordained: "2005년 서품",
            quote: "교회는 모든 이를 위해 존재해야 하며, 그 누구도 소외되어서는 안 됩니다.",
            desc: "성공회대학교 신학과(1988학번)를 졸업하고 2005년 사제로 서품되었습니다. 2025년 2월 서울교구 최초의 여성 총사제로 임명되었습니다. 성평등과 생태 존중을 지향하며 광명교회를 섬기고 있습니다.",
            get contact() { return CHURCH_DATA.info.email; },
            bio: {
                milestones: [
                    { year: "1988", text: "성공회대학교 신학과 입학" },
                    { year: "1998", text: "서울교구 신학대학원 성직과정 입학 — 교구 여성 성직 과정생", first: true },
                    { year: "2002", text: "부제 서품" },
                    { year: "2005", text: "사제 서품" },
                    { year: "2006", text: "동두천교회 보좌사제 — 서울교구 여성 사목자 일반교회 단독 사목", first: true },
                    { year: "—", text: "동두천·성북 나눔의집 원장 역임 — 서울교구 첫 여성 원장", first: true },
                    { year: "2014", text: "강화 송산교회 관할사제 부임 — 서울교구 첫 여성 관할사제", first: true },
                    { year: "2025", text: "서울교구 서부교무구 총사제 임명 — 교구 여성 총사제", first: true },
                    { year: "2026", text: "서울교구 첫 여성 성직자원 의장 선출", first: true }
                ],
                roles: [
                    "서울교구 청년연합회장(전, 1996)",
                    "대한성공회 제2대 여성국장(전)",
                    "관구 윤리위원회 위원(전)",
                    "대한성공회 여성 성직자회 회장(전)",
                    "서울교구 성직자원 의장(현)",
                    "대한성공회 정의평화사제단 회장(현)",
                    "성공회대학교 동물권리 과정 수강(현)"
                ],
                externalRoles: [
                    "한국기독청년연합회(EYCK) 서울지회장(전)",
                    "한국기독교교회협의회(NCCK) 여성위원장(전)",
                    "NCCK 종교간대화위원회 위원장(전)",
                    "한국교회 인권센터 부이사장(현)"
                ],
                ministryNote: "대한성공회에서 처음으로 반려동물 축복식을 시작해 지금까지 이어 오고 있습니다. 유기견 보호소 봉사와 수의사 초청 강연 같은 생명 사역도 함께합니다. '경계 없는 교회, 모든 생명에게 열린 교회, 차별과 혐오에 맞서는 교회'가 민숙희 사제가 지향하는 사목 방향입니다. 2026년 CBS 인터뷰에서는 예수님께는 낯선 이가 없었다고 말했습니다. 우리도 그 예수님을 따라 낯선 이에게 먼저 다가가자고 당부했습니다.",
                source: {
                    title: "《여성들이 함께 길을 내고 걷는 우리들의 사제》",
                    author: "대한성공회 전국여성성직자회",
                    publisher: "성공회출판사",
                    year: "2021"
                }
            }
        },
        {
            category: "성직자",
            name: "이남호(사도요한)",
            title: "협동사제",
            photo: "images/clergy/lee-namho-portrait.webp",
            photoThumb: "images/clergy/lee-namho-portrait-450.jpg",
            ordained: "2013년 서품",
            quote: "목회와 상담의 공통 원칙은 공감이며, 타인의 아픔에 공감하는 것은 주님이 주시는 능력입니다.",
            desc: "문학·신학·상담심리·동양철학을 두루 공부한 성공회 사제입니다. 35세에 늦깎이로 신학의 길에 들어서 사제 서품을 받았습니다. 마포들음교회에서 상담센터를 운영하는 등 사목과 상담을 접목해 왔습니다. 현재 광명교회 협동사제로 섬기고 있습니다.",
            contact: "",
            kyoboUrl: "https://www.aladin.co.kr/m/mproduct.aspx?itemid=287238568",
            blogUrl: "https://m.blog.naver.com/brave9955",
            bio: {
                milestones: [
                    { year: "—", text: "서울 출생, 서대문·은평 지역에서 성장 — 충암초·중학교, 명지고등학교 졸업" },
                    { year: "—", text: "연세대학교 불어불문학과 졸업, 직장인으로 생활" },
                    { year: "1999", text: "성공회대학교 신학과 편입(만 35세) — 늦깎이로 사제의 길을 선택" },
                    { year: "2001", text: "성공회대학교 졸업, 성공회대학교 신학대학원 입학(만 37세)" },
                    { year: "2003", text: "성공회대학교 신학대학원 졸업" },
                    { year: "2005", text: "부제 서품" },
                    { year: "2007", text: "가톨릭대학교 상담심리대학원 입학" },
                    { year: "2009", text: "가톨릭대학교 상담심리대학원 졸업(상담심리학 석사)" },
                    { year: "2010", text: "상담심리사 자격 취득" },
                    { year: "2011", text: "동방문화대학원대학교 입학" },
                    { year: "2013", text: "사제 서품" },
                    { year: "2020", text: "동방문화대학원대학교 졸업(주역·명리학 철학박사)" },
                    { year: "—", text: "성공회 살림터(노숙위기가정 보호시설) 소장" },
                    { year: "—", text: "마포들음교회 관할사제 — 교회 내 들음상담센터 개설·운영" },
                    { year: "—", text: "성공회대학교·한겨레문화센터 강의" },
                    { year: "현재", text: "옹진 재가노인지원서비스센터장, 광명교회 협동사제" }
                ],
                roles: [
                    "성공회 살림터 소장(전)",
                    "성공회대학교 강사(전)",
                    "한겨레문화센터 강사(전)",
                    "마포들음교회 들음상담센터 운영(전)",
                    "옹진 재가노인지원서비스센터장(현)",
                    "광명교회 협동사제(현)"
                ],
                ministryNote: "부제 시절 '사람에 대한 이해가 부족하다'고 느낀 것이 상담심리를 공부한 계기가 되었습니다. 마포들음교회는 평일에는 상담센터로, 주일에는 예배당으로 쓰였습니다. 이남호 사제의 사목은 아픈 마음을 공감으로 돌보는 일과 떼어 놓을 수 없습니다. 저서 『기독교, 명리학과 만나다』는 신앙과 동양적 성찰이 만나는 지점을 탐구한 책입니다."
            }
        }
    ],

    // 평신도 임원진 — 이름(세례명) 형식, 교회위원은 가나다순. term은 선출직 임기(별정직·사역자는 생략). category는 ministerSection.categories와 매칭
    officers: [
        { category: "교회위원", role: "신자회장",   term: "2026.9~2028.9", members: ["이문희(니콜라)"] },
        { category: "교회위원", role: "사제회장",   term: "2026.9~2028.9", members: ["박종미(수산나)"] },
        { category: "교회위원", role: "교회위원",   term: "2026.9~2028.9", members: ["나영숙(엘리사벳)", "박경준(프란시스)", "박광식(암브로스)", "윤상돈(베드로)"] },
        { category: "교회위원", role: "건축위원장", members: ["정순진(디모데오)"] },
        { category: "교회위원", role: "희망터 총무", members: ["신효심(베로니카)"] },
        { category: "사역자",   role: "신자 사역자", members: ["정동숙(엘리사벳)", "박종미(수산나)"] }
    ],

    bishop: {
        sectionTitle: "서울교구장",
        name: "김장환(엘리야)",
        title: "제7대 서울교구장 주교 · 대한성공회 의장주교",
        diocese: "대한성공회 서울교구",
        ordained: "2024년 9월 26일 성품 및 승좌",
        photo: "images/clergy/bishop-portrait.webp",
        photoThumb: "images/clergy/bishop-portrait-450.jpg",
        // 약력 출처: KMC뉴스(2024-04-19), 성공회신문 인터뷰(2024-04-23), 아시아투데이(2026-06-15)
        desc: "1964년에 태어나 서강대 불어불문학과를 졸업했습니다. 1998년 사제 서품을 받고 수원·오산세마대·분당·대학로교회에서 사목했습니다. 2024년 9월 26일 서울주교좌성당에서 제7대 서울교구장에 승좌했습니다. 2026년 6월 전국의회에서 만장일치로 대한성공회 의장주교로 선출되었습니다.",
        quote: "사제가 살아야 교회가 삽니다.",
        direction: [
            "선출 직후 성공회신문 인터뷰에서 사제들을 북돋는 일에 전념하겠다고 말했습니다. 사제의 책임과 역량을 길러야 하고 교구의 변화도 선교를 향해야 한다고 밝혔습니다.",
            "취임사에서는 '사도성을 회복하는 성공회'를 강조했습니다. 세계성공회 선교정신에 따라 기도하고 복음을 선포하는 데 전념하겠다고 밝혔습니다."
        ],
        bio: {
            milestones: [
                { year: "1986", text: "서강대 불어불문학과 졸업" },
                { year: "1995", text: "성공회 사목신학연구원 졸업" },
                { year: "1996", text: "부제 서품" },
                { year: "1998", text: "사제 서품 · 수원교회 보좌사제" },
                { year: "2001", text: "동수원교회(현 오산세마대교회) 관할사제" },
                { year: "2015", text: "서울교구 선교국장 · 교육훈련국장" },
                { year: "2017", text: "분당교회 관할사제" },
                { year: "2020", text: "서울교구 강남교무구 총사제" },
                { year: "2022", text: "대학로교회 관할사제" },
                { year: "2024", text: "제7대 서울교구장 주교 성품 · 승좌" },
                { year: "2026", text: "대한성공회 의장주교 선출" }
            ],
            roles: ["서울교구장", "대한성공회 의장주교"],
            externalRoles: ["대한성서공회 이사", "한국교회환경연구소 이사"]
        },
        sources: [
            { label: "성공회신문 인터뷰", url: "http://www.skhnews.or.kr/news/articleView.html?idxno=634" },
            { label: "KMC뉴스", url: "http://www.kmcnews.kr/news/articleView.html?idxno=16355" },
            { label: "아시아투데이", url: "https://www.asiatoday.co.kr/kn/view.php?key=20260615010005229" }
        ],
        note: "광명교회는 대한성공회 서울교구 소속 교회입니다."
    },

    // 2027년 서울교구 교구 표어 포스터 원문(부제·말씀). 표어 자체는 info.vision.
    // 말씀은 공동번역 개정판 요한 13:35와 같은 글이다.
    dioceseMotto: {
        year: "2027",
        theme: "작은 모임, 깊어지는 사랑, 넓어지는 하느님 나라",
        verse: { text: "너희가 서로 사랑하면 세상 사람들이 그것을 보고 너희가 내 제자라는 것을 알게 될 것이다.", ref: "요한 13:35" }
    },

    philosophy: {
        title: "우리가 지향하는 교회",
        intro: [
            "광명교회는 모든 존재가 존중받는 공동체를 지향합니다. 모든 이가 평등하게 참여하고 누리는 교회, 모든 생명이 보호받는 생태적 성소가 되고자 합니다.",
            "장애인·성소수자·이주노동자·어린이와 노인, 그리고 동물까지 하느님의 모든 피조물을 가리지 않고 환대합니다."
        ],
        searchWords: "교구 표어 교회 표어 함께 배우고 함께 돌보는 교회 녹색교회 열린 교회 평등한 공동체 전례 전통 성찬 주일 애찬 비건 환대 광명 희망터 동물복지",
        closing: "광명교회는 신앙과 일상, 사람과 이웃이 이어지는 열린 공동체입니다."
    },

    // 교회 연혁 — 출처: 교회 제공 「대한성공회 광명교회 연혁」 PDF(2026-10-21). 인쇄된 문구 그대로(띄어쓰기만 교정)
    history: {
        title: "교회 연혁",
        sub: "1989년 교회 개척을 다짐한 때부터 오늘까지 광명교회가 걸어온 길입니다.",
        // key: true 항목만 먼저 보이고, 버튼으로 전체 연혁을 펼친다
        moreLabel: "전체 연혁 보기",
        lessLabel: "핵심만 보기",
        items: [
            { year: "1989", date: "4월 2일", text: "영등포교회 위원회에서 교회개척기금 1천만 원을 마련하여 광명지역 교회 개척을 다짐", key: true },
            { year: "1989", date: "8월 11일", text: "매주 금요일 광명지역에 거주하는 영등포, 베다교회 교우를 중심으로 각 가정과 연합 구역예배를 철산13단지 이은혜 교우 댁에서 드림" },
            { year: "1989", date: "8월 14일", text: "황주익 베드로, 김정순 요안나 가정에서 매일 저녁 10시에 교회 설립을 위한 작정기도 드림" },
            { year: "1989", date: "9월 27일", text: "광명시 철산3동 463-92 동원빌딩 지하(보증금 1천만 원, 월세 2십만 원) 교회로 계약" },
            { year: "1989", date: "9월 29일", text: "첫 구역예배 9명 참석(인도: 윤병학 마가)", key: true },
            { year: "1990", date: "1월 15일", text: "장창경 베레기아 전도사 부임" },
            { year: "1990", date: "1월 18일", text: "영등포교회 김준배 사무엘 사제와 광명지역 교우 30여 명이 목요 만도(저녁기도)를 드리고 축복식 관련 토의" },
            { year: "1990", date: "2월 10일", text: "관할사제 김근상 바우로 사제 임명" },
            { year: "1990", date: "2월 11일", text: "광명 성 디모테오 성당 축복식 — 집전 김성수 시몬 주교", key: true },
            { year: "1990", date: "10월 15일", text: "관할사제 박찬욱 아브라함 사제, 관리사제 전삼광 세바스찬 사제 임명" },
            { year: "1991", date: "12월 26일", text: "최상석 아타나시오 사제 부임" },
            { year: "1992", date: "5월 3일", text: "광명시 하안동 중심상업지구 3-5, 성보프라자 이전 축복식", key: true },
            { year: "1993", date: "2월 1일", text: "본교회 승격. 관할사제: 김재열 요한 사제", key: true },
            { year: "1994", date: "4월 17일", text: "최상석 아타나시오 사제 관할사제 임명" },
            { year: "1995", date: "11월 12일", text: "광명4동 158-288 성전 이전 축성식(집전: 정철범 마태오 주교)", key: true },
            { year: "1999", date: "11월 28일", text: "이완홍 바나바 사제 부임" },
            { year: "2003", date: "10월 12일", text: "광명시 노온사동 373-1 이전 축성식", key: true },
            { year: "2003", date: "11월 16일", text: "고영돈 베네딕트 사제 부임" },
            { year: "2009", date: "2월 22일", text: "박성순(야고보) 사제 부임" },
            { year: "2012", date: "1월 15일", text: "김태욱 사제 부임" },
            { year: "2013", date: "1월 27일", text: "김영회 사제 부임" },
            { year: "2016", date: "1월 31일", text: "한자천 사제 부임" },
            // 원본 PDF는 「2019년 2월 29일」 — 2019년에는 2월 29일이 없어 일(日)은 확인 전까지 비워 둔다
            { year: "2019", date: "2월", text: "민숙희 사제 부임", key: true },
            // 아래는 PDF 이후의 일. 선정 시기는 언론보도(2023년 5월)와 갤러리 상패 사진 기준. 새 성당 이전은 applyChurchMove가 옮긴 날부터 붙인다
            { year: "2023", date: "5월", text: "한국기독교교회협의회 녹색교회 선정", key: true }
        ]
    },

    // 교회 소개 페이지 — 섹션 둘러보기 내비
    aboutJourney: {
        navLabel: "교회 소개 목차"
    },

    worship: {
        lectionaryError: {
            description: "전례독서를 불러오지 못했습니다. 연결 상태를 확인하신 뒤 다시 시도하시면 됩니다.",
            retry: "다시 불러오기"
        },
        liturgicalSeason: LiturgicalCalendar.compute(),
        currentReadings: {
            week: "성탄 1주일",
            year: "B년",
            date: "2026년 12월 27일",
            note: "주보 기준 · 대한성공회 공동 전례독서에 따릅니다.",
            items: [
                { role: "제1독서", ref: "이사야 61:10-62:3" },
                { role: "시편", ref: "시편 148" },
                { role: "서신서", ref: "갈라디아 4:4-7" },
                { role: "복음", ref: "루가 2:22-40" }
            ]
        },
        nextReadings: {
            week: "공현 대축일",
            year: "B년",
            date: "2027년 1월 3일",
            items: [
                { role: "제1독서", ref: "이사야 60:1-6" },
                { role: "시편", ref: "시편 72편" },
                { role: "서신서", ref: "에페소 3:1-12" },
                { role: "복음", ref: "마태 2:1-6" }
            ]
        },
        main: [
            {
                id: "main",
                href: "#eucharist-order",
                linkLabel: "감사성찬례 순서 보기",
                title: "주일 감사성찬례",
                en: "Holy Eucharist",
                time: "일요일 오전 11:00",
                summary: "말씀과 성찬을 나누는 성공회의 주일 예배입니다."
            },
            {
                id: "children",
                href: "children.html",
                summary: "같은 시간에 교육관에서 예배합니다.",
                linkLabel: "어린이 예배 안내",
                title: "어린이 예배",
                time: "일요일 오전 11:00",
                place: "교육관"
            }
        ],
        guide: "",
        // 처음 온 사람이 뜻부터 알게 쉬운 말로 푼다. 인용은 공동번역 1고린토 11:24(2026-12-31)
        eucharistIntro: [
            "<strong>감사성찬례</strong>는 하느님의 말씀을 듣고 빵과 포도주를 나누며 감사드리는 예배입니다. 성공회 주일 예배의 중심입니다.",
            "예수님은 잡히시던 날 밤에 제자들과 마지막 저녁 식사를 하셨습니다. 그 자리에서 빵과 포도주를 나누어 주시며 이렇게 말씀하셨습니다."
        ],
        eucharistIntroQuote: "“나를 기억하여 이 예를 행하여라.” (1고린토 11:24)",
        eucharistIntroAfter: "교회는 이 말씀을 따라 지금도 함께 모여 빵과 포도주를 나눕니다. 천주교의 '미사', 개신교의 '성만찬'에 해당합니다.",
        liturgy: {
            title: "전례란?",
            paragraphs: [
                "전례는 성직자와 회중이 함께 드리는 예배입니다. 회중은 기도하고 응답하며 참여합니다.",
                "전례(典禮, Liturgy)라는 말은 ‘공동체를 위해 하는 일’을 뜻하는 그리스어 레이투르기아(λειτουργία)에서 왔습니다.",
                "성공회는 초대교회부터 이어 온 말씀의 전례와 성찬의 전례를 중요하게 여깁니다."
            ]
        },
        firstVisit: {
            title: "방문 전 확인",
            travelHeading: "오시는 길",
            timeLabel: "시간",
            placeLabel: "장소",
            durationLabel: "소요 시간",
            duration: "약 1시간",
            childLabel: "어린이 예배",
            sameTimeLabel: "같은 시간",
            addressLabel: "주소",
            mapLink: "지도·길찾기",
            joinTitle: "예배 참여 방법",
            tips: [
                { icon: "people", title: "앉고 서기", text: "예배 중에는 <strong>일어설 때와 앉을 때</strong>가 있습니다. 몸이 불편하시면 앉아 계셔도 됩니다." },
                { icon: "books", title: "주보와 기도서", text: "예배 순서는 <strong>주보</strong>에 나와 있습니다. 응답하실 때는 <strong>자리에 놓인 기도서</strong>를 펴고 함께 읽으시면 됩니다." },
                { icon: "music", title: "성가", text: "성가는 듣기만 하셔도 됩니다. 도움이 필요하시면 옆자리 교우나 안내위원이 도와드립니다." },
                { icon: "paw", title: "반려동물", text: "반려동물과 함께 오셨다면 예배 후 사제님께 강복(축복 기도)을 청하실 수 있습니다." }
            ],
            orderLink: "감사성찬례 순서",
            contactTitle: "문의하기",
            mailLabel: "이메일 문의"
        },
        communion: {
            title: "영성체 안내",
            // 인용은 기도서 269쪽 성체 나눔의 회중 응답(bcp.json)
            intro: [
                "<strong>영성체</strong>는 감사성찬례 중에 빵과 포도주를 받는 일입니다. 이 빵과 포도주는 사제가 감사기도를 드리며 축성한 것입니다.<span class=\"liturgy-gloss\">축성: 기도로 거룩하게 구별하는 일</span>",
                "우리는 이 빵과 포도주를 받으며 그리스도의 몸과 피를 모십니다. 함께 받는 교우들과도 하나가 됩니다. 그래서 빵을 나눌 때 이렇게 응답합니다."
            ],
            introQuote: "“우리는 서로 다르나 한 빵을 나누며 한 몸을 이룹니다.”",
            groups: [
                {
                    title: "세례받으신 분",
                    lead: "성공회의 성찬은 모든 그리스도인에게 열려 있습니다. 교파에 관계없이 <strong>세례받은 그리스도인이라면 누구나</strong> 그리스도의 몸과 피를 모실 수 있습니다.",
                    items: [
                        "제대 앞으로 나와 두 손을 펴고 빵을 받으시면 됩니다.",
                        "받은 빵은 포도주에 찍어 <strong>영하시면 됩니다</strong>.<span class=\"liturgy-gloss\">영하다: 성체를 받아 모시다</span>",
                        "빵과 포도주를 받을 때 \"아멘\"으로 응답하시면 됩니다.",
                        "성찬 받는 방법은 안내위원이 알려 드립니다."
                    ]
                },
                {
                    title: "아직 세례를 받지 않으신 분",
                    lead: "<strong>제대 앞으로 나오시면 강복(축복 기도)을 받으실 수 있습니다.</strong>",
                    items: [
                        "두 손을 가슴에 X자로 모으시면 집전자가 머리에 손을 얹고 강복해 드립니다.",
                        "강복을 받으신 뒤 자리로 돌아가시면 됩니다."
                    ]
                }
            ]
        },
        eucharistOrder: [
            {
                title: "개회예식",
                items: [
                    "입당 성가와 함께 집전자가 입장합니다.",
                    "회중은 모두 일어나 하느님께 예배드릴 준비를 합니다.",
                    "죄를 고백하고 용서를 구합니다."
                ]
            },
            {
                title: "말씀의 전례",
                items: [
                    "제1독서 · 성시(시편) · 제2독서",
                    "복음환호송(<em>\"알렐루야, 알렐루야\"</em>) 후 <strong>복음서를 봉독</strong>하고 설교합니다.",
                    "니케아 신경 또는 사도신경으로 신앙을 함께 고백합니다.",
                    "교회와 세상, 이웃과 자신을 위한 중보기도를 드립니다. 회중은 <em>\"주여, 우리의 기도를 들어주소서.\"</em>로 응답합니다."
                ]
            },
            {
                title: "성찬의 전례",
                items: [
                    "평화의 인사를 나눕니다.",
                    "빵과 포도주, 헌금을 봉헌하고 집전자가 <strong>빵과 포도주를 축성</strong>합니다.",
                    "주님의 기도 후 <strong>영성체</strong> — 그리스도의 몸과 피를 모십니다."
                ]
            },
            {
                title: "파송예식",
                items: [
                    "감사 기도와 강복을 받습니다.",
                    "집전자: <em>\"나가서 주님의 복음을 전합시다 / 평화를 이룹시다 / 사랑을 나눕시다\"</em>",
                    "회중: <em>\"그리스도의 이름으로 아멘.\"</em> — 우리는 세상으로 파송되는 선교사가 됩니다."
                ]
            }
        ],
        spaceGuide: {
            title: "전례 공간 안내",
            items: [
                {
                    icon: "drop",
                    name: "성수대",
                    en: "Holy Water",
                    desc: "예배당 입구에 성수를 담아 둔 곳입니다. 손끝에 성수를 묻혀 십자 성호를 긋고 예배의 자리로 들어섭니다. 세례로 하느님의 백성이 되었음을 기억하는 몸짓입니다."
                },
                {
                    icon: "book",
                    name: "독서대",
                    en: "Ambo · Lectern",
                    desc: "하느님의 말씀을 봉독하고 설교하는 자리입니다. 구약·서신서·복음서가 이곳에서 회중에게 선포됩니다."
                },
                {
                    icon: "chalice",
                    name: "제대",
                    en: "Altar",
                    desc: "감사성찬례의 중심이 되는 거룩한 식탁입니다. 이곳에서 빵과 포도주를 축성하여 그리스도의 몸과 피를 나눕니다. 예배의 가장 거룩한 자리입니다."
                },
                {
                    icon: "tabernacle",
                    name: "성막",
                    en: "Tabernacle",
                    desc: "축성된 성체를 모셔 두는 곳입니다. 병자나 거동이 어려운 교우를 찾아가 성체를 나눌 때 이곳에 모셔 둔 성체를 씁니다."
                },
                {
                    icon: "candle",
                    name: "부활초",
                    en: "Paschal Candle",
                    desc: "부활하신 그리스도의 빛과 새 생명·영생의 소망을 상징합니다. 부활절에 새로 축복하여 밝힙니다. 세례와 장례 예식에서도 함께합니다."
                }
            ]
        },
        resources: [
            {
                icon: "book",
                title: "성공회 기도서",
                desc: "성공회 공동기도서(BCP)를 온라인으로 볼 수 있습니다.",
                url: "https://dulkuka12.github.io/kbcp/"
            },
            {
                icon: "music",
                title: "성가집",
                desc: "예배 성가를 온라인으로 볼 수 있습니다.",
                url: "https://dulkuka12.github.io/khymn/"
            },
            {
                icon: "cross",
                title: "공동번역 성서",
                desc: "성공회 예배에서 봉독하는 공동번역 성서를 볼 수 있습니다.",
                url: "https://viamedia.anglican.kr/"
            }
        ],
        prayer: {
            dailyOfficeIntro: [
                "성무일과는 정해진 시간에 드리는 교회의 공적 기도입니다. \"늘 기도하십시오\"(1데살 5:17)라는 말씀을 따라 초대교회와 수도원 전통에서 이어져 왔습니다.",
                "성공회 기도서에는 하루의 흐름을 따르는 네 가지 기도가 있습니다. 시편과 성서 봉독, 송가와 기도로 이루어집니다.",
                "날마다 같은 기도문을 되풀이하며 말씀을 마음에 새기고 하루의 시간을 거룩하게 구별합니다. 아래 「오늘의 성무일과」에서 시편과 독서로 기도하실 수 있습니다."
            ],
            // 카타리나 선생님이 만든 성무일과 앱(daily-office/). 기도별 주소가 없어 버튼 하나로 연다(2026-12-31)
            dailyOfficeApp: { title: "오늘의 성무일과", desc: "날짜에 맞는 시편과 독서로 네 가지 기도를 드립니다.", action: "기도 드리기", icon: "book", href: "daily-office/", credit: "제작: 변주연 카타리나" },
            dailyOffice: [
                {
                    icon: "sunrise",
                    title: "아침기도",
                    en: "Morning Prayer",
                    desc: "하루를 시작하며 드리는 기도입니다."
                },
                {
                    icon: "sun",
                    title: "낮기도",
                    en: "Noonday Prayer",
                    desc: "하루의 한가운데서 잠시 멈추어 드리는 짧은 기도입니다."
                },
                {
                    icon: "sunset",
                    title: "저녁기도",
                    en: "Evening Prayer",
                    desc: "하루를 마감하며 감사와 참회로 드리는 기도입니다. 성모마리아 송가(마그니피캇)를 드리며 빛이신 그리스도를 찬양합니다."
                },
                {
                    icon: "moon",
                    title: "밤기도",
                    en: "Compline",
                    desc: "수도원 전통에서 비롯된 짧고 고요한 기도입니다. 잠자리에 들기 전에 드립니다."
                }
            ],
            bcp: {
                title: "공동기도서와 성가",
                sections: [
                    {
                        title: "공동기도서(Book of Common Prayer)란?",
                        body: [
                            "토마스 크랜머 캔터베리 대주교가 1549년에 첫 공동기도서를 펴냈습니다. 덕분에 영국의 회중이 자기 나라 말로 예배드릴 수 있게 되었습니다.",
                            "크랜머는 성서와 개신교 교리를 바탕으로 동서고금의 훌륭한 기도문과 예식문을 참고했습니다. 평범한 영국 사람도 가정에서 쓸 수 있게 엮었습니다. 이 책은 영문학의 중요한 자료로도 꼽힙니다.",
                            "성공회는 동방정교회나 로마가톨릭교회처럼 정해진 전례서(예배예식서)에 따라 예배합니다. 그래서 '기도서의 교회'라고도 합니다. 성서와 기도서, 성가는 성공회 신앙생활의 세 기둥입니다.",
                            "기도서에는 전례력(교회력)과 감사성찬례, 세례·견진·혼인·장례 같은 여러 예식이 실려 있습니다. 성무일과(매일기도)와 여러 기도문, 시편집도 담겨 있습니다.",
                            "여러 나라의 성공회는 이를 바탕으로 나라별 특성과 시대 변화를 담은 공동기도서를 펴내고 있습니다. 뉴질랜드 기도서는 원주민인 마오리의 신앙을 잘 담아낸 예로 꼽힙니다."
                        ]
                    },
                    {
                        title: "대한성공회 성가란?",
                        body: [
                            "한국 개신교는 여러 교단이 같은 성경 번역본과 찬송가를 쓰는 경우가 많습니다. 반면 외국의 감리교·침례교·장로교 등은 교단마다 자기 신학을 담은 찬송가를 따로 만들어 씁니다.",
                            "대한성공회도 성공회 전통을 담은 성가집을 따로 씁니다. 1990년판에 이어 2015년에 새 성가집 『성가 2015』를 펴냈습니다. 초대교회 동서방 교부들의 신앙이 담긴 노래와 현대 가톨릭 성가, 한국 개신교 찬송가를 실었습니다. 제3세계 성가와 복음성가도 함께 담았습니다.",
                            "특히 이건용 전 한국예술종합학교 총장의 창작곡과 국악 성가 등 한국 작곡가들의 곡이 즐겨 불립니다."
                        ]
                    }
                ]
            },
            // 주간 기도제목. 서울주교좌성당 주보 「주간 전례와 기도」의 대도에서 세계성공회·서울교구만 옮긴다(2026-12-30 사용자 지시).
            // 주보에 인쇄된 그대로 쓰고, 주교좌성당 기도·집전·설교자·환자 명단은 옮기지 않는다. feasts는 「날짜 및 축일」 칸의 축일이다.
            // 최신 주보의 한 주(월~주일)만 둔다. 매주 예약 작업이 7일을 통째로 바꾼다. 순서는 docs/weekly-prayer.md.
            weekly: {
                title: "세계성공회와 서울교구를 위한 매일 대도(중보기도)",
                note: "굵은 글씨는 세계성공회, 아래는 서울교구 기도입니다.",
                worldLabel: "세계성공회",
                seoulLabel: "서울교구",
                sourceLabel: "서울주교좌성당 주보",
                sourceUrl: "https://www.cathedral.or.kr/main/sub.html?pageCode=17",
                // 이번 주 7일. 새 주보가 들어오면 다음 주 7일을 뒤에 붙이고, 화면은 월요일 0시에 바뀐다(docs/weekly-prayer.md)
                days: [
                    { date: "2026-12-28", feasts: ["사도 성 요한"], world: "아일랜드성공회 데리·래포교구", seoul: "내리교회, 흥왕리교회, 선수리교회, 희망터지역아동센터" },
                    { date: "2026-12-29", feasts: ["죄 없는 아기들의 순교", "토마스 베켓"], world: "방글라데시성공회 다카교구", seoul: "장화리교회, 삼흥리교회, 석포리교회, 옹진노인복지센터" },
                    { date: "2026-12-30", feasts: [], world: "미국성공회 샌디에이고교구", seoul: "성공회대학교 대학교회, 걷는교회, 길찾는교회, 영어회중교회" },
                    { date: "2026-12-31", feasts: ["실베스터", "위클리프"], world: "모잠비크·앙골라성공회 신성한희망교구", seoul: "대한성공회 모든 교회와 기관, 은퇴성직자" },
                    { date: "2027-01-01", feasts: ["거룩한 이름 예수", "세계 평화를 위한 기도일"], world: "파푸아뉴기니성공회 도구라교구", seoul: "김장환 의장주교, 전국의회, 교무원" },
                    { date: "2027-01-02", feasts: ["바실", "나지안조의 그레고리"], world: "나이지리아성공회 도코교구", seoul: "서울교구, 약수동교회, 포천나눔교회, 희년교회, 구로노인종합복지관, 성아어린이집" },
                    { date: "2027-01-03", feasts: ["공현대축일"], world: "케냐성공회", seoul: "대전교구, 도봉교회, 동두천교회, 안중성신은빛마을, 평택서부노인복지관" },
                    { date: "2027-01-04", feasts: [], world: "미국성공회 도미니카공화국교구", seoul: "부산교구, 의정부교회, 일산교회, 행신교회, 남양주시외국인복지센터, 남양주시장애인복지관, 군포시늘푸른복지관" },
                    { date: "2027-01-05", feasts: [], world: "남인도연합교회 도르나칼교구", seoul: "중앙교무구, 대학로교회, 동대문교회, 용산나눔교회, 더불어숲지역아동센터, 마들어린이집" },
                    { date: "2027-01-06", feasts: ["공현일"], world: "아일랜드성공회 다운·드로모어교구", seoul: "노원나눔교회, 성북나눔교회, 파주교회, 종로시니어클럽, 나눔의집협의회, 성공회대학교(성직후보자)" },
                    { date: "2027-01-07", feasts: [], world: "아일랜드성공회 더블린·글렌달로교구", seoul: "강남교무구, 영등포교회, 강남교회, 노원나눔의집, 베드로학교, 여성선교센터" },
                    { date: "2027-01-08", feasts: ["안티오키아의 루시안"], world: "남수단성공회 둑교구", seoul: "강동교회, 성공회출판사, 성북나눔의집" },
                    { date: "2027-01-09", feasts: [], world: "남수단성공회 둑파디에트교구", seoul: "송파교회, 봉천나눔의집, 성공회영성센터, 희망학교" },
                    { date: "2027-01-10", feasts: ["주님세례주일", "연중1주일"], world: "대한성공회", seoul: "분당교회, 성남교회, 성가수도회, 성안나의집, 성보나의집, 인천나눔의집" }
                ]
            }
        }
    },

    community: {
        groups: [
            {
                id: "hopecenter",
                title: "광명 희망터",
                desc: "지역의 소외된 이웃과 함께하는 돌봄 사역",
                icon: "sprout",
                detailUrl: "hopecenter.html"
            },
            {
                id: "emmaus",
                title: "엠마우스 코스",
                desc: "그리스도교 신앙의 기초를 배우는 과정",
                icon: "book",
                detailUrl: "emmaus.html"
            },
            {
                id: "smallgroup",
                title: "소그룹 모임",
                desc: "기도하고 이야기 나누는 작은 모임",
                icon: "people",
                detailUrl: "smallgroup.html"
            }
        ],
        smallgroups: {
            intro: "정해진 교재나 형식은 없습니다. 솔직한 만남이 중심인 작은 모임입니다.",
            groups: [
                {
                    id: "parents",
                    icon: "house",
                    title: "어린이 예배 양육자모임",
                    en: "Sunday School Parents",
                    desc: "아이를 신앙 안에서 키우는 일은 부모 혼자 감당하기 어렵습니다. 어린이 예배에 자녀를 보내는 양육자들이 모입니다. 가정의 신앙 교육을 두고 솔직하게 이야기하고 서로를 위해 기도합니다.",
                    schedule: "매월 셋째 주일 애찬 후",   // 어린이 예배 쪽도 쓴다
                    facts: [
                        { label: "장소", value: "교회 소모임 공간" },
                        { label: "시간", value: "한 시간 안팎" },
                        { label: "대상", value: "양육자라면 누구나" }
                    ],
                    note: "그달의 관심사와 고민을 자유롭게 나눕니다. 모임은 기도와 나눔으로 마칩니다."
                }
            ]
        }
    },

    giving: {
        bankName: "국민은행",
        bank: "2680-100-14008",
        holder: "대한성공회 광명교회",
        report: "분기별로 재정 운영 결과를 투명하게 공개합니다.",
        receiptInfo: "기부금 영수증을 발급해 드립니다. 필요하신 분은 교회 사무실로 문의하시면 됩니다."
    },

    // 오시는 길(visit.html) — {phone}은 info.phone으로 치환
    visit: {
        // 새 성당 이전 안내(2026-12-22). 첫 예배(1월 10일)·주소·층은 홈페이지팀 확인, 24일 입당 감사성찬례·견진성사·축성식은 12월 20일 주보, 지번·우편번호·좌표는 카카오맵·네이버지도 기준.
        // 한국 날짜로 date가 되면 파일 끝의 applyChurchMove가 주소·지도·장소를 저절로 바꾸고 move를 치운다. 옮긴 뒤 정리는 docs/dev-guide.md
        move: {
            date: "2027-01-10",
            title: "1월 10일, 새 성당으로 이전합니다",
            linkTitle: "새 성당으로 이전합니다",   // 맨 위 한 줄. 지금 성당 주소와 길찾기가 먼저 보이게 자세한 안내는 아래에 둔다
            linkWhen: "1월 10일(주일)부터",
            linkMore: "주소 보기",   // 누르면 아래 새 성당 칸으로 내려간다
            imageNote: "새 성당 예상 모습",   // 홈 첫 화면 그림 설명. 옮기는 날부터 저절로 빠진다
            locationTitle: "지금 성당 주소와 연락처",
            transportTitle: "지금 성당 교통·주차 안내",
            newTransportTitle: "새 성당 교통·주차 안내",
            now: "1월 10일 전에는 지금 성당에서 예배합니다.",
            // 날짜는 문장으로 되풀이하지 않고 주소와 같은 줄 모양으로 둔다(2026-12-29 사용자 지적 「레이아웃 어색」)
            schedule: [
                ["첫 예배", "2027년 1월 10일(주일)"],
                ["축성식", "1월 24일(주일) 오후&nbsp;3시&nbsp;30분<br>같은 날 입당 감사성찬례·견진성사 예정"]
            ],
            addressLabel: "새 주소",
            jibunLabel: "지번",
            floorsLabel: "층 안내",
            floors: ["1층 마을거실", "2층 디모테오 성당", "3층 어린이 예배실", "옥상 개인 기도실"],
            mapLabel: "지도에서 새 성당 보기",
            // 희망터 봉사는 2026-12-26에 광명에서 마치고 3월부터 부천 지역에서 다시 시작한다(교회 확인, 2026-12-27). until까지는 소개가 intro, 「활동」 칸이 activity이고, 그 뒤에는 weeklyIntro로 바뀐다
            hope: {
                intro: "광명 희망터 봉사는 부천 지역에서 3월부터 다시 시작합니다.",
                activity: "3월부터 다시",
                until: "2027-02-28",
                weeklyIntro: "광명 희망터는 매주 토요일 부천 지역에서 홀로 사는 어르신과 장애인 가정 등 10가정에 반찬을 전합니다."
            },
            info: {
                mapQuery: "경기도 부천시 소사구 연동로 109",
                address: "경기도 부천시 소사구 연동로 109",
                addressShort: "경기도 부천시 소사구 연동로 109",
                postalCode: "14785",
                addressJibun: "경기도 부천시 소사구 옥길동 481-9",
                addressDetail: { sido: "경기도", sigungu: "부천시 소사구", eupmyeondong: "옥길동", jibun: "481-9", road: "연동로 109" },
                geo: { latitude: 37.47155, longitude: 126.82608 },
                // 새 번호는 2027년 교회 달력, 바꾸는 날은 관할사제 확인(2026-12-28)
                phone: "02-6212-0091",
                fax: "02-6212-0092"
            },
            // 옮긴 날부터 쓰는 문구. 승용차·버스·주차는 그 전에도 「새 성당 교통·주차 안내」 카드에 미리 보인다.
            // 버스 노선·시간은 카카오맵 길찾기 기준(2026-12-22), 주차 장소는 사용자 확인
            after: {
                childrenPlace: "3층 어린이 예배실",
                childrenLead: "주일 감사성찬례와 같은 시간에 3층 어린이 예배실에서 예배합니다.",
                childrenSummary: "같은 시간에 3층 어린이 예배실에서 예배합니다.",
                history: { year: "2027", date: "1월 10일", text: "부천시 소사구 연동로 109 새 성당으로 이전", key: true },
                // 자주 묻는 질문에서 장소가 바뀌는 답(id로 찾아 덮어쓴다). move는 movedNotice.until까지만 보인다
                faq: {
                    move: {
                        q: "교회가 새 성당으로 이전했나요?",
                        a: "네, <strong>2027년 1월 10일(주일)</strong>부터 새 성당에서 예배합니다. 주소는 경기도 부천시 소사구 연동로 109입니다.\n\n버스 노선과 주차 정보는 <a href='visit.html#new-church'>새 성당 안내</a>에서 확인하실 수 있습니다."
                    },
                    elevator: { a: "<strong>네, 엘리베이터가 있습니다.</strong> 계단이 불편하신 분도 2층 성당까지 편하게 오실 수 있습니다." },
                    parking: { a: "부천시 남부수자원생태공원 주차장(연동로 89)에 <strong>무료로 주차하실 수 있습니다.</strong>\n\n버스로 오시는 방법은 <a href='visit.html#parking'>교통·주차 안내</a>에서 확인하실 수 있습니다." },
                    children: { a: "<strong>네, 함께 오셔도 됩니다.</strong> 어린이 예배는 주일 감사성찬례와 같은 시간에 3층 어린이 예배실에서 드립니다. 매월 셋째 주일에는 어린이 예배 없이 온 가족이 함께 예배합니다.\n\n영성체 시간에는 어린이도 어른들과 함께합니다. 자세한 내용은 <a href='children.html'>어린이 예배</a>에서 확인하실 수 있습니다." }
                },
                car: "내비게이션에서 <em class='nowrap'>연동로 89</em>(남부수자원생태공원 주차장)를 검색하시면 됩니다.",
                bus: {
                    stopLabel: "내리는 정류장",
                    stop: "부천남부생태공원입구",
                    trips: [
                        { from: "7호선 천왕역 2번 출구", no: "56-1", type: "green", time: "약 16분" },
                        { from: "1호선 역곡역 남부", no: "99", type: "green", time: "약 19분" },
                        { from: "1호선 오류동역", no: "6614", type: "green", time: "약 26분" }
                    ],
                    note: "걷는 시간을 포함했습니다. 99번은 일요일 배차 간격이 길어 도착 시각을 미리 확인하시면 좋습니다."
                },
                parking: "부천시 남부수자원생태공원 주차장(연동로 89, 무료)을 이용하실 수 있습니다.",
                // 주차장은 성당과 주소가 달라 길찾기를 따로 둔다(2026-12-25)
                parkingMap: { label: "주차장 길찾기", query: "경기도 부천시 소사구 연동로 89" },
                dedication: {
                    title: "1월 24일, 새 성당 축성식",
                    now: "1월 10일(주일)부터 새 성당에서 예배드립니다.",
                    schedule: [["축성식", "1월 24일(주일) 오후&nbsp;3시&nbsp;30분<br>같은 날 입당 감사성찬례·견진성사 예정"]],
                    lead: "옛 성당(광명시 아방리&nbsp;2길&nbsp;10)에서는 예배하지 않습니다."
                },
                // 옛 주소로 가는 분이 없게, 축성식이 지나도 옮겼다는 안내를 until까지 둔다(2026-12-23)
                moved: {
                    title: "새 성당으로 이전했습니다",
                    now: "1월 10일(주일)부터 새 성당에서 예배드립니다.",
                    lead: "옛 성당(광명시 아방리&nbsp;2길&nbsp;10)에서는 예배하지 않습니다."
                },
                movedNotice: { title: "새 성당으로 이전했습니다", summary: "새 주소는 부천시 소사구 연동로 109입니다.", when: "부천시 소사구 연동로 109", hero: "새 성당으로 이전했습니다", href: "visit.html#new-church", until: "2027-02-28" },
                notice: { title: "새 성당 축성식", summary: "1월 24일(주일) 오후 3시 30분", when: "1월 24일(주일) 오후 3시 30분", hero: "새 성당 축성식", href: "visit.html#new-church", until: "2027-01-24" }
            }
        },
        locationTitle: "주소와 연락처",
        transportTitle: "교통·주차 안내",
        labels: { postal: "우편번호", phone: "전화", fax: "팩스", car: "승용차", bus: "버스", parking: "주차" },
        car: "내비게이션에서 <em>대한성공회 광명교회</em> 또는 위 주소를 검색하시면 됩니다.",
        bus: {
            stopLabel: "가까운 정류장",
            stop: "온신초등학교앞",
            routes: [
                { no: "505",  type: "blue" },
                { no: "5627", type: "green" },
                { no: "5633", type: "green" },
                { no: "6637", type: "green" }
            ],
            note: "서울역·구로디지털단지·목동 방면에서 오실 수 있습니다."
        },
        parking: "교회 근처에 무료로 주차할 수 있습니다. 방문 전 교회 사무실에 문의하시면 주차를 안내해 드립니다.",
        note: "※ 네이버 지도·카카오맵에서 <strong>대한성공회 광명교회</strong>로 검색하시면 최단 경로를 확인하실 수 있습니다."
    },

    // 방문자 수: 외부 카운터(Abacus, 가입 불필요)에 저장. baseline은 누적 표시에 더하는 시작 숫자
    // Cloudflare Web Analytics: 주소(호스트)별로 사이트를 따로 만들어 공식·개발 통계를 분리해서 본다.
    // 토큰은 공개 페이지에 그대로 들어가는 값이다(비밀 아님). 목록에 없는 주소(로컬 등)는 집계하지 않는다.
    analytics: {
        beaconSrc: 'https://static.cloudflareinsights.com/beacon.min.js',
        tokens: {
            'gmskh.or.kr': '3660518ce5e240329474e2f4beda75fc',
            'www.gmskh.or.kr': '3660518ce5e240329474e2f4beda75fc',
            'frpsy.github.io': 'f39e147222cc4d21bc89313dead37d0f'
        }
    },

    visitorCounter: {
        endpoint: 'https://abacus.jasoncameron.dev',
        namespace: 'gmchurch-frpsy-web',   // 공식 사이트(gmskh.or.kr) 전용 — 기존 누적값 유지
        devNamespace: 'gmchurch-frpsy-web-dev', // 그 외 주소(GitHub Pages 미리보기 등)는 별도 집계
        officialHosts: ['gmskh.or.kr', 'www.gmskh.or.kr'],
        baseline: 0
    },

    // 페이지 끝 「다음 걸음」 영역(NextStepRenderer). 제목 없이 머리말 「다음 걸음」과 버튼만 둔다(2026-11-29).
    // 같은 목적지는 늘 같은 이름·아이콘으로 보인다. 버튼은 2개, 첫 버튼이 주 버튼이고 이 페이지에서 가장 자연스럽게 이어지는 곳이다.
    nextStep: {
        eyebrow: "다음 걸음",
        links: {
            bulletin:    { label: "주보·소식",       icon: "book",        href: "bulletin.html" },
            worship:     { label: "예배 안내",       icon: "church",      href: "worship.html" },
            eucharist:   { label: "감사성찬례 순서", icon: "book",        href: "worship.html#eucharist-order" },
            visit:       { label: "오시는 길",       icon: "map",         href: "visit.html" },
            community:   { label: "공동체 소개",     icon: "people",      href: "community.html" },
            greenchurch: { label: "녹색교회",        icon: "leaf",        href: "greenchurch.html" },
            giving:      { label: "헌금 안내",       icon: "hands-heart", href: "giving.html" },
            contact:     { label: "문의하기",        icon: "mail",        href: "visit.html#contact" },
            calendar:    { label: "교회력",          icon: "calendar",    href: "sundays.html" },
            about:       { label: "교회 소개",       icon: "pillar",      href: "about.html" },
            media:       { label: "미디어",          icon: "film",        href: "media.html" },
            sermons:     { label: "설교와 강연",     icon: "book",        href: "sermons.html" },
            videos:      { label: "영상 갤러리",     icon: "film",        href: "videos.html" },
            smallgroup:  { label: "소그룹 모임",     icon: "footsteps",   href: "smallgroup.html" },
            faq:         { label: "자주 묻는 질문",  icon: "question",    href: "faq.html" },
            children:    { label: "어린이 예배",     icon: "star",        href: "children.html" },
            links:       { label: "관련 기관",       icon: "link",        href: "links.html" },
            hopecenter:  { label: "광명 희망터",     icon: "sprout",      href: "hopecenter.html" },
            emmaus:      { label: "엠마우스 코스",   icon: "bulb",        href: "emmaus.html" },
            gallery:     { label: "사진 갤러리",     icon: "camera",      href: "gallery.html" },
            press:       { label: "언론보도",        icon: "books",       href: "press.html" }
        },
        // 첫 버튼은 자주 묻는 질문 → … → 교회력 → 자주 묻는 질문으로 한 바퀴 돈다(2026-12-08, 참여 안내를 예배 안내로 합친 뒤 시작점은 자주 묻는 질문). 새 페이지는 이 줄에 끼워 넣는다
        // 파란 면 버튼은 방문자에게 가장 필요한 하나다(2027-01-01 사용자 지시 「방문객 입장에서」). 기본은 첫 버튼이고, 예배에 오시거나 문의하는 길이 둘째에 있으면 lead로 그 버튼을 파랗게 한다
        // lead: null은 바로 위 본문에 파란 문의 버튼이 있는 희망터다. 한 화면에 파란 버튼은 하나만 둔다. actions의 순서는 둘러보기 순서라 바꾸지 않는다
        // 공동체 쪽은 본문 카드가 희망터·소그룹·엠마우스를 이미 보여 주므로 버튼은 다른 쪽으로 보낸다(2026-12-22)
        // 미디어 쪽도 본문 카드가 설교·영상·사진·언론보도를 보여 주므로 버튼은 주보로 보낸다. 둘러보기는 엠마우스→설교…→언론보도→미디어→주보로 잇는다(2026-12-29)
        pages: {
            faq:         { actions: ["visit", "contact"] },
            visit:       { actions: ["worship", "faq"] },
            worship:     { actions: ["children", "visit"], lead: "visit" },
            children:    { actions: ["community", "worship"] },
            about:       { actions: ["greenchurch", "worship"], lead: "worship" },
            greenchurch: { actions: ["links", "worship"], lead: "worship" },
            links:       { actions: ["hopecenter", "about"] },
            gfs:         { actions: ["links", "community"] },
            community:   { actions: ["about", "worship"], lead: "worship" },
            hopecenter:  { actions: ["smallgroup", "community"], lead: null },
            smallgroup:  { actions: ["emmaus", "contact"], lead: "contact" },
            emmaus:      { actions: ["sermons", "community"] },
            media:       { actions: ["bulletin", "worship"], lead: "worship" },
            sermons:     { actions: ["videos", "bulletin"] },
            videos:      { actions: ["gallery", "media"] },
            gallery:     { actions: ["press", "media"] },
            press:       { actions: ["media", "about"] },
            bulletin:    { actions: ["calendar", "eucharist"] },
            sundays:     { actions: ["faq", "worship"], lead: "worship" },
            giving:      { actions: ["community", "worship"], lead: "worship" }
        }
    },
    sns: {
        youtube: "https://youtube.com/channel/UCDaJNUSrCsljsECQpKDBv7A",
        instagram: "https://www.instagram.com/anglican_gm?igsh=MTdnbWRsdHF3OGVucw==",
        "naver blog": "https://m.blog.naver.com/bambi_0mini",
        diocesan: "https://seoul.anglican.kr/"
    },

    press: [
        {
            id: "catholicnews-35605",
            year: "2026",
            category: "정의·평화",
            media: "가톨릭뉴스 지금여기",
            title: "성소수자와 함께하는 성공회 무지개숲 네트워크 출범",
            summary: "성공회 성직자와 평신도들이 성소수자와 함께하는 '무지개숲 네트워크'를 만들었습니다. 11월 26일 서울에서 세 번째 창립 포럼이 열렸습니다.",
            date: "2026.12",
            url: "https://www.catholicnews.co.kr/news/articleView.html?idxno=35605"
        },
        {
            id: "cbs-20261211",
            year: "2026",
            category: "여성 성직",
            media: "CBS 크리스천노컷뉴스",
            title: "\"녹색교회·안전한 교회로\"…성공회 첫 여성 성직자원 의장 민숙희 사제",
            summary: "민숙희 사제가 서울교구 첫 여성 성직자원 의장으로 선출됐습니다. 임기 2년 동안 녹색교회 운동과 안전한 교회 만들기에 힘쓰겠다고 밝혔습니다.",
            date: "2026.12",
            url: "https://www.youtube.com/watch?v=s4iwGUB4-ic"
        },
        {
            id: "newsnjoy-400950",
            year: "2026",
            category: "여성 성직",
            media: "뉴스앤조이",
            title: "\"나는 그저 버틴 사람\"…성공회 첫 여성 성직자원 의장 된 민숙희 사제",
            summary: "서울교구 성직자들이 민숙희 사제를 성직자원 의장으로 선출했습니다. 결선투표 결과는 36 대 23이며 대한성공회에서 여성 의장은 처음입니다.",
            date: "2026.12",
            url: "https://www.newsnjoy.or.kr/news/articleView.html?idxno=400950"
        },
        {
            id: "ecumenian-31441",
            year: "2026",
            category: "정의·평화",
            media: "에큐메니안",
            title: "6월 민주항쟁 39주년 시민기념식, 성공회 서울주교좌성당서 열려 — 민숙희 마가렛 사제 추모 설교",
            summary: "6월 민주항쟁 39주년 시민기념식이 서울주교좌성당에서 열렸습니다. 민숙희 사제는 1987년 성당으로 피신한 젊은이들을 사제들이 보호했다고 회고했습니다.",
            date: "2026.06",
            url: "https://www.ecumenian.com/news/articleView.html?idxno=31441"
        },
        {
            id: "skhnews-768",
            year: "2025",
            category: "여성 성직",
            media: "성공회신문",
            title: "서울교구 최초 여성 총사제 민숙희 마가렛 사제, 부산교구 최초 여성 성직자 상임위원 심미경 아가타 사제 인터뷰",
            summary: "민숙희 사제가 서울교구 첫 여성 총사제로 임명됐습니다. 부산교구에서는 심미경 사제가 여성 최초로 교구 상임위원에 선출됐습니다.",
            date: "2025.02",
            url: "https://www.skhnews.or.kr/news/articleView.html?idxno=768"
        },
        {
            id: "nocut-6000856",
            year: "2023",
            category: "녹색교회",
            media: "CBS 크리스천노컷뉴스",
            title: "대한성공회, \"모든 교회를 녹색교회로!\" 교회력 '창조절' 전격 시행",
            summary: "대한성공회가 9월 첫 주부터 5주 동안 교단 차원에서 창조절을 지키기로 했습니다. 실천 사례로 광명교회의 텃밭 애찬과 일회용품 없애기를 소개했습니다.",
            date: "2023.08",
            url: "https://mch.nocutnews.co.kr/news/6000856"
        },
        {
            id: "newsis-2023",
            year: "2023",
            category: "녹색교회",
            media: "뉴시스",
            title: "NCCK, 올해 '녹색교회' 11곳 선정 — 광명교회(대한성공회) 등",
            summary: "2023년 녹색교회 11곳에 광명교회가 선정됐습니다. 한국기독교교회협의회와 기독교환경운동연대가 환경 보전에 힘쓴 교회를 뽑았습니다.",
            date: "2023.05",
            url: "https://mobile.newsis.com/view_amp.html?ar_id=NISX20230515_0002303502"
        },
        {
            id: "newsnjoy-303297",
            year: "2021",
            category: "여성 성직",
            media: "뉴스앤조이",
            title: "대한성공회 여성 사제 서품 20주년…여성 성직 역사는 교단 여성들의 투쟁기",
            summary: "대한성공회가 여성 사제 서품 20주년 감사 성찬례를 드렸습니다. 첫 여성 사제인 민병옥 사제는 신학교 졸업 후 22년 만인 2001년에 서품받았습니다.",
            date: "2021.09",
            url: "https://www.newsnjoy.or.kr/news/articleView.html?idxno=303297"
        },
        {
            id: "kmib-2018",
            year: "2018",
            category: "목회·상담",
            media: "국민일보",
            title: "목회와 상담의 공통 원칙은 공감… 주님의 공감능력으로 아픈 마음 치유",
            summary: "이남호 사제가 마포들음교회에 무료 상담센터를 열었습니다. 평일에는 주민 상담을 하고 주일에는 같은 공간에서 성찬례를 드립니다.",
            date: "2018.01",
            url: "https://www.kmib.co.kr/article/view.asp?arcid=0923882885&code=23111211&sid1=min"
        },
        {
            id: "newsnjoy-206450",
            year: "2016",
            category: "반려동물 목회",
            media: "뉴스앤조이",
            title: "개업 축복식도 하면서, 동물은 왜 안 되나? — 반려동물 축복식 집전한 민숙희 사제 인터뷰",
            summary: "10월 9일 서울주교좌성당에서 반려동물 축복식이 열렸습니다. 집전한 민숙희 사제는 동물도 하느님 나라의 주체라고 설명했습니다.",
            date: "2016.10",
            url: "https://www.newsnjoy.or.kr/news/articleView.html?idxno=206450"
        },
        {
            id: "womennews-15941",
            year: "2005",
            category: "여성 성직",
            media: "여성신문",
            title: "대한성공회 서울교구 첫 여성성직자 민숙희, 김기리 부제",
            summary: "민숙희, 김기리 부제가 서울교구 첫 여성 성직자로 서품받았습니다. 민 부제는 소외된 여성을 돌보는 일을 자신의 소명으로 꼽았습니다.",
            date: "2005.05",
            url: "https://www.womennews.co.kr/news/articleView.html?idxno=15941"
        }
    ],

    liveUrl: "https://youtu.be/5tTJvrTX4aA",

    media: {
        // 미디어 허브(media.html) 카드 — MediaHubRenderer가 렌더
        hub: {
            cards: [
                { icon: "book", title: "설교와 강연", desc: "글로 읽는 주일 설교와 교회 강연", href: "sermons.html", action: "설교·강연 읽기" },
                { icon: "film", title: "영상 갤러리", desc: "신앙과 교회 이야기를 담은 영상", href: "videos.html",  action: "영상 보기" },
                { icon: "camera", title: "사진 갤러리", desc: "예배와 절기의 순간을 담은 사진",            href: "gallery.html", action: "사진 보기" },
                { icon: "link", title: "언론보도", desc: "언론에 소개된 광명교회 소식", href: "press.html", action: "기사 보기" }
            ]
        },
        channelUrl: "https://youtube.com/channel/UCDaJNUSrCsljsECQpKDBv7A",
        shorts: {
            channelUrl: "https://www.youtube.com/channel/UCDaJNUSrCsljsECQpKDBv7A/shorts",
            featured: [
                { id: "YlD1anqfWa8", title: "예배 시간의 벨소리, 그 정체를 알고 모두가 경악하는데", desc: "예배 시간의 벨소리를 소재로 한 짧은 영상입니다.", category: "설교" },
                { id: "_3KxYCQwrjY", title: "아름다운 마음들이 모여서", desc: "찬양과 율동으로 함께한 모습을 담은 짧은 영상입니다.", category: "공동체" },
                { id: "j_YXq9TUjf0", title: "어린이에게 봉헌 순서를 부탁해 보았다", desc: "어린이에게 봉헌 순서와 봉헌기도를 맡긴 모습을 담았습니다.", category: "공동체" },
                { id: "fIDhbA4XEbE", title: "안수집사 출신 교우가 제게 물었습니다.", desc: "주일에 교회에 모이는 일을 사도행전 2장 46절(‘날마다 열심히 성전에 모였으며’)로 풀어 낸 말씀입니다.", category: "설교" },
                { id: "PfUbLh_6jkc", title: "의외로 잘 모르는 사순절 재의 진실", desc: "사순절 재의 수요일에 쓰는 재에 관한 이야기입니다. 재는 종려나무 가지를 태워 만듭니다.", category: "성공회 소개" },
                { id: "waywS1fJmQo", title: "내 믿음이 약하다고 느껴질 때", desc: "믿음이 약하다고 느끼는 분께 베드로의 이야기로 전하는 말씀입니다.", category: "신앙 이야기" },
                { id: "uN5vg0aWjvo", title: "AI 에게 여성 사제를 그려 달라고 했을 때 생긴 일", desc: "인공지능에게 여성 사제를 그려 달라고 했을 때 생긴 일을 이야기합니다.", category: "성공회 소개" },
                { id: "CzUZnaDBtGU", title: "무지개 언약은 인간만을 위한 것이 아닙니다", desc: "무지개 언약을 생태영성의 관점에서 다룬 짧은 영상입니다.", category: "신앙 이야기" },
                { id: "F629LHgkqsI", title: "반려동물과 같이 예배드리는 교회가 있다?", desc: "반려동물과 함께 드리는 축복식을 소개합니다.", category: "공동체" },
                { id: "yV_w1_v-Or0", title: "교회 이전을 앞두고 다시 말씀드립니다", desc: "교회 이전을 앞두고 전하는 말씀입니다. 모든 피조물을 소중히 여기고 새 이웃과 상처 입은 이웃에게 다가가자고 권합니다.", category: "설교" }
            ],
            all: [
                { id: "wc8ZUO_7EI0", title: "누가 거룩한 사람인가?", desc: "광명교회 설교 말씀 가운데 '누가 거룩한 사람인가?'라는 물음을 다룬 짧은 영상입니다." },
                { id: "yV_w1_v-Or0", title: "교회 이전을 앞두고 다시 말씀드립니다" },
                { id: "F629LHgkqsI", title: "반려동물과 같이 예배드리는 교회가 있다?" },
                { id: "joP5luhgsyI", title: "오병이어, 믿으십니까?" },
                { id: "5eNVXtcpILk", title: "내 구주 예수를 더욱 사랑 @워십투게더 2026" },
                { id: "LmiIl9_Rxc0", title: "양심과 성령" },
                { id: "Y66HGZFyhCo", title: "어린이날, 교회에 무슨 일이?" },
                { id: "YlD1anqfWa8", title: "예배 시간의 벨소리, 그 정체를 알고 모두가 경악하는데" },
                { id: "02uMo_77CYE", title: "영성체 성가 \"나의 아버지\" (Bapa Kurindu)" },
                { id: "uL7Lcbdq-tQ", title: "마귀의 유혹에 지는 이유" },
                { id: "458HZsVGTng", title: "성령께서 우리를 광야로 이끄실 때" },
                { id: "PfUbLh_6jkc", title: "의외로 잘 모르는 사순절 재의 진실" },
                { id: "JNHz8Nl0wdY", title: "우리는 하나 되어 함께 걷네" },
                { id: "R3Yhz6JiRpw", title: "너의 영혼 우리 볼 때" },
                { id: "y5C2xD1b3-M", title: "우리 교회에는 문제가 많습니다 그러나" },
                { id: "ZJo_GlTR7p4", title: "성탄 밤 유아세례" },
                { id: "HJc1D5uNUXg", title: "주의 자비가 내려와(겨울 ver.)" },
                { id: "vHXBLJOTBO0", title: "스스로 믿음이 없다고 느끼시나요?" },
                { id: "3ZJ1c0LhDxA", title: "예수님이 왕이라고요?" },
                { id: "0wf8shtOm1A", title: "교회 다니는 사람은 다 아는 그거 \"영광(짝짝)\"" },
                { id: "HAf0VRbYuVw", title: "The God We Love(니케아 신경)" },
                { id: "Jv7MU93OjUI", title: "사랑해요 축복해요" },
                { id: "tQEPnosy_6k", title: "성령의 민주화" },
                { id: "WFU8j4nqwQ8", title: "선하신 주 예수 사랑 끝없네" },
                { id: "KPj5vuuY5RU", title: "우리가 또 어려움을 겪게 될 수도 있습니다. 그러나" },
                { id: "v1-zPXzs0yM", title: "이런 교회 되게 하소서" },
                { id: "CzUZnaDBtGU", title: "무지개 언약은 인간만을 위한 것이 아닙니다" },
                { id: "3flCW5LHUqo", title: "믿음을 구하는 이유가 무엇입니까?" },
                { id: "Mf2zyZC_fiI", title: "이곳을 덮으소서 이곳을 비추소서" },
                { id: "dCT4u_RYB6g", title: "2분으로 보는 연합예배 풍경" },
                { id: "G-_4IdU0vcI", title: "많은 사람들이 돈을 주인으로 섬깁니다" },
                { id: "eYtw6z4qL6U", title: "제가 살 날은 많지 않을 것입니다. 어린이들에 비하면." },
                { id: "HhG_WUnRbPA", title: "젊은 여성들이 교회를 떠나는 이유?" },
                { id: "QT0CQ1HRhmY", title: "교회 ASMR" },
                { id: "9gah5PrWiWk", title: "광명교회 주일 애찬 풍경" },
                { id: "l1BcED1oR6s", title: "차별을 없애는 이들을 위해 주시는 약속" },
                { id: "q8vjrGRbjn4", title: "삶의 변화 없는 신앙생활이 계속될 때" },
                { id: "6TthO5wwBXE", title: "상상도 못했던 요즘 젊은이들의 문화" },
                { id: "ZmENyJ5uzCU", title: "영원한 본향에 보물을 쌓으세요" },
                { id: "WJUTqzcAYGY", title: "역대급 가뭄에서 살아남은 코끼리 무리의 비밀" },
                { id: "pAgpCS_CBNg", title: "[찬양] 보물을 쌓아라" },
                { id: "A9O2usYKngI", title: "일용할 양식이 없어 죽어가는 아이들" },
                { id: "Tlccd0hXu3o", title: "극우 기독교의 문제점" },
                { id: "I1r9i08RItQ", title: "주일학교의 여름" },
                { id: "nSRsKRx2Bzc", title: "기후 위기의 시대, 이웃 사랑하기" },
                { id: "_3KxYCQwrjY", title: "아름다운 마음들이 모여서" },
                { id: "cgwvQ5pGhyU", title: "밭마늘에게서 배우는 신앙의 지혜" },
                { id: "sXhv2o7N0v8", title: "작은 교회에서 하는 신앙생활이 복된 이유" },
                { id: "N_pyqAqgo5U", title: "감사를 드리지 못하는 이유" },
                { id: "NHpnbvFXWUc", title: "예수님은 왜 사마리아를 지나가셨나?" },
                { id: "S5693vFTbMA", title: "모태신앙인이 겪을 수 있는 문제" },
                { id: "pw4VAL-b3r8", title: "혼자 걷지 않을 거예요" },
                { id: "O3cksH7p8X0", title: "\"그대 혼자 걷지 않을 거예요\" 그 이유는?" },
                { id: "MMl2Uji65SY", title: "얼마전 유튜브에서 충격적인 영상을 보았습니다" },
                { id: "Wi0PrNYfnG0", title: "잠언의 지혜가 교회에 주는 교훈" },
                { id: "chR3EczWlhw", title: "공동체를 이루게 하시는 성령의 능력" },
                { id: "33SFKKLNFTw", title: "하느님은 남성인가요? 성경을 다시 보세요" },
                { id: "V4fTU52UMHQ", title: "의외로 인기 있는 교회 관련 검색어" },
                { id: "6HHXc45cj7Q", title: "예수님께서 승천하며 우리에게 주신 말씀" },
                { id: "qbQQK6NnjKM", title: "예수님의 승천을 믿을 때 우리에게 일어나는 일" },
                { id: "fIDhbA4XEbE", title: "안수집사 출신 교우가 제게 물었습니다." },
                { id: "hYwgh1NV8QE", title: "예수님의 승천이 우리에게 미치는 영향" },
                { id: "rCTX4XoEhME", title: "성공회에서 부르는 호산나" },
                { id: "j_YXq9TUjf0", title: "어린이에게 봉헌 순서를 부탁해 보았다" },
                { id: "UpriDWpvIIU", title: "한 청년이 제게 물었습니다" },
                { id: "uN5vg0aWjvo", title: "AI 에게 여성 사제를 그려 달라고 했을 때 생긴 일" },
                { id: "BsokK5pbONU", title: "\"교회는 예배당이 아닙니다\" 그럼 무엇인가요?" },
                { id: "eDNis03fWV0", title: "저는 사실 슬럼프에 빠졌습니다" },
                { id: "QuEmsgb5yQQ", title: "예수님을  떠날 때 우리 영혼에 일어나는 일" },
                { id: "7e6TkBsxbCE", title: "예수님을 보고도 못 믿은 사람들의 충격적인 이유" },
                { id: "waywS1fJmQo", title: "내 믿음이 약하다고 느껴질 때" },
                { id: "3EfcTbtmuUQ", title: "153마리 물고기의 상상도 못한 정체" },
                { id: "16KfZvucRW8", title: "경북 산불로 죽은 나무로 십자가를 만들었더니" },
                { id: "ZGj8jszdOOY", title: "닫힌 문 사이로 예수님은 들어오십니다" },
                { id: "Hu0wkh3yxf0", title: "심방할 가정을 위해 기도할 때 주님께서 음성을 주십니다" },
                { id: "uV6_u2eHU_w", title: "우리는 다락방에 모여 있던 제자들과 같습니다" },
                { id: "ZwZie64rrZ0", title: "성공회 교회에 들어오면 깜짝 놀라는 이유" },
                { id: "bfpwGPL5AZc", title: "약자를 위해 사신 예수님" },
                { id: "VbJnDrK6vC8", title: "부활절의 진정한 의미" },
                { id: "YnOIUmn-BtM", title: "'성공회를 조심하라'고 하는 사람을 조심하세요!" },
                { id: "joms8vbPNl4", title: "삶의 변화 없는 신앙생활을 벗어나기" },
                { id: "DI0VrGxmDwI", title: "탕자 비유를 통해 교회에 주시는 말씀" },
                { id: "0X_eD2dn2GE", title: "요즘 기독교 정통교회 근황" },
                { id: "MrP0zT885cc", title: "사회적 참사를 대하는 기독교적 자세" },
                { id: "WTseXEbOy0I", title: "예수님께서 우리나라에 주시는 말씀" },
                { id: "oGiQ5yZiP_s", title: "주일 성수를 한다고 여러분의 상황이 달라지지는 않을 것입니다. 그러나 ..." },
                { id: "Okr_MAbZ0Xg", title: "사순절 대연도의 은총" },
                { id: "7VRcsr6BOFY", title: "몽골에 나무를 심는 이유" },
                { id: "5KGsdp_kciE", title: "에덴동산과 광야의 평행이론" }
            ]
        },
        videos: [
            {
                id: "wc8ZUO_7EI0",
                title: "누가 거룩한 사람인가?",
                desc: "광명교회 설교 말씀 가운데 '누가 거룩한 사람인가?'라는 물음을 다룬 짧은 영상(쇼츠)입니다.",
                category: "설교"
            },
            {
                id: "ZwZie64rrZ0",
                title: "성공회 교회에 들어오면 깜짝 놀라는 이유",
                desc: "성공회 교회나 성당을 처음 찾았을 때 낯설게 느낄 만한 예배 형식과 성찬례 등 성공회만의 특징을 소개합니다.",
                category: "성공회 소개"
            },
            {
                id: "5cRVLyfL45o",
                title: "대연도(The Great Litany)",
                desc: "사순절 둘째 주일 성찬례를 대연도로 시작한 모습을 담은 영상입니다.",
                category: "성공회 소개"
            },
            {
                id: "9gah5PrWiWk",
                title: "광명교회 주일 애찬 풍경",
                desc: "주일 감사성찬례가 끝난 뒤 교우들이 함께 모여 밥을 나누는 애찬 시간을 담은 영상입니다.",
                category: "공동체"
            },
            {
                id: "1hl9w4I6DR0",
                title: "가엾은 아이를 안으시고(성공회 성가 355)",
                desc: "성찬례 영성체 때 부른 성공회 성가 355장 '가엾은 아이를 안으시고' 영상입니다.",
                category: "공동체"
            },
            {
                id: "HhG_WUnRbPA",
                title: "젊은 여성들이 교회를 떠나는 이유?",
                desc: "여성 선교 주일을 맞아 교회 안 여성의 역할과 젊은 여성들이 교회를 떠나는 현실을 함께 고민한 설교 영상입니다.",
                category: "설교"
            },
            {
                id: "YnOIUmn-BtM",
                title: "'성공회를 조심하라'고 하는 사람을 조심하세요!",
                desc: "구원은 사람이 선언하는 것이 아니라 하느님께서 주시는 선물이라고 말합니다. 다른 교파에 대한 오해도 바로잡습니다.",
                category: "신앙 이야기"
            },
            {
                id: "hYwgh1NV8QE",
                title: "예수님의 승천이 우리에게 미치는 영향",
                desc: "예수님의 '승천'이 우리 신앙과 삶에 어떤 뜻이 있는지 성공회 교회력을 바탕으로 짧게 설명합니다.",
                category: "신앙 이야기"
            },
            {
                id: "wX9U84RugWI",
                title: "우린 믿네 The God We Love (Nicene Creed)",
                desc: "니케아 신경을 노랫말로 옮긴 찬양 'The God We Love'를 우리말로 부른 영상입니다.",
                category: "신앙 이야기"
            }
        ]
    },

    links: {
        groups: [
            {
                title: "대한성공회",
                items: [
                    { name: "대한성공회",   url: "https://anglicankr.church/",                                        desc: "대한성공회 공식 홈페이지" },
                    { name: "대한성공회 서울교구",           url: "https://seoul.anglican.kr/",                                        desc: "대한성공회 서울교구 공식 홈페이지" },
                    { name: "대한성공회 서울주교좌성당",     url: "https://www.cathedral.or.kr/",                                      desc: "서울주교좌성당 공식 홈페이지" },
                    { name: "대한성공회 신문",         url: "https://www.skhnews.or.kr/",                                        desc: "대한성공회 공식 신문" },
                    { name: "대한성공회 출판사",       url: "https://smartstore.naver.com/skhnews21",                            desc: "성공회 서적·자료 온라인 서점" }
                ]
            },
            {
                title: "교육·선교 기관",
                items: [
                    { name: "성공회대학교",   url: "https://www.skhu.ac.kr/introMain/index.html", desc: "대한성공회가 세워 운영하는 사립 종합대학교" },
                    { name: "대한성공회 여성선교센터",   url: "http://www.awmck.org/",                            desc: "여성의 시각으로 선교 사명을 재정립하고 성평등한 교회 공동체를 만들기 위해 2016년에 설립된 대한성공회 관구 산하 기관" },
                    { name: "대한성공회 G.F.S.", url: "gfs.html",                                  desc: "Girls' Friendly Society — 1875년 영국에서 시작된, 신앙 안에서 여성의 성장과 연대를 도모하는 성공회 여성 공동체" },
                    { name: "성공회 나눔의집협의회",   url: "https://ko.wikipedia.org/wiki/%EC%84%B1%EA%B3%B5%ED%9A%8C_%EB%82%98%EB%88%94%EC%9D%98%EC%A7%91%ED%98%91%EC%9D%98%ED%9A%8C", desc: "소외된 이웃의 인권을 보호하고 지역사회와 함께 대안을 만드는 대표적인 사회선교 기관" }
                ]
            },
            {
                title: "수도 공동체",
                items: [
                    { name: "대한성공회 성 프란시스 수도회(네이버 지도)", url: "https://naver.me/xB77Wcf2",                                          desc: "아시시의 성 프란시스 영성을 따르는 대한성공회의 남자 수도\u00a0공동체", external: true },
                    { name: "대한성공회 성가수도회",         url: "https://www.sister.or.kr",                                           desc: "1925년에 설립된 대한성공회의 여성 수도회" },
                    { name: "대한성공회 성 프란시스 수녀회(구글 지도)", url: "https://maps.app.goo.gl/unKSXKk8tE4JyBNQ8",                          desc: "2001년 경북 구미에 설립된 대한성공회의 여성 수도\u00a0공동체", external: true }
                ]
            },
            {
                title: "세계성공회",
                items: [
                    { name: "세계성공회",         url: "https://www.anglicancommunion.org/",                                 desc: "Anglican Communion — 전 세계 성공회 공동체" },
                    { name: "캔터베리 대주교",    url: "https://www.archbishopofcanterbury.org/",                            desc: "세계성공회의 정신적 지도자, 캔터베리 대주교의 공식 홈페이지" }
                ]
            }
        ]
    },

    // 성공회에 대한 오해·궁금증 FAQ (faq.html, FaqRenderer)
    // 답변은 대한성공회 공식 자료·세계성공회 문헌을 근거로 광명교회가 정리. refs는 출처 링크.
    faq: {
        title: "자주 묻는 질문",
        note: "답변은 대한성공회의 공식 자료와 세계성공회 문헌을 바탕으로 광명교회가 정리했습니다. 신학의 세부 내용과 공식 입장은 교단 문헌을 따릅니다.",
        categories: [
            {
                id: "join",
                title: "첫 방문과 예배",
                icon: "people",
                items: [
                    {
                        q: "주일 예배는 언제 드리고 얼마나 걸리나요?",
                        a: "<strong>매주 일요일 오전 11시</strong>에 감사성찬례를 드립니다. 예배는 약 1시간 걸립니다.\n\n처음이시라면 <a href='worship.html#firsttime'>예배 참여 방법</a>에서 순서를 미리 보실 수 있습니다.",
                        refs: []
                    },
                    {
                        q: "온라인 예배나 수요 예배도 있나요?",
                        a: "온라인 예배와 수요 예배는 따로 드리지 않습니다. <strong>주일 오전 11시 감사성찬례</strong>에 오시면 함께 예배하실 수 있습니다.\n\n설교는 <a href='sermons.html'>설교와 강연</a>에서 읽으실 수 있습니다.",
                        keys: "실시간 중계 평일",
                        refs: []
                    },
                    {
                        id: "move",
                        q: "새 성당에서는 언제부터 예배하나요?",
                        a: "<strong>2027년 1월 10일(주일)</strong>부터 새 성당에서 예배합니다. 새 주소는 경기도 부천시 소사구 연동로 109입니다.\n\n그 전에는 지금 성당(광명시 아방리 2길 10)에서 예배합니다. 버스 노선과 주차 정보는 <a href='visit.html#new-church'>새 성당 안내</a>에서 확인하실 수 있습니다.",
                        refs: []
                    },
                    {
                        id: "parking",
                        q: "주차할 수 있나요?",
                        a: "교회 근처에 <strong>무료로 주차할 수 있습니다.</strong> 방문 전 교회 사무실에 문의하시면 주차를 안내해 드립니다.\n\n버스로 오시는 방법은 <a href='visit.html#parking'>교통·주차 안내</a>에서 확인하실 수 있습니다.",
                        refs: []
                    },
                    {
                        id: "elevator",
                        q: "엘리베이터가 있나요?",
                        a: "네, 1월 10일(주일)부터 예배드리는 <strong>새 성당에 엘리베이터가 있습니다.</strong> 계단이 불편하신 분도 2층 성당까지 편하게 오실 수 있습니다.",
                        keys: "엘베 승강기 휠체어 유아차 유모차 계단 장애인",
                        refs: []
                    },
                    {
                        id: "children",
                        q: "아이와 함께 가도 되나요?",
                        a: "<strong>네, 함께 오셔도 됩니다.</strong> 어린이 예배는 주일 감사성찬례와 같은 시간에 교육관에서 드립니다. 매월 셋째 주일에는 어린이 예배 없이 온 가족이 함께 예배합니다.\n\n영성체 시간에는 어린이도 어른들과 함께합니다. 자세한 내용은 <a href='children.html'>어린이 예배</a>에서 확인하실 수 있습니다.",
                        refs: []
                    },
                    {
                        q: "어떤 옷을 입고 가야 하나요?",
                        a: "정해진 옷차림이 없어 <strong>편하게 입고 오시면 됩니다.</strong>",
                        keys: "복장 옷차림 정장 드레스코드",
                        refs: []
                    },
                    {
                        q: "성공회 예배(전례)는 천주교 미사처럼 어렵지 않나요?",
                        a: "처음에는 낯설 수 있지만 순서가 정해져 있어 <strong>따라가기 쉽습니다</strong>.\n\n주보와 기도서에 모든 순서가 나와 있고 옆자리 교우들도 도와드립니다. <a href='worship.html#worship-space'>전례 공간 안내</a>와 <a href='worship.html#eucharist-order'>감사성찬례 순서</a>에서 미리 볼 수 있습니다.",
                        refs: []
                    },
                    {
                        q: "성공회 교인이 아니어도 성체를 받을 수 있나요?",
                        a: "<strong>세례받은 그리스도인</strong>이라면 교파에 관계없이 받으실 수 있습니다.\n\n아직 세례를 받지 않으셨다면 제대 앞에서 강복(축복 기도)을 받으실 수 있습니다. 받는 방법은 <a href='worship.html#communion'>영성체 안내</a>에 있습니다.",
                        refs: []
                    },
                    {
                        q: "처음 가도 예배 후 식사를 함께할 수 있나요?",
                        a: "네, 처음 오신 분도 <strong>함께 드실 수 있습니다.</strong> 감사성찬례가 끝나면 온 교우가 모여 주일 애찬을 나눕니다.\n\n비건 음식도 마련합니다. 자세한 내용은 <a href='greenchurch.html#vegan'>비건 지향 식탁</a>에 있습니다.",
                        refs: []
                    },
                    {
                        q: "반려동물과 함께 가도 되나요?",
                        keys: "강아지 고양이 반려견 애완동물",
                        a: "<strong>네, 함께 오셔도 됩니다.</strong> 예배 후 사제님께 반려동물의 강복(축복 기도)을 청하실 수 있습니다.",
                        refs: []
                    },
                    {
                        q: "교파를 옮기거나 신앙을 새로 시작해야 하나요?",
                        a: "꼭 그렇지는 않습니다. 성공회는 다른 교단의 세례를 인정하므로 <strong>교적을 옮기지 않아도</strong> 함께 예배하실 수 있습니다.\n\n천주교나 개신교에서 신앙생활을 해 오셨다면 그동안 걸어오신 신앙의 길을 존중합니다. 자세한 내용은 <a href='worship.html#guide'>예배 안내</a>에서 확인하실 수 있습니다.",
                        refs: []
                    }
                ]
            },
            {
                id: "identity",
                title: "정체성과 뿌리",
                icon: "cross",
                items: [
                    {
                        q: "성공회는 이단인가요?",
                        a: "아닙니다. 성공회는 <strong>그리스도교의 오랜 전통에 뿌리를 둔 교단</strong>입니다. 지금 세계 165개 이상의 나라에 약 8,500만 명의 신자가 있습니다. 나라마다 자치 교회를 이루며 캔터베리 대주교와 상징적 관계를 맺고 있습니다.\n\n16세기 종교개혁으로 로마가톨릭을 믿던 서유럽은 여러 갈래로 나뉘었습니다. 독일과 북유럽에서는 종교개혁가 마르틴 루터를 따르는 루터교가 국가교회로 세워졌습니다. 스위스와 프랑스 일부, 스코틀랜드에는 장 칼뱅의 영향을 받은 개혁교회가 생겼습니다. 스코틀랜드에서는 이를 장로교라 부릅니다.\n\n잉글랜드에서는 국왕 헨리 8세가 로마 교황의 권위를 거부하고 교회의 수장이 되면서 잉글랜드 교회가 로마에서 독립했습니다. 오늘날의 성공회는 이 잉글랜드 교회에서 비롯되었습니다. 지금도 영국 국왕이 잉글랜드 국교회의 최고 통치자(Supreme Governor)이지만 상징적인 자리입니다.",
                        refs: [
                            { label: "성공회 (Wikipedia)", url: "https://ko.wikipedia.org/wiki/%EC%84%B1%EA%B3%B5%ED%9A%8C" },
                            { label: "성공회 (나무위키)", url: "https://namu.wiki/w/%EC%84%B1%EA%B3%B5%ED%9A%8C" },
                            { label: "세계성공회공동체 (나무위키)", url: "https://namu.wiki/w/%EC%84%B8%EA%B3%84%EC%84%B1%EA%B3%B5%ED%9A%8C%EA%B3%B5%EB%8F%99%EC%B2%B4" }
                        ]
                    },
                    {
                        q: "헨리 8세가 결혼(이혼)을 위해 만든 교단인가요?",
                        a: "결혼 문제는 계기였을 뿐입니다. 핵심은 <strong>왕위 계승 위기</strong>와 유럽 종교개혁의 흐름이었습니다.\n\n헨리 8세는 왕위를 이을 아들을 얻지 못하자 교황 클레멘스 7세에게 혼인 무효를 청했습니다. 그러나 교황은 왕비 캐서린의 조카인 황제 카를 5세의 압력을 받고 있어 이를 받아들이지 않았습니다.\n\n이에 헨리 8세는 로마와 관계를 끊고 1534년 수장령으로 잉글랜드 교회의 수장이 되었습니다. 이후 크랜머 대주교 등의 영향으로 '개신교 교리에 가톨릭 전통의 예배 형식'을 갖춘 오늘날의 성공회로 자리 잡았습니다.",
                        refs: [
                            { label: "잉글랜드의 종교 개혁 (Wikipedia)", url: "https://ko.wikipedia.org/wiki/%EC%9E%89%EA%B8%80%EB%9E%9C%EB%93%9C%EC%9D%98_%EC%A2%85%EA%B5%90_%EA%B0%9C%ED%98%81" },
                            { label: "토마스 크랜머 (Wikipedia)", url: "https://ko.wikipedia.org/wiki/%ED%86%A0%EB%A8%B8%EC%8A%A4_%ED%81%AC%EB%9E%9C%EB%A8%B8" }
                        ]
                    },
                    {
                        q: "천주교(가톨릭)인가요, 개신교인가요?",
                        a: "한국에서는 흔히 개신교의 한 교파로 분류됩니다. 대한성공회는 한국기독교교회협의회(NCCK) 회원 교단이기도 합니다. 다만 성공회는 가톨릭과 개신교 중 하나로 딱 잘라 말하기 어렵습니다.\n\n16세기 잉글랜드 종교개혁에서 비롯되어 가톨릭의 전례 전통(주교직·성사·예배 형식)과 개신교의 성서 중심 신앙을 함께 품고 있습니다. 교황의 수위권은 인정하지 않습니다. 가톨릭과 개신교 사이의 이 균형을 <strong>‘중도의 길(Via Media)’</strong>이라 부릅니다.",
                        refs: [
                            { label: "성서·이성·전통과 리처드 후커 (Via Media)", url: "https://liturgy.co.nz/scripture-tradition-reason-and-richard-hooker" },
                            { label: "대한성공회 (한국민족문화대백과사전)", url: "https://encykorea.aks.ac.kr/Article/E0015092" },
                            { label: "대한성공회 (Wikipedia)", url: "https://ko.wikipedia.org/wiki/%EB%8C%80%ED%95%9C_%EC%84%B1%EA%B3%B5%ED%9A%8C" }
                        ]
                    },
                    {
                        q: "톰 라이트·존 스토트 책으로 성공회를 처음 알게 됐는데, 왜 한국성공회는 느낌이 다른가요?",
                        a: "성공회 안에는 신학 성향과 예배 방식에 따라 크게 세 흐름이 공존합니다.\n\n저교회파(Low Church, 복음주의)는 성서의 권위와 설교를 중시합니다. 고교회파(High Church, 앵글로-가톨릭주의)는 초대교회 전승과 성사·전례를 강조합니다. 광교회파(Broad Church)는 이성과 학문, 사회 참여를 중심에 둡니다.\n\n존 스토트(1921~2011)와 톰 라이트(N.T. Wright) 같은 영국 신학자들의 저서는 복음주의 전통에서 널리 읽힙니다. 이들이 속한 전통은 성서 중심의 설교와 개인 신앙을 강조하며 가톨릭식 의례 중심 예배와 분위기가 크게 다릅니다.\n\n대한성공회가 가톨릭처럼 느껴지는 이유는 <strong>1890년 첫 선교사들이 고교회파 계열</strong>이었기 때문입니다. 초대 주교 고요한(찰스 존 코프)을 비롯한 선교사들은 19세기 영국에서 가톨릭의 역사적 전통과 전례를 회복하고자 일어난 '옥스퍼드 운동(Oxford Movement)'의 영향을 받았습니다. 그 결과 성당 건축과 사제의 제의, 감사성찬례 형식이 가톨릭과 비슷해졌습니다.\n\n그럼에도 저·고·광교회파는 모두 '성서·전통·이성'의 세 기둥과 '중도의 길(Via Media)' 안에서 하나의 성공회를 이룹니다. 어떤 흐름으로 성공회를 처음 만나셨든 같은 믿음의 공동체 안에서 함께합니다.",
                        refs: [
                            { label: "고교회파 (위키백과)", url: "https://ko.wikipedia.org/wiki/%EA%B3%A0%EA%B5%90%ED%9A%8C%ED%8C%8C" },
                            { label: "고교회와 저교회 (나무위키)", url: "https://namu.wiki/w/%EA%B3%A0%EA%B5%90%ED%9A%8C%EC%99%80%20%EC%A0%80%EA%B5%90%ED%9A%8C" },
                            { label: "광교회파 (위키백과)", url: "https://ko.wikipedia.org/wiki/%EA%B4%91%EA%B5%90%ED%9A%8C%ED%8C%8C" },
                            { label: "대한성공회 (위키백과)", url: "https://ko.wikipedia.org/wiki/%EB%8C%80%ED%95%9C%EC%84%B1%EA%B3%B5%ED%9A%8C" },
                            { label: "옥스퍼드 운동 (위키백과)", url: "https://ko.wikipedia.org/wiki/%EC%98%A5%EC%8A%A4%ED%8D%BC%EB%93%9C_%EC%9A%B4%EB%8F%99" },
                            { label: "존 스토트 (Wikipedia)", url: "https://en.wikipedia.org/wiki/John_Stott" },
                            { label: "N.T. 라이트 (Wikipedia)", url: "https://en.wikipedia.org/wiki/N._T._Wright" }
                        ]
                    },
                    {
                        q: "결국 영국 교회 아닌가요? 외국 교회인가요?",
                        a: "아닙니다. 대한성공회는 1993년 세계성공회에서 <strong>독립 자치권을 인정받은 한국 교단</strong>입니다.\n\n1890년 영국 선교사 고요한(찰스 존 코프) 주교가 세웠습니다. 이후 한국화 과정을 거쳐 지금은 한국 교단이 운영과 의사결정을 맡습니다. 캔터베리 대주교와는 상하 관계가 아니라 동등한 ‘교제와 일치’의 관계입니다.",
                        refs: [
                            { label: "사진으로 보는 대한성공회 약사 (대한성공회 관구)", url: "https://anglicankr.church/%ec%82%ac%ec%a7%84%ec%9c%bc%eb%a1%9c-%eb%b3%b4%eb%8a%94-%eb%8c%80%ed%95%9c%ec%84%b1%ea%b3%b5%ed%9a%8c-%ec%95%bd%ec%82%ac/" },
                            { label: "대한성공회 (Wikipedia)", url: "https://ko.wikipedia.org/wiki/%EB%8C%80%ED%95%9C_%EC%84%B1%EA%B3%B5%ED%9A%8C" }
                        ]
                    }
                ]
            },
            {
                id: "faith",
                title: "신앙과 성사",
                icon: "dove",
                items: [
                    {
                        q: "구원을 어떻게 이해하나요?",
                        a: "구원은 조건을 채워 얻는 것이 아니라 예수 그리스도를 통해 <strong>하느님께서 거저 주시는 선물(은총)</strong>이라고 믿습니다.\n\n특정 교단 소속이나 정해진 ‘공식’을 구원의 조건으로 삼지 않습니다. 성서는 구원에 필요한 모든 것을 담고 있다고 고백합니다.",
                        refs: [
                            { label: "시카고-람베스 사대강령 — 성서의 권위", url: "https://www.anglicancommunion.org/the-chicago-lambeth-quadrilateral/" }
                        ]
                    },
                    {
                        q: "성찬의 빵과 포도주를 어떻게 보나요?",
                        a: "그리스도께서 성찬에 <strong>참으로 임재</strong>하신다고 믿지만, 어떻게 임재하시는지는 특정 교리로 규정하지 않습니다.\n\n빵과 포도주의 실체가 변한다는 가톨릭의 화체설은 따르지 않습니다(39개조 제28조). 그 신비를 믿음으로 받아 모시는 것을 중요하게 여깁니다.",
                        refs: [
                            { label: "성공회 신앙의 39개조 — 성찬론", url: "https://namu.wiki/w/39%EA%B0%9C%20%EC%8B%A0%EC%A1%B0" }
                        ]
                    },
                    {
                        q: "다른 교회에서 받은 세례를 다시 받아야 하나요?",
                        a: "아닙니다. 물과 삼위일체 하느님(성부·성자·성령)의 이름으로 받은 세례는 <strong>교단과 관계없이 유효하다</strong>고 인정합니다.\n\n천주교·개신교에서 세례를 받으셨다면 다시 받을 필요가 없습니다.",
                        refs: [
                            { label: "시카고-람베스 사대강령 — 세례 성사", url: "https://www.anglicancommunion.org/the-chicago-lambeth-quadrilateral/" },
                            { label: "세례 (Wikipedia)", url: "https://ko.wikipedia.org/wiki/%EC%84%B8%EB%A1%80" }
                        ]
                    },
                    {
                        q: "마리아와 성인을 숭배하나요?",
                        a: "아닙니다. 성모 마리아와 성인들을 <strong>신앙의 모범으로 공경</strong>하지만, 예배와 기도의 대상은 오직 삼위일체 하느님입니다.\n\n성공회는 39개조 제22조에서 당시 로마 교회가 가르친 성인 전구(invocation of saints)를 받아들이지 않았습니다. 다만 오늘날 성공회 안에서도 전통에 따라 성인 공경의 모습은 조금씩 다릅니다.",
                        refs: [
                            { label: "성공회 신앙의 39개조 — 제22조", url: "https://namu.wiki/w/39%EA%B0%9C%20%EC%8B%A0%EC%A1%B0" }
                        ]
                    }
                ]
            },
            {
                id: "society",
                title: "평등과 사회참여",
                icon: "scales",
                items: [
                    {
                        q: "성공회는 ‘좌파 교회’인가요?",
                        a: "성공회의 사회 참여는 정당이나 이념이 아니라 <strong>신앙에서 나옵니다</strong>.\n\n세계성공회가 함께 따르는 ‘성공회 선교정신(선교의 다섯 표지)’ 가운데 네 번째는 ‘불의한 사회 구조를 변화시키는 것’입니다.\n\n대한성공회는 1950년대 이후 산업 선교로 사회 현실에 참여해 왔습니다. 1986년 첫 나눔의집을 연 빈민 선교와 1987년 6월 민주항쟁 당시 서울주교좌성당의 역할도 그 사례입니다. 특정 정파를 지지하는 일과는 다른 신앙의 실천입니다.",
                        refs: [
                            { label: "성공회 선교정신 — 다섯 표지 (세계성공회)", url: "https://www.anglicancommunion.org/five-marks-of-mission/" },
                            { label: "대한성공회 (한국민족문화대백과사전)", url: "https://encykorea.aks.ac.kr/Article/E0015092" },
                            { label: "성공회 나눔의집협의회 (Wikipedia)", url: "https://ko.wikipedia.org/wiki/%EC%84%B1%EA%B3%B5%ED%9A%8C_%EB%82%98%EB%88%94%EC%9D%98%EC%A7%91%ED%98%91%EC%9D%98%ED%9A%8C" },
                            { label: "서울시청 앞 시민항쟁의 증인, 성공회 서울대성당 (시민언론 민들레)", url: "https://www.mindlenews.com/news/articleView.html?idxno=10937" }
                        ]
                    },
                    {
                        q: "여성도 사제가 될 수 있나요? 성경적인가요?",
                        a: "네. 대한성공회는 <strong>2001년 첫 여성 사제(민병옥 카타리나)</strong>를 서품했습니다. 성별에 따라 성직 자격이 달라지지 않는다고 봅니다.\n\n갈라디아서 3장 28절(“남자나 여자나 아무런 차별이 없습니다”)과 초대교회의 여성 지도자들(브리스길라 등)이 성서적 근거입니다.",
                        refs: [
                            { label: "민병옥 사제 (Wikipedia)", url: "https://ko.wikipedia.org/wiki/%EB%AF%BC%EB%B3%91%EC%98%A5" }
                        ]
                    },
                    {
                        q: "성공회는 동성애·동성결혼을 지지하나요?",
                        a: "세계성공회 안에서는 <strong>관구마다 입장이 다릅니다</strong>. 대한성공회는 동성결혼을 공식 예식으로 시행하지 않습니다.\n\n관구에 따라 동성결혼을 허용하는 곳도 있고 전통적 혼인관(1998년 람베스 회의 결의 I.10)을 유지하는 곳도 있어 논의가 이어지고 있습니다.\n\n대한성공회 정의평화사제단과 나눔의집협의회는 2021년 성명에서 성소수자에 대한 혐오와 차별에 반대한다고 밝혔습니다.\n\n광명교회는 찾아오시는 분을 한 분도 문 앞에서 돌려보내지 않습니다.",
                        refs: [
                            { label: "람베스 회의 1998 결의문 (I.10 포함, 세계성공회)", url: "https://www.anglicancommunion.org/lambeth-conference-1998-resolutions/" },
                            { label: "대한성공회 정의평화사제단·나눔의집협의회 성명 (뉴시스, 2021)", url: "https://mobile.newsis.com/view/NISX20210305_0001361022" }
                        ]
                    }
                ]
            }
        ]
    },

    sundays: {
        seasons: [
            {
                key: "advent",
                name: "대림절",
                en: "Advent",
                colorName: "자색",
                color: "#6b4f8f",
                symbol: "candle",
                period: "성탄 4주 전 주일 ~ 성탄 전날",
                desc: "주님의 오심을 기다리며 준비하는 시간입니다. 교회력의 새해가 시작됩니다."
            },
            {
                key: "christmas",
                name: "성탄절",
                en: "Christmas",
                colorName: "백색(황금색)",
                color: "#b8860b",
                symbol: "star",
                period: "12월 25일 ~ 주의 세례주일 전날",
                desc: "말씀이 사람이 되신 기쁨을 기념합니다. 주의 세례주일 전날까지 이어집니다."
            },
            {
                key: "epiphany",
                name: "공현 후 연중 시기",
                en: "Epiphany",
                colorName: "녹색",
                color: "#4a7038",
                symbol: "sparkle",
                period: "주의 세례주일 ~ 재의 수요일 전날",
                desc: "주님께서 세상에 자신을 드러내신 일을 되새기는 시기입니다."
            },
            {
                key: "lent",
                name: "사순절",
                en: "Lent",
                colorName: "자색",
                color: "#6b4f8f",
                symbol: "cross",
                period: "재의 수요일 ~ 성주간 전날",
                desc: "회개와 절제로 부활을 준비하는 시간입니다. 재의 수요일에 시작됩니다."
            },
            {
                key: "holyweek",
                name: "성주간",
                en: "Holy Week",
                colorName: "홍색",
                color: "#c0390f",
                symbol: "palm",
                period: "고난주일(성지주일) ~ 성토요일",
                desc: "주님의 수난을 묵상하는 한 주간입니다. 고난주일·성목요일·성금요일·성토요일을 포함합니다."
            },
            {
                key: "easter",
                name: "부활절",
                en: "Easter",
                colorName: "백색(황금색)",
                color: "#b8860b",
                symbol: "sunrise",
                period: "부활주일 ~ 성령강림주일 (50일)",
                desc: "다시 살아나신 주님을 기리는 기쁨의 계절입니다. 50일간 이어집니다."
            },
            {
                key: "pentecost",
                name: "성령강림주일",
                en: "Pentecost",
                colorName: "홍색",
                color: "#c0390f",
                symbol: "flame",
                period: "부활 후 50일째 주일",
                desc: "성령께서 제자들에게 임하신 날을 기념합니다. 이날 교회가 시작되었습니다."
            },
            {
                key: "ordinary",
                name: "성령강림 후 연중 시기",
                en: "Ordinary Time",
                colorName: "녹색",
                color: "#4a7038",
                symbol: "leaf",
                period: "성령강림 다음 주 ~ 대림절 전날",
                desc: "그리스도인으로 일상을 살아가는 긴 계절입니다. 왕이신 그리스도 주일로 마무리됩니다."
            }
        ],
        specialSundays: [
            {
                name: "공현일",
                en: "Epiphany",
                date: "1월 6일 또는 1월 2~8일 사이 주일",
                origin: "세계성공회",
                desc: "예수님께서 동방박사들의 방문으로 온 세상에 드러나신 날입니다. 공현일 후 첫 주일은 주의 세례주일로 지킵니다."
            },
            {
                name: "세계기도일",
                en: "World Day of Prayer",
                date: "3월 첫째 금요일",
                origin: "세계교회(에큐메니컬)",
                desc: "1887년 미국에서 시작된 에큐메니컬 평신도 여성 기도운동입니다. 해마다 한 나라의 여성들이 예식을 준비해 170여 개국에서 함께 기도합니다."
            },
            {
                name: "고난주일(성지주일)",
                en: "Palm Sunday",
                date: "성주간 첫날 (부활 7일 전)",
                origin: "세계성공회",
                desc: "예수님의 예루살렘 입성을 기념하며 종려가지를 들고 행진합니다. 성주간의 시작입니다."
            },
            {
                name: "승천일",
                en: "Ascension Day",
                date: "부활 후 40일째 목요일 (부활 7주일로 옮길 수 있음)",
                origin: "세계성공회",
                desc: "부활하신 주님께서 하늘에 오르신 날을 기념합니다. 부활절에서 성령강림주일로 이어지는 길목입니다."
            },
            {
                name: "삼위일체 주일",
                en: "Trinity Sunday",
                date: "성령강림 다음 주일",
                origin: "세계성공회",
                desc: "성부·성자·성령 삼위일체 하느님을 고백하는 날입니다. 성공회 교회력에서 특별히 강조하는 교리 주일입니다."
            },
            {
                name: "환경주일",
                en: "Environment Sunday",
                date: "6월 첫째 주일",
                origin: "NCCK",
                desc: "하느님의 창조세계를 돌보는 청지기 사명을 새기는 날입니다. 한국교회가 함께 지켜 왔습니다."
            },
            {
                name: "창조절",
                en: "Season of Creation",
                date: "9월 1일 ~ 10월 4일",
                origin: "세계교회 · 대한성공회",
                desc: "1989년 에큐메니컬 총대주교 디미트리오스 1세의 선포로 시작되었습니다. WCC가 절기로 넓혔으며 10월 4일 성 프란시스 축일에 마무리됩니다."
            },
            {
                name: "모든 성인의 날",
                en: "All Saints' Day",
                date: "11월 1일 또는 10월 30일~11월 5일 사이 주일",
                origin: "세계성공회",
                desc: "신앙의 선진들과 모든 성인을 기억하고 감사하는 날입니다. 세상을 먼저 떠난 이들과의 연대를 고백합니다."
            },
            {
                name: "왕이신 그리스도 주일",
                en: "Christ the King",
                date: "대림절 직전 주일",
                origin: "세계성공회",
                desc: "교회력의 마지막 주일입니다. 그리스도의 왕권과 통치를 선포하며 한 해를 마무리합니다."
            },
            {
                name: "세계에이즈 추모 주일",
                en: "World AIDS Sunday",
                date: "12월 1일 전후 주일",
                origin: "세계성공회",
                desc: "HIV/AIDS로 세상을 떠난 이들을 추모하고, 감염인·취약계층과 연대하는 날입니다."
            }
        ]
    },

    bulletins: {
        labels: { thisWeek: "이번 주", lastWeek: "지난주", latest: "최근 등록" },
        intro: "예배 순서와 공동체 소식을 담은 주일 주보입니다.",
        newsEmpty: "등록된 교회소식이 없습니다.",
        // 모바일 주보(jubo/)는 홈페이지에서 연결하지 않는다(교우에게만 주소 안내, 2026-11-01). 다시 연결하려면 mobile: { href, label, desc }
        items: [
            {
                date: "2026-12-27",
                label: "2026년 12월 27일",
                season: "성탄 1주일",
                images: ["bulletins/20261227_1.jpg", "bulletins/20261227_2.jpg", "bulletins/20261227_3.jpg", "bulletins/20261227_4.jpg"],
                pdf: "bulletins/20261227.pdf",
                news: [
                    { title: "희망터 광명지역 봉사 종료", body: "어제(26일)를 끝으로 광명지역에서의 희망터 봉사를 마무리하였습니다. 그동안 함께 수고해 주신 희망터의 모든 봉사자께 깊이 감사드립니다." },
                    { title: "마르코 복음 강의와 소모임", body: "오늘 애찬 후에 마르코 복음 마지막 강의가 열립니다. 많은 참석 바랍니다." },
                    { title: "기부금 영수증 신청 안내", body: "올해 헌금 내역을 국세청 연말정산 간소화 서비스에 등록하려면 기부자 본인의 동의가 필요합니다. 본인 휴대전화에서 아래 ‘신청하기’를 누르고 서울교구 동의 화면에서 광명교회를 선택해 주세요. 성명과 주민등록번호, 본인 휴대전화 번호를 입력한 뒤 개인정보 제공에 동의해 주세요.\n신청하기 https://script.google.com/macros/s/AKfycbxl3k7nTAbG2a2GVwZemEkjVHkpr-xRgEjwSav7fe4IG-mg3vLZNnNTxYBHUXfM_ckl/exec?agree" },
                    { title: "교회위원과 활동단체 임원 임시회의", body: "오늘 감사성찬례 직후에 교회위원과 각 단체의 임원들은 이사(1월 8일) 준비를 위한 회의가 있으니 참석을 바랍니다." },
                    { title: "이번 주 애찬 준비", body: "무지개회" }
                ]
            },
            {
                date: "2026-12-20",
                label: "2026년 12월 20일",
                season: "대림 4주일",
                images: ["bulletins/20261220_1.jpg", "bulletins/20261220_2.jpg", "bulletins/20261220_3.jpg", "bulletins/20261220_4.jpg"],
                pdf: "bulletins/20261220.pdf",
                news: [
                    { title: "성탄 전례 안내", body: "- (24일) 간단한 저녁식사, 저녁 8시 성탄 밤 감사성찬례, 어린이를 위한 기도\n- 주님의 성탄일에 모든 어린이를 위해 기도합니다. 기도를 원하는 분은 어린이의 이름과 기도제목을 관할사제에게 전달해 주시기 바랍니다. (개인 메시지 이용)\n- (25일) 오전 11시 성탄 대축일 감사성찬례, 애찬 후 선물교환 (1만원 정도의 선물을 준비해 주세요)" },
                    { title: "양육자 교육 안내", body: "오늘 애찬 후에 성당에서 양육자를 대상으로 ‘신앙으로 양육하기’라는 제목으로 한주희 사제가 교육을 합니다. 부모뿐 아니라 어린이를 양육하는 분들은 함께 하시기 바랍니다. 한주희 사제는 이화여대 대학원에서 기독교교육을 전공했고, 현재 서울교구 선교교육국장으로 시무하고 있습니다.\n방문해 주신 한주희 한나 사제를 환영합니다." },
                    { title: "마르코 복음 강의와 소모임", body: "다음 주일 애찬 후에 마르코 복음 마지막 강의가 열립니다. 많은 참석을 바랍니다." },
                    { title: "우리교회 축성일 안내", body: "1월 24일(주일)에 입당 감사성찬례와 견진성사, 그리고 오후 3시 30분에 축성식이 있을 예정입니다." },
                    { title: "마구간 봉헌 안내", body: "마구간이 설치되었습니다. 사랑 가득한 아기 예수가 오심을 준비하며 희망터 가족과 나눌 성탄 선물을 마구간에 봉헌해 주시기 바랍니다." },
                    { title: "광명에서의 마지막 희망터 봉사", body: "오는 토요일에 희망터는 광명지역에서의 마지막 봉사를 합니다. 이제 내년부터는 부천시 지역의 주민들을 만나고 섬깁니다." },
                    { title: "이번 주 애찬 준비", body: "이인숙 유명숙 박연순" }
                ]
            },
            {
                date: "2026-12-13",
                label: "2026년 12월 13일",
                season: "대림 3주일",
                images: ["bulletins/20261213_1.jpg", "bulletins/20261213_2.jpg", "bulletins/20261213_3.jpg", "bulletins/20261213_4.jpg"],
                pdf: "bulletins/20261213.pdf",
                news: [
                    { title: "성탄 전례 안내", body: "- (24일) 간단한 저녁식사, 저녁 8시 성탄 밤 감사성찬례, 어린이를 위한 기도\n- (25일) 오전 11시 성탄 대축일 감사성찬례, 애찬 후 선물교환 (1만원 정도의 선물을 준비해 주세요)" },
                    { title: "마르코 복음 강의와 소모임", body: "오늘 애찬 후에 3회차 마르코 복음 강의가 열립니다. 많은 참석 바랍니다." },
                    { title: "양육자 교육 안내", body: "12월과 내년 1월 셋째주일에 양육자를 대상으로 ‘신앙으로 양육하기’라는 제목으로 한주희 사제가 오셔서 교육을 합니다. 부모뿐 아니라 어린이를 양육하는 분들은 함께 하시기 바랍니다. 한주희 사제는 이화여대 대학원에서 기독교교육을 전공했고, 현재 서울교구 선교교육국장으로 시무하고 있습니다." },
                    { title: "우리교회 축성일 안내", body: "1월 24일(주일)에 입당 감사성찬례와 견진성사, 그리고 오후 3시 30분에 축성식이 있을 예정입니다." },
                    { title: "마구간 봉헌 안내", body: "마구간이 설치되었습니다. 사랑 가득한 아기 예수가 오심을 준비하며 희망터 가족과 나눌 성탄 선물을 마구간에 봉헌해 주시기 바랍니다." },
                    { title: "성서통독 730 졸업식", body: "- 일시 : 오늘 오후 2시 30분\n- 장소 : 간석교회\n- 교회에서 1시 50분에 출발합니다." },
                    { title: "관할사제 일정", body: "- 17일(목) 총사제 회의\n- 19일(토) 젠더폭력 근절을 위한 감사성찬례" },
                    { title: "이번 주 애찬 준비", body: "문운영 손옥길 신상백" }
                ]
            },
            {
                date: "2026-12-06",
                label: "2026년 12월 6일",
                season: "대림 2주일",
                images: ["bulletins/20261206_1.jpg", "bulletins/20261206_2.jpg", "bulletins/20261206_3.jpg", "bulletins/20261206_4.jpg"],
                pdf: "bulletins/20261206.pdf",
                news: [
                    { title: "12월 교회위원회 안내", body: "오늘 애찬 후에 12월 교회위원회가 열립니다. 모든 위원의 참석을 바랍니다." },
                    { title: "양육자 임시 모임 안내", body: "오늘 감사성찬례 직후에 성당에서 양육자 모임이 있습니다." },
                    { title: "우리교회 축성일 안내", body: "1월 24일(주일)에 입당 감사성찬례와 견진성사, 그리고 오후 3시 30분에 축성식이 있을 예정입니다." },
                    { title: "마구간 봉헌 안내", body: "다음 주일에 마구간을 설치할 예정입니다. 희망터 가족과 나눌 성탄 선물을 준비하셔서 마구간에 봉헌해 주시기 바랍니다." },
                    { title: "서부교무구 연합 대림절 새벽 예배 안내", body: "대림절 서부교무구 연합 예배가 진행되고 있습니다. 줌 주소는 아래와 같습니다. (월~토/밴드 참조)\n- https://us06web.zoom.us/j/89527059012?pwd=bm8XUpId4oZ75LhRRyVJ3jTbbkkcTy.1" },
                    { title: "성서통독 730 졸업식", body: "- 일시 : 12월 13일(다음 주일) 오후 2시 30분\n- 장소 : 간석교회" },
                    { title: "관할사제 일정", body: "- 9일(수) 여성성직자 후원회 초청 모임\n- 10일(목) 서부교무구 성직자 회의 및 송년회" },
                    { title: "이번 주 애찬 준비", body: "김문경 강옥금 박종미" }
                ]
            },
            {
                date: "2026-11-29",
                label: "2026년 11월 29일",
                season: "대림 1주일",
                images: ["bulletins/20261129_1.jpg", "bulletins/20261129_2.jpg", "bulletins/20261129_3.jpg", "bulletins/20261129_4.jpg"],
                pdf: "bulletins/20261129.pdf",
                news: [
                    { title: "우리교회 축성일 안내", body: "1월 24일(주일)에 입당 감사성찬례와 견진성사, 그리고 오후 3시 30분에 축성식이 있을 예정입니다." },
                    { title: "12월 교회위원회 안내", body: "다음 주일 애찬 후에 12월 교회위원회가 열립니다. 모든 위원의 참석을 바랍니다." },
                    { title: "서부교무구 연합 대림절 새벽 예배 안내", body: "내일(월)부터 서부교무구 연합 예배가 시작됩니다. 줌 주소는 아래와 같습니다. (월~토/밴드 참조)\n- https://us06web.zoom.us/j/89527059012?pwd=bm8XUpId4oZ75LhRRyVJ3jTbbkkcTy.1" },
                    { title: "교구의회 상임위원 피선 소식", body: "어제 있었던 서울교구 의회에서 민마가렛 사제가 성직자원 의장으로 선출(인준)되었고, 이니콜라 신자회장이 서부교무구 평신도협의회 회장으로 선출되었습니다." },
                    { title: "성서통독 730 졸업식", body: "- 일시 : 12월 13일(주일) 오후 2시 30분\n- 장소 : 간석교회" },
                    { title: "변주연 카타리나 교적 이전", body: "변주연 청원자는 법학전문대학원(로스쿨) 진학 준비를 위해 성직 청원 과정을 잠정 중단하고 부산으로 내려갈 예정입니다. 이에 따라 소속 교회도 부산교구 내 교회로 옮길 예정입니다." },
                    { title: "관할사제 일정", body: "- 11월 30일(월) 미추홀 장애인복지관 조흥식 사제 퇴임식\n- 12월 1일(화) 한국교회 인권센터 인권상 시상식\n- 12월 3일~5일(목~토) 생태피정 (대학원 수업)" },
                    { title: "이번 주 애찬 준비", body: "임경식 김영원 정순진" }
                ]
            }
        ]
    },

    // 사진 갤러리 (gallery.html)
    photoGallery: {
        categories: ["전체", "예배", "어린이 예배", "공동체", "교회 풍경"],
        photos: [
            {
                id: "christmas-eve-2026",
                title: "성탄 밤 감사성찬례",
                desc: "",
                category: "예배",
                date: "2026.12",
                src: "images/gallery/worship/christmas-eve-2026.webp",
                thumb: "images/gallery/worship/christmas-eve-2026-thumb.webp",
                alt: "성탄 밤 감사성찬례를 위해 촛불과 꽃, 성탄 나무로 꾸민 제대"
            },
            {
                id: "yui-in-church",
                title: "예배당에서 유이와 함께",
                desc: "",
                category: "공동체",
                date: "",
                src: "images/gallery/community/yui-in-church.webp",
                thumb: "images/gallery/community/yui-in-church-thumb.webp",
                alt: "예배당에서 사제가 하얀 개 유이의 턱을 쓰다듬는 모습"
            },
            {
                id: "p01",
                title: "예배와 기도",
                desc: "주일마다 공동체가 모여 말씀과 성찬을 나눕니다.",
                category: "예배",
                date: "2026.06",
                src: "images/gallery/worship/outdoor-eucharist-v2.webp",
                thumb: "images/gallery/worship/outdoor-eucharist-v2-thumb.webp",
                alt: "숲속에서 드리는 감사성찬례"
            },
            {
                id: "harvest-altar",
                title: "추수감사 제대",
                desc: "",
                category: "교회 풍경",
                date: "",
                src: "images/gallery/scenery/harvest-altar.webp",
                thumb: "images/gallery/scenery/harvest-altar-thumb.webp",
                alt: "추수감사 때 제대 앞에 봉헌한 햇곡식과 과일, 채소"
            },
            {
                id: "p04",
                title: "공동체 모임",
                desc: "광명교회 공동체가 모여 말씀과 삶을 나눕니다.",
                category: "공동체",
                date: "2026.06",
                src: "images/gallery/community/community-01.webp",
                thumb: "images/gallery/community/community-01-thumb.webp",
                alt: "숲에서 사제가 하얀 개 유이에게 손을 내미는 모습"
            },
            {
                id: "p11",
                title: "교회 내부 — 제대",
                desc: "광명교회 성전에 있는 캔터베리 십자가와 제대입니다.",
                category: "교회 풍경",
                date: "2026.06",
                src: "images/gallery/scenery/sanctuary-altar.webp",
                thumb: "images/gallery/scenery/sanctuary-altar-thumb.webp",
                alt: "광명교회 성전 제대"
            },
            {
                id: "p13",
                title: "2023년 녹색교회 선정",
                desc: "NCCK와 기독교환경운동연대가 2023년 광명교회를 녹색교회로 선정했습니다.",
                category: "교회 풍경",
                date: "2023.05",
                src: "images/gallery/scenery/greenchurch-award-2023.webp",
                thumb: "images/gallery/scenery/greenchurch-award-2023-thumb.webp",
                alt: "2023년 녹색교회 선정 상패"
            },
            {
                id: "p17",
                title: "하늘과 들판 위의 교회",
                desc: "",
                category: "어린이 예배",
                date: "",
                src: "images/gallery/community/children-mural-church.webp",
                thumb: "images/gallery/community/children-mural-church-thumb.webp",
                alt: "푸른 하늘과 초록 들판 위에 그린 작은 교회 벽화"
            },
            {
                id: "p18",
                title: "천사와 교회를 그린 벽화",
                desc: "",
                category: "어린이 예배",
                date: "",
                src: "images/gallery/community/children-mural-angel.webp",
                thumb: "images/gallery/community/children-mural-angel-thumb.webp",
                alt: "여러 색의 바탕 위에 천사와 교회를 그린 벽화"
            },
            {
                id: "p19",
                title: "",
                desc: "",
                category: "어린이 예배",
                date: "",
                src: "images/gallery/community/children-painting-together.webp",
                thumb: "images/gallery/community/children-painting-together-thumb.webp",
                alt: "여러 색으로 칠한 벽에 붓질하는 어린이"
            },
            {
                id: "p20",
                title: "비건 짜장도 함께 준비한 애찬",
                desc: "예배 후 애찬에 비건 짜장과 일반 짜장을 따로 마련했습니다.",
                category: "공동체",
                date: "",
                src: "images/gallery/community/agape-vegan-jjajang.webp",
                thumb: "images/gallery/community/agape-vegan-jjajang-thumb.webp",
                alt: "비건(채식) 짜장과 일반 짜장 안내문이 놓인 애찬 배식대"
            },
            {
                "id": "children-painting-joy",
                "title": "",
                "desc": "",
                "category": "어린이 예배",
                "date": "",
                "src": "images/children/painting-joy.webp",
                "thumb": "images/children/painting-joy-sm.webp",
                "alt": "붓을 들고 벽화 앞에서 두 팔을 펼친 어린이"
            },
            {
                "id": "children-card-presenting",
                "title": "",
                "desc": "",
                "category": "어린이 예배",
                "date": "",
                "src": "images/children/card-presenting.webp",
                "thumb": "images/children/card-presenting-sm.webp",
                "alt": "분홍색 카드를 사제님께 건네는 두 어린이의 뒷모습"
            },
            {
                "id": "children-card-note",
                "title": "",
                "desc": "",
                "category": "어린이 예배",
                "date": "",
                "src": "images/children/card-note.webp",
                "thumb": "images/children/card-note-sm.webp",
                "alt": "손글씨와 교회 그림으로 채운 분홍색 카드"
            }
        ]
    },

    // 주일 설교 원문. 새 설교는 items 맨 앞이 아니어도 날짜순으로 정렬해 보여 준다.
    // 설교 본문(paragraphs·footnotes)은 data/sermon-bodies.json에 pageId별로 둔다. 본문 파일은 검색 창을 처음 쓸 때만 불러온다.
    // quote는 목록 카드에 보이는 강조 문장이다(본문과 같은 문장).
    sermons: {
        intro: "주일 설교와 강연을 날짜별로 모았습니다.",
        empty: "등록된 설교가 없습니다.",
        editorNote: "본문은 원문을 살려 실었고, 강조와 주석, 설교의 소제목은 편집자가 달았습니다.",
        items: [
            {
                date: "2026-12-25",
                pageId: "2026-12-25",
                title: "주님과 함께 걷는 성탄의 길",
                toc: [{ index: 0, label: "누구에게나 기쁜 성탄일까요?" }, { index: 1, label: "아기의 모습으로 오신 하느님" }, { index: 3, label: "우리를 벗으로 삼으신 예수님" }, { index: 4, label: "작은 이들의 곁에 서는 성탄" }],
                scripture: "이사 52:7-10 / 시편 98 / 히브 1:1-4 / 요한 1:1-14",
                preacher: "민숙희(마가렛) 사제",
                quote: "하느님께서는 인간의 연약함을 멀리서 바라보지 않으셨습니다.",
            },
            {
                date: "2026-12-24",
                pageId: "2026-12-24",
                title: "빈방 있습니까?",
                toc: [{ index: 0, label: "황제의 호구조사령" }, { index: 3, label: "믿음의 눈으로 읽는 성서" }, { index: 4, label: "여관 주인이 된 덕구" }, { index: 9, label: "방을 내어주는 마음" }],
                scripture: "이사 9:1-6 / 시편 96 / 디도 2:11-14 / 루가 2:1-14",
                preacher: "이남호(사도요한) 사제",
                quote: "성서는 과학이나 역사의 눈이 아니라 믿음의 눈으로, 더불어 우리에게 주는 의미를 음미하며 읽어내야 하는 책입니다.",
                source: { label: "원문 보기(네이버 블로그)", url: "https://m.blog.naver.com/brave9955/224529912302" },
            },
            {
                date: "2026-12-20",
                pageId: "2026-12-20",
                title: "하느님은 어디에 사실까요?",
                toc: [{ index: 0, label: "하느님은 어디에 사실까요?" }, { index: 1, label: "하느님은 언제나 우리와 함께 계세요" }, { index: 2, label: "마리아는 하느님의 말씀을 받아들였어요" }, { index: 4, label: "하느님이 기뻐하시는 집" }, { index: 5, label: "예수님이 머무실 자리" }],
                scripture: "사무엘하 7:1-11, 16 / 시편 89:1-4, 19-26 / 로마 16:25-27 / 루가 1:26-38",
                preacher: "민숙희(마가렛) 사제",
                quote: "사실 하느님께는 멋진 집보다 사랑하는 사람들과 함께 있는 것이 중요했어요.",
            },
            {
                date: "2026-12-13",
                pageId: "2026-12-13",
                title: "세례 요한이 기뻐할 수 있는 이유",
                toc: [{ index: 0, label: "대림 3주일의 기쁨" }, { index: 5, label: "광야에서 외치는 소리" }, { index: 13, label: "세례 요한의 죽음" }, { index: 16, label: "소명을 아는 기쁨" }],
                scripture: "이사 61:1-4, 8-11 / 시편 126 / 1데살 5:16-24 / 요한 1:6-8, 19-28",
                preacher: "이남호(사도요한) 사제",
                quote: "우리의 영혼이 하느님께 사로잡혀 있다면, 우리는 어떠한 처지에서도 감사할 수 있는 사람이 될 수 있는 것입니다.",
                source: { label: "원문 보기(네이버 블로그)", url: "https://m.blog.naver.com/brave9955/224514459742" },
            },
            {
                date: "2026-12-06",
                pageId: "2026-12-06",
                title: "하느님의 정의가 깃든 세상을 기다리며",
                toc: [{ index: 0, label: "위로가 먼저입니다" }, { index: 1, label: "골짜기를 메우고 산을 깎아" }, { index: 2, label: "인권주일" }, { index: 3, label: "집이 안식처가 되도록" }, { index: 4, label: "마땅히 누려야 할 권리" }, { index: 5, label: "정의가 깃든 세상" }, { index: 6, label: "길을 닦는 사람들" }],
                scripture: "이사 40:1-11 / 시편 85:1-3, 8-13 / 2베드 3:8-15상 / 마르 1:1-8",
                preacher: "민숙희(마가렛) 사제",
                quote: "하느님께서는 먼저 길을 닦으라고 명령하지 않으셨습니다. 먼저 백성을 위로하셨습니다.",
            },
            {
                date: "2026-11-29",
                pageId: "2026-11-29",
                title: "기다림은 깨어있는 삶입니다",
                toc: [{ index: 0, label: "대림절의 첫 촛불" }, { index: 1, label: "하늘을 향한 호소" }, { index: 2, label: "자신을 돌아보는 기도" }, { index: 4, label: "늘 깨어 있어라" }, { index: 5, label: "외면하지 않는 신앙" }, { index: 7, label: "새 성전, 새로운 마음" }],
                scripture: "이사 63:19하-64:8 / 시편 80 / 1고린 1:3-9 / 마르 13:24-37",
                preacher: "민숙희(마가렛) 사제",
                note: "피해자 보호를 위해 사건의 구체적인 내용은 싣지 않았습니다.",
                quote: "예수님께서 말씀하시는 깨어 있음은 바로 이러한 무관심과 무감각에서 벗어나는 것입니다.",
            },
            {
                date: "2026-11-26",
                pageId: "2026-11-26",
                kind: "강연",
                title: "너는 이 무지개떡을 받아먹어라 - 경계를 가로지르며 만난 낯선 하느님",
                occasion: "퀴어와 함께하는 성공회 무지개숲 네트워크 창립 포럼",
                preacher: "민숙희(마가렛) 사제",
                quote: "무엇보다 그 시간은 제가 알고 있다고 생각했던 하느님을 새롭게 만나는 시간이었습니다.",
            },
            {
                date: "2026-11-22",
                pageId: "2026-11-22",
                title: "왕이신 그리스도는 어디에 계시는가?",
                toc: [{ index: 0, label: "왕이신 그리스도 주일" }, { index: 2, label: "세상의 왕과 다른 그리스도의 왕권" }, { index: 3, label: "에제키엘이 전하는 목자와 양" }, { index: 5, label: "가장 작은 이들 가운데 계신 왕" }, { index: 7, label: "외면하지 않는 신앙" }, { index: 9, label: "그리스도의 통치를 드러내는 교회" }],
                scripture: "에제 34:11-16,20-24 / 에페 1:15-23 / 마태 25:31-46",
                preacher: "민숙희(마가렛) 사제",
                quote: "예수님은 전혀 다른 방식으로 자신의 왕권을 보여주셨습니다.",
            },
            {
                date: "2026-06-14",
                pageId: "2026-06-14",
                toc: [{ index: 0, label: "역곡 천변의 풍경" }, { index: 2, label: "흔들리며 자란 아브라함의 믿음" }, { index: 7, label: "고통이 희망을 낳는 믿음의 길" }, { index: 11, label: "이삭을 바친 순종" }, { index: 14, label: "하느님의 자녀임을 증명하는 길" }],
                title: "어떻게 믿음의 사람이 되는가?",
                scripture: "창세 18:1-15 / 시편 116 / 로마 5:1-8 / 마태 9:35-10:8",
                preacher: "이남호(사도요한) 사제",
                source: { label: "원문 보기(네이버 블로그)", url: "https://m.blog.naver.com/brave9955/224469215214" },
                quote: "아브라함과 사라뿐만 아니라 우리도 하느님의 바로 이 말씀을 온전하게 받아들이게 되는 순간, 비로소 우리의 믿음이 어느 정도 완숙의 경지에 이르렀다고 말할 수 있는 것입니다.",
            },
            {
                date: "2026-08-09",
                pageId: "2026-08-09",
                toc: [{ index: 0, label: "흔들림 없는 믿음을 구하며" }, { index: 1, label: "풍랑 속의 제자들과 엘리야" }, { index: 5, label: "‘그러시다면’이라고 묻는 베드로" }, { index: 9, label: "물 위를 걷다 빠지는 신앙" }],
                title: "주님이십니까 그러시다면",
                scripture: "열왕상 19:9-18 / 시편 85편 / 로마 10:5-15 / 마태 14:22-33",
                preacher: "이남호(사도요한) 사제",
                source: { label: "원문 보기(네이버 블로그)", url: "https://m.blog.naver.com/brave9955/224408352749" },
                quote: "자신이 주님을 믿고 있다고 믿는 순간에는 물위도 걸을 수 있지만, 자신이 주님을 의심하는 순간에는 여지없이 물에 빠지는 것이 우리 인간들입니다.",
            },
            {
                date: "2026-07-12",
                pageId: "2026-07-12",
                toc: [{ index: 0, label: "맥추감사주일과 화분에서 키운 보리" }, { index: 3, label: "쌀농사와 보리농사로 본 인생" }, { index: 8, label: "걱정 대신 하느님의 섭리를" }],
                title: "하느님의 섭리를 돌아보는 맥추절",
                scripture: "신명 8:1-4 / 시편 119편 / 히브 11:32-40 / 마태 6:25-34",
                preacher: "이남호(사도요한) 사제",
                source: { label: "원문 보기(네이버 블로그)", url: "https://m.blog.naver.com/brave9955/224408350387" },
                quote: "이처럼 삶에는 자연의 순리에 따라 최소한 두 번의 기회가 주어집니다.",
            },
            {
                date: "2026-05-31",
                pageId: "2026-05-31",
                toc: [{ index: 0, label: "창세기에 담긴 삼위일체" }, { index: 2, label: "지성·의지·감정의 비유" }, { index: 4, label: "체험으로 만난 삼위일체 하느님" }, { index: 8, label: "삶 속에서 함께 일하시는 삼위일체 하느님" }],
                title: "우리 안에서의 삼위의 움직임",
                scripture: "창세 1:1-2:4상 / 시편 8 / 2고린 13:11-13 / 마태 28:16-20",
                preacher: "이남호(사도요한) 사제",
                source: { label: "원문 보기(네이버 블로그)", url: "https://m.blog.naver.com/brave9955/224301998494" },
                quote: "우리의 마음은 하나이지만 셋이고 셋이지만 하나이듯이 하느님도 한 분이지만 세 위격을 지니고 있다는 것입니다.",
            },
            {
                date: "2026-05-10",
                pageId: "2026-05-10",
                title: "예루살렘과 아테네가 무슨 상관이 있는가?",
                toc: [{ index: 0, label: "아테네에서 복음을 전한 바울" }, { index: 3, label: "에피쿠로스학파와 마음의 평정" }, { index: 5, label: "스토아학파와 로고스" }, { index: 6, label: "그리스 철학과 기독교의 만남" }, { index: 7, label: "양심과 구원의 가능성" }, { index: 9, label: "양심과 성령이 이끄는 삶" }],
                scripture: "사도 17:22-31 / 시편 66편 / 1베드 3:13-22 / 요한 14:15-21",
                preacher: "이남호(사도요한) 사제",
                source: { label: "원문 보기(네이버 블로그)", url: "https://m.blog.naver.com/brave9955/224288238997" },
                quote: "양심은 성령이 머무는 곳입니다.",
            },
            {
                date: "2026-04-12",
                pageId: "2026-04-12",
                toc: [{ index: 0, label: "베드로의 증언과 순수한 믿음" }, { index: 2, label: "보고서야 믿겠다던 토마" }, { index: 8, label: "하느님과 씨름하며 자란 믿음" }],
                title: "순수한 믿음을 얻기 위해",
                scripture: "사도 2:14, 22-32 / 시편 16편 / 1베드 1:3-9 / 요한 20:19-31",
                preacher: "이남호(사도요한) 사제",
                source: { label: "원문 보기(네이버 블로그)", url: "https://m.blog.naver.com/brave9955/224288237127" },
                quote: "솔직한 의심이 완벽한 고백으로 승화된 것입니다.",
            },
            {
                "date": "2026-11-08",
                "pageId": "2026-11-08",
                toc: [{ index: 0, label: "추수감사절의 유래" }, { index: 5, label: "걱정하지 말라는 말씀과 매슬로우의 욕구 5단계" }, { index: 11, label: "영적 배고픔과 하느님 나라" }],
                "title": "추수감사절의 의미를 되새기며",
                "scripture": "신명 8:1-10 / 시편 65편 / 야고 1:17-18, 21-27 / 마태 6:25-33",
                "preacher": "이남호(사도요한) 사제",
                "source": {
                    "label": "원문 보기(네이버 블로그)",
                    "url": "https://m.blog.naver.com/brave9955/224469229235"
                },
                quote: "목숨이 음식보다 소중하지 않느냐?",
            },
            {
                "date": "2026-10-11",
                "pageId": "2026-10-11",
                toc: [{ index: 0, label: "가야 할지 망설여지는 초대" }, { index: 4, label: "초대를 거절한 사람들" }, { index: 8, label: "예복을 갖춘다는 것" }, { index: 11, label: "세상에 초대받지 못한 이들" }],
                "title": "초대에 감사할 줄 아는 마음",
                "scripture": "이사 25:1-9 / 시편 23편 / 필립 4:1-9 / 마태 22:1-14",
                "preacher": "이남호(사도요한) 사제",
                "source": {
                    "label": "원문 보기(네이버 블로그)",
                    "url": "https://m.blog.naver.com/brave9955/224469225568"
                },
                quote: "우리의 믿음을 행위로 증명하는 것입니다.",
            },
            {
                date: "2026-09-20",
                pageId: "2026-09-20",
                title: "물질을 넘어서는 가치",
                toc: [{ index: 0, label: "재물과 인간의 갈등" }, { index: 2, label: "물질이 우리의 마음에 미치는 영향" }, { index: 5, label: "돈으로 환산할 수 없는 가치" }, { index: 7, label: "먼저 하느님의 나라를 구하는 삶" }, { index: 9, label: "현재를 충실히 살아가기" }],
                scripture: "신명 28:1-14 / 시편 65편 / 2고린 9:6-15 / 루가 12:16-30",
                preacher: "이남호(사도요한) 사제",
                source: { label: "원문 보기(네이버 블로그)", url: "https://m.blog.naver.com/brave9955/224474145070" },
                note: "본문 중 찬양 가사는 저작권을 고려해 싣지 않았습니다.",
                quote: "그의 재산이 생명을 보장해 주지는 못한다",
            }
        ]
    },

    navigation: [
        {
            label: "교회 소개",
            href: "about.html",
            items: [
                { label: "교회 이야기", href: "about.html#philosophy" },
                { label: "섬기는 이들", href: "about.html#priest-section" },
                { label: "성공회란?",   short: "성공회", href: "about.html#what-is-anglican" },
                { label: "대한성공회",  href: "about.html#ack" },
                { label: "교회 연혁",   short: "연혁", href: "about.html#history" },
                { label: "교회 로고",   short: "로고", href: "about.html#logo-intro" },
                { label: "녹색교회",   href: "greenchurch.html" },
                { label: "관련 기관",   href: "links.html" }
            ]
        },
        {
            label: "예배와 기도",
            href: "worship.html",
            items: [
                { label: "예배 안내",       href: "worship.html#guide" },
                { label: "예배 참여 방법",   href: "worship.html#firsttime" },
                { label: "감사성찬례 순서",  short: "성찬례 순서", href: "worship.html#eucharist-order" },
                { label: "공동기도서와 성가", short: "기도서와 성가", href: "worship.html#bcp-hymnal" },
                { label: "성무일과", href: "worship.html#daily-office" },
                { label: "어린이 예배",     href: "children.html" },
                { label: "주보·소식",       href: "bulletin.html" },
                { label: "자주 묻는 질문",   short: "질문", href: "faq.html" }
            ]
        },
        {
            label: "교회력",
            href: "sundays.html",
            items: [
                { label: "이달의 교회력", href: "sundays.html#monthly" },
                { label: "전례독서",     href: "sundays.html#lectionary" },
                { label: "절기 안내",    href: "sundays.html#seasons" },
                { label: "특별 주일",    href: "sundays.html#special" }
            ]
        },
        {
            label: "공동체",
            href: "community.html",
            items: [
                { label: "광명 희망터",   href: "hopecenter.html" },
                { label: "엠마우스 코스", href: "emmaus.html" },
                { label: "소그룹 모임",  href: "smallgroup.html" }
            ]
        },
        {
            label: "미디어",
            href: "media.html",
            items: [
                { label: "설교와 강연",   href: "sermons.html" },
                { label: "영상 갤러리",   href: "videos.html" },
                { label: "사진 갤러리",   href: "gallery.html" },
                { label: "언론보도", href: "press.html" }
            ]
        },
        {
            label: "오시는 길",
            href: "visit.html",
            items: [
                { label: "주소·연락처", href: "visit.html#location" },
                { label: "교통·주차", href: "visit.html#parking" },
                { label: "문의하기", short: "문의", href: "visit.html#contact" }
            ]
        }
    ]
};

// 새 성당으로 옮기는 날(visit.move.date, 한국 날짜)이 되면 주소·지도·장소 안내를 새 성당 것으로 바꾼다.
// 배포하지 않아도 방문자 화면이 0시에 바뀐다. 검색용 정적 HTML은 매일 새벽 자동 작업(bulletin-sync)이 다시 만든다(2026-12-22)
function applyChurchMove(data, now = new Date()) {
    const { move } = data.visit;
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(now);
    if (move) {
        const paused = today <= move.hope.until;
        data.hopeCenter.weeklyIntro = paused ? move.hope.intro : move.hope.weeklyIntro;
        if (paused) data.hopeCenter.facts = data.hopeCenter.facts.map(f => f.label === '활동' ? { ...f, value: move.hope.activity } : f);
    }
    if (!move || today < move.date) return data;
    const { after } = move;
    Object.assign(data.info, move.info);
    const { visit } = data;
    data.visit = { ...visit, car: after.car, bus: after.bus, parking: after.parking, parkingMap: after.parkingMap, note: '',
        labels: { ...visit.labels, floors: move.floorsLabel }, floors: move.floors,
        move: null, dedication: today <= after.notice.until ? after.dedication
            : today <= after.movedNotice.until ? after.moved : null };
    const { notices } = data.home.worship;
    data.home.worship.notices = [...notices.filter(n => n.href !== 'visit.html#new-church'), after.movedNotice, after.notice];
    const children = data.worship.main.find(service => service.id === 'children');
    children.place = after.childrenPlace;
    children.summary = after.childrenSummary;
    data.childrenWorship.place = after.childrenPlace;
    data.childrenWorship.heroLead = after.childrenLead;
    data.history.items.push(after.history);
    const join = data.faq.categories.find(cat => cat.id === 'join');
    join.items = join.items
        .filter(item => item.id !== 'move' || today <= after.movedNotice.until)
        .map(item => ({ ...item, ...after.faq[item.id] }));
    return data;
}
applyChurchMove(CHURCH_DATA);
