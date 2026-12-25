import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

// 다른 쪽으로 갈 때 메뉴를 먼저 닫으면 지금 쪽이 잠깐 다시 보였다(2026-12-24).
function tap(href, target = '') {
    const calls = [];
    const menu = vm.runInNewContext(app.slice(app.indexOf('const MenuOverlay = {')) + '\nMenuOverlay;', {
        BackClose: { release: () => false },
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

describe('전체 메뉴에서 손을 뗀 뒤', () => {
    // click을 기다리는 동안 눌린 바탕이 꺼졌다 켜지고, 이동을 바로 시작하면 표시가 그려지지 않았다(2026-12-25).
    function setup(held = true) {
        const log = [], frames = [], timers = [];
        const menu = vm.runInNewContext(app.slice(app.indexOf('const MenuOverlay = {')) + '\nMenuOverlay;', {
            BackClose: { release: () => held },
            history: { state: { overlay: true } },
            window: { location: { pathname: '/about.html', hash: '' } },
            document: { elementFromPoint: x => x },
            location: { replace: href => log.push(href) },
            requestAnimationFrame: f => frames.push(f),
            setTimeout: f => timers.push(f), clearTimeout() {},
        });
        const link = href => {
            const a = { target: '', getAttribute: () => href, contains: x => x === 'in', closest: () => a,
                classList: { contains: () => false, add: c => log.push('+' + c), remove: c => log.push('-' + c) } };
            return a;
        };
        return { menu, log, frames, timers, link };
    }
    const up = (a, over = 'in', pointerType = 'touch') => ({ pointerType, target: a, clientX: over, clientY: 0 });

    it('떼는 순간 이동 표시를 붙이고 click이 오지 않으면 지운다', () => {
        const { menu, log, timers, link } = setup();
        menu._holdPress(up(link('worship.html')));
        expect(log).toEqual(['+is-going']);
        timers[0]();
        expect(log).toEqual(['+is-going', '-is-going']);
    });
    it('밖에서 뗐거나 같은 쪽 구역이거나 마우스면 붙이지 않는다', () => {
        const { menu, log, link } = setup();
        menu._holdPress(up(link('worship.html'), 'out'));
        menu._holdPress(up(link('about.html#history')));
        menu._holdPress(up(link('worship.html'), 'in', 'mouse'));
        expect(log).toEqual([]);
    });
    it('눌린 표시를 그린 다음 이동한다', () => {
        const { menu, log, frames, link } = setup();
        menu._handleLinkClick({ preventDefault: () => log.push('막음') }, link('worship.html'));
        expect(log).toEqual(['+is-going', '막음']);
        frames.shift()(); frames.shift()();
        expect(log).toEqual(['+is-going', '막음', 'worship.html']);
    });
    it('기다리다 다시 눌러도 뒤로 가기 칸을 늘리지 않는다', () => {
        const { menu, log, link } = setup(false);
        menu._handleLinkClick({ preventDefault: () => log.push('막음') }, link('worship.html'));
        expect(log).toContain('막음');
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

describe('전체 메뉴 누름 표시', () => {
    // 사파리의 진한 회색 누름 표시가 겹치고, 손을 뗀 뒤 바탕이 비었다가 다시 칠해져 번쩍이고 깜박였다(2026-12-25).
    const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
    it('사파리 기본 누름 표시를 끈다', () => {
        expect(css).toMatch(/\.menu-overlay, #nav-menu-trigger \{ -webkit-tap-highlight-color: transparent; \}/);
    });
    it('누르는 동안과 이동을 기다리는 동안 같은 바탕을 쓰고, 그 사이를 비우지 않는다', () => {
        expect(css).toMatch(/:is\(:active, \.is-going\),\s*#main-nav #nav-menu-trigger:active \{ background-color: var\(--cream\); transition: none; \}/);
        expect(css).toMatch(/#main-nav #nav-menu-trigger \{ transition: background-color 0\.12s linear 0\.12s; \}/);
        expect(css.match(/\.menu-overlay a\.is-going \{([^}]*)\}/)[1].trim()).toBe('background-color: var(--cream);');
    });
});
