// 전례독서 카드의 성시: 표준 시편은 짝 독서(B)의 것이라 연속 독서(A)에 잘못 붙이지 않는다(2026-12-24)
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { STANDARD_FILES, mergeStandards, resolveReadings } from '../scripts/lib/lectionary.js';

const read = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url), 'utf8'));
const overrides = read('lectionary-overrides.json').sundays;
const standard = () => mergeStandards(STANDARD_FILES.map(read));
const context = createContext({ window: { addEventListener() {} } });
runInContext(readFileSync(new URL('../app.js', import.meta.url), 'utf8'), context);
const R = runInContext('SundaysRenderer', context);
const sundays = standard();
R._applyOverrides(sundays, overrides);

const card = (date, track) => {
    const html = R._lectionaryCardHtml(sundays, sundays.findIndex(s => s.date === date), track);
    // 두 장에 걸친 구절은 링크가 둘이라, 칸에 보이는 글자 전체를 읽는다
    const shown = cell => cell.replace(/<span class="sr-only">[^<]*<\/span>/g, '').replace(/<[^>]+>/g, '').trim();
    return Object.fromEntries([...html.matchAll(/lectionary-role">([^<]+)<\/span>([\s\S]*?)<\/div>/g)].map(m => [m[1], shown(m[2])]));
};

describe('전례독서 카드의 성시', () => {
    it('모든 주일의 기본 화면이 주보 생성 규칙(resolveReadings)과 같다', () => {
        for (const s of standard()) {
            const r = resolveReadings(standard(), overrides, s.date);
            expect(card(s.date, r.track || 'A'), s.date).toEqual({
                제1독서: r.first, 성시: r.psalm || '주보에서 확인하실 수 있습니다', 제2독서: r.second, 복음: r.gospel
            });
        }
    }, 20000);

    it('트랙을 바꾸면 그 트랙의 성시를 보이고, 모르는 연속 독서의 성시는 지어내지 않는다', () => {
        expect(card('2026-06-14', 'A').성시).toBe('시편 116편');
        expect(card('2026-06-14', 'B').성시).toBe('시편 100');
        expect(card('2026-06-21', 'B').성시).toBe('시편 69:7-10, 16-18');
        expect(card('2026-06-21', 'A').성시).toBe('주보에서 확인하실 수 있습니다');
    });
});
