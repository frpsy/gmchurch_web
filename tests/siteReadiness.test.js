import { describe, it, expect, vi, afterEach } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

function loadRenderers(fetch = vi.fn()) {
    const context = createContext({ window: { addEventListener() {} }, fetch, Date });
    runInContext(readFileSync(new URL('../data.js', import.meta.url), 'utf8'), context);
    runInContext(readFileSync(new URL('../app.js', import.meta.url), 'utf8'), context);
    return runInContext('({ BulletinRenderer, NewsRenderer, SundaysRenderer, CHURCH_DATA })', context);
}

afterEach(() => vi.useRealTimers());

describe('주보 날짜 안내', () => {
    // now는 UTC. 15:00Z가 한국의 다음 날 0시다.
    it.each([
        ['2026-12-05T09:00:00Z', '2026-12-06', 'thisWeek'],  // 토요일: 내일 주일
        ['2026-12-05T09:00:00Z', '2026-11-29', 'lastWeek'],  // 6일 전
        ['2026-12-05T15:00:00Z', '2026-12-06', 'thisWeek'],  // 주일 당일
        ['2026-12-05T15:00:00Z', '2026-11-29', 'lastWeek'],  // 7일 전
        ['2026-12-05T15:00:00Z', '2026-11-22', ''],
        ['2026-12-06T15:00:00Z', '2026-12-06', 'lastWeek'],  // 월요일부터 지난주
        ['2026-12-06T15:00:00Z', '2026-12-13', 'thisWeek'],
        ['2026-12-05T09:00:00Z', '2026-12-13', ''],
        ['2027-01-01T00:00:00Z', '2026-12-27', 'lastWeek']
    ])('한국 날짜로 이번 주와 지난주를 나눈다: %s / %s', (now, date, expected) => {
        expect(loadRenderers().BulletinRenderer._weekKey(date, new Date(now))).toBe(expected);
    });

    it('오래된 최신 주보를 이번 주로 소개하지 않는다', () => {
        vi.useFakeTimers();
        const { BulletinRenderer, CHURCH_DATA } = loadRenderers();
        vi.setSystemTime(new Date(Date.parse(`${CHURCH_DATA.bulletins.items[0].date}T00:00:00Z`) + 14 * 86400000));
        const html = BulletinRenderer._rowHtml(CHURCH_DATA.bulletins.items[0], true);
        expect(html).toContain('최근 등록');
        expect(html).not.toContain('이번 주');
        expect(BulletinRenderer._rowHtml(CHURCH_DATA.bulletins.items[1], false)).not.toContain('최근 등록');
    });

    it('지난 7일 안의 주보에는 지난주 표시를 붙인다', () => {
        vi.useFakeTimers();
        const { BulletinRenderer, CHURCH_DATA } = loadRenderers();
        vi.setSystemTime(new Date(Date.parse(`${CHURCH_DATA.bulletins.items[0].date}T03:00:00Z`) + 3 * 86400000));
        const html = BulletinRenderer._rowHtml(CHURCH_DATA.bulletins.items[0], true);
        expect(html).toContain('지난주');
        expect(html).not.toContain('최근 등록');
    });

    it('실제 이번 주 주보에만 이번 주 표시를 붙인다', () => {
        vi.useFakeTimers();
        const { BulletinRenderer, CHURCH_DATA } = loadRenderers();
        vi.setSystemTime(new Date(`${CHURCH_DATA.bulletins.items[0].date}T03:00:00Z`));
        expect(BulletinRenderer._rowHtml(CHURCH_DATA.bulletins.items[0], true)).toContain('이번 주');
    });
});

describe('주보 핵심구절', () => {
    const item = { date: '2026-10-25', label: '2026년 10월 25일', images: ['a.jpg'], verse: { ref: '마태 22:37-40', text: '사랑하여라.' } };

    it('핵심구절이 있으면 출처와 함께 그리고, 없으면 그리지 않는다', () => {
        const { BulletinRenderer } = loadRenderers();
        const html = BulletinRenderer._verseHtml(item, '이번 주 말씀');
        expect(html).toContain('이번 주 말씀');
        expect(html).toContain('사랑하여라.');
        expect(html).toContain('마태 22:37-40');
        expect(BulletinRenderer._verseHtml({ ...item, verse: undefined })).toBe('');
    });

    it('펼침 영역에는 구절이 앞에 오고, 최신 주보처럼 따로 보여 주는 경우엔 뺀다', () => {
        const { BulletinRenderer } = loadRenderers();
        const html = BulletinRenderer._drawerHtml(item);
        expect(html.indexOf('bulletin-verse')).toBeLessThan(html.indexOf('bulletin-pages'));
        expect(BulletinRenderer._drawerHtml(item, false)).not.toContain('bulletin-verse');
    });
});

