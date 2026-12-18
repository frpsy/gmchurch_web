import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

// 영성체 초대의 말은 인쇄 주보에 없어도 순서지에 싣는다(2026-12-12 홈페이지팀 요청).
const read = p => JSON.parse(readFileSync(new URL(`../data/${p}`, import.meta.url), 'utf8'));
const keys = readdirSync(new URL('../data/worship/', import.meta.url))
    .map(f => f.match(/^(\d{8})\.book\.json$/)?.[1]).filter(k => k >= '20261206')
    // 온 가족 예배처럼 따로 받은 예식문을 따르는 주는 예식문 순서대로 싣는다(2026-12-20)
    .filter(k => !/온 가족 예배/.test(read(`worship/${k}.book.json`).form || ''));

describe('순서지 영성체', () => {
    it.each(keys)('%s: 하느님의 어린양과 성체성가 사이에 숨김 없이 싣는다', key => {
        const items = read(`worship/${key}.book.json`).sections.flatMap(s => s.items || []);
        const at = items.findIndex(i => /^영성체( \(|$)/.test(i.label || ''));
        expect(at, '영성체 항목이 없습니다').toBeGreaterThan(0);
        expect([items[at - 1].label, items[at + 1].label]).toEqual(['하느님의 어린양', '성체성가']);
        expect(items[at].lines[0].text).toContain('세상의 죄를 없애시는');
        // 순서지는 worship-order의 extra 항목을 숨긴다
        const all = read('worship-order.json');
        const week = Object.entries(all.weeks || all).find(([k]) => k.replaceAll('-', '') === key)[1];
        const source = week.items.filter(i => !i.section)[items[at].no - 1];
        expect(source.dialog).toBe('communion-invite');
        expect(source.extra).toBeFalsy();
    });
});
