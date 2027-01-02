import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { LiturgicalCalendar, CHURCH_DATA } from './helpers/loadData.js';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const app = read('app.js');
const css = read('style.css');

// app.js 앞머리(로고 부분)만 떼어 실제 함수로 돌린다
const logoCode = app.slice(app.indexOf('const SHIELD_COLORS'), app.indexOf('let iconSprite'));
const loadLogo = calendar => new Function('LiturgicalCalendar',
    `${logoCode}; return { shieldSVG, seasonShieldColors, brandLockup, SHIELD_COLORS, SEASON_SHIELDS };`)(calendar);
const logo = loadLogo(LiturgicalCalendar);

describe('머리글 방패의 절기 색', () => {
    const DEFAULT = '#F14624', PURPLE = '#9E1F63', GOLD = '#126347', RED = '#AA1630';
    const at = iso => logo.seasonShieldColors(new Date(iso)).red;

    // 서울 자정을 앞뒤로 1분씩 본다. 2027년 부활주일은 3월 28일이다
    it.each([
        ['대림 1주일', '2026-11-29', DEFAULT, PURPLE],
        ['성탄절', '2026-12-25', PURPLE, GOLD],
        ['새해 첫날', '2027-01-01', GOLD, GOLD],
        ['공현일', '2027-01-06', GOLD, GOLD],
        ['주의 세례주일', '2027-01-10', GOLD, GOLD],
        ['주의 세례주일 다음 날', '2027-01-11', GOLD, DEFAULT],
        ['재의 수요일', '2027-02-10', DEFAULT, PURPLE],
        ['고난주일', '2027-03-21', PURPLE, RED],
        ['부활주일', '2027-03-28', RED, GOLD],
        ['성령강림주일', '2027-05-16', GOLD, RED],
        ['성령강림주일 다음 날', '2027-05-17', RED, DEFAULT],
        ['삼위일체 주일', '2027-05-23', DEFAULT, GOLD],
        ['삼위일체 주일 다음 날', '2027-05-24', GOLD, DEFAULT],
        ['왕이신 그리스도 주일', '2027-11-21', DEFAULT, GOLD],
        ['왕이신 그리스도 주일 다음 날', '2027-11-22', GOLD, DEFAULT]
    ])('%s(%s)에 바뀐다', (_, day, before, after) => {
        const midnight = Date.parse(`${day}T00:00:00+09:00`);
        expect(at(midnight - 60000)).toBe(before);
        expect(at(midnight + 60000)).toBe(after);
    });

    it('절기를 계산하지 못하면 기본형을 쓴다', () => {
        const broken = loadLogo({ compute() { throw new Error('x'); } });
        expect(broken.seasonShieldColors()).toBe(broken.SHIELD_COLORS);
        expect(loadLogo({ compute: () => ({ key: '모름' }) }).seasonShieldColors().red).toBe(DEFAULT);
        expect(at(NaN)).toBe(DEFAULT);
    });

    it('교회 소개의 절기별 로고가 실제 배정과 같다', () => {
        const { seasons } = CHURCH_DATA.logo;
        const shown = seasons.items.map(i => [i.names.join(), (logo.SEASON_SHIELDS[i.key] || logo.SHIELD_COLORS).red]);
        expect(shown).toEqual([['성탄절,부활절', GOLD], ['연중 시기', DEFAULT], ['대림절,사순절', PURPLE], ['성주간,성령강림주일', RED]]);
        const { christmas, easter, advent, lent, holyweek, pentecost } = logo.SEASON_SHIELDS;
        expect([christmas === easter, advent === lent, holyweek === pentecost]).toEqual([true, true, true]);
    });

    it('교회 소개의 큰 로고와 조합은 늘 기본형이고, 머리글만 절기 색을 쓴다', () => {
        expect(logo.shieldSVG()).toContain(DEFAULT);
        expect(app.match(/shieldSVG\(seasonShieldColors\(\)\)/g)).toHaveLength(1);
    });
});

