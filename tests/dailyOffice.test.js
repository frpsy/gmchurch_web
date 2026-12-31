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
