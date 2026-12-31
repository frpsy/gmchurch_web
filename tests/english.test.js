// 영어 화면(2026-12-31 사용자 지시 「설정 내 버튼 눌러 전부 영어로 변경. 영어권사용자위한」)
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import vm from 'node:vm';

const read = name => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const { GmEn, EN_DICT, EN_NOTES, CHURCH_DATA } = vm.runInNewContext(
    `${read('i18n-en-dict.js')}\n${read('i18n-en.js')}\n${read('data.js')}\n({ GmEn, EN_DICT, EN_NOTES, CHURCH_DATA });`, {});
const HAN = /[가-힣]/;

describe('영어 화면', () => {
    it('사전 값은 비지 않고, 문장 속 태그는 열쇠에 있는 번호를 한 번씩만 여닫는다', () => {
        const tags = s => s.match(/<\/?\d+>/g) || [];
        for (const [ko, en] of Object.entries(EN_DICT)) {
            expect(en.trim(), ko).not.toBe('');
            const used = tags(en);
            expect(new Set(used).size, ko).toBe(used.length);
            for (const tag of used) expect(tags(ko), ko).toContain(tag);
            for (const tag of used.filter(t => t[1] !== '/')) expect(en.indexOf(tag), ko).toBeLessThan(en.indexOf(tag.replace('<', '</')));
        }
    });

    it('메뉴 이름을 모두 옮긴다', () => {
        for (const top of CHURCH_DATA.navigation)
            for (const { label } of [top, ...(top.items || [])]) expect(GmEn.text(label), label).not.toMatch(HAN);
    });

    it('날짜·시각·성서 구절은 규칙으로 옮긴다', () => {
        expect(GmEn.text('2027년 1월 10일(주일)')).toBe('Sunday, January 10, 2027');
        expect(GmEn.text('연중 3주일')).toBe('Third Sunday in Ordinary Time');
        expect(GmEn.text('이사 52:7-10')).toBe('Isaiah 52:7–10');
        expect(GmEn.text('시편 98')).toBe('Psalm 98');
        expect(GmEn.text('나해(B년)')).toBe('Year B');
    });

    it('사전에 없는 문장은 한국어 그대로 둔다', () => {
        expect(GmEn.text('아무 데도 없는 문장입니다.')).toBe('아무 데도 없는 문장입니다.');
    });

    it('교회 이름은 현관 표기 Gwangmyung Church를 쓴다', () => {
        const all = Object.values(EN_DICT).join('\n');
        expect(all).not.toMatch(/Gwangmyeong Church/i);
        expect(read('app.js')).toMatch(/isEnglish\(\)\s*\? \[[^\]]*WORDMARK_EN_NAME/);   // 머리글은 BI 영문 로고타입 도안
    });

    it('app.js를 쓰는 모든 페이지가 영어를 고른 사람에게만 영어 파일을 준다', () => {
        const pages = fs.readdirSync(new URL('../', import.meta.url)).filter(name => name.endsWith('.html') && read(name).includes('app.js'));
        expect(pages.length).toBeGreaterThan(20);
        for (const name of pages) {
            const html = read(name);
            expect(html.split('</head>')[0], name).toMatch(/gm-lang'\)==='en'\)\{h\.lang='en'.*document\.write\('<script src="i18n-en-dict\.js\?v=\w+" defer><\\\/script><script src="i18n-en\.js\?v=\w+" defer>/);
            expect(html, name).not.toMatch(/^\s*<script[^>]*src="i18n-en/m);
        }
    });

    it('?lang=en 주소로 열면 그 언어를 저장하고, 단추로 바꿀 때는 주소에서 뺀다', () => {
        const head = read('visit.html').split('</head>')[0];
        const boot = head.match(/<script>(\(\(\)=>\{const h=.*?)<\/script>/)[1];
        const open = (search, saved) => {
            const store = new Map(saved ? [['gm-lang', saved]] : []);
            const root = { dataset: {}, classList: { add() {}, remove() {} } };
            vm.runInNewContext(boot, {
                document: { documentElement: root, write() {} }, location: { search, hash: '' },
                localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
                addEventListener() {}, setTimeout() {},
            });
            return root.lang ?? 'ko';
        };
        expect(open('?lang=en')).toBe('en');
        expect(open('?a=1&lang=ko', 'en')).toBe('ko');
        expect(open('', 'en')).toBe('en');
        expect(open('?lang=english')).toBe('ko');
        for (const name of fs.readdirSync(new URL('../', import.meta.url)).filter(n => n.endsWith('.html') && read(n).includes('app.js')))
            expect(read(name).split('</head>')[0], name).toContain("exec(location.search);if(q)localStorage.setItem('gm-lang',q[1]);");
        expect(read('app.js')).toContain("url.searchParams.delete('lang')");
    });

    it('전환 단추는 화면 모드 단추 옆에 있고, 원문 칸에는 영어 안내를 단다', () => {
        const app = read('app.js');
        expect(app.match(/id="nav-lang-toggle"/g)).toHaveLength(1);
        expect(app.match(/ data-lang-toggle type="button"/g)).toHaveLength(3);   // PC 메뉴바, 전체 메뉴, 푸터
        expect(app.indexOf('id="nav-lang-toggle"')).toBeGreaterThan(app.indexOf('id="nav-theme-toggle"'));
        expect(EN_NOTES.map(([selector]) => selector)).toEqual(expect.arrayContaining(['#sermons-full', '#bulletin-full', '#press-table']));
    });
});

describe('회색 유리 상단바(2026-12-31 사용자 확정)', () => {
    const css = read('style.css');

    it('맨 위에서부터 선 없이 회색 유리다', () => {
        expect(css).toContain('#main-nav:not(.mega-open)::before {\n        background: var(--bar-glass-on);');
        expect(css).not.toContain('.scrolled');
        expect(css).toMatch(/#main-nav\.has-page-title ~ main \.gc-page-nav \{ background-color: var\(--bar-glass-on\); \}/);
        expect(css).not.toContain('#main-nav::after');
        expect(css).toContain('#main-nav.bar-instant, ');
    });

    it('휴대폰 맨 윗줄은 쪽 바탕과 같은 색이다(홈은 회색, 나머지는 흰색)', () => {
        const app = read('app.js');
        expect(app).toContain("contains('home') ? (dark ? '#141414' : '#f5f5f5') : (dark ? '#1e1e1e' : '#ffffff')");
        expect(css).toContain('.home #main-nav { background-color: var(--cream); }');
        expect(read('index.html')).toContain('<meta name="theme-color" content="#f5f5f5">');
        expect(read('visit.html')).toContain('<meta name="theme-color" content="#ffffff">');
        expect(css).toMatch(/#main-nav \{[^}]*background: var\(--white\);\s*-webkit-background-clip: text;\s*background-clip: text;/);
        expect(app.match(/syncBarColor\(\);/g)).toHaveLength(1);   // 화면 모드
    });

    it('유리 색과 알약 색은 밝은 화면과 어두운 화면에 따로 있다', () => {
        expect(css.match(/--bar-glass-on:/g)).toHaveLength(2);
        expect(css.match(/--bar-pill:/g)).toHaveLength(2);
    });
});
