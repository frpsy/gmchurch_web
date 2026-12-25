// 교회력 달력에 주일이 아닌 큰 축일(재의 수요일·성목요일·성금요일·성탄일)도 적는다(2026-12-11 방문자 동선 검수).
import { it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createContext, runInContext } from 'node:vm';
import { LiturgicalCalendar } from './helpers/loadData.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sandbox = createContext({ window: { addEventListener() {} }, LiturgicalCalendar });
runInContext(readFileSync(join(__dirname, '..', 'app.js'), 'utf-8'), sandbox);
const renderer = runInContext('SundaysRenderer', sandbox);

it('2026년 재의 수요일·성목요일·성금요일·성탄일 날짜가 맞다', () => {
    const map = renderer._specialDates(2026);
    expect(map['2026-02-18']).toBe('재의 수요일');
    expect(map['2026-04-02']).toBe('성목요일');
    expect(map['2026-04-03']).toBe('성금요일');
    expect(map['2026-04-05']).toBe('부활주일');
    expect(map['2026-12-25']).toBe('성탄일');
});

it('12월 달력의 25일 칸에 성탄일이 보인다', () => {
    const html = renderer._monthlyGrid(2026, 11, renderer._specialDates(2026));
    expect(html).toContain('aria-label="25일 성탄일"');
    const cell = html.match(/aria-label="25일 성탄일"[^>]*>([\s\S]*?)<\/div>/)[1];
    expect(cell).toContain('<span class="lit-cal-label">성탄일</span>');
});

it('2027년 재의 수요일(2월 10일)과 성금요일(3월 26일)', () => {
    const map = renderer._specialDates(2027);
    expect(map['2027-02-10']).toBe('재의 수요일');
    expect(map['2027-03-26']).toBe('성금요일');
});

it('백색 절기 달의 머리띠는 흰 면, 다른 달은 그 달 절기 색이다(금색을 칠하면 갈색으로 보인다)', () => {
    const head = month => renderer._monthlyGrid(2028, month, {}).match(/<div class="lit-cal-hd[^>]*>/)[0];
    expect(head(0)).toContain('is-white');            // 1월 1일 성탄절기
    expect(head(6)).not.toContain('is-white');        // 7월 연중 시기
    expect(head(6)).toContain('--season:#4a7038');
});
