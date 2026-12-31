import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

function setup({ reduced = false, hero = true, zoom = 1, home = false, targetTag, currentIndex = 0, native = false, page, scrollY = 0, scroller = false } = {}) {
    const listeners = new Map();
    const animation = { cancel: vi.fn() };
    const main = { isConnected: true, style: {}, animate: vi.fn(() => animation) };
    const links = [0, 1].map(index => ({
        href: 'https://site.test/menu-' + index + '.html',
        isConnected: true,
        getAttribute: name => {
            if (name === 'href') return 'menu-' + index + '.html';
            return name === 'aria-current' && !home && index === currentIndex ? 'page' : null;
        },
        click: vi.fn(),
    }));
    const homeLink = { href: 'https://site.test/index.html', isConnected: true, getAttribute: () => null, click: vi.fn() };
    const nav = {
        isConnected: true,
        querySelector: () => home ? null : links[currentIndex],
        querySelectorAll: vi.fn(() => links),
    };
    const window = {
        PageSwapEvent: native,
        PageRevealEvent: native,
        location: new URL('https://site.test/' + (page || (home ? 'index.html' : 'menu-' + currentIndex + '.html'))),
        innerWidth: 390,
        scrollY,
        visualViewport: { scale: zoom, addEventListener() {} },
        matchMedia: query => ({ matches: !query.includes('reduced') || reduced }),
        addEventListener: (type, fn) => listeners.set(type, fn),
        getSelection: () => ({ isCollapsed: true }),
    };
    const document = {
        body: { classList: { contains: name => name === 'home' && home } },
        documentElement: { classList: { toggle() {} } },
        getElementById: () => nav,
        querySelector: selector => {
            if (selector === 'a.nav-logo[href]') return homeLink;
            return null;
        },
        addEventListener: (type, fn) => listeners.set(type, fn),
    };
    let scheduledFrame;
    const requestAnimationFrame = vi.fn(callback => {
        scheduledFrame = callback;
        return 1;
    });
    const context = createContext({
        window, document, setTimeout: vi.fn(), clearTimeout: vi.fn(),
        requestAnimationFrame, cancelAnimationFrame: () => { scheduledFrame = null; },
        getComputedStyle: () => ({ overflowX: scroller ? 'auto' : 'visible' }),
        URL, sessionStorage: { setItem: vi.fn(), getItem: vi.fn() },
    });
    runInContext(source, context);
    runInContext('SwipeNavigation.init()', context);
    const target = { scrollWidth: scroller ? 600 : 300, clientWidth: 300, closest: selector => {
        if (selector === 'main') return main;
        if (selector === '.page-hero, .hero') return hero ? target : null;
        if (targetTag && selector.split(', ').includes(targetTag)) return target;
        return null;
    } };
    function touch(type, clientX, clientY = 150, { timeStamp, fingers = 1 } = {}) {
        const point = { clientX, clientY, identifier: 1 };
        const touches = [point, ...Array.from({ length: fingers - 1 }, (_, i) => ({ clientX, clientY, identifier: i + 2 }))];
        const event = { target, touches, changedTouches: [point], cancelable: true, preventDefault: vi.fn(), timeStamp };
        listeners.get(type)(event);
        return event;
    }
    const frame = () => {
        const callback = scheduledFrame;
        scheduledFrame = null;
        callback?.();
    };
    return {
        main, links, touch, animation, frame, requestAnimationFrame, nav, homeLink,
        storage: context.sessionStorage, listeners, context,
    };
}

it('hands off to document navigation from the painted position without a separate finish animation', () => {
    const { main, links, touch, frame, storage, listeners } = setup({ native: true });
    touch('touchstart', 240);
    expect(touch('touchmove', 205).preventDefault).toHaveBeenCalledOnce();
    frame();
    expect(parseFloat(main.style.translate)).toBeLessThan(0);
    touch('touchmove', 150);
    frame();
    expect(parseFloat(main.style.translate)).toBeLessThan(-35);
    touch('touchend', 150);
    expect(main.animate).not.toHaveBeenCalled();
    expect(main.style.translate).toBe('-85.5px');
    expect(links[1].click).toHaveBeenCalledOnce();
    const [, state] = storage.setItem.mock.calls[0];
    expect(JSON.parse(state)).toMatchObject({ to: links[1].href, travel: 304.5 });
    storage.getItem.mockReturnValue(state);
    const types = new Set();
    listeners.get('pageswap')({ viewTransition: { types, ready: Promise.resolve() }, activation: { entry: { url: links[1].href } } });
    expect(types.has('menu-swipe')).toBe(true);
    listeners.get('pagehide')();
    expect(main.style.translate).toBe('');
});

