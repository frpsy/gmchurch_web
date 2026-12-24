import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// 성탄밤·성탄대축일처럼 이틀치 순서지를 함께 올려도 그날 것이 먼저 열려야 한다(2026-12-24).
const html = readFileSync(new URL('../jubo/index.html', import.meta.url), 'utf8');
const pick = name => new RegExp(`const ${name} = [\\s\\S]*?\\n(?=  const |  //)`).exec(html)[0];
const currentKey = new Function(`${pick('currentKey')}; return currentKey;`)();
const dayName = new Function(`${pick('dayName')}; return dayName;`)();
const dates = ['20261225', '20261224', '20261220'];

describe('순서지 기본 날짜', () => {
    it.each([
        [new Date(2026, 11, 24, 20), '20261224'],
        [new Date(2026, 11, 25, 0, 1), '20261225'],
        [new Date(2026, 11, 22), '20261224'],
        [new Date(2026, 11, 26), '20261225'],
    ])('%s', (now, key) => expect(currentKey(dates, now)).toBe(key));

    it('주일은 「주일」, 다른 날은 요일을 적는다', () => {
        expect(dayName('2026-12-20')).toBe('주일');
        expect(dayName('2026-12-24')).toBe('목요일');
        expect(dayName('2026-12-25')).toBe('금요일');
    });
});
