import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const css = read('style.css');
const app = read('app.js');
const footer = app.slice(app.indexOf('const FooterRenderer'), app.indexOf('/* ── Analytics'));

describe('푸터 배치', () => {
    it('머리글과 겹치지 않게 로고 그림 대신 교회 이름을 글자로 적는다', () => {
        expect(footer).toContain('<h2>${info.name}</h2>');
        expect(footer).not.toContain('brandLockup');
    });

    it('좁은 화면에서 로고 글자를 숨기는 규칙은 상단 메뉴에만 적용한다', () => {
        const hiding = [...css.matchAll(/([^{}\n]*\.nav-logo-text)\s*\{\s*display:\s*none/g)].map(m => m[1].trim());
        expect(hiding).toEqual(['#main-nav .nav-logo-text']);
    });

    it('태블릿과 좁은 PC 폭에서는 「맨 위로」 단추 자리를 푸터 아래 줄에 비워 둔다', () => {
        expect(css).toMatch(/@media \(min-width: 769px\) and \(max-width: 1159px\) \{\s*#main-footer \.footer-bottom \{ padding-inline-end: 3rem; \}/);
    });

    it('푸터 폭은 하위 페이지 본문과 같다', () => {
        expect(css).toContain('#main-footer > .container { max-width: 66rem; }');
        // 머리글과 홈 카드도 같은 선에 선다.
        expect(css).toMatch(/\.nav-inner \{\s*max-width: 66rem;/);
        expect(css).toContain('max-width: min(61rem, calc(100% - 2rem));');
    });

    it('새 창으로 여는 링크에는 읽어 주는 말이 있고, ↗ 표시는 붙이지 않는다', () => {
        const blank = footer.match(/<a [^>]*target="_blank"[^>]*>.*?<\/a>/g);
        expect(blank.length).toBeGreaterThan(0);
        blank.forEach(link => expect(link).toContain('${newWindow}'));
        expect(footer).toContain('(새 창)');
        expect(footer).not.toContain("icon('external')");
    });

    it('네이버 지도를 여는 주소 줄은 메뉴와 헷갈리지 않게 「주소」라고 부른다', () => {
        expect(footer).toContain('<span class="footer-info-label">주소</span>');
        expect(footer).not.toContain('오시는 길');
    });

    it('휴대폰에서는 자료·채널 링크가 가로로 흐른다', () => {
        expect(footer.match(/class="footer-links"/g)).toHaveLength(2);
        expect(css).toMatch(/#main-footer \.footer-links \{ display: flex; flex-wrap: wrap;/);
    });
});