it('returns a short drag to its origin without opening a tab', () => {
    const { main, links, touch, animation, frame } = setup();
    touch('touchstart', 240);
    touch('touchmove', 213);
    frame();
    expect(touch('touchend', 213).preventDefault).toHaveBeenCalled();
    expect(main.animate.mock.calls[0][0][1]).toEqual({ translate: '0px' });
    animation.onfinish();
    expect(links[1].click).not.toHaveBeenCalled();
});

it.each([true, false])('uses the same document and never freezes a cold destination (prepared=%s)', prepared => {
    const { main, links, touch, frame, context } = setup({ native: true });
    links[1].href = 'https://site.test/about.html';
    const go = vi.fn().mockResolvedValue(undefined);
    const page = runInContext('PageSwitch', context);
    page.go = go;
    page.preload = vi.fn();
    page.isReady = vi.fn(() => prepared);
    context.document.startViewTransition = vi.fn();
    touch('touchstart', 240);
    touch('touchmove', 150);
    frame();
    touch('touchend', 150);
    expect(links[1].click).not.toHaveBeenCalled();
    if (prepared) {
        expect(main.animate).not.toHaveBeenCalled();
        expect(go).toHaveBeenCalledWith('about.html', true, 304.5, undefined, expect.any(Number));
    } else {
        expect(main.animate.mock.calls[0][0][1]).toEqual({ translate: '0px' });
        expect(go).toHaveBeenCalledWith('about.html', true);
    }
});

it.each([{ zoom: 2 }, {}])('leaves native vertical scrolling alone (%j)', options => {
    const { main, links, touch } = setup(options);
    touch('touchstart', 240);
    expect(touch('touchmove', 234, 185).preventDefault).not.toHaveBeenCalled();
    touch('touchmove', 115, 186);
    touch('touchend', 115, 186);
    expect(main.style.translate).toBeUndefined();
    expect(main.animate).not.toHaveBeenCalled();
    expect(links[1].click).not.toHaveBeenCalled();
});

it('opens the first main menu from the homepage', () => {
    const { main, links, touch, frame } = setup({ home: true });
    touch('touchstart', 240);
    touch('touchmove', 150);
    frame();
    expect(parseFloat(main.style.translate)).toBeLessThan(-50);
    touch('touchend', 150);
    expect(main.animate).not.toHaveBeenCalled();
    expect(links[0].click).toHaveBeenCalledOnce();
});

it('returns to the homepage when swiping right on the first main menu', () => {
    const { main, links, touch, frame, context } = setup({ currentIndex: 0 });
    const page = runInContext('PageSwitch', context);
    page.go = vi.fn().mockResolvedValue(undefined);
    page.preload = vi.fn();
    touch('touchstart', 150);
    touch('touchmove', 240);
    frame();
    expect(parseFloat(main.style.translate)).toBeGreaterThan(50);
    touch('touchend', 240);
    expect(page.go).toHaveBeenCalledWith('index.html', true);
    expect(links[1].click).not.toHaveBeenCalled();
});

it('wraps from the homepage to the last main menu when swiping right', () => {
    const { links, touch, frame } = setup({ home: true });
    touch('touchstart', 150);
    touch('touchmove', 240);
    frame();
    touch('touchend', 240);
    expect(links[1].click).toHaveBeenCalledOnce();
    expect(links[0].click).not.toHaveBeenCalled();
});

it('wraps from the last main menu to the homepage when swiping left', () => {
    const { links, touch, frame, context } = setup({ currentIndex: 1 });
    const page = runInContext('PageSwitch', context);
    page.go = vi.fn().mockResolvedValue(undefined);
    page.preload = vi.fn();
    touch('touchstart', 240);
    touch('touchmove', 150);
    frame();
    touch('touchend', 150);
    expect(page.go).toHaveBeenCalledWith('index.html', true);
    expect(links[0].click).not.toHaveBeenCalled();
});

it('맨 위에서는 본문 어디서나 밀어 넘긴다', () => {
    const { links, touch } = setup({ hero: false });
    touch('touchstart', 240);
    expect(touch('touchmove', 120).preventDefault).toHaveBeenCalled();
    touch('touchend', 120);
    expect(links[1].click).toHaveBeenCalledOnce();
});

