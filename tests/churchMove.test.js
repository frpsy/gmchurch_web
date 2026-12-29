import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const source = readFileSync(new URL('../data.js', import.meta.url), 'utf8');
// 파일 끝의 자동 실행을 빼고, 원하는 날짜로 직접 부른다
const at = iso => runInContext(`${source.replace(/\napplyChurchMove\(CHURCH_DATA\);\s*$/, '\n')}
applyChurchMove(CHURCH_DATA, new Date('${iso}'))`, createContext({ Intl }));
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

describe.runIf(/^\s{8}move: \{/m.test(source))('새 성당 자동 전환', () => {
    it('1월 9일 밤까지는 지금 성당을 안내한다', () => {
        const d = at('2027-01-09T23:59:00+09:00');
        expect(d.info.address).toBe('경기도 광명시 아방리 2길 10');
        expect(d.info.phone).toBe('02-2686-0091');
        expect(d.info.fax).toBe('02-2686-0092');
        expect(d.visit.move.title).toContain('새 성당');
        expect(d.visit.bus.stop).toBe('온신초등학교앞');
        expect(d.childrenWorship.place).toBe('교육관');
    });

    it('한국 시각 1월 10일 0시부터 새 성당을 안내한다', () => {
        const d = at('2027-01-10T00:00:00+09:00');
        expect(d.info.address).toBe('경기도 부천시 소사구 연동로 109');
        expect(d.info.mapQuery).toBe(d.info.address);
        expect(d.info.postalCode).toBe('14785');
        expect(d.info.geo.latitude).toBeCloseTo(37.47155, 4);
        expect(d.info.phone).toBe('02-6212-0091');
        expect(d.info.fax).toBe('02-6212-0092');
        expect(JSON.stringify(d)).not.toContain('2686-009');
        expect(d.visit.move).toBeNull();
        expect(d.visit.bus.stop).toBe('부천남부생태공원입구');
        expect(d.visit.bus.trips.map(t => t.no)).toEqual(['56-1', '99', '6614']);
        expect(d.visit.parking).toContain('남부수자원생태공원');
        expect(d.visit.parkingMap.query).toContain('연동로 89');
        expect(d.visit.car).toContain('연동로 89');
        expect(d.visit.floors).toHaveLength(4);
        expect(JSON.stringify(d.visit.dedication.schedule)).toContain('1월 24일');
        expect(d.childrenWorship.place).toBe('3층 어린이 예배실');
        expect(d.worship.main.find(s => s.id === 'children').place).toBe('3층 어린이 예배실');
        const text = JSON.stringify([d.info, d.visit, d.home.worship, d.childrenWorship, d.worship.main]);
        expect(text.replaceAll('옛 성당(광명시 아방리&nbsp;2길&nbsp;10)에서는 예배하지 않습니다', '')).not.toMatch(/아방리|온신초|교육관|지금 성당/);
    });

    it('자주 묻는 질문과 연혁도 옮긴 날에 함께 바뀐다', () => {
        const join = iso => at(iso).faq.categories.find(c => c.id === 'join').items;
        const answer = (iso, id) => join(iso).find(i => i.id === id)?.a;
        const before = '2027-01-09T23:59:00+09:00', after = '2027-01-10T00:00:00+09:00';
        expect(answer(before, 'children')).toContain('교육관');
        expect(answer(after, 'children')).toContain('3층 어린이 예배실');
        for (const day of [before, after]) expect(answer(day, 'children')).toContain('셋째 주일에는 어린이 예배 없이');
        expect(answer(after, 'parking')).toContain('남부수자원생태공원');
        expect(JSON.stringify(join(after))).not.toMatch(/아방리|교육관|지금 성당/);
        expect(join(after).every(i => i.q && i.a)).toBe(true);
        expect(answer('2027-02-28T23:00:00+09:00', 'move')).toBeTruthy();
        expect(answer('2027-03-01T00:01:00+09:00', 'move')).toBeUndefined();
        expect(at(before).history.items.at(-1).year).toBe('2023');
        expect(at(after).history.items.at(-1).text).toContain('연동로 109');
    });

    it('사이트 검색의 축성식 항목에 &nbsp;가 글자로 나오지 않는다', () => {
        const body = app.slice(app.indexOf('    _visitorItems(d, join) {'));
        const fn = body.slice(0, body.indexOf('\n    },')).replace('_visitorItems', 'function items') + '\n    }';
        const join = (...parts) => parts.flat().filter(Boolean).join(' ');
        const found = runInContext(`(${fn})`, createContext({}))(at('2027-01-10T09:00:00+09:00'), join);
        expect(found.find(i => i.href === 'visit.html#new-church').text).toContain('견진성사');
        expect(found.map(i => i.text).join(' ')).not.toMatch(/&nbsp;|undefined/);
    });

    it('축성식 안내는 1월 24일까지만 보인다', () => {
        expect(at('2027-01-24T23:00:00+09:00').visit.dedication.title).toContain('축성식');
        expect(at('2027-01-25T00:01:00+09:00').visit.dedication.title).not.toContain('축성식');
        expect(at('2027-01-10T09:00:00+09:00').home.worship.notices.at(-1).until).toBe('2027-01-24');
    });

    it('희망터는 2월까지 3월 재개를 알리고, 3월부터 부천 지역 활동으로 소개한다', () => {
        const activity = data => data.hopeCenter.facts.find(f => f.label === '활동').value;
        for (const iso of ['2026-12-27T09:00:00+09:00', '2027-01-10T00:00:00+09:00', '2027-02-28T23:59:00+09:00']) {
            expect(at(iso).hopeCenter.weeklyIntro, iso).toMatch(/부천 지역에서 3월부터 다시 시작합니다/);
            expect(activity(at(iso)), iso).toBe('3월부터 다시');
        }
        const after = at('2027-03-01T00:00:00+09:00');
        expect(after.hopeCenter.weeklyIntro).toMatch(/매주 토요일 부천 지역에서.*10가정/);
        expect(activity(after)).toBe('매주 토요일');
    });

    it('옮겼다는 안내는 1월 10일부터 2월 28일까지 이어진다', () => {
        const { notices } = at('2027-01-10T00:00:00+09:00').home.worship;
        const moved = notices.find(n => n.href === 'visit.html#new-church');
        expect(moved.hero).toBe('새 성당으로 이전했습니다');
        expect(moved.until).toBe('2027-02-28');
        expect(at('2027-02-28T23:00:00+09:00').visit.dedication.lead).toContain('옛 성당');
        expect(at('2027-03-01T00:01:00+09:00').visit.dedication).toBeNull();
    });
});
