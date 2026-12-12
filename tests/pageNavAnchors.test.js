import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '..');
const read = file => readFileSync(resolve(root, file), 'utf8');
const idsOf = html => [...html.matchAll(/\sid="([^"]*)"/g)].map(m => m[1]);

describe('쪽 안 목차가 가리키는 구역', () => {
    it('HTML의 id에는 공백이 없다', () => {
        const bad = readdirSync(root).filter(f => f.endsWith('.html'))
            .flatMap(f => idsOf(read(f)).filter(id => /\s/.test(id)).map(id => `${f}: ${id}`));
        expect(bad).toEqual([]);
    });

    it('교회 소개 목차의 모든 항목에 같은 id의 구역이 있다', () => {
        const ids = idsOf(read('about.html'));
        const anchors = [...read('data.js').matchAll(/href:\s*"about\.html#([\w-]+)"/g)].map(m => m[1]);
        expect(anchors.length).toBeGreaterThan(3);
        expect(anchors.filter(a => !ids.includes(a))).toEqual([]);
    });

    it('목차가 있는 쪽은 브라우저 기본 이동도 목차 높이만큼 띄운다', () => {
        expect(read('style.css')).toMatch(/html:has\(\.gc-page-nav\) \{ scroll-padding-top: calc\(var\(--nav-h\) \+ 49px\); \}/);
    });

    it('전례 단락으로 옮길 때도 제목 위에 구역만큼 여백을 둔다', () => {
        expect(read('style.css')).toContain('.liturgy-section[id] { scroll-margin-top: var(--section-pad); }');
        expect(read('app.js')).toContain('getComputedStyle(el).scrollMarginTop');
    });

    it('주소로 바로 열 때는 바로 옮기고, 처음 여는 동안에는 부드러운 스크롤을 켜지 않는다', () => {
        const js = read('app.js');
        expect(js).toContain('this._scrollToHash(hash, { instant: true })');
        expect(js).not.toContain('el.getBoundingClientRect().top + window.scrollY - navH');
        expect(read('style.css')).toContain('html.scroll-ready { scroll-behavior: smooth; }');
        expect(read('style.css')).not.toMatch(/\n\s*html \{ scroll-behavior: smooth; \}/);
    });
});
