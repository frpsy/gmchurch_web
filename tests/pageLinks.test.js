import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const app = read('app.js');
const cut = (from, to) => app.slice(app.indexOf(from), app.indexOf(to));

// 카드와 단추가 쪽 전체를 새로 읽어 느렸다(2026-12-31)
function setup({ page = 'media.html', go } = {}) {
    const log = [], on = {}, timers = [], clock = { now: 1000 };
    const location = { href: 'https://site.test/' + page, pathname: '/' + page, search: '', hash: '', assign: to => log.push('보통 이동 ' + to) };
    const context = vm.createContext({
        URL, Map, Set, console, location, scrollBehavior: () => 'smooth', navigator: {},
        window: { location, scrollTo: ({ top }) => log.push('맨 위 ' + top) },
        document: { addEventListener: (type, fn) => { (on[type] ??= []).push(fn); } },
        performance: { now: () => clock.now },
        history: { replaceState() {} },
        setTimeout: fn => timers.push(fn), clearTimeout: id => { timers[id - 1] = null; },
    });
    const { PageLinks, PageSwitch } = vm.runInContext(
        cut('const PageSwitch = {', '/* ── PageLinks') + cut('const PageLinks = {', '/* ── SwipeNavigation') + '({ PageLinks, PageSwitch })', context);
    PageSwitch._currentFile = page;
    PageSwitch.go = go || (async (to, push) => { log.push(`본문 ${to} ${push}`); return true; });
    PageSwitch.preload = a => log.push('미리 ' + a.getAttribute('href'));
    PageLinks.init();
    const click = (href, { target = '', download = false, menu = false, ...event } = {}) => {
        const url = new URL(href, location.href);
        const a = { href: url.href, hash: url.hash, target, getAttribute: () => href, hasAttribute: () => download,
            closest: s => s === '.menu-overlay' ? (menu ? {} : null) : a };
        const fire = (type, e) => on[type].forEach(fn => { if (!e.gone) fn(e); });
        let stopped = false;
        const e = { button: 0, target: a, detail: 1, pointerType: 'mouse', preventDefault: () => { stopped = true; }, stopPropagation: () => { e.gone = true; }, ...event };
        fire('pointerdown', e);
        if (event.scrolled) { fire('pointercancel', e); return stopped; }
        fire('click', e);
        return stopped;
    };
    return { log, click, timers, clock, PageSwitch };
}

describe('본문 링크', () => {
    it('카드를 누르면 미리 받고 본문만 바꾼다', () => {
        const { log, click } = setup();
        expect(click('videos.html')).toBe(true);
        expect(click('worship.html#guide')).toBe(true);
        expect(click('sermon-2026-12-25.html')).toBe(true);
        expect(log).toEqual(['미리 videos.html', '본문 videos.html true', '미리 worship.html#guide', '본문 worship.html#guide true',
            '미리 sermon-2026-12-25.html', '본문 sermon-2026-12-25.html true']);
    });

    it('손가락은 잠깐 머문 것만 미리 받고, 훑고 지나가면 받지 않는다', () => {
        const { log, click, timers } = setup();
        click('videos.html', { pointerType: 'touch', scrolled: true });
        timers.forEach(fn => fn?.());
        expect(log).toEqual([]);
    });

    it('본문이 막 바뀐 뒤의 둘째 손짓은 버리고, 키보드와 그 뒤의 손짓은 받는다', () => {
        const { log, click, clock, PageSwitch } = setup();
        PageSwitch._swappedAt = 900;
        expect(click('videos.html')).toBe(true);
        expect(log).toEqual(['미리 videos.html']);
        click('videos.html', { detail: 0 });
        clock.now = 1400;
        click('press.html');
        expect(log.filter(line => line.startsWith('본문'))).toEqual(['본문 videos.html true', '본문 press.html true']);
    });

    it('새 창·내려받기·보조키·메뉴·이미 다룬 링크·바깥 주소·다른 앱·같은 쪽 구역은 건드리지 않는다', () => {
        const { log, click } = setup();
        expect([
            click('videos.html', { target: '_blank' }), click('videos.html', { download: true }), click('videos.html', { menu: true }),
            click('https://other.test/videos.html'), click('daily-office/'), click('a.pdf'), click('media.html#x'), click('#x'),
        ]).toEqual(Array(8).fill(false));
        for (const key of ['metaKey', 'ctrlKey', 'shiftKey', 'altKey', 'defaultPrevented']) expect(click('videos.html', { [key]: true }), key).toBe(false);
        expect(click('videos.html', { button: 1 })).toBe(false);
        expect(log.filter(line => !line.startsWith('미리'))).toEqual([]);
    });

    it('지금 쪽을 가리키면 다시 받지 않고 맨 위로 간다', () => {
        const { log, click } = setup({ page: 'index.html' });
        expect(click('index.html')).toBe(true);
        expect(log).toEqual(['맨 위 0']);
    });

    it('4초가 지나도 못 받으면 보통 이동으로 돌리고, 그사이 취소됐으면 가만히 있는다', () => {
        const slow = () => setup({ go() { this._request = { controller: { abort() {} } }; return new Promise(() => {}); } });
        const a = slow();
        a.click('videos.html');
        a.timers.at(-1)();
        expect(a.log).toContain('보통 이동 videos.html');
        const b = slow();
        b.click('videos.html');
        b.PageSwitch.cancel();
        b.timers.at(-1)();
        expect(b.log).not.toContain('보통 이동 videos.html');
    });
});

