import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

// 파송 선언은 인쇄 주보에 없어도 순서지에 싣는다(2026-12-12 홈페이지팀 요청).
const read = p => JSON.parse(readFileSync(new URL(`../data/${p}`, import.meta.url), 'utf8'));
const keys = readdirSync(new URL('../data/worship/', import.meta.url))
    .map(f => f.match(/^(\d{8})\.book\.json$/)?.[1]).filter(k => k >= '20261206');

describe('순서지 파송', () => {
    it.each(keys)('%s: 축복기도 바로 다음에 숨김 없이 싣는다', key => {
        const items = read(`worship/${key}.book.json`).sections.flatMap(s => s.items || []);
        const at = items.findIndex(i => i.label === '파송');
        expect(at, '파송 항목이 없습니다').toBeGreaterThan(0);
        expect(items[at - 1].label).toBe('축복기도');
        expect(items[at].lines.map(l => l.text).join(' ')).toContain('그리스도의 이름으로.');
        expect(items[at].stand, '파송은 일어서서 받는다(2026-12-25 사용자 확인)').toBe(true);
        const all = read('worship-order.json');
        const week = Object.entries(all.weeks || all).find(([k]) => k.replaceAll('-', '') === key)[1];
        expect(week.items.filter(i => !i.section)[items[at].no - 1].extra).toBeFalsy();
    });
});
