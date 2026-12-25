import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

// 새 쪽이 뜬 뒤에 그림을 받으면 글이 먼저 나오고 그림 자리가 비었다. 그래서 갈 쪽의 그림을 미리 받는다(2026-12-26).
const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const source = read('app.js');

function setup({ page = 'faq.html', saveData = false } = {}) {
    const made = [];
    const context = createContext({
        URL, console, setTimeout, clearTimeout,
        window: { addEventListener() {} },
        document: { addEventListener() {} },
        location: { origin: 'https://site.test' },
        navigator: { connection: { saveData } },
        Image: function () { made.push(this); },
    });
    runInContext(source, context);
    runInContext(`NavRenderer._currentPage = () => ${JSON.stringify(page)}`, context);
    return { made, context, pictures: runInContext('HeroPictures', context) };
}

describe('갈 쪽의 첫 화면 그림 미리 받기', () => {
    it('목록과 크기 후보가 각 쪽 HTML의 그림과 똑같다(다르면 두 번 받는다)', () => {
        const { pictures, made } = setup();
        const inHtml = {};
        for (const file of readdirSync(root).filter(f => f.endsWith('.html'))) {
            const tag = read(file).match(/<img class="hero-illustration[^>]*>/)?.[0];
            if (tag) inHtml[file] = [tag.match(/\ssrcset="([^"]+)"/)[1], tag.match(/\ssizes="([^"]+)"/)[1]];
        }
        expect(['index.html', ...Object.keys(pictures.NAMES)].sort()).toEqual(Object.keys(inHtml).sort());
        for (const [file, [srcset, sizes]] of Object.entries(inHtml)) {
            pictures.warm(file);
            expect([made.at(-1).srcset.replaceAll('church-night', 'church-day'), made.at(-1).sizes], file).toEqual([srcset, sizes]);
        }
    });

    it('받아 둔 그림은 글과 같은 장면에 그린다(없으면 사파리가 한두 장면 늦게 그려 깜박인다)', () => {
        for (const file of ['index.html', ...Object.keys(setup().pictures.NAMES)]) {
            expect(read(file).match(/<img class="hero-illustration[^>]*>/)[0], file).toContain('decoding="sync"');
        }
    });

    it('메뉴를 열면 받고, 같은 그림은 한 번만, 지금 쪽 그림은 받지 않는다', () => {
        expect(source.match(/const MenuOverlay = \{[\s\S]*?\n\};/)[0]).toContain('HeroPictures.warmAll()');
        const { pictures, made } = setup({ page: 'visit.html' });
        pictures.warmAll();
        pictures.warmAll();
        expect(made).toHaveLength(7);
        expect(made.some(i => i.srcset.includes('visit'))).toBe(false);
        expect(made.every(i => i.fetchPriority === 'low')).toBe(true);
    });

    it('화면에 보이는 링크의 그림만 받고, 바깥 링크·그림 없는 쪽·닫힌 메뉴는 지나간다', () => {
        const link = (pathname, origin = 'https://site.test', inMenu = false) => ({ origin, pathname, closest: () => inMenu || null });
        const visit = link('/gmchurch_web/visit.html');
        const links = [visit, link('/gmchurch_web/'), link('/links.html'), link('/about.html', 'https://other.test'), link('/worship.html', undefined, true), link('/media.html')];
        const { made, pictures, context } = setup();
        context.document.readyState = 'complete';
        context.document.querySelectorAll = () => links;
        const watched = [];
        let notify, closed = false;
        context.IntersectionObserver = function (fn) {
            notify = fn;
            return { observe: el => watched.push(el), unobserve() {}, disconnect() { closed = true; } };
        };
        const page = new AbortController();
        pictures.watch(page.signal);
        expect(watched.map(a => a.pathname)).toEqual(['/gmchurch_web/visit.html', '/gmchurch_web/', '/links.html', '/media.html']);
        notify(watched.map(target => ({ target, isIntersecting: target.pathname !== '/media.html' })));
        expect(made.map(i => i.srcset.match(/hero\/(?:wide\/)?([a-z]+)/)[1])).toEqual(['visit', 'church']);
        page.abort();
        expect(closed).toBe(true);
    });

    it('데이터 절약 모드에서는 받지 않고, 못 받은 그림은 다음에 다시 받는다', () => {
        const saving = setup({ saveData: true });
        saving.pictures.warmAll();
        expect(saving.made).toHaveLength(0);
        const { pictures, made } = setup();
        pictures.warm('about.html');
        made[0].onerror();
        pictures.warm('about.html');
        expect(made).toHaveLength(2);
    });
});
