// 홈 「최근 설교」는 강연(kind)을 빼고 날짜가 가장 늦은 주일 설교 한 편이다. 강연은 첫 페이지에 두지 않는다(2026-12-05).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { CHURCH_DATA } from './helpers/loadData.js';

const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const body = source.slice(source.indexOf('const IndexRenderer = {'), source.indexOf('/* ── BcpRenderer'));
const sandbox = {};
runInContext(`${body}\nglobalThis.renderer = IndexRenderer;`, createContext(sandbox));
const latest = items => sandbox.renderer._latestSermon(items);

describe('홈 최근 설교', () => {
    it('강연은 빼고 날짜가 가장 늦은 설교를 고른다', () => {
        const items = [
            { date: '2026-11-26', kind: '강연' },
            { date: '2026-06-14' },
            { date: '2026-11-22' },
        ];
        expect(latest(items).date).toBe('2026-11-22');
        expect(items[0].date).toBe('2026-11-26');   // 원본 순서를 바꾸지 않는다
    });
    it('넓은 화면용으로 최근 설교 두 편을 날짜 늦은 순으로 고른다(2026-12-08)', () => {
        const items = [
            { date: '2026-11-26', kind: '강연' },
            { date: '2026-06-14' },
            { date: '2026-11-29' },
            { date: '2026-11-22' },
        ];
        expect(sandbox.renderer._latestSermons(items, 2).map(i => i.date)).toEqual(['2026-11-29', '2026-11-22']);
        expect(sandbox.renderer._latestSermons([{ date: '2026-11-22' }], 2)).toHaveLength(1);   // 한 편뿐이면 한 편
    });
    it('설교가 없으면 없다', () => expect(latest([{ date: '2026-11-26', kind: '강연' }])).toBeUndefined());
    it('실제 데이터의 설교 페이지가 있다', () => {
        const item = latest(CHURCH_DATA.sermons.items);
        expect(() => readFileSync(new URL(`../sermon-${item.pageId}.html`, import.meta.url))).not.toThrow();
    });
});

// 첫 화면에 예배 시각이 이미 있어, 예배 안내 카드를 바로 붙이면 시간이 연달아 두 번 나온다. 최근 설교 → 예배 안내 → 광명교회 순서(2026-12-10 사용자 지적)
it('첫 화면 바로 아래는 최근 설교, 그다음이 예배 안내다', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    const ids = [...html.matchAll(/<section class="section[^"]*" id="([^"]+)"/g)].map(m => m[1]);
    expect(ids.slice(0, 3)).toEqual(['recent-sermon', 'worship', 'about-brief']);
});

// 봉독 구절은 홈 카드에서 지저분해 보여 뺐다(2026-12-09 사용자 지시, #1219 되돌림). 설교 목록·본문 쪽에는 있다
it('홈 최근 설교 카드에는 봉독 구절을 두지 않는다', () => {
    const body = source.slice(source.indexOf('    _sermon() {'), source.indexOf('    _header(id'));
    expect(body).not.toContain('scripture');
});
