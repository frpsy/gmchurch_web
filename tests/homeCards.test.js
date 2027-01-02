// 홈 카드: 제목 왼쪽 · 글자 링크 오른쪽, 누르는 줄의 반응(docs/dev-guide.md, 2026-12-25)
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const app = read('app.js');
const css = read('style.css').replace(/\/\*[\s\S]*?\*\//g, '');

describe('홈 카드', () => {
    it('자세한 쪽으로 가는 링크는 제목 바로 뒤에 있어 키보드 순서와 화면 순서가 같다', () => {
        const header = app.match(/_header\(id, \{ title, sub, more \}, href\) \{[\s\S]*?\n    \},/)[0];
        expect(header.indexOf('home-more-link')).toBeGreaterThan(header.indexOf('section-title'));
        for (const page of ['sermons.html', 'about.html', 'worship.html']) {
            expect(app).toMatch(new RegExp(`this\\._header\\('[\\w-]+', \\w+, '${page}'\\)`));
        }
    });

    it('옛 검은 동그라미 화살표 단추가 남아 있지 않다', () => {
        expect(app + css).not.toMatch(/home-detail-link|home-about-more|--go-arrow/);
    });

    // 셀렉터가 정확히 같은 첫 규칙의 본문
    const rule = selector => {
        const at = css.indexOf(`${selector} {`);
        expect(at, `${selector} 규칙이 없다`).toBeGreaterThan(-1);
        return css.slice(at, css.indexOf('}', at));
    };

    it('제목은 왼쪽, 링크는 같은 줄 오른쪽이다', () => {
        const header = rule('.home main > .section .section-header');
        expect(header).toMatch(/display: flex/);
        expect(header).toMatch(/justify-content: space-between/);
        expect(header).toMatch(/text-align: start/);
        const link = rule('.home-more-link');
        expect(link).toMatch(/min-height: var\(--md-button-height\)/);
        expect(link).not.toMatch(/order:/);
    });

    it('예배 시간·홈 목록·둘러보기와 제목 옆 링크에 같은 꺾쇠를 쓴다', () => {
        const arrows = css.match(/\.home-hero-when-link::before,[^{]+\{[^}]+\}/)?.[0];
        for (const selector of ['.home .home-worship-list a[href]::after', '.home-end-links a::after', '.home-more-link::after', '--chevron-right']) {
            expect(arrows).toContain(selector);
        }
        expect(rule('.home-end-links a::before')).toContain('border-radius: 50%');
        const row = rule('.home .home-worship-list a[href]::after');
        expect(row).toContain('place-self: center end');
        expect(row).toContain('--text-muted');
        expect(row).not.toMatch(/border-radius|background/);
    });

    it('넘어가는 단추는 검은 동그라미가 아니라 꺾쇠이고 높이가 같다', () => {
        const mark = rule('.btn-next--go::after');
        expect(mark).toMatch(/--chevron-right/);
        expect(mark).not.toMatch(/border-radius|--md-cta/);
        expect(rule('.btn-next.btn-next--go')).not.toMatch(/min-height|font-size/);   // 높이와 글자는 .btn-next의 공통 값을 쓴다
    });

    it('회백 바탕에 놓이는 「오시는 길」 이전 안내는 흰 면이라 묻히지 않는다', () => {
        expect(rule('#visit-full > .visit-move-link')).toMatch(/background: var\(--card\)/);
    });

    it('마우스 오버는 hover가 되는 기기에서만 먹고(터치 뒤에 남지 않게), 터치에는 눌림이 있다', () => {
        // 미디어 쿼리 밖에 있는 :hover 규칙만 남긴다
        const outside = css.replace(/@media \(hover: hover\)[^{]*\{(?:[^{}]|\{[^{}]*\})*\}/g, '');
        expect(outside).not.toMatch(/\.(?:home-(?:more-link|worship-list|worship-notices|end-links|hero-notice)|btn-next--go|visit-move-link|press-item)[^{},]*:hover(?!\s+\.press-)/);
        for (const selector of ['.home .home-worship-list a:is(:active:where(:not(.no-press, .is-touch *)), .is-pressed)', ':is(.home, .worship-notices) .home-worship-notices a:is(:active:where(:not(.no-press, .is-touch *)), .is-pressed)', '.home-end-links a:is(:active:where(:not(.no-press, .is-touch *)), .is-pressed)']) {
            expect(rule(selector)).toMatch(selector.includes('list a') ? /background: var\(--soft\)/ : /background: var\(--soft-hover\)/);
        }
    });

    it('꺾쇠는 「동작 줄이기」에서 움직이지 않는다', () => {
        const still = css.replace(/@media \(hover: hover\) and \(prefers-reduced-motion: no-preference\) \{(?:[^{}]|\{[^{}]*\})*\}/g, '');
        expect(still).not.toMatch(/(?:home-more-link|home-hero-when-link|home-worship-list|home-end-links|btn-next--go)[^{}]*\{[^}]*translateX/);
    });
});