it('내려온 뒤에도 첫 화면에서는 밀어 넘긴다', () => {
    const { links, touch } = setup({ scrollY: 100 });
    touch('touchstart', 240);
    touch('touchmove', 120);
    touch('touchend', 120);
    expect(links[1].click).toHaveBeenCalledOnce();
});

it('내려온 뒤의 본문, 단추, 지도, 옆으로 넘겨 보는 목록에서는 넘기지 않는다', () => {
    for (const options of [{ hero: false, scrollY: 9 }, { hero: false, home: true, scrollY: 300 },
        { hero: false, targetTag: 'button' }, { hero: false, targetTag: 'iframe' }, { hero: false, scroller: true }]) {
        const { main, links, touch, frame } = setup(options);
        touch('touchstart', 240);
        expect(touch('touchmove', 120).preventDefault).not.toHaveBeenCalled();
        frame();
        touch('touchend', 120);
        expect(main.style.translate).toBeUndefined();
        links.forEach(link => expect(link.click).not.toHaveBeenCalled());
    }
});

it('paints only the latest position in each frame and keeps tracking past a quarter screen', () => {
    const { main, touch, frame, requestAnimationFrame, nav } = setup();
    touch('touchstart', 300);
    touch('touchmove', 245);
    touch('touchmove', 170);
    touch('touchmove', 110);
    expect(main.style.translate).toBeUndefined();
    expect(requestAnimationFrame).toHaveBeenCalledOnce();
    expect(nav.querySelectorAll).toHaveBeenCalledOnce();
    frame();
    expect(parseFloat(main.style.translate)).toBeLessThan(-150);
    touch('touchend', 110);
    expect(main.animate).not.toHaveBeenCalled();
});

it('navigates without motion when reduced motion is requested', () => {
    const { main, links, touch } = setup({ reduced: true });
    touch('touchstart', 240);
    touch('touchmove', 150);
    touch('touchend', 150);
    expect(main.animate).not.toHaveBeenCalled();
    expect(links[1].click).toHaveBeenCalledOnce();
});

it.each([[18, 64, 0], [372, 326, 1]])('recognizes short swipes starting near either edge (%i)', (start, end, next) => {
    const { links, touch } = setup({ currentIndex: 1 - next, reduced: true });
    touch('touchstart', start);
    touch('touchmove', end);
    touch('touchend', end);
    expect(links[next].click).toHaveBeenCalledOnce();
});

it('reserves the outermost edge for browser gestures', () => {
    const { links, touch } = setup({ reduced: true });
    touch('touchstart', 382);
    expect(touch('touchmove', 300).preventDefault).not.toHaveBeenCalled();
    touch('touchend', 300);
    expect(links[1].click).not.toHaveBeenCalled();
});

it('preserves regular link taps and claims horizontal drags over a link early', () => {
    const { touch, frame, main } = setup({ targetTag: 'a' });
    touch('touchstart', 240);
    expect(touch('touchend', 240).preventDefault).not.toHaveBeenCalled();
    touch('touchstart', 240);
    expect(touch('touchmove', 232).preventDefault).toHaveBeenCalledOnce();
    frame();
    expect(parseFloat(main.style.translate)).toBeLessThan(0);
    expect(touch('touchend', 232).preventDefault).toHaveBeenCalledOnce();
});

it('stops tracking when a second finger joins so pinch zoom keeps working', () => {
    const { main, links, touch, frame } = setup({ reduced: true });
    touch('touchstart', 240);
    touch('touchmove', 220);
    const pinch = touch('touchmove', 150, 150, { fingers: 2 });
    expect(pinch.preventDefault).not.toHaveBeenCalled();
    frame();
    touch('touchend', 150);
    expect(main.style.translate).toBeFalsy();
    expect(links[1].click).not.toHaveBeenCalled();
});

