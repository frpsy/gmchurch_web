import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const app = read('app.js');
const css = read('style.css');

// 설교 원고는 읽는 글이다. 움직임이 있으면 어지럽다(2026-12-03 사용자 지적).
describe('설교 원고에는 움직임을 두지 않는다', () => {
    it('스크롤 등장은 원고 페이지에서 건너뛴다', () => {
        const reveal = app.slice(app.indexOf('const ScrollReveal = {')).split('\n};')[0];
        expect(reveal).toContain("if (document.querySelector('.sermon-reading')) return;");
    });

    it('강조 문장은 그어지지 않고 처음부터 칠해져 있다', () => {
        expect(app).not.toContain('SermonHighlight');
        expect(css).not.toContain('data-highlight-ready');
    });

    it('목차 이동은 미끄러지지 않는다', () => {
        expect(css).toContain('html:has(.sermon-reading) { scroll-behavior: auto; }');
    });

    it('스크립트 이동도 원고에서는 바로 옮긴다', () => {
        const fn = app.slice(app.indexOf('function scrollBehavior()')).split('\n}')[0];
        expect(fn).toContain("document.querySelector('.sermon-reading') ? 'auto' : 'smooth'");
    });
});
