import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

// 다른 쪽으로 갈 때 메뉴를 먼저 닫으면 지금 쪽이 잠깐 다시 보였다(2026-12-24).
function tap(href, target = '') {
    const calls = [];
    const menu = vm.runInNewContext(app.slice(app.indexOf('const MenuOverlay = {')) + '\nMenuOverlay;', {
        BackClose: { release: () => false },
        PageSwitch: { canSwitch: () => false },
        NavRenderer: { _updateActive() {} },
        App: { _scrollToHash() {} },
        history: { pushState() {}, replaceState() {} },
        location: {},
        window: { location: { pathname: '/about.html', hash: '' } },
        requestAnimationFrame: () => {}, clearTimeout() {},
    });
    menu.close = () => calls.push('close');
    menu._handleLinkClick({ preventDefault() {} }, {
        target, getAttribute: () => href, classList: { add: c => calls.push(c) },
    });
    return calls;
}

describe('전체 메뉴 링크', () => {
    it('다른 쪽으로 갈 때는 열어 둔 채 누른 표시를 남긴다', () => {
        expect(tap('worship.html')).toEqual(['is-going']);
        expect(tap('worship.html#guide')).toEqual(['is-going']);
    });
    it('같은 쪽 구역·새 창·바깥 주소는 메뉴를 닫는다', () => {
        expect(tap('about.html#history')).toEqual(['close']);
        expect(tap('about.html')).toEqual(['close']);   // 지금 쪽을 다시 받지 않는다
        expect(tap('news.html', '_blank')).toEqual(['close']);
        expect(tap('https://example.com/')).toEqual(['close']);
    });
});

describe('전체 메뉴에서 쪽을 고를 때', () => {
    function setup({ held = true, target = 'worship.html', switched = true } = {}) {
        const log = [], frames = [], timers = [];
        const menu = vm.runInNewContext(app.slice(app.indexOf('const MenuOverlay = {')) + '\nMenuOverlay;', {
            BackClose: { release: () => held },
            PageSwitch: { canSwitch: () => Boolean(target), targetFor: () => target, cancel: () => log.push('취소'),
                go: async (to, push) => { log.push(`본문 ${to} ${push}`); return switched; } },
            history: { state: held ? { overlay: true } : null },
            window: { location: { pathname: '/about.html', hash: '' } },
            location: { replace: href => log.push('replace ' + href), assign: href => log.push('assign ' + href) },
            requestAnimationFrame: f => frames.push(f),
            setTimeout: f => timers.push(f), clearTimeout() {},
        });
        menu.close = gone => log.push('닫기 ' + gone);
        const link = { target: '', getAttribute: () => 'worship.html', classList: { add: c => log.push('+' + c) } };
        const press = () => menu._handleLinkClick({ preventDefault: () => log.push('막음') }, link);
        return { log, frames, timers, press };
    }

    // 새로고침을 기다리지 않고 바로 넘어간다(2026-12-26 사용자 지시 「각 메뉴를 누르면 즉시 이동」)
    it('본문만 바꾸고 메뉴를 바로 걷는다', async () => {
        const { log, press } = setup();
        press();
        await new Promise(setImmediate);
        expect(log).toEqual(['+is-going', '막음', '본문 worship.html replace', '닫기 true']);
    });
    it('메뉴가 뒤로 가기 칸을 쌓기 전이면 새 칸을 더한다', () => {
        const { log, press } = setup({ held: false });
        press();
        expect(log).toContain('본문 worship.html true');
    });
    it('본문을 바꾸지 못했으면 메뉴를 걷지 않고, 너무 늦으면 보통 이동으로 돌린다', async () => {
        const { log, timers, press } = setup({ switched: false });
        press();
        await new Promise(setImmediate);
        expect(log).not.toContain('닫기 true');
        timers[0]();
        expect(log.slice(-2)).toEqual(['취소', 'replace worship.html']);
    });
    it('본문만 바꿀 수 없는 쪽이면 눌린 표시를 그린 다음 이동한다', () => {
        const { log, frames, press } = setup({ target: null });
        press();
        expect(log).toEqual(['+is-going', '막음']);
        frames.shift()(); frames.shift()();
        expect(log.at(-1)).toBe('replace worship.html');
    });
});