it('follows a quick short flick but not a drag pulled back toward the start', () => {
    const flick = setup({ reduced: true });
    flick.touch('touchstart', 240, 150, { timeStamp: 0 });
    flick.touch('touchmove', 228, 150, { timeStamp: 20 });
    flick.touch('touchmove', 212, 150, { timeStamp: 40 });
    flick.touch('touchend', 212, 150, { timeStamp: 50 });
    expect(flick.links[1].click).toHaveBeenCalledOnce();

    const slow = setup({ reduced: true });
    slow.touch('touchstart', 240, 150, { timeStamp: 0 });
    slow.touch('touchmove', 228, 150, { timeStamp: 200 });
    slow.touch('touchmove', 212, 150, { timeStamp: 400 });
    slow.touch('touchend', 212, 150, { timeStamp: 420 });
    expect(slow.links[1].click).not.toHaveBeenCalled();

    const back = setup({ reduced: true });
    back.touch('touchstart', 300, 150, { timeStamp: 0 });
    back.touch('touchmove', 100, 150, { timeStamp: 200 });
    back.touch('touchmove', 200, 150, { timeStamp: 260 });
    back.touch('touchend', 230, 150, { timeStamp: 280 });
    expect(back.links[1].click).not.toHaveBeenCalled();
});

it('keeps a loading destination in place briefly before animating to it', async () => {
    const { main, links, touch, frame, context } = setup({ native: true });
    links[1].href = 'https://site.test/about.html';
    let resolve;
    const page = runInContext('PageSwitch', context);
    page.go = vi.fn().mockResolvedValue(undefined);
    page.preload = vi.fn();
    page.isReady = vi.fn(() => false);
    page.whenReady = vi.fn(() => new Promise(r => { resolve = r; }));
    context.document.startViewTransition = vi.fn();
    touch('touchstart', 240);
    touch('touchmove', 150);
    frame();
    touch('touchend', 150);
    expect(main.animate).not.toHaveBeenCalled();
    expect(page.go).not.toHaveBeenCalled();
    resolve(true);
    await new Promise(r => setTimeout(r, 0));
    expect(page.go).toHaveBeenCalledWith('about.html', true, 304.5, undefined, expect.any(Number));
    expect(main.animate).not.toHaveBeenCalled();
});

it.each([[240, 150], [150, 240]])('does not move a sub page in either direction (%i→%i)', (from, to) => {
    const { links, homeLink, touch } = setup({ reduced: true, page: 'greenchurch.html' });
    touch('touchstart', from);
    touch('touchmove', to);
    touch('touchend', to);
    [...links, homeLink].forEach(link => expect(link.click).not.toHaveBeenCalled());
});

it('preloads the destination hero with the candidate the phone would pick', async () => {
    const { context } = setup();
    const created = [];
    context.Image = function () {
        const img = { decode: vi.fn(() => Promise.resolve()) };
        created.push(img);
        return img;
    };
    context.window.matchMedia = query => ({ matches: query === '(max-width: 768px)' });
    const attrs = (map) => ({ getAttribute: name => map[name] ?? null });
    const sources = [
        attrs({ media: '(min-width: 2000px)', srcset: 'images/hero/wide.webp' }),
        attrs({ media: '(max-width: 768px)', srcset: 'images/hero/b-m.webp 1x, images/hero/b.webp 2x' }),
    ];
    const picture = { matches: selector => selector === 'picture', querySelectorAll: () => sources };
    const hero = { ...attrs({ src: 'images/hero/b.webp' }), parentElement: picture };
    const doc = { querySelector: selector => selector === 'main .hero-illustration' ? hero : null };
    const page = runInContext('PageSwitch', context);
    const result = await page._preloadHero(doc);
    expect(created).toHaveLength(1);
    expect(result.srcset).toBe('images/hero/b-m.webp 1x, images/hero/b.webp 2x');
    expect(result.src).toBe('images/hero/b.webp');
    expect(page._preloadHero({ querySelector: () => null })).toBeNull();
});

it('예배와 기도에서 밀면 주일 주보가 나온다', () => {
    const { context } = setup();
    const files = ['worship.html', 'bulletin.html', 'sundays.html'];
    const go = (page, dx) => {
        const links = files.map(file => ({ getAttribute: name => name === 'href' ? file : (file === page ? 'page' : null) }));
        context.menu = { isConnected: true, querySelectorAll: () => links };
        context.dx = dx;
        context.window.location = new URL('https://site.test/' + page);
        return runInContext('SwipeNavigation._destination({ nav: menu }, dx)', context)?.getAttribute('href');
    };
    expect(go('worship.html', -1)).toBe('bulletin.html');
    expect(go('bulletin.html', -1)).toBe('sundays.html');
    expect(go('bulletin.html', 1)).toBe('worship.html');
});

