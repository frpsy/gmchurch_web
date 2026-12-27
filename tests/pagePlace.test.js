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
        window: win, history, App: { _page: null, _lift: () => 0 },
        document: { querySelectorAll: () => marks }, setTimeout: f => timers.push(f),
    });
    return { page, win, history, marks, log, timers };
}

describe('읽던 자리', () => {
    it('머리글 아래 첫 글과 스크롤 값을 지금 기록 칸에 적는다', () => {
        const { page, history } = setup();
        page.markPlace();
        expect(history.state).toMatchObject({ overlay: true, swipeScroll: 1000 });
        expect([...history.state.swipeAt]).toEqual([1, 80]);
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
});