describe('본문만 바꿀 수 있는 쪽', () => {
    // <main> 밖이 다르면 바꿔 끼운 뒤 그 차이가 남거나 빠진다
    it('<main> 밖의 스크립트와 스타일이 같다', () => {
        const files = readdirSync(root).filter(f => /^sermon-\d{4}-\d{2}-\d{2}\.html$/.test(f));
        const outside = file => {
            const html = read(file).replace(/<main[\s\S]*<\/main>/, '').replace(/<!--[\s\S]*?-->|<noscript>[\s\S]*?<\/noscript>|<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
            return (html.match(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<link rel="stylesheet"[^>]*>|<body[^>]*>/g) || []).map(tag => tag.replace(/\?v=\w+/g, ''));
        };
        const base = outside('sermons.html');
        expect(files.length).toBeGreaterThan(10);
        for (const file of [...files, 'giving.html', 'privacy.html']) expect(outside(file), file).toEqual(base);
    });

    // PageSwitch.init보다 먼저 불려 첫 화면에서만 미리 받기가 꺼져 있었다(2026-12-31)
    it('처음 연 쪽에서도 다 받은 뒤에는 보이는 링크를 미리 받는다', () => {
        const got = [], timers = [];
        let load, show;
        const a = { href: 'https://site.test/videos.html' };
        const { PageLinks, PageSwitch } = vm.runInNewContext(
            cut('const PageSwitch = {', '/* ── PageLinks') + cut('const PageLinks = {', '/* ── SwipeNavigation') + '({ PageLinks, PageSwitch })', {
                URL, Map, Set, console, navigator: {}, setTimeout: fn => timers.push(fn), clearTimeout() {},
                IntersectionObserver: function (fn) { show = fn; this.observe = () => {}; this.unobserve = () => {}; },
                document: { readyState: 'interactive', querySelectorAll: () => [a] },
                window: { location: { href: 'https://site.test/media.html' }, addEventListener: (type, fn) => { load = fn; } },
            });
        Object.assign(a, { hash: '', target: '', hasAttribute: () => false, closest: () => null });
        PageSwitch.preload = link => got.push(link.href);
        PageLinks.watch({ aborted: false, addEventListener() {} });
        PageSwitch._currentFile = 'media.html';   // init은 첫 그리기 뒤에 온다
        load();
        show([{ isIntersecting: true, target: a }]);
        timers.forEach(fn => fn());
        expect(got).toEqual(['https://site.test/videos.html']);
    });

    it('그려질 때마다 화면에 보이는 링크를 미리 받는다', () => {
        expect(app).toContain("run('PageLinks', () => PageLinks.init())");
        expect(app).toContain("run('PageLinks', () => PageLinks.watch(signal))");
    });
});

describe('이동을 기다리는 동안', () => {
    it('창을 열면 그 이동을 그만둔다. 뒤로 가는 중이면 그대로 둔다', () => {
        let cancelled = 0;
        const location = { pathname: '/media.html' };
        const PageSwitch = { _currentFile: 'media.html', _file: h => h.split('/').pop(), cancel: () => { cancelled += 1; }, markPlace() {} };
        const back = vm.runInNewContext(cut('const BackClose = {', '/* ── Portrait Lightbox') + 'BackClose', { location, PageSwitch, history: { pushState() {} } });
        back.opened(() => {});
        expect(cancelled).toBe(1);
        location.pathname = '/videos.html';
        back.opened(() => {});
        expect(cancelled).toBe(1);
    });

    it('다시 찾은 쪽은 맨 뒤로 옮겨 이웃 쪽이 먼저 지워지지 않는다', () => {
        const page = vm.runInNewContext(cut('const PageSwitch = {', '/* ── PageLinks') + 'PageSwitch', { URL, Map, Set });
        page.targetFor = a => a;
        page._load = () => new Promise(() => {});
        for (let i = 0; i < 12; i += 1) page.preload(`p${i}.html`);
        page.preload('p0.html');
        page.preload('new.html');
        expect(page._preloaded.has('p0.html')).toBe(true);
        expect(page._preloaded.has('p1.html')).toBe(false);
    });
});