it('matches the page slide to the release speed within a gentle range', () => {
    const context = createContext({ window: { addEventListener() {} }, document: {}, sessionStorage: {}, URL });
    runInContext(source, context);
    const duration = (travel, velocity) => runInContext(`SwipePageTransition.duration(${travel}, ${velocity})`, context);
    // 천천히 놓으면 300ms를 넘지 않고, 세게 튕기면 200ms보다 짧아지지 않는다
    expect(duration(-300, 0)).toBe(300);
    expect(duration(-300, -6)).toBe(200);
    // 그 사이에서는 남은 거리 × 3 ÷ 속도로 손가락 빠르기를 이어받는다
    expect(duration(-200, -2.5)).toBe(240);
    // 남은 거리가 짧으면 일정 시간을 끌지 않고 빨리 끝난다
    expect(duration(-90, 0)).toBe(225);
});

describe('폭의 60% 넘게 밀면 천천히 밀어도 넘어간다 (2026-12-29)', () => {
    // 390px 폭에서 60%는 234px. 300 → 60은 240px을 민 것이다.
    const slowDrag = (env, endX = 60) => {
        env.touch('touchstart', 300, 150, { timeStamp: 0 });
        env.touch('touchmove', 280, 150, { timeStamp: 300 });
        env.touch('touchmove', 180, 150, { timeStamp: 1500 });
        env.touch('touchmove', endX, 150, { timeStamp: 3000 });
    };

    it.each([true, false])('천천히 60% 넘게 밀고 놓으면 넘어간다 (reduced=%s)', reduced => {
        const env = setup({ reduced });
        slowDrag(env);
        env.frame();
        env.touch('touchend', 60, 150, { timeStamp: 3100 });
        expect(env.links[1].click).toHaveBeenCalledOnce();
    });

    it.each([true, false])('브라우저가 몸짓을 거둬 가도(touchcancel) 60% 넘었으면 넘어간다 (reduced=%s)', reduced => {
        const env = setup({ reduced });
        slowDrag(env);
        env.frame();
        env.listeners.get('touchcancel')({});
        expect(env.links[1].click).toHaveBeenCalledOnce();
    });

    it('touchcancel이라도 60%에 못 미치면 제자리로 돌아간다', () => {
        const env = setup({ reduced: true });
        slowDrag(env, 120);
        env.listeners.get('touchcancel')({});
        expect(env.links[1].click).not.toHaveBeenCalled();
    });

    it('글자가 선택된 채로 놓아도 60% 넘었으면 넘어간다', () => {
        const env = setup({ reduced: true });
        slowDrag(env);
        env.context.window.getSelection = () => ({ isCollapsed: false });
        env.touch('touchend', 60, 150, { timeStamp: 3100 });
        expect(env.links[1].click).toHaveBeenCalledOnce();
    });

    it('놓는 순간 손가락이 살짝 뒤로 밀려도 60% 넘었으면 넘어간다', () => {
        const env = setup({ reduced: true });
        slowDrag(env, 40);
        env.touch('touchmove', 52, 150, { timeStamp: 3040 });
        env.touch('touchend', 60, 150, { timeStamp: 3060 });
        expect(env.links[1].click).toHaveBeenCalledOnce();
    });

    it('세로로 조금 흔들렸어도 가로로 60% 넘었으면 넘어간다', () => {
        const env = setup({ reduced: true });
        env.touch('touchstart', 300, 150, { timeStamp: 0 });
        env.touch('touchmove', 270, 155, { timeStamp: 300 });
        env.touch('touchmove', 60, 330, { timeStamp: 3000 });
        env.touch('touchend', 60, 330, { timeStamp: 3100 });
        expect(env.links[1].click).toHaveBeenCalledOnce();
    });

    it('60% 미만에서 시작점 쪽으로 되돌리며 놓으면 여전히 취소한다', () => {
        const env = setup({ reduced: true });
        env.touch('touchstart', 300, 150, { timeStamp: 0 });
        env.touch('touchmove', 150, 150, { timeStamp: 400 });
        env.touch('touchmove', 200, 150, { timeStamp: 460 });
        env.touch('touchend', 230, 150, { timeStamp: 480 });
        expect(env.links[1].click).not.toHaveBeenCalled();
    });

    it('두 손가락이 닿으면 60%를 넘었어도 넘기지 않는다', () => {
        const env = setup({ reduced: true });
        slowDrag(env);
        env.touch('touchmove', 60, 150, { timeStamp: 3050, fingers: 2 });
        env.touch('touchend', 60, 150, { timeStamp: 3100 });
        env.listeners.get('touchcancel')({});
        expect(env.links[1].click).not.toHaveBeenCalled();
    });
});
