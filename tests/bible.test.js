import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { extractPassage, parseRef, respace } from '../scripts/lib/bible.js';

// 2026-10-25 주보 핵심구절(마태 22:37-40). bulletin-verses.json은 최근 주보만 남기므로 기대값을 여기에 둔다.
const KEY_VERSE = '‘네 마음을 다하고 목숨을 다하고 뜻을 다하여 주님이신 너희 하느님을 사랑하여라.’ 이것이 가장 크고 첫째 가는 계명이고, ‘네 이웃을 네 몸같이 사랑하여라.’ 한 둘째 계명도 이에 못지않게 중요하다. 이 두 계명이 모든 율법과 예언서의 골자이다.';

describe('성경 PDF 파서 (scripts/lib/bible.js)', () => {
    // 실제 공동번역 PDF의 마태오 22장 쪽을 pdftotext -layout으로 뽑은 일부
    const fixture = readFileSync(new URL('./fixtures/bible-matt22.txt', import.meta.url), 'utf8');

    it('참조를 책·장·절로 푼다', () => {
        expect(parseRef('마태 22:34-46')).toMatchObject({ book: '마태오의 복음서', chapter: 22, from: 34, to: 46, verses: '34-46' });
        expect(parseRef('1데살 2:8')).toMatchObject({ book: '데살로니카인들에게 보낸 첫째 편지', chapter: 2, from: 8, to: 8, verses: '8' });
        expect(() => parseRef('없는책 1:1')).toThrow('책 이름을 모릅니다');
        // 장을 넘는 구절(2026-11-29 이사 63:19하-64:8): 표기만 읽고 자동 추출은 막는다
        expect(parseRef('이사 63:19하-64:8')).toMatchObject({ book: '이사야', chapter: 63, from: 19, to: 8, verses: '19하-64:8', crossChapter: true });
        expect(() => extractPassage('', '이사 63:19하-64:8')).toThrow('장을 넘는 구절');
        // 쉼표로 이은 구절(2026-11-08 야고 1:17-18,21-27)
        expect(parseRef('야고 1:17-18,21-27')).toMatchObject({ book: '야고보의 편지', chapter: 1, from: 17, to: 27, verses: '17-18,21-27', segments: [{ from: 17, to: 18 }, { from: 21, to: 27 }] });
        expect(() => parseRef('야고 1:21-27,17-18')).toThrow('구절 범위가 올바르지 않습니다');
    });

    it('절 번호·소제목·각주·쪽 번호를 걷어내고 마지막 절에서 멈춘다', () => {
        const out = extractPassage(fixture, '마태 22:34-46');
        expect(out.map(v => v.v)).toEqual(Array.from({ length: 13 }, (_, i) => 34 + i));
        const all = out.map(v => v.text).join('');
        expect(all).not.toMatch(/\d|마르코|루가|신명|시편|ㄱ|ㄴ|ㄷ|ㄹ/);
        expect(out[0].text.startsWith('예수께서')).toBe(true);
        expect(out.at(-1).text.endsWith('없었다.')).toBe(true);
    });

    it('핵심구절(마태 22:37-40)의 글자와 같다', () => {
        const got = extractPassage(fixture, '마태 22:37-40').map(v => v.text).join('').replace(/[‘’“”\s]/g, '');
        expect(got).toContain(KEY_VERSE.replace(/[‘’“”\s]/g, ''));
    });

    it('온라인 띄어쓰기를 입히고, 글자가 다르면 멈춘다', () => {
        expect(respace('너는저리로건너가지', '너는 저리로 건너가지')).toBe('너는 저리로 건너가지');
        expect(respace('“그러면”', '"그러면"')).toBe('“그러면”');
        expect(() => respace('가나다', '가나라')).toThrow('글자가 다릅니다');
    });
});
