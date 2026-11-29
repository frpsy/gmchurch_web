import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LiturgicalCalendar } from './helpers/loadData.js';

// 순서지 절기 테마색(2026-11-29): jubo/index.html이 전례색 이름을 data-lit 값으로 바꾸고,
// 녹색이 아닌 색마다 라이트·다크 CSS가 있어야 한다.
const html = readFileSync(new URL('../jubo/index.html', import.meta.url), 'utf8');
const LIT = JSON.parse(/const LIT = (\{.*?\});/.exec(html)[1].replace(/'/g, '"'));
const lit = (y, m, d) => LIT[LiturgicalCalendar.compute(new Date(y, m - 1, d)).dayColorName];

describe('순서지 절기 테마색', () => {
    it('모든 전례색 이름을 테마로 바꾼다', () => {
        for (const n of ['자색', '백색', '홍색', '녹색']) expect(LIT[n]).toBeTruthy();
    });

    it('녹색 외 테마는 라이트·다크 CSS가 모두 있다', () => {
        for (const k of ['violet', 'white', 'red']) {
            expect(html).toMatch(new RegExp(`html\\[data-lit="${k}"\\]\\{`));
            expect(html).toMatch(new RegExp(`html\\[data-lit="${k}"\\]:not\\(\\[data-theme="light"\\]\\)\\{`));
        }
    });

    it('주일마다 기도서 전례색을 따른다', () => {
        expect(lit(2026, 11, 29)).toBe('violet'); // 대림 1주일
        expect(lit(2026, 11, 22)).toBe('white');  // 왕이신 그리스도 주일
        expect(lit(2026, 11, 15)).toBe('green');  // 연중
        expect(lit(2026, 12, 27)).toBe('white');  // 성탄 1주일
        expect(lit(2027, 2, 14)).toBe('violet');  // 사순 1주일
        expect(lit(2027, 3, 21)).toBe('red');     // 고난주일
        expect(lit(2027, 3, 28)).toBe('white');   // 부활주일
        expect(lit(2027, 5, 16)).toBe('red');     // 성령강림주일
        expect(lit(2027, 5, 23)).toBe('white');   // 삼위일체 주일
    });
});