describe('손을 떼는 순간 누르기', () => {
    // 아이폰은 손을 뗀 뒤 click을 늦게 보낸다. 밀기와 길게 누르기는 누른 것으로 치지 않는다.
    function setup() {
        let now = 1000;
        const on = {}, el = { click: () => { el.clicks += 1; }, clicks: 0 };
        const menu = vm.runInNewContext(app.slice(app.indexOf('const MenuOverlay = {')) + '\nMenuOverlay;', { performance: { now: () => now }, Math });
        menu._fastTap({ addEventListener: (type, f) => { on[type] = f; } }, () => el);
        const tap = ({ hold = 80, dx = 0, scroll = false, fingers = 1 } = {}) => {
            let stopped = false;
            on.touchstart({ target: el, touches: Array.from({ length: fingers }, () => ({ clientX: 10, clientY: 10 })) });
            now += hold;
            if (scroll) on.scroll();
            on.touchend({ cancelable: true, touches: [], changedTouches: [{ clientX: 10 + dx, clientY: 10 }], preventDefault: () => { stopped = true; } });
            return [el.clicks, stopped];
        };
        return { tap, on, wait: ms => { now += ms; } };
    }
    it('제자리에서 떼면 바로 누르고, 뒤따르는 click은 막는다', () => {
        expect(setup().tap()).toEqual([1, true]);
    });
    it('밀었거나 오래 눌렀거나 두 손가락이면 두고 본다', () => {
        for (const how of [{ dx: 30 }, { hold: 900 }, { scroll: true }, { fingers: 2 }]) expect(setup().tap(how)).toEqual([0, false]);
    });
    it('미끄러지는 목록을 멈추려고 댄 손가락은 누름이 아니다', () => {
        const { tap, on, wait } = setup();
        on.scroll(); wait(20);
        expect(tap()).toEqual([0, false]);
        wait(200);
        expect(tap()).toEqual([1, true]);
    });
});

