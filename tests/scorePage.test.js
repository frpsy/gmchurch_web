import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../data/score/', import.meta.url);
const json = f => JSON.parse(readFileSync(new URL(f, dir), 'utf8'));

describe('반주용 악보(score/)', () => {
    it('최신 날짜의 자료가 있다', () => {
        expect(existsSync(new URL(`${json('index.json').latest}.json`, dir))).toBe(true);
    });

    for (const f of readdirSync(dir).filter(f => /^\d{8}\.json$/.test(f))) {
        it(`${f}: 그림 크기와 단 위치가 맞는다`, () => {
            for (const s of json(f).songs) {
                const png = readFileSync(new URL(s.src, dir));
                expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([s.width, s.height]);
                const end = s.lines.reduce((y, [top, h, mid]) => {
                    expect(top).toBe(y);
                    expect(mid).toBeGreaterThan(0);
                    expect(mid).toBeLessThan(s.width);
                    return y + h;
                }, 0);
                expect(end).toBe(s.height);
            }
        });
    }

    it('검색에 나오지 않고 홈페이지에서 링크하지 않는다', () => {
        expect(readFileSync(new URL('../score/index.html', import.meta.url), 'utf8')).toContain('noindex');
        expect(readFileSync(new URL('../data.js', import.meta.url), 'utf8')).not.toMatch(/['"]score\//);
    });
});
