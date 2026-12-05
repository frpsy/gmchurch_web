// 홈은 주일 설교와 강연을 따로 한 편씩 보인다. 데이터 순서에 기대지 않는다.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { CHURCH_DATA } from './helpers/loadData.js';

const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const body = source.slice(source.indexOf('const IndexRenderer = {'), source.indexOf('/* ── BcpRenderer'));
const sandbox = {};
runInContext(`${body}\nglobalThis.renderer = IndexRenderer;`, createContext(sandbox));
const latest = (items, kind) => sandbox.renderer._latest(items, kind);
const items = [
    { date: '2026-11-26', kind: '강연' },
    { date: '2026-06-14' },
    { date: '2026-11-22' },
];

describe('홈 최근 설교·강연', () => {
    it('설교와 강연을 따로 골라 날짜가 가장 늦은 것을 낸다', () => {
        expect(latest(items).date).toBe('2026-11-22');
        expect(latest(items, '강연').date).toBe('2026-11-26');
        expect(items[0].date).toBe('2026-11-26');   // 원본 순서를 바꾸지 않는다
    });
    it('해당 글이 없으면 없다', () => expect(latest([{ date: '2026-11-26', kind: '강연' }])).toBeUndefined());
    it.each([undefined, '강연'])('실제 데이터의 페이지가 있다 (%s)', kind => {
        const item = latest(CHURCH_DATA.sermons.items, kind);
        expect(() => readFileSync(new URL(`../sermon-${item.pageId}.html`, import.meta.url))).not.toThrow();
    });
});

it('첫 화면 바로 아래 첫 구역은 최근 설교다', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    expect(html.match(/<section class="section[^"]*" (?:id="([^"]+)")?/)[1]).toBe('recent-sermon');
});
