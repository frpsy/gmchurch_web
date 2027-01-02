import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import crypto from 'node:crypto';

const read = p => fs.readFileSync(`daily-office/${p}`, 'utf8');
const html = read('index.html');
const name = html.match(/assets\/(index-[\w-]+\.js)/)[1];

describe('성무일과 앱(daily-office)', () => {
    it('밝은 화면이 기본이고 교회용 문구를 쓴다. 새 판을 넣었으면 scripts/prepare-daily-office.mjs를 돌린다', () => {
        const js = read(`assets/${name}`);
        expect(js).toContain('{theme:"light",fontScale:');
        expect(js).not.toContain('개인 기도용으로 만든 앱입니다');
    });
    it('글꼴은 홈페이지와 같은 Pretendard이고, 늦게 받아도 다른 글꼴로 보였다가 바뀌지 않는다', () => {
        expect(html).toContain('<link rel="stylesheet" href="./font.css">');
        expect(html).toMatch(/html:root \{ --font-sans: "Pretendard Variable".*--font-serif: "Pretendard Variable"/);
        const site = fs.readFileSync('fonts/pretendard/pretendardvariable-dynamic-subset.css', 'utf8').replace(/\r/g, '');
        expect(read('font.css').replace(/\r/g, '')).toBe(site.replaceAll('font-display: swap', 'font-display: block').replaceAll('url(./woff2/', 'url(../fonts/pretendard/woff2/'));
        expect(read(`assets/${name}`)).not.toContain('Noto Serif KR');
        const sw = read('sw.js');
        expect(sw).toContain('{url:"font.css",revision:"');
        expect(sw).not.toContain('noto-serif-kr');
        expect(sw).toContain('/fonts/pretendard/woff2/');
    });
    it('성서 본문을 내려받거나 기기에 저장하지 않는다', () => {
        expect(read(`assets/${name}`)).not.toContain('전체 내려받기');
        expect(read('sw.js')).not.toContain('/data/bible/');
    });
    it('오프라인 저장 목록이 실제 파일과 맞는다', () => {
        const sw = read('sw.js');
        expect(sw).toContain(name);
        const files = [...sw.matchAll(/\{url:"([^"]+)",revision:(?:"([0-9a-f]{32})"|null)\}/g)];
        expect(files.length).toBeGreaterThan(20);
        for (const [, url, revision] of files) {
            const body = fs.readFileSync(`daily-office/${url}`);
            if (revision) expect(crypto.createHash('md5').update(body).digest('hex'), url).toBe(revision);
        }
    });
    it('정과표의 장절이 공동번역에 있는 절이고, 고친 정과와 송가가 그대로다', () => {
        const lectionary = read('data/lectionary.json');
        const missing = [];
        for (const [, ref] of lectionary.matchAll(/"((?:이사|즈가|미가|요나|사무상|욥기|출애|열왕상) [\d:, -]+)"/g)) {
            const id = { 이사: 'isa', 즈가: 'zech', 미가: 'mic', 요나: 'jonah', 사무상: '1sam', 욥기: 'job', 출애: 'exod', 열왕상: '1kgs' }[ref.split(' ')[0]];
            let chapter;
            for (const [, ch, verse] of ref.matchAll(/(?:(\d+):)?(\d+)/g)) {
                chapter = ch ?? chapter;
                const { verses } = JSON.parse(read(`data/bible/${id}-${chapter}.json`));
                if (!verses.some(v => v.number === Number(verse))) missing.push(`${ref} → ${chapter}:${verse}`);
            }
        }
        expect(missing).toEqual([]);
        for (const ref of ['미가 4:1-5, 5:1-3', '욥기 40:1, 40:25-41:3', '이사 9:7-16', '이사 9:17-10:4', '사무상 21:1-16', '사무상 24:1-23', '요나 1:1-2:1', '요나 2:2-11', '요나 2:1-11', '출애 7:25-8:15', '열왕상 5:15-6:1, 7'])
            expect(lectionary).toContain(`"${ref}"`);
        expect(lectionary.match(/"즈가 2:14-17"/g)).toHaveLength(2);
        const thursday = JSON.parse(read('data/canticles.json')).table.find(r => r.day === 'thursday' && r.office === 'morning' && r.season === 'ordinary');
        expect(thursday.canticles).toEqual(['모세송가', '이사야 첫째 송가']);
        expect(read(`assets/${name}`), '2032년 재의 수요일').toContain('c===2032?-45:-46');
    });
    it('새 판을 넣어도 고친 버그가 돌아오지 않는다(2026-12-31)', () => {
        const js = read(`assets/${name}`);
        for (const [what, code] of [
            ['뒤로 가기', 'addEventListener("popstate"'],
            ['기도 중 새로고침 막기', 'history.state?.view==="office"?window.setTimeout(go,1e3)'],
            ['낭독 중 선택 변경', 'new Event("stop-reading")'],
            ['밤기도 둘째 기도 묶음', '/^이어서/.test(y.text)'],
            ['낮기도 끝 응답', 'y.type==="rubric"||y.type==="versicle")m()'],
            ['고친 글 바로 받기', '{cache:"no-cache"}'],
        ]) expect(js, what).toContain(code);
        expect(js, '요엘 3장').not.toContain('fromChapter:3,toChapter:4');
        expect(js, '본문을 단추로 싸지 않기').not.toContain('눌러서 즐겨찾기·공유');
        expect(read('sw.js'), '새 판은 신호를 받은 뒤 넘겨받기').toContain('t.data==="skip-waiting"&&self.skipWaiting()');
    });
});
