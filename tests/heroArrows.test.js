// 상위 메뉴 여섯 쪽의 제목 옆 화살표와 밀 때 나타나는 옆 메뉴 이름(2026-12-26)
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const root = new URL('../', import.meta.url);
const source = readFileSync(new URL('app.js', root), 'utf8');
const css = readFileSync(new URL('style.css', root), 'utf8');
const MENU = [['about.html', '교회 소개'], ['worship.html', '예배와 기도'], ['sundays.html', '교회력']];

function node() {
    const classes = new Set(), attrs = {}, on = {};
    return {
        style: {}, attrs, on, classes,
        classList: { add: c => classes.add(c), remove: c => classes.delete(c), toggle: (c, v) => (v ? classes.add(c) : classes.delete(c)) },
        setAttribute: (k, v) => { attrs[k] = v; },
        addEventListener: (k, fn) => { on[k] = fn; },
    };
}

function setup(page, { reduced = false } = {}) {
    const h1 = node(), arrows = [], hero = node();
    hero.append = a => arrows.push(a);
    hero.querySelector = s => (s === 'h1' ? h1 : s === '.hero-arrow' ? arrows[0] || null : null);
    hero.querySelectorAll = () => arrows;
    const main = { querySelector: s => (s === '.page-hero' || hero.classes.has('is-pulling') ? hero : null) };
    const links = MENU.map(([href, name]) => ({
        textContent: ` ${name} `, matches: () => false,
        getAttribute: k => (k === 'href' ? href : href === page ? 'page' : null),
    }));
    const logo = { matches: () => true, getAttribute: () => 'index.html' };
    const nav = { isConnected: true, querySelector: () => links.find(l => l.getAttribute('aria-current')) || null, querySelectorAll: () => links };
    const context = createContext({
        URL, console, setTimeout, clearTimeout,
        window: { addEventListener() {}, PageRevealEvent: true, innerWidth: 390, location: new URL('https://site.test/' + page), matchMedia: () => ({ matches: reduced }) },
        document: {
            addEventListener() {}, startViewTransition() {}, getElementById: () => nav,
            querySelector: s => (s === 'main > .page-hero' ? hero : s === 'a.nav-logo[href]' ? logo : null),
            createElement: () => {
                const a = node(), span = node();
                a.span = span;
                a.querySelector = () => span;
                a.matches = s => a.className.includes(s.slice(1));
                return a;
            },
        },
    });
    runInContext(source, context);
    runInContext('HeroArrows.render()', context);
    return { context, hero, h1, main, arrows, run: code => { context.main = main; return runInContext(code, context); } };
}

describe('제목 옆 화살표', () => {
    it.each([
        ['worship.html', ['이전 메뉴, 교회 소개', 'about.html'], ['다음 메뉴, 교회력', 'sundays.html']],
        ['about.html', ['이전 메뉴, 홈', 'index.html'], ['다음 메뉴, 예배와 기도', 'worship.html']],
        ['sundays.html', ['이전 메뉴, 예배와 기도', 'worship.html'], ['다음 메뉴, 홈', 'index.html']],
    ])('%s: 밀기와 같은 순서로 잇는다', (page, prev, next) => {
        const { arrows } = setup(page);
        expect(arrows.map(a => [a.attrs['aria-label'], a.href])).toEqual([prev, next]);
    });

    it('상위 메뉴가 아닌 쪽에는 두지 않고, 다시 그려도 겹치지 않는다', () => {
        expect(setup('faq.html').arrows).toHaveLength(0);
        const { arrows, run } = setup('worship.html');
        run('HeroArrows.render()');
        expect(arrows).toHaveLength(2);
    });

    it('누르면 새로고침 없이 그 방향으로 넘어가고, 움직임을 줄인 기기에서는 바로 바뀐다', () => {
        for (const [reduced, travel] of [[false, 390], [true, 0]]) {
            const { context, arrows } = setup('worship.html', { reduced });
            const page = runInContext('PageSwitch', context);
            page.targetFor = () => 'sundays.html';
            page.go = vi.fn();
            const event = { preventDefault: vi.fn() };
            arrows[1].on.click(event);
            expect(event.preventDefault).toHaveBeenCalledOnce();
            expect(page.go).toHaveBeenCalledWith('sundays.html', true, travel);
            arrows[1].on.click({ ...event, metaKey: true });   // 새 탭으로 여는 것은 브라우저에 맡긴다
            expect(page.go).toHaveBeenCalledOnce();
        }
    });

    it('미는 만큼 제목이 물러나고 갈 메뉴 이름이 나타나며, 놓으면 되돌아온다', () => {
        const { arrows: [prev, next], h1, hero, run } = setup('worship.html');
        run('HeroArrows.pull(main, -25, 42)');
        expect(h1.style.opacity).toBe(0.5);
        expect([prev.span.style.opacity, next.span.style.opacity]).toEqual([0, 0.5]);
        expect(next.classes.has('is-ready')).toBe(false);
        run('HeroArrows.pull(main, -42, 42)');
        expect(next.classes.has('is-ready')).toBe(true);
        run('HeroArrows.pull(main, 60, 42)');
        expect([prev.span.style.opacity, next.span.style.opacity]).toEqual([1, 0]);
        expect([prev.classes.has('is-ready'), next.classes.has('is-ready')]).toEqual([true, false]);
        run('HeroArrows.release(main)');
        expect([h1.style.opacity, prev.span.style.opacity, prev.classes.size, hero.classes.size]).toEqual(['', '', 0, 0]);
    });

    it('열리고 2초 뒤 사라지고, 제목을 누르거나 밀었다 놓으면 다시 보인다', () => {
        vi.useFakeTimers();
        try {
            const { hero, run } = setup('worship.html');
            const quiet = () => hero.classes.has('is-quiet');
            expect(quiet()).toBe(false);
            vi.advanceTimersByTime(2000);
            expect(quiet()).toBe(true);
            hero.on.click();
            expect(quiet()).toBe(false);
            vi.advanceTimersByTime(2000);
            run('HeroArrows.pull(main, -42, 42); HeroArrows.release(main)');
            expect(quiet()).toBe(false);
            vi.advanceTimersByTime(2000);
            expect(quiet()).toBe(true);
        } finally { vi.useRealTimers(); }
    });

    it('넓은 화면에서는 감춘다', () => {
        expect(css).toContain('\n.hero-arrow { display: none; }');
    });
});
