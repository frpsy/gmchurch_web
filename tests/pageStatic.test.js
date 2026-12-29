// 본문을 HTML에 미리 넣기(2026-12-22) — 자바스크립트를 돌리지 않는 검색 로봇도 읽는다
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { build, churchInfo, LD_PAGES, PAGES } from '../scripts/build-page-static.js';
import { CHURCH_DATA } from './helpers/loadData.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

// 새 성당으로 옮기는 날처럼 0시에 내용이 바뀌면, 새벽 자동 작업(bulletin-sync)이 HTML을 다시 만들 때까지 어제 내용이 남는다
const yesterday = new Date(Date.now() - 86400000);

describe('본문을 HTML에 미리 넣기', () => {
    it.each([...new Set([...LD_PAGES, ...Object.keys(PAGES)])])('%s가 data.js로 그린 것과 같다(다르면 node scripts/build-page-static.js)', file => {
        const html = read(file);
        expect([undefined, yesterday].some(now => build(file, html, now) === html)).toBe(true);
    });
    it('자주 묻는 질문은 모든 질문이 HTML에 있다', () => {
        const html = read('faq.html');
        for (const cat of CHURCH_DATA.faq.categories) for (const item of cat.items) expect(html).toContain(item.q);
    });
    it('구조화 데이터의 주소는 data.js와 같다', () => {
        const places = [undefined, yesterday].map(churchInfo).map(info => `${info.address} ${info.postalCode}`);
        for (const file of LD_PAGES) {
            const ld = JSON.parse(read(file).match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
            expect(places, file).toContain(`${ld.address.addressRegion} ${ld.address.addressLocality} ${ld.address.streetAddress} ${ld.address.postalCode}`);
        }
    });
    it('교회 소개 맨 위 글이 HTML에 있다(늦게 채워지면 아래 카드가 밀린다)', () => {
        const html = read('about.html');
        for (const text of [CHURCH_DATA.info.motto, ...CHURCH_DATA.philosophy.intro, CHURCH_DATA.philosophy.closing]) expect(html).toContain(text);
        expect(html).toMatch(/id="church-identity-meta">[^<]+<\/p>/);
    });
    it('날짜에 따라 바뀌는 절기와 지도는 넣지 않는다', () => {
        expect(read('worship.html')).toContain('<div class="liturgy-season-badge">&nbsp;</div>');
        expect(read('visit.html')).not.toContain('<iframe');
    });
});
