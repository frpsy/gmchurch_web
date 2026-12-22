// 방문자가 흔히 치는 말(예배 시간·헌금·버스 …)로 검색하면 해당 안내가 나온다(2026-12-12 점검).
import { it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createContext, runInContext } from 'node:vm';
import { CHURCH_DATA } from './helpers/loadData.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sandbox = createContext({ window: { addEventListener() {} }, CHURCH_DATA });
runInContext(readFileSync(join(__dirname, '..', 'app.js'), 'utf-8'), sandbox);
const overlay = runInContext('MenuOverlay', sandbox);

const items = overlay._visitorItems(CHURCH_DATA, (...p) => p.flat().filter(Boolean).join(' '));
const squash = t => t.toLowerCase().replace(/\s+/g, '');
const hrefs = q => items.filter(i => squash(`${i.label} ${i.keys} ${i.text}`).includes(squash(q))).map(i => i.href);

it.each([
    ['예배 시간', 'worship.html#guide'],
    ['예배시간', 'worship.html#guide'],
    ['새신자', 'worship.html#firsttime'],
    ['영성체', 'worship.html#communion'],
    ['계좌', 'giving.html'],
    ['기부금', 'giving.html'],
    ['전화', 'visit.html#location'],
    ['버스', 'visit.html#parking'],
    ['주차장', 'visit.html#parking'],
    ['영아', 'children.html'],
    ['유튜브', 'videos.html'],
    ...(CHURCH_DATA.visit.move ? [['새 성당', 'visit.html#new-church'], ['이사', 'visit.html#new-church'], ['부천', 'visit.html#new-church']] : []),
])('「%s」 검색은 %s를 찾는다', (q, href) => {
    expect(hrefs(q)).toContain(href);
});

it('발췌에 HTML 태그가 섞이지 않는다', () => {
    expect(items.every(i => !/[<>]/.test(i.text))).toBe(true);
});

it('최근 주보의 교회 소식을 찾고, 누르면 그 소식이 펼쳐지는 주소로 간다(2026-12-22)', () => {
    const news = overlay._newsItems({ bulletins: { items: [
        { date: '2026-12-20', label: '2026년 12월 20일', news: [
            { title: '성탄 전례 안내', body: '- (24일) 저녁 8시 성탄 밤 감사성찬례\n- (25일) 오전 11시' },
            { title: '이번 주 애찬 준비', body: '이름' }] },
        { date: '2026-12-13', label: '2026년 12월 13일', news: [{ title: '성탄 전례 안내', body: '지난 안내' }] }
    ] } });
    expect(news).toHaveLength(1);
    expect(news[0]).toMatchObject({ href: 'bulletin.html#bulletin-news-2026-12-20', group: '교회 소식 · 12월 20일' });
    expect(news[0].text).toContain('성탄 밤 감사성찬례');
});

it('홈의 특별한 날 예배 안내는 한국 날짜로 그날까지만 보인다', () => {
    const home = runInContext('IndexRenderer', sandbox);
    const list = [{ title: 'a', until: '2026-12-24' }, { title: 'b', until: '2026-12-25' }];
    const at = iso => home._activeNotices(list, new Date(iso)).map(n => n.title).join('');
    expect(at('2026-12-24T23:59:00+09:00')).toBe('ab');
    expect(at('2026-12-25T00:01:00+09:00')).toBe('b');
    expect(at('2026-12-26T00:01:00+09:00')).toBe('');
});

it.runIf(CHURCH_DATA.visit.move)('첫 화면 한 줄은 성탄 안내가 끝난 뒤 새 성당 이전 안내로 바뀐다', () => {
    const { notices } = runInContext('CHURCH_DATA.home.worship', sandbox);
    const home = runInContext('IndexRenderer', sandbox);
    const first = iso => home._activeNotices(notices, new Date(iso))[0]?.hero;
    expect(first('2026-12-25T12:00:00+09:00')).toBeUndefined();
    expect(first('2026-12-26T12:00:00+09:00')).toBe('새 성당으로 옮깁니다');
    expect(home._activeNotices(notices, new Date('2027-01-25T00:01:00+09:00'))).toHaveLength(0);
});
