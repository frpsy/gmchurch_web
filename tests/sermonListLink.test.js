import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

// 설교 읽기에서 목록으로 가는 링크(본문 위·아래 버튼, 휴대폰 아래 떠 있는 도구 막대)는 모두
// 히어로를 건너뛰고 목록(#sermons-full)으로 간다(2026-12-10 사용자 지시). 한 곳만 바뀌는 일을 막는다.
const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const LIST = 'sermons.html#sermons-full';

describe('설교 목록 링크', () => {
    it('sermons.html에 목록 자리(#sermons-full)가 있다', () => {
        expect(read('sermons.html')).toMatch(/id="sermons-full"/);
    });
    it('떠 있는 읽기 도구의 「설교」가 목록으로 간다', () => {
        const bar = read('app.js').match(/bar\.className = 'reading-tools'[\s\S]*?<\/button>`;/)[0];
        expect(bar).toContain(`href="${LIST}"`);
        expect(bar).not.toMatch(/href="sermons\.html"/);
    });
    it('설교 읽기 페이지의 목록 버튼이 모두 목록으로 간다', () => {
        const pages = readdirSync(root).filter(f => /^sermon-\d{4}-\d{2}-\d{2}\.html$/.test(f));
        expect(pages.length).toBeGreaterThan(0);
        for (const f of pages) {
            const html = read(f);
            expect(html, f).toContain(`class="sermon-archive-link" href="${LIST}"`);
            expect(html, f).not.toMatch(/class="sermon-archive-link" href="sermons\.html"/);
        }
    });
});
