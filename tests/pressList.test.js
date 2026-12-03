import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

function render(press) {
    const el = { innerHTML: '' };
    const sandbox = createContext({
        window: { addEventListener() {} },
        document: { getElementById: id => (id === 'press-table' ? el : null), querySelector: () => null },
        CHURCH_DATA: { press }
    });
    runInContext(app, sandbox);
    runInContext('PressRenderer', sandbox).render();
    return el.innerHTML;
}

const item = (date, title, category = '녹색교회') =>
    ({ year: date.slice(0, 4), category, media: '매체', title, date, url: 'https://example.com/a' });

describe('언론보도 목록', () => {
    const html = render([item('2023.05', '셋'), item('2026.06', '둘'), item('2026.12', '하나', '여성 성직')]);

    it('연도마다 한 번씩 최신순 제목을 둔다', () => {
        const years = [...html.matchAll(/<h2 class="press-year"[^>]*>(\d{4})<\/h2>/g)].map(m => m[1]);
        expect(years).toEqual(['2026', '2023']);
    });

    it('연도 안에서도 최신순이다', () => {
        expect(html.indexOf('하나')).toBeLessThan(html.indexOf('둘'));
        expect(html.indexOf('둘')).toBeLessThan(html.indexOf('셋'));
    });

    it('기사마다 분류·매체·월을 보이고 새 창임을 알린다', () => {
        expect(html).toContain('<span class="press-category">여성 성직</span>');
        expect(html).toContain('<time datetime="2026-12">12월</time>');
        expect(html.match(/\(새 창\)/g)).toHaveLength(3);
    });
});
