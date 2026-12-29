// 교회력 쪽은 달력과 전례독서를 한 번에 그린다(2026-12-29: 자료가 온 뒤 달력이 81px, 전례독서가 406px 늘며 아래 글이 밀렸다)
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

function setup(fetch) {
    const window = { addEventListener() {}, location: { pathname: '/sundays.html' }, matchMedia: () => ({ matches: false, addEventListener() {} }) };
    const context = createContext({
        window, location: window.location, navigator: {}, fetch, setTimeout, clearTimeout, console, URL,
        document: { addEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], documentElement: { classList: { add() {}, remove() {} } } },
    });
    runInContext(read('app.js'), context);
    return runInContext('SundaysRenderer', context);
}
const json = body => Promise.resolve({ ok: true, json: () => Promise.resolve(body) });

describe('교회력은 자료를 채운 뒤 보인다', () => {
    it('sundays.html이 app.js가 쓰는 자료를 모두 미리 받는다', () => {
        const files = ['lectionary-overrides.json', ...setup(vi.fn())._LECTIONARY_FILES];
        files.forEach(file => expect(read('sundays.html')).toContain(`<link rel="preload" href="data/${file}" as="fetch" crossorigin>`));
    });

    it('받은 자료는 다시 쓰고, 못 받았으면 다시 받는다', async () => {
        const good = vi.fn(url => json(url.includes('overrides') ? { sundays: {} } : { year: 'A', sundays: [{ date: '2026-12-27', koreanName: '성탄 1주일', readings: {} }] }));
        const renderer = setup(good);
        await renderer._loadSundays();
        await renderer._loadSundays();
        expect(good).toHaveBeenCalledTimes(3);

        const bad = vi.fn(() => Promise.reject(new Error('offline')));
        const offline = setup(bad);
        expect(await offline._loadSundays()).toHaveLength(0);
        await offline._loadSundays();
        expect(bad).toHaveBeenCalledTimes(6);

        const broken = vi.fn(() => json({ year: 'A' }));
        const damaged = setup(broken);
        expect(await damaged._loadSundays()).toHaveLength(0);
        await damaged._loadSundays();
        expect(broken).toHaveBeenCalledTimes(6);
    });

    it('자료가 오면 바로, 오지 않으면 1초 뒤에 보인다', async () => {
        vi.useFakeTimers();
        try {
            const renderer = setup(vi.fn());
            const main = () => { const on = new Set(); return { on, classList: { add: c => on.add(c), remove: c => on.delete(c) } }; };
            const ready = main();
            renderer._holdFor(Promise.resolve([]), ready);
            await Promise.resolve();
            expect(ready.on.size).toBe(0);
            const late = main();
            renderer._holdFor(new Promise(() => {}), late);
            expect(late.on.has('is-awaiting')).toBe(true);
            vi.advanceTimersByTime(1000);
            expect(late.on.size).toBe(0);
        } finally { vi.useRealTimers(); }
    });
});
