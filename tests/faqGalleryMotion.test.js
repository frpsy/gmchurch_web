import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const app = read('app.js');
const css = read('style.css');
const gallery = app.slice(app.indexOf('const PhotoGalleryRenderer = {')).split('\n};')[0];

describe('질문 답과 사진 분류의 움직임(2026-12-27)', () => {
    it('답은 펼칠 때만, 동작 줄이기를 켜지 않았을 때만 움직인다', () => {
        expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{\s*\.faq-item\[open\] > \.faq-a \{ animation: faq-a-in/);
    });

    it('답은 배치를 다시 하지 않는 속성만 움직인다', () => {
        expect(css).toContain('@keyframes faq-a-in { from { opacity: 0; transform: translateY(-6px); } }');
    });

    it('사진 분류는 동작 줄이기를 켜면 바로 바뀐다', () => {
        expect(gallery).toContain('const still = prefersReducedMotion() || !grid.animate;');
        expect(gallery).toContain('if (still) return;');
    });

    it('자리를 모두 잰 뒤에 움직인다(배치를 되풀이해 계산하지 않는다)', () => {
        const move = gallery.slice(gallery.indexOf('    _move(')).split('\n    },')[0];
        expect(move.lastIndexOf('getBoundingClientRect')).toBeGreaterThan(-1);
        expect(move.lastIndexOf('getBoundingClientRect')).toBeLessThan(move.indexOf('.animate('));
    });

    it('미끄러지는 중에 다른 분류를 누르면 선택 바탕이 보이던 자리에서 이어진다', () => {
        const pill = gallery.slice(gallery.indexOf('    _pill(')).split('\n    },')[0];
        expect(pill).toContain('new DOMMatrix(');
        expect(gallery).toContain("this._pill(el.querySelector('.photo-filter-btn.is-active span'))");
    });

    it('분류마다 맨 위 사진은 미리 받되 데이터 절약 모드는 지킨다', () => {
        expect(gallery).toContain('if (navigator.connection?.saveData) return;');
        expect(gallery).toContain('this._warm(grid, categories, signal);');
        expect(gallery).toContain('decoding="sync"');   // 사파리가 한 장면 늦게 그려 빈 칸이 번쩍이지 않게
    });

    it('사진은 스크롤하며 손을 대도 하얘지지 않는다', () => {
        const dim = css.match(/:not\(:where\(([^{]*)\)\):is\(:active:where\(:not\(\.no-press, \.is-touch \*\)\), \.is-pressed\) \{ opacity: 0\.55/)[1];
        expect(dim).toContain('.photo-item');
        expect(app).toMatch(/_skip: '\.photo-grid, \.video-grid, \.shorts-track,/);
    });

    it('영상 썸네일은 재생 표시가 그림을 덮지 않는다', () => {
        const badge = css.match(/\n\.video-play-btn \{([^}]*)\}/)[1];
        expect(badge).not.toMatch(/inset: 0/);
        expect(badge).toContain('border-radius: 50%');
    });

    it('분류 단추는 흐려지지 않는다(흐려지면 선택 바탕이 옆 글자를 덮는다)', () => {
        const dim = css.match(/:not\(:where\(([^{]*)\)\):is\(:active:where\(:not\(\.no-press, \.is-touch \*\)\), \.is-pressed\) \{ opacity: 0\.55/)[1];
        expect(dim).toContain('.photo-filter-btn');
    });

    it('미끄러지는 선택 바탕은 다른 분류 글자 뒤로 지나간다', () => {
        expect(css).toMatch(/\.photo-filters \{[^}]*isolation: isolate;/);
        expect(css).not.toMatch(/\.photo-filter-btn span \{[^}]*isolation/);
    });
});