describe('머리글 글자', () => {
    it('두 한글 이름을 한 줄에 같은 크기로, 영문을 그 위에 연하게 둔다', () => {
        const html = logo.brandLockup();
        expect(html.match(/<svg class="brand-wordmark"/g)).toHaveLength(1);
        // 대한성공회 도안 높이 34.9 × 배율 = 광명교회 도안 높이 58.7
        expect(34.9 * Number(html.match(/scale\(([\d.]+)\)/)[1])).toBeCloseTo(58.7, 1);
        expect(html.match(/translate\([\d.]+ 33\)/g)).toHaveLength(2);   // 한글 두 도안만 내린다. 글자 간격은 BI 그대로다
        expect(Number(html.match(/viewBox="0 0 491 ([\d.]+)"/)[1])).toBeGreaterThan(33 + 58.7 + 1);   // 아랫줄이 잘리지 않는 여유
        expect(html).toMatch(/class="brand-wordmark-sub" d="[^"]+"\/>/);
        expect(css).toMatch(/\.brand-wordmark-sub \{ fill: var\(--text-muted\)/);
    });
});

describe('교회 로고(BI 방패)', () => {
    it('주홍과 연두 모두 BI 원안이고, 핵심 버튼만 포인트 색이다', () => {
        expect(app).toContain("{ red: '#F14624', green: 'var(--logo-green)' }");
        // 화면 모드나 구역에 따라 로고 색을 바꾸지 않는다
        expect(css.match(/--logo-green:\s*[^;]+/g).map(v => v.replace(/\s+/g, ' '))).toEqual(['--logo-green: #59c134']);
        expect(css).toMatch(/--md-fill:\s+#d9d9d8/);
        expect(css).toMatch(/--md-cta:\s+#2b57c4/);
        expect(css.match(/background: var\(--md-cta\)/g)).toHaveLength(2);
        for (const file of ['favicon.svg', 'scripts/brand/og.html', 'scripts/brand/icon.html']) {
            expect(read(file), file).toContain('#F14624');
            expect(read(file), file).toContain('#59C134');
        }
    });

    it('로고 소개는 BI 원안 색을 보인다', () => {
        const hexes = [...read('data.js').matchAll(/name: "(?:주홍|연두)", hex: "(#\w{6})"/g)].map(m => m[1]);
        expect(hexes).toEqual(['#F14624', '#59C134']);
    });

    it('강조에 로고의 주홍·연두를 쓰지 않는다', () => {
        expect(css).not.toMatch(/var\(--accent\)|#f14624/i);
        expect(css).not.toContain('var(--logo-green)');
    });

    it('로고 설명의 상징은 모두 그림이 있다', () => {
        const marks = [...read('data.js').matchAll(/\{ mark: "(\w+)"/g)].map(m => m[1]);
        expect(marks).toEqual(['cup', 'cross', 'heart', 'g']);
        marks.forEach(m => expect(app).toMatch(new RegExp(`\\b${m}: \\{ color:`)));
    });

    it('모든 쪽의 공유 이미지 파일이 있다', () => {
        for (const page of [...readdirSync(root).filter(f => f.endsWith('.html')), 'jubo/index.html']) {
            const m = read(page).match(/og:image" content="https:\/\/[^/]+\/gmchurch_web\/(images\/brand\/[^"]+)"/);
            if (m) expect(existsSync(new URL(m[1], root)), `${page} ${m[1]}`).toBe(true);
        }
    });
});

describe('옛 app.js와 새 style.css가 섞일 때', () => {
    it.each(['brand-denomination', 'brand-name'])('머리글 %s에 폭이 있어 화면을 덮지 않는다', name => {
        expect(css).toMatch(new RegExp(`:is\\(\\.nav-logo, \\.menu-overlay-logo\\) \\.${name} \\{ width: \\d+px; \\}`));
    });

    it('머리글 글자 칸에 크기 상한이 있다', () => {
        expect(css).toMatch(/:is\(\.nav-logo, \.menu-overlay-logo\) \.nav-logo-text \{[^}]*max-width: \d+px; max-height: \d+px; clip-path:/);
    });

    it('머리글 글자 SVG는 style.css가 없어도 제 크기로 선다', () => {
        expect(logo.brandLockup()).toMatch(/class="brand-wordmark" width="\d+" height="\d+"/);
    });
});
