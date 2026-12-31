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
    ['전례색', 'sundays.html#seasons'],
    ['사순절', 'sundays.html#seasons'],
    ['순서지', 'bulletin.html'],
    ['목사', 'about.html#priest-section'],
    ...(CHURCH_DATA.visit.move ? [['새 성당', 'visit.html#new-church'], ['이사', 'visit.html#new-church'], ['부천', 'visit.html#new-church'], ['축성식', 'visit.html#new-church']] : []),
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
    expect(first('2026-12-26T12:00:00+09:00')).toBe('새 성당으로 이전합니다');
    expect(home._activeNotices(notices, new Date('2027-01-25T00:01:00+09:00'))).toHaveLength(0);
});

it('질문을 찾으면 그 질문 자리로 간다. 주소가 faq.html의 항목과 짝이 맞는다(2026-12-25)', () => {
    const html = readFileSync(join(__dirname, '..', 'faq.html'), 'utf-8');
    const found = overlay._extractContent().filter(i => i.group === '자주 묻는 질문');
    expect(found.length).toBeGreaterThan(10);
    for (const { label, href } of found) {
        const at = html.indexOf(`id="${href.split('#')[1]}"`);
        expect(at, href).toBeGreaterThan(0);
        expect(html.slice(at, html.indexOf('</summary>', at)), href).toContain(label);
    }
});

it('전례독서는 오늘이 주일이면 오늘, 아니면 다가오는 주일로 연다', () => {
    const renderer = runInContext('SundaysRenderer', sandbox);
    const list = ['2026-12-20', '2026-12-27', '2027-01-03'].map(date => ({ date }));
    const at = (y, m, d) => {
        runInContext(`globalThis.RealDate ??= Date; Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [${y}, ${m - 1}, ${d}, 12])); } }`, sandbox);
        const { date } = list[renderer._lectionaryFindIdx(list)];
        runInContext('Date = RealDate', sandbox);
        return date;
    };
    expect(at(2026, 12, 20)).toBe('2026-12-20');
    expect(at(2026, 12, 21)).toBe('2026-12-27');
    expect(at(2026, 12, 26)).toBe('2026-12-27');
    expect(at(2026, 12, 28)).toBe('2027-01-03');
});

it('방문자가 치는 말로 답이 있는 쪽을 찾는다. 점을 빼거나 낱말을 띄어 써도 된다(2026-12-29)', () => {
    overlay._buildIndex();
    const find = q => overlay._find(q).map(h => h.item);
    const first = q => find(q).slice(0, 3).map(i => i.href);
    expect(first('지하철')).toContain('visit.html#parking');
    expect(first('교회 위치')).toContain('visit.html#location');
    expect(first('몇시')).toContain('worship.html#guide');
    expect(first('찬송가')).toContain('worship.html#resources');
    expect(first('개인정보')).toContain('privacy.html');
    expect(find('강아지')[0].label).toContain('반려동물');
    for (const q of ['엘베', '휠체어', '엘리베이터']) expect(find(q)[0].label, q).toBe('엘리베이터가 있나요?');
    for (const q of ['복장', '옷차림']) expect(find(q)[0].label, q).toBe('어떤 옷을 입고 가야 하나요?');
    for (const q of ['수요예배', '온라인 예배']) expect(find(q)[0].label, q).toBe('온라인 예배나 수요 예배도 있나요?');
    expect(first('gfs')).toContain('gfs.html');
    expect(first('G.F.S.')).toContain('gfs.html');
    expect(first('버스 정류장')).toContain('visit.html#parking');
    expect(find('.').length).toBeLessThan(overlay._index.length);
    expect(find('없는말입니다 버스')).toHaveLength(0);
});

it('검색 발췌는 문장 속 링크와 굵은 글씨 뒤에 빈칸을 만들지 않는다', () => {
    expect(overlay._plainText('자세한 내용은 <a href="visit.html">새 성당 안내</a>에서 <strong>확인</strong>하실 수 있습니다.<br>끝')).toBe('자세한 내용은 새 성당 안내에서 확인하실 수 있습니다. 끝');
});

it('「로」만 쳐도 조사보다 「교회 로고」가 먼저 나온다(2026-12-31)', () => {
    overlay._buildIndex();
    for (const q of ['로', '로고', 'logo']) expect(overlay._find(q)[0].item.href, q).toBe('about.html#logo-intro');
});

it('영어 화면에서도 한글 이름으로 찾는다(2026-12-31)', () => {
    const load = name => readFileSync(join(__dirname, '..', name), 'utf-8');
    const en = createContext({ window: { addEventListener() {} }, CHURCH_DATA });
    runInContext(`${load('i18n-en-dict.js')}\n${load('i18n-en.js')}`, en);
    runInContext(load('app.js'), en);
    en.document = { documentElement: { lang: 'en' } };   // 읽어 들인 뒤에 영어 화면으로 바꾼다
    runInContext('GmEn.plainText = text => text', en);   // 본문 번역은 브라우저(DOMParser)가 있어야 한다. 여기서는 제목만 본다
    const search = runInContext('MenuOverlay', en);
    search._buildIndex();
    for (const [q, href] of [['로', 'about.html#logo-intro'], ['로고', 'about.html#logo-intro'], ['logo', 'about.html#logo-intro'], ['헌금', 'giving.html']]) {
        const { item } = search._find(q)[0];
        expect(item.href, q).toBe(href);
        expect(item.label, q).not.toMatch(/[가-힣]/);
    }
});

it('첫소리만 쳐도 찾고, 자판이 합친 겹자음도 푼다(2026-12-31)', () => {
    overlay._buildIndex();
    const first = q => overlay._find(q)[0]?.item.href;
    for (const q of ['ㄹㄱ', 'ㄺ', 'ㄱㅎㄹㄱ', 'ㄱㅎ ㄹㄱ']) expect(first(q), q).toBe('about.html#logo-intro');
    expect(first('ㅎㄱ')).toBe('giving.html');
    for (const q of ['ㄹㄱ', 'ㄺ']) expect(overlay._highlight('교회 로고', q)).toBe('교회 <mark>로고</mark>');
    expect(overlay._find('ㅋㅋㅋㅋ')).toHaveLength(0);
});
