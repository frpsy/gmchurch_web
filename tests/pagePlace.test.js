import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

// 뒤로·앞으로 갔을 때 읽던 자리로 돌아온다(2026-12-27). 전에는 「앞으로」가 엉뚱한 곳에 섰다.
function setup({ tops = [10, 80, 300], replaceState } = {}) {
    const log = [], timers = [];
    const marks = tops.map(top => ({ closest: () => null, getBoundingClientRect: () => ({ top: top - (win.scrollY - 1000), height: 20 }) }));
    const win = { scrollY: 1000, addEventListener() {}, scrollTo({ top }) { log.push(top); win.scrollY = top; } };
    const history = { state: { overlay: true }, replaceState: replaceState || (state => { history.state = state; }) };
    const page = vm.runInNewContext(app.slice(app.indexOf('const PageSwitch = {'), app.indexOf('/* ── SwipeNavigation')) + '\nPageSwitch;', {
        window: win, history, location: { pathname: '/about.html' }, App: { _page: null, _lift: () => 0 },
        document: { querySelectorAll: () => marks }, setTimeout: f => timers.push(f),
    });
    page._currentFile = 'about.html';
    return { page, win, history, marks, log, timers };
}

describe('읽던 자리', () => {
    it('머리글 아래 첫 글과 스크롤 값을 지금 기록 칸에 적는다', () => {
        const { page, history } = setup();
        page.markPlace();
        expect(history.state).toMatchObject({ overlay: true, swipeScroll: 1000 });
        expect([...history.state.swipeAt]).toEqual([1, 80]);
    });

    it('뒤로 가는 중이라 주소만 먼저 바뀌었으면 남의 칸에 적지 않는다', () => {
        const { page, history } = setup();
        page._currentFile = 'faq.html';
        page.markPlace();
        expect(history.state).toEqual({ overlay: true });
    });

    it('기록을 고치지 못해도 쪽 이동을 막지 않는다', () => {
        const { page } = setup({ replaceState: () => { throw new Error('SecurityError'); } });
        expect(() => page.markPlace()).not.toThrow();
    });

    it('돌아온 뒤 위쪽 높이가 바뀌면 보던 글을 따라가고, 너무 다르면 적어 둔 값에 선다', () => {
        const near = setup({ tops: [10, 108, 300] });
        near.page._returnTo({ swipeScroll: 1000, swipeAt: [1, 80] });
        expect(near.log).toEqual([1028]);
        near.timers.forEach(f => f());
        expect(near.log).toEqual([1028]);   // 자리를 잡은 뒤에는 움직이지 않는다
        const far = setup({ tops: [10, 2000, 300] });
        far.page._returnTo({ swipeScroll: 900, swipeAt: [1, 80] });
        expect(far.log).toEqual([900]);
    });

    it('같은 순서에 다른 글이 있으면(늦게 채워지는 칸) 그 글을 기준으로 삼지 않는다', () => {
        const { page, marks, log } = setup({ tops: [10, 234, 300] });
        marks[1].textContent = '불러오는 중…';
        page._returnTo({ swipeScroll: 900, swipeAt: [1, 80], swipeText: '나해(B년)' });
        expect(log).toEqual([900]);
    });

    it('돌아온 뒤 본문 높이가 바뀌면 그리기 전에 바로 맞춘다', () => {
        const body = app.slice(app.indexOf('    _returnTo({'), app.indexOf('    // saved: 뒤로·앞으로'));
        expect(body).toMatch(/new ResizeObserver\(place\)/);
        expect(body).toContain('sized.disconnect()');
    });
});

// 새로고침하거나 다른 쪽에 갔다가 돌아와도 주소의 구역(#)이 아니라 읽던 자리에 선다(2026-12-27)
describe('다시 열었을 때', () => {
    function open(type, state, backClose = { _close: null }) {
        const log = [], loads = [];
        const start = app.indexOf('    _handleHashScroll() {');
        const body = app.slice(start, app.indexOf('    // 처음 열 때는 바로 옮기고', start));
        const history = { state, back: () => log.push('뒤로') };
        const page = vm.runInNewContext(`({${body}})`, {
            window: { location: { hash: '#parking' }, addEventListener: (name, f) => loads.push(f) }, history,
            performance: { getEntriesByType: () => [{ type }] }, document: {}, BackClose: backClose,
            requestAnimationFrame: f => f(), setTimeout: f => f(),
            PageSwitch: { _returnTo: saved => log.push('자리 ' + saved.swipeScroll) },
        });
        page._allowSmoothScroll = () => {};
        page._openHash = hash => log.push('펼침 ' + hash);
        page._hashSettler = () => () => {};
        page._keepAtHash = hash => log.push('구역 ' + hash);
        page._scrollToHash = hash => log.push('바로 ' + hash);
        page._handleHashScroll();
        return { log, load: () => loads.forEach(f => f()) };
    }
    const settle = () => new Promise(resolve => setImmediate(resolve));

    it('새로고침과 뒤로 가기는 읽던 자리로, 링크로 처음 열면 구역으로 간다', async () => {
        for (const type of ['reload', 'back_forward']) {
            const { log } = open(type, { swipeScroll: 1500 });
            await settle();
            expect(log).toEqual(['펼침 #parking', '자리 1500']);   // 접힌 것을 편 뒤 자리를 맞춘다
        }
        const fresh = open('navigate', null);
        expect(fresh.log).toEqual(['바로 #parking']);   // 본문을 보이기 전에, 기다리지 않고 옮긴다(2026-12-29)
        await settle();
        expect(fresh.log).toEqual(['바로 #parking', '구역 #parking']);
    });

    it('창을 연 채 새로고침하면 창이 쌓은 칸을 치우고, 그사이 다시 연 창은 두고 본다', () => {
        const left = open('reload', { overlay: true });
        left.load();
        expect(left.log).toContain('뒤로');
        const reopened = open('reload', { overlay: true }, { _close() {} });
        reopened.load();
        expect(reopened.log).not.toContain('뒤로');
    });
});

