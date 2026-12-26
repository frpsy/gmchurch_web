// 휴대폰에서 제목이 머리글 뒤로 올라가면 머리글에 그 쪽 제목을 보인다(2026-12-26)
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

function setup(title) {
    const classes = new Set(['has-page-title']);
    const slot = { textContent: '' };
    const nav = {
        offsetHeight: 60,
        querySelector: () => slot,
        classList: { remove: c => classes.delete(c), toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) },
    };
    let notify, closed = false;
    const context = createContext({
        URL, console, setTimeout, clearTimeout,
        window: { addEventListener() {} },
        document: {
            addEventListener() {}, getElementById: () => nav,
            querySelector: () => (title ? { textContent: ` ${title} ` } : null),
        },
        IntersectionObserver: function (fn) { notify = fn; return { observe() {}, disconnect() { closed = true; } }; },
    });
    runInContext(source, context);
    const page = new AbortController();
    context.signal = page.signal;
    runInContext('PageTitle.watch(signal)', context);
    const move = (isIntersecting, top) => notify([{ isIntersecting, boundingClientRect: { top }, rootBounds: { top: 60 } }]);
    return { classes, slot, move, page, isClosed: () => closed };
}

describe('머리글의 쪽 제목', () => {
    it('제목이 머리글 뒤로 가면 보이고 돌아오면 교회 이름으로 바뀐다', () => {
        const { classes, slot, move } = setup('예배와 기도');
        expect(classes.has('has-page-title')).toBe(false);
        move(false, 10);
        expect(classes.has('has-page-title')).toBe(true);
        expect(slot.textContent).toBe('예배와 기도');
        move(true, 70);
        expect(classes.has('has-page-title')).toBe(false);
    });

    it('제목이 화면 아래에 있을 때는 바꾸지 않고, 쪽을 옮기면 그만 본다', () => {
        const { classes, move, page, isClosed } = setup('미디어');
        move(false, 900);
        expect(classes.has('has-page-title')).toBe(false);
        page.abort();
        expect(isClosed()).toBe(true);
    });

    it('홈처럼 제목이 없는 쪽으로 오면 교회 이름을 되돌린다', () => {
        expect(setup('').classes.has('has-page-title')).toBe(false);
    });
});
