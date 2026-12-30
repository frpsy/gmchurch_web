// 매일 대도(세계성공회·서울교구) — 대성당 주보에서 매주 옮긴다(docs/weekly-prayer.md)
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { CHURCH_DATA } from './helpers/loadData.js';
import { findImages, findPost } from '../scripts/cathedral-bulletin.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { weekly } = CHURCH_DATA.worship.prayer;
const source = read('app.js').match(/_weeklyPrayer\(weekly, now = new Date\(\)\) \{[\s\S]*?\n    \},/)[0].replace(/,$/, '');
const render = runInContext(`({ ${source} })`, createContext({ Intl, Date }))._weeklyPrayer;
const at = time => render(weekly, new Date(time));
const DAY = 86400000;
const week = weekly.days.slice(-7);
const last = week.at(-1).date;
// 토요일에 새 주보를 붙인 상태: 이번 주 7일 + 다음 주 7일
const shift = (d, n) => ({ ...d, date: new Date(Date.parse(d.date) + n * DAY).toISOString().slice(0, 10) });
const two = { ...weekly, days: [...week, ...week.map(d => ({ ...shift(d, 7), world: '다음 주 ' + d.world }))] };

describe('매일 대도(중보기도)', () => {
    it('자료는 월요일부터 주일까지 이어지고 많아야 두 주다', () => {
        expect([7, 14]).toContain(weekly.days.length);
        weekly.days.forEach(({ date }, i) => {
            expect(new Date(date + 'T00:00:00Z').getUTCDay(), date).toBe((i + 1) % 7);
            expect(Date.parse(date) - Date.parse(weekly.days[0].date), date).toBe(i * DAY);
        });
    });
    it('두 기도와 축일 칸이 있고 나눔표(/)가 남아 있지 않다', () => {
        for (const d of weekly.days) {
            expect(Array.isArray(d.feasts), d.date).toBe(true);
            for (const text of [d.world, d.seoul, ...d.feasts]) {
                expect(text.trim(), d.date).not.toBe('');
                expect(text, d.date).not.toMatch(/[/?<>]/);
            }
        }
    });
    it('7일의 날짜와 축일을 모두 보이고 오늘은 한 번만 표시한다', () => {
        const html = at(`${last}T14:59:00Z`);   // 한국 주일 23:59
        expect(html.match(/<dt>/g)).toHaveLength(7);
        for (const f of week.flatMap(d => d.feasts)) expect(html).toContain(f);
        expect(html.match(/aria-current/g)).toHaveLength(1);
        expect(html).toContain('(주일) <em>오늘</em>');
    });
    it('새 주보가 미리 들어와도 주일까지는 이번 주, 월요일 0시부터 다음 주를 보인다', () => {
        const sunday = render(two, new Date(`${last}T14:59:59Z`));
        expect(sunday.match(/<dt>/g)).toHaveLength(7);
        expect(sunday).not.toContain('다음 주 ');
        expect(sunday).toContain('(주일) <em>오늘</em>');
        const monday = render(two, new Date(`${last}T15:00:00Z`));
        expect(monday.match(/<dt>/g)).toHaveLength(7);
        expect(monday.match(/다음 주 /g)).toHaveLength(7);
        expect(monday).toContain('(월) <em>오늘</em>');
        expect(render(two, new Date(Date.parse(`${last}T15:00:00Z`) + 7 * DAY))).toBe('');
    });
    it('이번 주 자료가 없으면 새 주보를 월요일 전에도 보인다', () => {
        const html = render({ ...weekly, days: week }, new Date(Date.parse(week[0].date) - 2 * DAY));
        expect(html).toContain('weekly-prayer');
        expect(html).not.toContain('aria-current');
    });
    it('마지막 주일이 지나면 칸을 뺀다', () => {
        expect(at(`${last}T15:00:00Z`)).toBe('');   // 한국 월요일 0시
        expect(render(undefined)).toBe('');
        expect(render({ days: [] })).toBe('');
    });
    it('날짜에 따라 바뀌므로 HTML에는 미리 넣지 않는다', () => {
        expect(read('worship.html')).not.toContain('class="weekly-prayer"');
    });
});

describe('대성당 주보 찾기', () => {
    const link = (num, title) => `<a href="/main/sub.html?Mode=view&boardID=www17&num=${num}&page=">\n <b>${title}</b></a>`;
    it('날짜가 정확히 맞는 글만 고른다', () => {
        const html = link(1100, '2027년 1월 31일 연중 4주일') + link(1091, '2027년 1월 3일 공현대축일 / 제4195호');
        expect(findPost(html, '2027-01-03')).toBe('1091');
        expect(findPost(html, '2027-01-10')).toBe(null);
    });
    it('그 글의 주보 이미지만 한 번씩 차례로 고른다', () => {
        const img = f => `<img src="https://www.cathedral.or.kr/user/saveDir/board/www17/${f}">`;
        expect(findImages(img('1090_1_0.png') + img('1090_2_1.png') + img('1090_1_0.png') + img('1086_1_0.jpg'), '1090'))
            .toEqual(['/user/saveDir/board/www17/1090_1_0.png', '/user/saveDir/board/www17/1090_2_1.png']);
    });
});