// 새로고침하면 맨 위가 먼저 보였다가 읽던 자리로 튀었다(2026-12-28)
describe('새로고침', () => {
    function reload(state, { type = 'reload', heroHeight = 162 } = {}) {
        const log = [], loads = [];
        const start = app.indexOf('    reopen() {');
        const body = app.slice(start, app.indexOf('    // 적어 둔 자리로 돌아간다.', start));
        const history = { state, scrollRestoration: 'auto', replaceState(next, _, url) { this.state = next; log.push('주소 ' + url); } };
        const page = vm.runInNewContext(`({${body}})`, {
            history, location: { hash: '#guide', pathname: '/worship.html', search: '' },
            performance: { getEntriesByType: () => [{ type }] },
            document: { querySelector: () => heroHeight ? { offsetHeight: heroHeight } : null },
            window: { addEventListener: (name, f) => loads.push(f), scrollTo: ({ top }) => log.push('맨 위 ' + top) },
            App: { _openHash: () => {} }, setTimeout: f => f(),
        });
        page._returnTo = saved => log.push('자리 ' + saved.swipeScroll);
        page.reopen();
        return { log, history, load: () => loads.forEach(f => f()) };
    }

    it('첫 화면의 제목이 걸친 자리였으면 맨 위에서 시작하고 주소의 구역을 뗀다', () => {
        const { log, history, load } = reload({ swipeScroll: 101, swipeAt: [2, 131] });
        expect(log).toEqual(['주소 /worship.html', '맨 위 0']);
        expect(history.state).toMatchObject({ swipeScroll: 0, swipeAt: null });
        expect(history.scrollRestoration).toBe('manual');
        load();
        expect(history.scrollRestoration).toBe('auto');
    });

    it('더 내려가 읽던 자리와 첫 화면이 없는 쪽은 그 자리로 간다', () => {
        expect(reload({ swipeScroll: 900 }).log).toEqual(['자리 900']);
        expect(reload({ swipeScroll: 101 }, { heroHeight: 0 }).log).toEqual(['자리 101']);
    });

    // 느린 통신에서 홈으로 뒤로 가면 1200이 아니라 355에 섰고, 적어 둔 자리까지 그 값으로 덮였다(2026-12-28)
    it('뒤로 가서 쪽을 새로 읽을 때는 첫 화면에 걸친 자리도 그대로 돌아간다', () => {
        expect(reload({ swipeScroll: 1200 }, { type: 'back_forward' }).log).toEqual(['자리 1200']);
        expect(reload({ swipeScroll: 101 }, { type: 'back_forward' }).log).toEqual(['자리 101']);
    });

    it('처음 열었거나 적어 둔 자리가 없으면 건드리지 않는다', () => {
        expect(reload({ swipeScroll: 101 }, { type: 'navigate' }).log).toEqual([]);
        expect(reload(null).log).toEqual([]);
    });

    it('맨 위에서 다시 새로고침해도 맨 위에 둔다', () => {
        expect(reload({ swipeScroll: 0 }).log).toEqual(['주소 /worship.html', '맨 위 0']);
        expect(reload({ swipeScroll: 0 }, { heroHeight: 0 }).log).toEqual(['주소 /worship.html', '맨 위 0']);
    });

    it('반올림 차이로 자리가 1px씩 밀리지 않고, 첫 그림 전에 정한다', () => {
        const { page, log } = setup({ tops: [10, 81, 300] });
        page._returnTo({ swipeScroll: 1000, swipeAt: [1, 80] });
        expect(log).toEqual([]);
        expect(app.indexOf("run('reopen'")).toBeLessThan(app.indexOf("run('hashScroll'"));
    });
});
