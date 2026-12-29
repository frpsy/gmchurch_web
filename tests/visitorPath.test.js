import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

// 처음 온 분이 예배 시간과 장소를 찾는 길(2026-12-29)
const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const app = read('app.js');
const dataAt = iso => read('data.js').replace(/\napplyChurchMove\(CHURCH_DATA\);\s*$/, `\napplyChurchMove(CHURCH_DATA, new Date('${iso}'));`);
const context = iso => {
    const ctx = createContext({
        Intl, setTimeout: vi.fn(),
        window: { addEventListener() {}, location: { pathname: '/worship.html', hash: '' }, matchMedia: () => ({ matches: false }) },
        document: { addEventListener() {}, querySelectorAll: () => [], querySelector: () => null },
    });
    runInContext(dataAt(iso), ctx);
    runInContext(app, ctx);
    return ctx;
};
const place = iso => runInContext('servicePlace()', context(iso));

describe('예배 안내의 장소', () => {
    it.runIf(/^\s{8}move: \{/m.test(read('data.js')))('옮기기 전에는 지금 주소와 옮길 주소를 함께 적는다', () => {
        const html = place('2027-01-09T23:59:00+09:00');
        expect(html).toContain('경기도 광명시 아방리 2길 10');
        expect(html).toMatch(/1월 10일\(주일\)부터 <a href="visit\.html#new-church"[^>]*>경기도 부천시 소사구 연동로 109</);
    });
    it('옮긴 뒤에는 새 주소 하나만 적는다', () => {
        const html = place('2027-01-10T00:00:00+09:00');
        expect(html).toContain('경기도 부천시 소사구 연동로 109');
        expect(html).not.toContain('아방리');
        expect(html.match(/<a /g)).toHaveLength(1);
    });
});

describe('새 창 링크 안내', () => {
    const link = (text, label = null) => ({
        textContent: text, label, added: '',
        getAttribute() { return this.label; }, setAttribute(_, v) { this.label = v; },
        insertAdjacentHTML(_, html) { this.added += html; this.textContent += '(새 창)'; },
    });
    it('안내가 없는 링크에만 한 번 붙인다', () => {
        const plain = link('네이버 길찾기'), noted = link('주교좌성당(새 창)'), labelled = link('↗', '원문 보기');
        const ctx = context('2026-12-29T12:00:00+09:00');
        ctx.root = { querySelectorAll: () => [plain, noted, labelled] };
        runInContext('NewWindowNote.run(root); NewWindowNote.run(root)', ctx);
        expect(plain.added).toBe('<span class="sr-only">(새 창)</span>');
        expect(noted.added).toBe('');
        expect(labelled.label).toBe('원문 보기(새 창)');
    });
    it('옆으로 미는 쇼츠 칸에서 숨긴 글자가 쪽을 넓히지 않는다', () => {
        expect(read('style.css')).toMatch(/^\.shorts-card \{ position: relative;/m);
    });
});
