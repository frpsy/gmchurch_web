// 화면 끝을 밀어 돌아올 때 머리글까지 텅 빈 장면이 끼지 않는다(2026-12-31 사용자 지적 「메뉴 버튼이 번쩍 튄다」)
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

function setup() {
    const frames = [];
    const rootNames = new Set();
    const window = {
        scrollY: 554,
        location: { pathname: '/worship.html' },
        addEventListener() {},
        matchMedia: () => ({ matches: false, addEventListener() {} }),
        scrollTo: vi.fn(),
    };
    const context = createContext({
        URL, AbortController, console, performance, setTimeout, clearTimeout, window,
        location: window.location,
        history: { state: { swipeScroll: 956 }, replaceState: vi.fn() },
        requestAnimationFrame: fn => frames.push(fn),
        document: { documentElement: { classList: { add: n => rootNames.add(n), remove: n => rootNames.delete(n) } }, addEventListener() {}, getElementById: () => null, querySelector: () => null },
    });
    runInContext(source, context);
    const page = runInContext('PageSwitch', context);
    page._currentFile = 'worship.html';
    page._closeWindows = vi.fn();
    page._readyBack = vi.fn(() => true);
    page._returnTo = vi.fn();
    page._showImages = vi.fn(async () => {});
    runInContext('ScrollReveal', context).init = vi.fn();
    const synced = ['ScrollProgress', 'BackToTop'].map(name => (runInContext(name, context).sync = vi.fn()));
    page.go = vi.fn(async () => { page._currentFile = 'index.html'; return true; });
    const swipe = (over = {}) => {
        const abort = new AbortController();
        const event = {
            navigationType: 'traverse', hasUAVisualTransition: true, canIntercept: true, signal: abort.signal,
            destination: { sameDocument: true, url: 'http://localhost/index.html' }, intercept: vi.fn(), ...over,
        };
        page._onSwipeBack(event);
        return { event, abort };
    };
    const frame = () => frames.splice(0).forEach(fn => fn());
    return { context, page, window, rootNames, synced, swipe, frame };
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

describe('밀어서 뒤로 가기', () => {
    it('새 본문이 그려진 뒤에 자리를 맞추고, 그 자리가 그려진 다음에 끝낸다', async () => {
        const { page, synced, swipe, frame } = setup();
        const { event } = swipe();
        const [options] = event.intercept.mock.calls[0];
        let ended = false;
        const handling = options.handler().then(() => { ended = true; });
        expect(page.go).toHaveBeenCalledWith('index.html', false, 0, 'later');
        await wait(120);
        expect(page._returnTo).not.toHaveBeenCalled();   // 시간이 지나도 그려지지 않았으면 기다린다. 먼저 옮기면 텅 빈다
        frame(); frame(); frame();
        await wait(0);
        expect(page._returnTo).toHaveBeenCalledWith({ swipeScroll: 956 });
        synced.forEach(sync => expect(sync).toHaveBeenCalledOnce());
        expect(ended).toBe(false);
        frame(); frame(); frame();
        await handling;
        expect(page._swiping).toBe(null);
    });

    it('돌아오는 동안에는 읽던 자리를 새로 적지 않는다', async () => {
        const { context, page, window, rootNames, swipe, frame } = setup();
        page._landmarks = () => [];
        const { event } = swipe();
        const handling = event.intercept.mock.calls[0][0].handler();
        await wait(0);
        window.location.pathname = '/index.html';
        // 보이던 푸터를 사파리가 붙들면 긴 쪽의 맨 아래로 간다(홈 맨 위 → 맨 아래)
        expect(rootNames.has('is-returning')).toBe(true);
        page.markPlace();   // 본문이 바뀌며 난 스크롤 알림 때문에 불린다
        frame(); frame(); frame();
        await wait(0);
        frame(); frame(); frame();
        await handling;
        page.markPlace();   // 사파리가 스크롤을 되돌리기 직전
        expect(context.history.replaceState).not.toHaveBeenCalled();
        await wait(430);
        expect(rootNames.has('is-returning')).toBe(false);
        expect(context.history.replaceState).toHaveBeenCalledOnce();   // 다 맞춘 뒤에 한 번 적는다
        expect(css).toMatch(/\.is-returning \{ overflow-anchor: none; \}/);
    });

    it('단추로 돌아올 때, 창을 닫을 때, 바깥 쪽으로 갈 때는 맡지 않는다', () => {
        const { page, swipe } = setup();
        for (const over of [
            { hasUAVisualTransition: false },
            { navigationType: 'push' },
            { canIntercept: false },
            { destination: { sameDocument: true, url: 'http://localhost/worship.html' } },
            { destination: { sameDocument: false, url: 'http://localhost/index.html' } },
            { destination: { sameDocument: true, url: 'http://localhost/jubo/index-old.html' } },
        ]) {
            expect(swipe(over).event.intercept).not.toHaveBeenCalled();
            expect(page._swiping).toBe(null);
        }
    });

    it('중간에 그만두거나 오류가 나도 다음 뒤로 가기가 먹는다', async () => {
        const { page, swipe } = setup();
        const first = swipe();
        expect(page._swiping).not.toBe(null);
        first.abort.abort();
        expect(page._swiping).toBe(null);
        page.go = vi.fn(async () => { throw new Error('x'); });
        const { event } = swipe();
        await expect(event.intercept.mock.calls[0][0].handler()).rejects.toThrow('x');
        expect(page._swiping).toBe(null);
    });

    it('앞의 밀기가 늦게 끝나도 새로 시작한 밀기의 표시는 지우지 않는다', () => {
        const { page, swipe } = setup();
        const first = swipe();
        swipe();
        const now = page._swiping;
        first.abort.abort();
        expect(page._swiping).toBe(now);
    });
});

describe('저장해 둔 화면과 돌아온 화면이 같다', () => {
    it('넘어가기 직전에 눌린 색을 지운다', () => {
        const { context } = setup();
        const tap = runInContext('TapFeedback', context);
        const names = new Set(['is-pressed']);
        const el = { isConnected: true, classList: {
            add: (...n) => n.forEach(x => names.add(x)), remove: (...n) => n.forEach(x => names.delete(x)),
            toggle: (n, on) => (on ? names.add(n) : names.delete(n)),
        } };
        tap._els = [el];
        expect(tap.clear()).toBe(true);
        expect(names.has('is-pressed')).toBe(false);
        expect(names.has('press-off')).toBe(true);
        // 표시는 뗐지만 색이 빠지는 중이어도 지운다
        tap._reset();
        expect(names.has('press-off')).toBe(false);
        expect(tap.clear()).toBe(true);
        expect(names.has('press-off')).toBe(true);
        tap._els = [];
        tap._fading.at = -1e9;
        expect(tap.clear()).toBe(false);
        expect(css).toMatch(/\.press-off, \.press-off::before \{ transition: none !important; \}/);
        expect(css).toMatch(/#back-to-top\.is-instant \{ transition: none; \}/);
    });
});
