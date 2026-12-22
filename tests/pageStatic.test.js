// 본문을 HTML에 미리 넣기(2026-12-22) — 자바스크립트를 돌리지 않는 검색 로봇도 읽는다
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { build, PAGES } from '../scripts/build-page-static.js';
import { CHURCH_DATA } from './helpers/loadData.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

describe('본문을 HTML에 미리 넣기', () => {
    it.each(Object.keys(PAGES))('%s가 data.js로 그린 것과 같다(다르면 node scripts/build-page-static.js)', file => {
        const html = read(file);
        expect(build(file, html) === html).toBe(true);
    });
    it('자주 묻는 질문은 모든 질문이 HTML에 있다', () => {
        const html = read('faq.html');
        for (const cat of CHURCH_DATA.faq.categories) for (const item of cat.items) expect(html).toContain(item.q);
    });
    it('날짜에 따라 바뀌는 절기와 지도는 넣지 않는다', () => {
        expect(read('worship.html')).toContain('<div class="liturgy-season-badge">&nbsp;</div>');
        expect(read('visit.html')).not.toContain('<iframe');
    });
});
