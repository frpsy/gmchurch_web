import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CHURCH_DATA } from './helpers/loadData.js';

const html = readFileSync(new URL('../faq.html', import.meta.url), 'utf8');
const items = CHURCH_DATA.faq.categories.flatMap(c => c.items);

describe('자주 묻는 질문을 찾고 읽기 쉽게(2026-12-27)', () => {
    it('묶음 바로가기는 data.js의 묶음과 순서까지 같다', () => {
        const links = [...html.matchAll(/href="#(faqcat-[^"]+)" class="gc-nav-link" data-faq-section="([^"]+)"/g)];
        expect(links.map(m => m[1])).toEqual(CHURCH_DATA.faq.categories.map(c => `faqcat-${c.id}`));
        for (const [, id, section] of links) { expect(section).toBe(id); expect(html).toContain(`id="${id}"`); }
    });

    // 휴대폰에서 한 줄이 약 24자다. 260자를 넘으면 열 줄이 넘는 벽이 된다
    it.each(items.map(i => [i.q, i.a]))('답의 한 문단은 260자 이내: %s', (q, a) => {
        for (const para of a.split('\n\n')) expect(para.replace(/<[^>]+>/g, '').length, para).toBeLessThanOrEqual(260);
    });
});
