// 이번 주 기도(세계성공회·서울교구) — 대성당 주보에서 매주 옮긴다(docs/weekly-prayer.md)
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { CHURCH_DATA } from './helpers/loadData.js';
import { findImages, findPost } from '../scripts/cathedral-bulletin.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { weekly } = CHURCH_DATA.worship.prayer;
const source = read('app.js').match(/_weeklyPrayer\(weekly, now = new Date\(\)\) \{[\s\S]*?\n    \},/)[0].replace(/,$/, '');
const render = runInContext(`({ ${source} })`, createContext({ Intl, Date }))._weeklyPrayer;
const sample = { ...weekly, days: ['2026-12-28', '2027-01-03', '2027-01-04'].map(date => ({ date, world: `세계 ${date}`, seoul: '서울' })) };

describe('이번 주 기도', () => {
    it('자료는 월요일부터 이어지는 7일 묶음이고 두 주를 넘지 않는다', () => {
        const dates = weekly.days.map(d => d.date);
        expect(dates.length % 7).toBe(0);
        expect(dates.length).toBeLessThanOrEqual(14);
        dates.forEach((date, i) => {
            expect(new Date(date + 'T00:00:00Z').getUTCDay(), date).toBe((i + 1) % 7);
            if (i % 7) expect(Date.parse(date) - Date.parse(dates[i - 1]), date).toBe(86400000);
        });
        expect([...dates].sort()).toEqual(dates);
    });
    it('두 기도가 모두 있고 나눔표(/)가 남아 있지 않다', () => {
        for (const d of weekly.days) for (const text of [d.world, d.seoul]) {
            expect(text.trim(), d.date).not.toBe('');
            expect(text, d.date).not.toMatch(/[/?<>]/);
        }
    });
    it('한국 날짜로 오늘이 든 주만 보인다', () => {
        const sunday = render(sample, new Date('2027-01-03T14:59:00Z'));   // 한국 1월 3일 23:59
        expect(sunday).toContain('세계 2026-12-28');
        expect(sunday).not.toContain('세계 2027-01-04');
        expect(sunday.match(/aria-current/g)).toHaveLength(1);
        const monday = render(sample, new Date('2027-01-03T15:00:00Z'));   // 한국 1월 4일 0시
        expect(monday).toContain('세계 2027-01-04');
        expect(monday).not.toContain('세계 2027-01-03');
    });
    it('그 주 자료가 없으면 칸을 뺀다', () => {
        expect(render(sample, new Date('2027-01-12T03:00:00Z'))).toBe('');
        expect(render(undefined)).toBe('');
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