describe('교회 소식', () => {
    it('주보를 펼치면 이미지 위 버튼으로 교회 소식을 연다. 소식은 접혀 있다(2026-12-22)', () => {
        const { BulletinRenderer, CHURCH_DATA } = loadRenderers();
        const item = CHURCH_DATA.bulletins.items.find(i => i.news?.length && i.images?.length);
        const html = BulletinRenderer._drawerHtml(item, false);
        const at = ['bulletin-news-toggle', `id="bulletin-news-${item.date}" hidden`, 'news-grid', `id="bulletin-pages-${item.date}"`].map(k => html.indexOf(k));
        expect(at.every(i => i >= 0)).toBe(true);
        expect(at).toEqual([...at].sort((a, b) => a - b));
        expect(html).toContain('aria-expanded="false"');
        expect(BulletinRenderer._drawerHtml({ ...item, news: [] }, false)).not.toContain('bulletin-news-toggle');
    });

    it('요일이 없는 날짜에 요일을 붙이고, 있는 요일은 그대로 둔다', () => {
        const { NewsRenderer } = loadRenderers();
        const w = text => NewsRenderer._withWeekdays(text, '2026-10-11');
        expect(w('15일 월례회의')).toBe('15일(목) 월례회의');
        expect(w('10월 25일에 바자회')).toBe('10월 25일(주일)에 바자회');
        expect(w('25일까지 신청')).toBe('25일(주일)까지 신청');
        expect(w('(축성일은 12일입니다)')).toBe('(축성일은 12일(월)입니다)');
        expect(w('10월 17일(토) 오전 11시')).toBe('10월 17일(토) 오전 11시');
        expect(w('8일 (목) 설명회')).toBe('8일 (목) 설명회');
        expect(w('지난 7일에 열렸습니다')).toBe('지난 7일에 열렸습니다');
        expect(w('11월과 12월 둘째 주일')).toBe('11월과 12월 둘째 주일');
        expect(w('31일 마감')).toBe('31일(토) 마감');
        expect(w('(24일) 저녁 8시')).toBe('24일(토) 저녁 8시');
        expect(NewsRenderer._withWeekdays('30일 모임', '2026-02-27')).toBe('30일 모임');
    });

    it('연말·연초에 걸친 날짜도 해를 넘겨 계산한다', () => {
        const { NewsRenderer } = loadRenderers();
        expect(NewsRenderer._withWeekdays('1월 3일 신년예배', '2026-12-27')).toBe('1월 3일(주일) 신년예배');
        expect(NewsRenderer._withWeekdays('5일 모임', '2026-12-27')).toBe('5일(화) 모임');
    });

    it('본문에 이미 적힌 요일이 실제 요일과 맞는다 (주보 오기 점검)', () => {
        const { NewsRenderer, CHURCH_DATA } = loadRenderers();
        const explicit = /(?:(\d{1,2})월 )?(\d{1,2})일\s*\((주일|일|월|화|수|목|금|토)\)/g;
        for (const item of CHURCH_DATA.bulletins.items) {
            const [by, bm, bd] = item.date.split('-').map(Number);
            for (const post of item.news || []) {
                for (const m of post.body.matchAll(explicit)) {
                    const month = m[1] ? Number(m[1]) : (Number(m[2]) < bd ? bm + 1 : bm);
                    // 연도 규칙은 NewsRenderer._withWeekdays와 같다(6개월 넘게 앞선 달은 다음 해, 2026-11-29 주보의 1월 24일)
                    const nextYear = month > 12 || (m[1] && month < bm - 6);
                    const expected = NewsRenderer._weekday(by + (nextYear ? 1 : 0), ((month - 1) % 12) + 1, Number(m[2]));
                    const printed = m[3] === '일' ? '주일' : m[3];
                    expect(printed, `${item.date} ${post.title}: ${m[0]}`).toBe(expected);
                }
            }
        }
    });

    it('"라벨 : 값" 줄은 항목표로, 나머지는 문단으로 그린다', () => {
        const { NewsRenderer } = loadRenderers();
        const html = NewsRenderer._postHtml({ title: '모임', body: '안내 문장\n일시 : 10월 18일 오후 2시 30분\n장소 : 간석교회' });
        expect(html).toContain('<p>안내 문장</p>');
        expect(html).toContain('<dt>일시</dt><dd>10월 18일 오후 2시 30분</dd>');
        expect(html).toContain('<dt>장소</dt><dd>간석교회</dd>');
        expect(html.match(/<dl /g)).toHaveLength(1);
    });

    // 주보에서 자동으로 들어오는 본문의 줄바꿈 깨짐 재발 방지(2026-11-30 줌 주소 소식)
    it('주보 본문의 괄호·주소·글머리 줄을 끊기지 않게 그린다', () => {
        const { NewsRenderer } = loadRenderers();
        const html = NewsRenderer._postHtml({
            title: '예배 <안내>',
            body: '줌 주소는 아래와 같습니다. (월~토/밴드 참조)\n- https://us06web.zoom.us/j/89527059012?pwd=abc&x=1.1\n- 일시 : 12월 3일~5일(목~토)\n<b>굵게</b> A&B(1층)'
        });
        expect(html).toContain('<span class="nowrap">(월~토/밴드 참조)</span>');
        expect(html).toContain('<ul class="news-post-list"><li><a href="https://us06web.zoom.us/j/89527059012?pwd=abc&amp;x=1.1" target="_blank" rel="noopener">us06web.zoom.us/j/89527059012</a></li></ul>');
        expect(html).toContain('<dt>일시</dt><dd>12월 <span class="nowrap">3일~5일(목~토)</span></dd>');
        expect(html).toContain('<h2 class="news-post-title">예배 &lt;안내&gt;</h2>');
        expect(html).toContain('&lt;b&gt;굵게&lt;/b&gt; <span class="nowrap">A&amp;B(1층)</span>');
        expect(html).not.toMatch(/<p>-\s/);
    });

    it('짧은 소식 둘은 나란히, 긴 소식은 한 줄 전체로 두고 인쇄 순서를 지킨다', () => {
        const { NewsRenderer } = loadRenderers();
        const long = '가'.repeat(200);
        const html = NewsRenderer._gridHtml([
            { title: 'A', body: '짧은 글' },
            { title: 'B', body: '짧은 글' },
            { title: 'C', body: long },
            { title: 'D', body: '짧은 글' },
            { title: 'E', body: long }
        ], '2026-11-22');
        const cards = [...html.matchAll(/news-post--(\w+)"><h2 class="news-post-title">(\w)/g)].map(m => `${m[2]}:${m[1]}`);
        expect(cards).toEqual(['A:half', 'B:half', 'C:wide', 'D:wide', 'E:wide']);
    });
});

describe('전례독서 로딩 실패', () => {
    it.each(['network', 'http'])('오래된 독서를 숨기고 재시도할 수 있다: %s', async failure => {
        const fetch = failure === 'network'
            ? vi.fn().mockRejectedValue(new Error('offline'))
            : vi.fn().mockResolvedValue({ ok: false });
        const { SundaysRenderer } = loadRenderers(fetch);
        let retry;
        const el = {
            innerHTML: '',
            querySelector: () => ({ addEventListener: (event, handler) => { retry = handler; } })
        };
        await SundaysRenderer._lectionaryAsync(el);
        expect(el.innerHTML).toContain('전례독서를 불러오지 못했습니다');
        expect(el.innerHTML).toContain('다시 불러오기');
        expect(el.innerHTML).not.toContain('2026년 7월 12일');
        expect(el.innerHTML).not.toContain('맥추감사주일');
        expect(fetch).toHaveBeenCalledTimes(3);   // 표준 독서 두 해와 주보 기록을 함께 받는다
        await retry();
        expect(fetch).toHaveBeenCalledTimes(6);
    });
});

describe('글꼴 preload', () => {
    // 글꼴은 fonts/pretendard/에서 직접 제공한다. 첫 화면 조각(91·90·89)만 미리 받되(2026-11-29), 주소가 CSS의
    // 조각과 한 글자라도 다르거나 자격 증명 모드가 다르면 404가 나거나 같은 파일을 두 번 받는다.
    it('Pretendard를 쓰는 모든 페이지가 첫 화면 조각 3개를 CSS와 같은 주소로 미리 받는다', () => {
        const css = readFileSync(new URL('../fonts/pretendard/pretendardvariable-dynamic-subset.css', import.meta.url), 'utf8');
        const pages = readdirSync(new URL('../', import.meta.url)).filter(f => f.endsWith('.html'));
        const bad = [];
        for (const f of pages) {
            const html = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
            const tags = [...html.matchAll(/<link rel="preload" href="([^"]*PretendardVariable[^"]*)"[^>]*>/g)];
            if (html.includes('fonts/pretendard/pretendardvariable-dynamic-subset.css')) {
                const ids = tags.map(([, href]) => href.match(/subset\.(\d+)\.woff2$/)?.[1]).sort();
                if (ids.join() !== '89,90,91') bad.push(`${f}: 조각 ${ids.join() || '없음'}`);
            }
            for (const [tag, href] of tags) {
                const file = href.replace(/^fonts\/pretendard\//, '');
                const cors = tag.match(/crossorigin(?:="([^"]*)")?/);
                if (!href.startsWith('fonts/pretendard/woff2/') || !css.includes(`url(./${file})`) ||
                    !existsSync(new URL(`../${href}`, import.meta.url)) || !/as="font"/.test(tag) ||
                    !cors || (cors[1] !== undefined && cors[1] !== 'anonymous')) {
                    bad.push(`${f}: ${href}`);
                }
            }
        }
        expect(bad).toEqual([]);
    });
});
