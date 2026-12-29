// 휴대폰에서 제목이 머리글 뒤로 올라가면 머리글에 그 쪽 제목을 보인다(2026-12-26)
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

function setup(title, { bottom = 300 } = {}) {
    const classes = new Set(['has-page-title']);
    const heading = { textContent: ` ${title} `, getBoundingClientRect: () => ({ bottom: heading.bottom }), bottom };
    const listeners = {};
    const frames = [];
    const slot = { textContent: '' };
    const nav = {
        offsetHeight: 60,
        querySelector: () => slot,
        classList: { remove: c => classes.delete(c), toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) },
    };
    let notify, closed = false;
    const context = createContext({
        URL, console, setTimeout, clearTimeout,
        window: { addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); } },
        requestAnimationFrame: fn => frames.push(fn),
        document: {
            addEventListener() {}, getElementById: () => nav,
            querySelector: () => (title ? heading : null),
        },
        IntersectionObserver: function (fn) { notify = fn; return { observe() {}, disconnect() { closed = true; } }; },
    });
    runInContext(source, context);
    const page = new AbortController();
    context.signal = page.signal;
    runInContext('UserScroll.reset(); PageTitle.watch(signal)', context);
    const move = (isIntersecting, top) => notify([{ isIntersecting, boundingClientRect: { top }, rootBounds: { top: 60 } }]);
    const frame = () => frames.splice(0).forEach(fn => fn());
    const touch = () => (listeners.touchstart || []).forEach(fn => fn());
    return { classes, slot, move, page, heading, frame, touch, isClosed: () => closed };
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

    // 2026-12-29 사용자 지적: 공동체를 조금 내린 뒤 소그룹에 갔다가 뒤로 오면 교회 이름이 보였다가 「공동체」로 미끄러져 바뀌었다
    it('읽던 자리로 돌아오면 그리기 전에 제목을 세우고 미끄러지지 않는다', () => {
        const { classes, slot, heading, frame } = setup('공동체');
        expect(classes.has('has-page-title')).toBe(false);
        heading.bottom = -200;   // 그사이 읽던 자리로 스크롤했다
        frame();
        expect(classes.has('has-page-title')).toBe(true);
        expect(slot.textContent).toBe('공동체');
        expect(classes.has('page-title-instant')).toBe(true);
    });

    it('처음부터 제목이 가려진 자리면 첫 판단부터 제목을 보인다', () => {
        const { classes } = setup('교회 소개', { bottom: 20 });
        expect(classes.has('has-page-title')).toBe(true);
        expect(classes.has('page-title-instant')).toBe(true);
    });

    it('손으로 스크롤한 뒤에는 부드러운 전환을 그대로 쓴다', () => {
        const { classes, move, touch } = setup('미디어');
        move(false, 10);
        expect(classes.has('page-title-instant')).toBe(true);   // 브라우저가 옮긴 자리
        touch();
        move(true, 70);
        expect(classes.has('page-title-instant')).toBe(false);
        expect(classes.has('has-page-title')).toBe(false);
    });
});
