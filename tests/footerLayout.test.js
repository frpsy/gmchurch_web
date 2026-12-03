import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

describe('푸터 배치', () => {
    it('좁은 화면에서 로고 글자를 숨기는 규칙은 상단 메뉴에만 적용한다', () => {
        const hiding = [...css.matchAll(/([^{}\n]*\.nav-logo-text)\s*\{\s*display:\s*none/g)].map(m => m[1].trim());
        expect(hiding).toEqual(['#main-nav .nav-logo-text']);
    });

    it('태블릿과 좁은 PC 폭에서는 「맨 위로」 단추 자리를 푸터 아래 줄에 비워 둔다', () => {
        expect(css).toMatch(/@media \(min-width: 769px\) and \(max-width: 1299px\) \{\s*#main-footer \.footer-bottom \{ padding-inline-end: 3rem; \}/);
    });
});
