import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const css = read('style.css');
const app = read('app.js');
const rule = selector => css.slice(css.indexOf(`\n${selector} {`)).split('}')[0];
const renderer = name => app.slice(app.indexOf(`const ${name} = {`)).split('\n};')[0];

describe('읽기와 누르기', () => {
    it.each(['CommunityRenderer', 'GivingRenderer', 'VisitRenderer', 'MediaRenderer', 'WorshipRenderer'])(
        '%s는 h1과 h3 사이에 화면 낭독기용 h2를 둔다', name => {
            expect(renderer(name)).toContain('<h2 class="sr-only">');
        });

    it.each(['.faq-cat-title', '.links-group-title', '.sermon-archive-header h2', '.privacy-h2', '.section-title--sub'])(
        '%s는 작은 구역 제목 크기를 쓴다', selector => {
            expect(rule(selector)).toContain('font-size: var(--fs-sub)');
        });

    it.each(['.press-link', '.link-plain'])('%s의 누름 높이는 24px 이상이다', selector => {
        expect(rule(selector)).toMatch(/padding-block: \d/);
    });
});

describe('다음 걸음 버튼', () => {
    it('칸을 나눠 넓게 채우고 높이를 52px 이상 둔다', () => {
        expect(rule('.next-step-cta .next-step-cta-actions')).toMatch(/width: 100%;[\s\S]*max-width: 30rem;/);
        const button = rule('.next-step-cta .btn-next');
        expect(button).toContain('flex: 1 1 8rem');
        expect(button).toContain('min-height: 3.25rem');
        expect(css).not.toMatch(/\.next-step-cta \.btn-next \{ width: auto;/);
    });
});
