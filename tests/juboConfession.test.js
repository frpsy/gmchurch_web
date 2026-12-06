import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

// 죄의 고백은 인쇄 주보에 없어도 온라인 순서지에 매주 싣는다(2026-12-06 사용자 지시).
const dir = new URL('../data/worship/', import.meta.url);
const books = readdirSync(dir).filter(f => /^\d{8}\.book\.json$/.test(f) && f >= '20261206');

describe('순서지 죄의 고백', () => {
    it.each(books)('%s: 본문이 있고 정심기도 바로 다음이다', f => {
        const items = JSON.parse(readFileSync(new URL(f, dir), 'utf8')).sections.flatMap(s => s.items || []);
        const at = items.findIndex(i => /죄의 고백|참회연도/.test(i.label || ''));
        expect(at, '죄의 고백(또는 참회연도)이 없습니다').toBeGreaterThanOrEqual(0);
        expect((items[at].lines || []).some(l => l.r === 'a' && l.text), '회중 기도문이 없습니다').toBe(true);
        const collect = items.findIndex(i => i.label === '정심기도');
        if (collect >= 0) expect(at).toBe(collect + 1);
    });
});
