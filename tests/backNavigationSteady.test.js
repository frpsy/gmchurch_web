// 뒤로·앞으로 가기로 돌아올 때 화면이 튀지 않는다(2026-12-29 사용자 지적 「뒤로 가기로 공동체에 가면 로고와 제목 쪽이 바뀌며 튄다」)
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

function setup(path = '/smallgroup.html') {
    const frames = [];
    const listeners = {};
    const window = {
        scrollY: 0,
        innerHeight: 800,
        location: { pathname: path },
        addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
        matchMedia: () => ({ matches: false, addEventListener() {} }),
        scrollTo: vi.fn(({ top }) => { window.scrollY = top; }),
    };
    const bar = { style: {}, setAttribute() {} };
    const context = createContext({
        URL, console, setTimeout, clearTimeout, window,
        location: window.location,
        performance: { now: () => 0 },
        requestAnimationFrame: fn => frames.push(fn),
        document: {
            addEventListener() {}, getElementById: () => null, querySelector: () => null,
            createElement: () => bar,
            body: { prepend() {} },
            documentElement: { scrollHeight: 2800 },
        },
    });
    runInContext(source, context);
    const frame = () => frames.splice(0).forEach(fn => fn());
    const fire = type => (listeners[type] || []).forEach(fn => fn());
    return { context, window, frame, fire, bar };
}

describe('다른 쪽으로 뒤로 갈 때 떠나는 쪽이 튀지 않는다', () => {
    it('새 본문이 들어올 때까지 떠나는 쪽을 제자리에 둔다', () => {
        const { context, window, frame } = setup();
        const page = runInContext('PageSwitch', context);
        page._currentFile = 'smallgroup.html';
        page._lastScroll = 0;
        window.location.pathname = '/community.html';
        page._holdOld('community.html');
        window.scrollY = 640;   // 브라우저가 공동체의 읽던 자리로 먼저 스크롤했다
        frame();
        expect(window.scrollY).toBe(0);
        page._currentFile = 'community.html';   // 새 본문이 들어왔다
        window.scrollY = 640;
        frame();
        expect(window.scrollY).toBe(640);
    });

    it('그사이 다른 쪽으로 또 옮기면 붙들지 않는다', () => {
        const { context, window, frame } = setup();
        const page = runInContext('PageSwitch', context);
        page._currentFile = 'smallgroup.html';
        page._lastScroll = 120;
        window.location.pathname = '/community.html';
        page._holdOld('community.html');
        window.location.pathname = '/about.html';
        window.scrollY = 500;
        frame();
        expect(window.scrollY).toBe(500);
    });
});

describe('진행 막대는 손으로 스크롤할 때만 미끄러진다', () => {
    it('읽던 자리로 돌아온 이동은 곧바로 맞추고, 손으로 민 뒤에는 따라간다', () => {
        const { context, window, frame, fire, bar } = setup();
        runInContext('UserScroll.reset(); ScrollProgress.init()', context);
        window.scrollY = 1000;   // 뒤로 가기로 읽던 자리에 섰다
        fire('scroll');
        frame();
        expect(bar.style.transform).toBe('scaleX(0.5)');
        fire('touchstart');
        window.scrollY = 2000;
        fire('scroll');
        frame();
        expect(bar.style.transform).not.toBe('scaleX(1)');
    });
});

describe('글이 뜬 뒤에 글자 간격을 바꾸지 않는다', () => {
    // 문단마다 자간을 다시 정하던 처리(TextFit)는 쪽을 열 때마다 글이 늘었다 줄어드는 것처럼 보여 뺐다(2026-12-29)
    it('app.js는 글자·낱말 간격을 손대지 않는다', () => {
        const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
        expect(source).not.toMatch(/\.style\.(letterSpacing|wordSpacing)|setProperty\(\s*['"](letter|word)-spacing/);
    });
});
