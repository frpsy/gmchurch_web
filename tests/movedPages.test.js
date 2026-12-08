import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

it('옛 주소 clergy.html은 #구역까지 about.html로 넘긴다', () => {
    expect(existsSync(new URL('../about.html', import.meta.url))).toBe(true);
    const calls = [];
    const script = read('clergy.html').match(/<script>([\s\S]*?)<\/script>/)[1];
    new Function('location', script)({ search: '?a=1', hash: '#history', replace: url => calls.push(url) });
    expect(calls).toEqual(['about.html?a=1#history']);
});

it('옛 주소 news.html의 날짜 링크는 같은 날짜의 주보로 넘긴다', () => {
    const script = read('news.html').match(/<script>([\s\S]*?)<\/script>/)[1];
    const go = hash => {
        const calls = [];
        new Function('location', script)({ search: '', hash, replace: url => calls.push(url) });
        return calls[0];
    };
    expect(go('#news-2026-12-06')).toBe('bulletin.html#bulletin-2026-12-06');
    expect(go('')).toBe('bulletin.html');
});

it('사이트 코드는 옛 주소를 더는 가리키지 않는다', () => {
    for (const file of ['app.js', 'data.js', 'sitemap.xml', 'about.html']) {
        expect(read(file), file).not.toContain('clergy.html');
        expect(read(file), file).not.toContain('news.html');
    }
});