describe('전체 메뉴 등장 효과', () => {
    // 흐림(filter)으로 나타나게 하면 아이폰 사파리에서 마지막 줄이 흐린 채 남았다(2026-12-24).
    it('filter를 쓰지 않는다', () => {
        const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
        const frames = css.match(/@keyframes menu-row-in \{[\s\S]*?\n\}/)[0];
        expect(frames).not.toMatch(/filter/);
    });
    // 펼친 항목을 투명에서 띄우면 누른 순간 목록 자리가 비어 깜박였다(2026-12-25).
    it('펼친 하위 항목은 처음부터 보인다', () => {
        const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
        expect(css).not.toMatch(/\.menu-sitemap-list li[^{]*\{[^}]*animation/);
    });
});

describe('전체 메뉴 펼침 자리', () => {
    const reveal = (group, scrollTop = 300) => {
        const menu = vm.runInNewContext(app.slice(app.indexOf('const MenuOverlay = {')) + '\nMenuOverlay;', {});
        menu._scroller = { scrollTop, getBoundingClientRect: () => ({ top: 100, bottom: 500 }) };
        menu._revealGroup({ getAttribute: () => 'true', closest: () => ({ getBoundingClientRect: () => group }) });
        return menu._scroller.scrollTop;
    };
    it('위로 사라진 묶음과 아래로 넘친 묶음을 화면 안으로 옮긴다', () => {
        expect(reveal({ top: -100, bottom: 200 })).toBe(100);
        expect(reveal({ top: 400, bottom: 560 })).toBe(360);
        expect(reveal({ top: 150, bottom: 700 })).toBe(350);   // 화면보다 길면 제목을 맨 위에 둔다
        expect(reveal({ top: 150, bottom: 400 })).toBe(300);
    });
});

describe('전체 메뉴 검색 Enter', () => {
    it('한글을 조합하는 중에는 첫 결과로 넘어가지 않는다', () => {
        expect(app).toMatch(/e\.key !== 'Enter' \|\| e\.isComposing/);
    });
});

describe('전체 메뉴 지금 쪽 표시', () => {
    // 지금 쪽이 든 묶음을 회색으로 칠했더니 방금 누른 자국이 남은 것처럼 보였다(2026-12-25).
    it('바탕을 칠하지 않는다', () => {
        const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
        const rules = css.match(/^.*\.menu-sitemap[^{]*\[aria-current[^{]*\{[^}]*\}/gm);
        expect(rules.length).toBeGreaterThan(0);
        rules.filter(rule => !/:hover/.test(rule)).forEach(rule => expect(rule).not.toMatch(/background/));
    });
});

describe('전체 메뉴 지금 보는 곳 글자', () => {
    // 휴대폰에서 묶음이 모두 접혀 있으면 굵기만으로는 어느 줄인지 알 수 없었다(2026-12-29)
    const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
    it('지금 쪽 이름 옆에 보이고, 낭독기는 두 번 읽지 않는다', () => {
        expect(css).toMatch(/\.menu-sitemap a\[aria-current="page"\]::after \{\s*content: "지금 보는 곳";\s*content: "지금 보는 곳" \/ "";/);
    });
    it('하위 쪽이면 접힌 묶음 이름 옆에만 보인다', () => {
        expect(css).toMatch(/\.menu-sitemap-toggle\[aria-expanded="false"\]\) > a\[aria-current="true"\]::after/);
    });
});

describe('전체 메뉴 누름 표시', () => {
    // 사파리의 진한 회색 누름 표시가 겹치고, 손을 뗀 뒤 바탕이 비었다가 다시 칠해져 번쩍이고 깜박였다(2026-12-25).
    const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
    it('사파리 기본 누름 표시를 끈다', () => {
        expect(css).toMatch(/^html \{[^}]*-webkit-tap-highlight-color: transparent;/m);
    });
    it('누르는 동안과 이동을 기다리는 동안 같은 바탕을 쓰고, 그 사이를 비우지 않는다', () => {
        expect(css).toMatch(/:is\(:active:where\(:not\(\.no-press, \.is-touch \*\)\), \.is-pressed, \.is-going\),\s*#main-nav #nav-menu-trigger:active \{ background-color: var\(--cream\); transition: none; \}/);
        expect(css).toMatch(/#main-nav #nav-menu-trigger \{ transition: background-color 0\.12s linear 0\.12s; \}/);
        expect(css.match(/\.menu-overlay a\.is-going \{([^}]*)\}/)[1].trim()).toBe('background-color: var(--cream);');
    });
});

describe('메뉴에 있는 쪽', () => {
    // 목록에 빠지면 그 쪽만 새로고침되어 느리게 넘어간다
    it('모두 본문만 바꿔 넘어갈 수 있다', () => {
        const { CHURCH_DATA } = vm.runInNewContext(readFileSync(new URL('../data.js', import.meta.url), 'utf8') + '\n({ CHURCH_DATA });');
        const routes = new Set(app.match(/_routes: new Set\(\[([\s\S]*?)\]\)/)[1].match(/[\w-]+\.html/g));
        const files = CHURCH_DATA.navigation.flatMap(top => [top, ...top.items]).map(item => item.href.split('#')[0]);
        expect(files.filter(file => !routes.has(file))).toEqual([]);
        routes.forEach(file => {
            const html = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
            expect(html.slice(html.indexOf('</main>')), file).not.toMatch(/<script(?![^>]*\bsrc=)/);
        });
    });
});

describe('긴 쪽을 나눠서 꺼내기', () => {
    // 한 덩어리라도 감춘 채 남으면 그 부분이 빈 화면이 된다
    const setup = heights => {
        const log = [];
        const frames = [];
        const cls = name => { const set = new Set([name]); return { add: c => set.add(c), remove: c => set.delete(c), has: c => set.has(c) }; };
        const blocks = heights.map((bottom, i) => ({ i, classList: cls(''), getBoundingClientRect: () => ({ bottom }), matches: () => false }));
        const main = {
            isConnected: true, classList: cls('is-building'),
            querySelectorAll: sel => sel === '.is-ready' ? blocks.filter(b => b.classList.has('is-ready')) : blocks,
        };
        const src = app.slice(app.indexOf('    _showFirst(main) {'), app.indexOf('    // 본문만 바뀌면 화면 낭독기가 새 페이지를'));
        let now = 0;
        const page = vm.runInNewContext(`({${src}})`, {
            Array, window: { innerHeight: 800 }, MoreToggle: { render: () => log.push('접기') },
            performance: { now: () => (now += 4) }, requestAnimationFrame: fn => frames.push(fn),
        });
        return { page, main, blocks, frames, log };
    };
    const ready = blocks => blocks.filter(b => b.classList.has('is-ready')).map(b => b.i);

    it('화면을 채울 만큼 먼저 꺼내고, 나머지를 모두 꺼낸 뒤 표시를 지운다', () => {
        const { page, main, blocks, frames, log } = setup([300, 900, 1500, 2100, 2700, 3300]);
        const later = page._showFirst(main);
        expect(ready(blocks)).toEqual([0, 1]);
        page._showRest(later, main, () => log.push('끝'));
        let count = 0;
        while (frames.length) { frames.shift()(); count++; }
        expect(count).toBeGreaterThan(1);
        expect(main.classList.has('is-building')).toBe(false);
        expect(ready(blocks)).toEqual([]);
        expect(log.at(-1)).toBe('끝');
    });

    it('본문을 통째로 담은 상자(-full)는 안쪽 카드로 나눈다', () => {
        const { page, main, blocks } = setup([300, 900, 1500]);
        const box = { matches: sel => sel === '[id$="-full"]', children: blocks };
        main.querySelectorAll = () => [box];
        expect(page._showFirst(main).map(b => b.i)).toEqual([2]);
        expect(ready(blocks)).toEqual([0, 1]);
    });

    it('그사이 다른 쪽으로 넘어가면 그만둔다', () => {
        const { page, main, frames, log } = setup([900, 1500, 2100]);
        page._showRest(page._showFirst(main), main, () => log.push('끝'));
        main.isConnected = false;
        while (frames.length) frames.shift()();
        expect(log).not.toContain('끝');
    });
});

describe('휴대폰 전체 메뉴는 비치지 않는다', () => {
    // 투명에서 띄우는 0.1초 동안 이전 쪽 글자가 메뉴 뒤에 겹쳐 보였다(2026-12-26).
    it('뜰 때도 걷힐 때도 흐려지는 움직임이 없다', () => {
        const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
        expect(css).toMatch(/@media \(max-width: 768px\) \{\s*\.menu-overlay, \.menu-overlay\.is-gone \{ transition: none; \}/);
        expect(css).not.toMatch(/\.menu-overlay\.is-entering \{[^}]*transition/);
    });
});

describe('초점 테두리', () => {
    // 메뉴를 손으로 닫으면 ☰에 파란 테두리와 회색 바탕이 남았다(2026-12-26).
    it('손으로 누르면 숨기고, 자판을 누르면 다시 보인다', () => {
        const on = {}, classes = new Set();
        const ring = vm.runInNewContext(app.slice(app.indexOf('const FocusRing = {'), app.indexOf('const App = {')) + '\nFocusRing;', {
            window: { addEventListener: (type, f) => { on[type] = f; } },
            document: { documentElement: { classList: { add: c => classes.add(c), remove: c => classes.delete(c) } } },
        });
        ring.init();
        on.pointerdown();
        expect([...classes]).toEqual(['is-pointing']);
        on.keydown();
        expect([...classes]).toEqual([]);
    });
});
