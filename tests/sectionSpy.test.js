import { expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

const classes = () => {
    const set = new Set();
    return { has: n => set.has(n), toggle: (n, on) => { on ? set.add(n) : set.delete(n); } };
};

// 휴대폰에서는 옮겨 온 쪽을 나눠 그린다. 그리는 도중에 재면 구역이 겹쳐 있어 뒤쪽 칸이 켜졌다(2026-12-28)
it('쪽을 다 그린 뒤에 지금 보는 구역을 강조한다', () => {
    let building = true;
    const frames = [];
    const tops = { a: 100, b: 100 };   // 그리는 동안에는 두 구역이 같은 자리에 겹친다
    const links = ['a', 'b'].map(id => ({ dataset: { spy: id }, classList: classes() }));
    const context = createContext({
        window: { innerHeight: 800, addEventListener: vi.fn(), location: { pathname: '/', hash: '' }, matchMedia: () => ({ matches: false }) },
        document: {
            addEventListener() {},
            querySelector: s => (s === 'main.is-building' && building ? {} : null),
            getElementById: id => ({ getBoundingClientRect: () => ({ top: tops[id] }) }),
        },
        getComputedStyle: () => ({ paddingTop: '0px' }),
        requestAnimationFrame: fn => frames.push(fn),
        setTimeout: vi.fn(), clearTimeout: vi.fn(),
    });
    runInContext(source, context);
    context.links = links;
    runInContext("AboutNavRenderer.bindSpy(links, 'spy')", context);
    frames.shift()();
    expect(links.some(l => l.classList.has('is-active'))).toBe(false);
    building = false;
    tops.b = 1500;
    frames.shift()();
    expect(links.map(l => l.classList.has('is-active'))).toEqual([true, false]);
    expect(frames).toHaveLength(0);
});

it('쪽을 옮기면 PC 펼침 메뉴의 하위 쪽 표시도 함께 바뀐다', () => {
    const subs = ['greenchurch.html', 'about.html#history', 'links.html'].map(href => ({ getAttribute: () => href, classList: classes() }));
    subs[0].classList.toggle('is-current', true);
    const context = createContext({
        window: { location: { pathname: '/links.html', hash: '' }, addEventListener() {} },
        document: { addEventListener() {}, querySelectorAll: s => (s === '#nav-mega li a' ? subs : []) },
        CHURCH_DATA: { navigation: [{ href: 'about.html', items: [{ href: 'links.html' }] }] },
        setTimeout: vi.fn(),
    });
    runInContext(source, context);
    runInContext('NavRenderer._updateActive()', context);
    expect(subs.map(a => a.classList.has('is-current'))).toEqual([false, false, true]);
});

it('쪽을 옮기면 PC 전체 메뉴의 지금 쪽 표시도 함께 바뀐다', () => {
    const heads = ['about.html', 'worship.html'].map(href => ({ getAttribute: () => href, classList: classes() }));
    heads[0].classList.toggle('active', true);
    const context = createContext({
        window: { location: { pathname: '/worship.html', hash: '' }, addEventListener() {} },
        document: { addEventListener() {}, querySelectorAll: s => (s.includes('nav-mega-head') ? heads : []) },
        CHURCH_DATA: { navigation: [{ href: 'about.html' }, { href: 'worship.html' }] },
        setTimeout: vi.fn(),
    });
    runInContext(source, context);
    runInContext('NavRenderer._updateActive()', context);
    expect(heads.map(h => h.classList.has('active'))).toEqual([false, true]);
});

// 사파리는 Tab이 링크와 단추를 건너뛰므로 브라우저에 맡기면 검색칸 다음에 메뉴 뒤 화면으로 빠졌다(2026-12-28)
it('전체 메뉴에서 Tab은 늘 메뉴 안의 다음 자리로 간다', () => {
    const document = { addEventListener() {}, activeElement: null };
    const context = createContext({
        window: { addEventListener() {}, location: { pathname: '/', hash: '' } },
        document, setTimeout: vi.fn(),
    });
    runInContext(source, context);
    const items = ['logo', 'search', 'close'].map(name => ({ name, offsetParent: {}, focus() { document.activeElement = this; } }));
    const keydown = [];
    const quiet = { addEventListener() {} };
    context.parts = {
        _trigger: quiet, _input: quiet, _fastTap() {},
        _overlay: { addEventListener: (type, fn) => type === 'keydown' && keydown.push(fn), querySelectorAll: () => items },
    };
    runInContext('Object.assign(MenuOverlay, parts)._bindEvents()', context);
    const tab = shiftKey => {
        const preventDefault = vi.fn();
        keydown.forEach(fn => fn({ key: 'Tab', shiftKey, preventDefault }));
        expect(preventDefault).toHaveBeenCalled();
        return document.activeElement.name;
    };
    document.activeElement = items[1];
    expect([tab(false), tab(false), tab(true), tab(true)]).toEqual(['close', 'logo', 'close', 'search']);
    document.activeElement = {};   // 막 열어 초점이 창 자체에 있을 때
    expect(tab(true)).toBe('close');
});
