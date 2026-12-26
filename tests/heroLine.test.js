// 하위 쪽 제목 아래 한 줄: 이번 주 소식이 있으면 소식을, 없으면 HTML에 적힌 설명을 둔다(2026-12-26)
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

function line(page, now, change = () => {}) {
    const made = [];
    const el = {
        dataset: { heroLine: page }, textContent: '설명',
        append(...nodes) { made.push(...nodes); },
    };
    const data = {
        worship: {
            main: [{ id: 'main', time: '일요일 오전 11:00' }],
            currentReadings: { date: '2026년 12월 27일', week: '성탄 1주일' },
            nextReadings: { date: '2027년 1월 3일', week: '성탄 2주일' },
        },
        sermons: { items: [{ date: '2026-12-25', pageId: '2026-12-25', title: '성탄의 길' }] },
    };
    change(data);
    const context = createContext({
        URL, console, setTimeout, clearTimeout, CHURCH_DATA: data,
        window: { addEventListener() {} },
        document: { addEventListener() {}, querySelector: s => (s === '[data-hero-line]' ? el : null), createElement: () => ({}) },
    });
    runInContext(read('app.js'), context);
    context.now = new Date(now);
    runInContext('HeroLine.render(now)', context);
    const link = made.find(n => typeof n === 'object');
    return link ? [el.textContent, link.textContent, link.href] : el.textContent;
}

describe('제목 아래 이번 주 소식', () => {
    it.each([
        ['토요일에는 내일 주일', '2026-12-26T21:00:00+09:00', '12월 27일(주일) 오전 11:00 · 성탄 1주일', '이번 주일은 성탄 1주일입니다.'],
        ['주일 예배 전에는 오늘', '2026-12-27T10:00:00+09:00', '12월 27일(주일) 오전 11:00 · 성탄 1주일', '오늘은 성탄 1주일입니다.'],
        ['주일 낮 12시부터 예배 안내는 다음 주일', '2026-12-27T12:00:00+09:00', '1월 3일(주일) 오전 11:00 · 성탄 2주일', '오늘은 성탄 1주일입니다.'],
        ['해가 바뀌는 주에도 맞다', '2026-12-31T09:00:00+09:00', '1월 3일(주일) 오전 11:00 · 성탄 2주일', '이번 주일은 성탄 2주일입니다.'],
        ['한국 날짜로 본다', '2026-12-27T15:30:00Z', '1월 3일(주일) 오전 11:00 · 성탄 2주일', '이번 주일은 성탄 2주일입니다.'],
        ['자료에 없는 주일이면 설명을 둔다', '2027-01-05T09:00:00+09:00', '설명', '설명'],
    ])('%s', (_, now, worship, sundays) => {
        expect(line('worship', now)).toBe(worship.replace('오전 11', '오전\u00A011'));
        expect(line('sundays', now)).toBe(sundays);
    });

    it('미디어는 두 주 안에 올린 설교나 강연을 잇는다', () => {
        expect(line('media', '2026-12-26T21:00:00+09:00')).toEqual(['새 설교', '성탄의 길', 'sermon-2026-12-25.html']);
        expect(line('media', '2026-12-26T21:00:00+09:00', d => { d.sermons.items[0].kind = '강연'; })[0]).toBe('새 강연');
        expect(line('media', '2027-01-10T09:00:00+09:00')).toBe('설명');
        expect(line('media', '2026-12-26T21:00:00+09:00', d => { d.sermons.items = []; })).toBe('설명');
    });

    it('소식을 보이는 쪽에도 설명을 적어 둔다(자바스크립트가 돌지 않아도 읽힌다)', () => {
        for (const page of ['worship', 'sundays', 'media']) {
            expect(read(`${page}.html`)).toMatch(new RegExp(`<p data-hero-line="${page}">[^<]{10,}</p>`));
        }
        expect(read('style.css')).toContain('html.render-pending [data-hero-line] { visibility: hidden; }');
    });

    it('실제 data.js의 주일 날짜 형식과 맞는다', () => {
        const worship = runInContext(`${read('data.js')}\nCHURCH_DATA.worship`, createContext({ Intl }));
        for (const r of [worship.currentReadings, worship.nextReadings]) {
            expect(r.date).toMatch(/^\d{4}년 \d{1,2}월 \d{1,2}일$/);
            expect(r.week).toBeTruthy();
        }
    });
});
