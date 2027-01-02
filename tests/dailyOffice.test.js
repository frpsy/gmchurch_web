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
    it('글꼴을 미리 받고, 다른 글꼴로 그렸다가 바꾸지 않는다', () => {
        const cssName = html.match(/assets\/(index-[\w-]+\.css)/)[1];
        const css = read(`assets/${cssName}`);
        const fonts = [...css.matchAll(/url\(\.\/([^)]+\.woff2)\)/g)].map(m => m[1]);
        expect(fonts.length).toBeGreaterThan(0);
        for (const font of fonts) expect(html).toContain(`<link rel="preload" href="./assets/${font}" as="font" type="font/woff2" crossorigin>`);
        expect(css).not.toContain('font-display:swap');
        expect(read('sw.js')).toContain(cssName);
    });
    it('화면 디자인은 기본이 지금 디자인이고, 「교회 홈」 색은 홈페이지 색과 같다', () => {
        const js = read(`assets/${name}`);
        expect(js).toContain('reminders:{},skin:"office"}');
        expect(js).toContain('title:"화면 디자인"');
        const site = fs.readFileSync('style.css', 'utf8');
        const skin = html.match(/html\[data-skin=church\] \{([^}]+)\}/)[1];
        for (const [ours, theirs] of [['accent', 'md-cta'], ['paper', 'cream'], ['ink', 'heading'], ['ink-muted', 'text-muted']])
            expect(skin, ours).toContain(`--${ours}: ${site.match(new RegExp(`--${theirs}:\\s*(#\\w+)`))[1]};`);
        expect(html.match(/<style>/g)).toHaveLength(1);
    });
    it('단추에 글자 기호(▶ ■ ★)를 그대로 쓰지 않는다', () => {
        const js = read(`assets/${name}`);
        for (const old of ['children:"★', 'children:"⇪', 'b.startsWith("▶")']) expect(js).not.toContain(old);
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
            ['열 때마다 새 판 확인', 'o(),window.setInterval(o,Jp)'],
            ['낭독 중 선택 변경', 'new Event("stop-reading")'],
            ['밤기도 둘째 기도 묶음', '/^이어서/.test(y.text)'],
            ['낮기도 끝 응답', 'y.type==="rubric"||y.type==="versicle")m()'],
            ['고친 글 바로 받기', '{cache:"no-cache"}'],
            ['오늘 화면 날짜 줄', 'className:"day-date"'],
            ['낮기도 설명 한 줄', 'note:"시편과 성서소구 선택"'],
        ]) expect(js, what).toContain(code);
        expect(js, '요엘 3장').not.toContain('fromChapter:3,toChapter:4');
        expect(js, '본문을 단추로 싸지 않기').not.toContain('눌러서 즐겨찾기·공유');
        expect(read('sw.js'), '전에 쓰던 분도 바로 새 판 받기').toMatch(/"use strict";self\.skipWaiting\(\),/);
    });
    it('송가마다 듣기 음원이 있고, 음원 파일이 빠지거나 남지 않는다(2027-01-02)', () => {
        const js = read(`assets/${name}`);
        const songs = JSON.parse(js.match(/const SONGS=(\[\[.*?\]\]);/)[1]);
        const files = songs.flatMap(([, id, takes]) => [...takes].map(k => `${id}-${k}.m4a`));
        expect(fs.readdirSync('daily-office/audio').sort()).toEqual(files.sort());
        const has = title => songs.filter(([key]) => title.replace(/\s/g, '').startsWith(key)).length;
        for (const c of JSON.parse(read('data/canticles.json')).canticles) expect(has(c.name), c.name).toBe(1);
        for (const title of ['시편 95:1-7(Venite)', '시편 100편(Jubilate)', '부활송가(Pascha nostrum)', '은혜로운 빛이여(Phos Hilaron)', '시므온송가'])
            expect(has(title), title).toBe(1);
        expect(has('시편 119:105-112')).toBe(0);
        // 음원은 누를 때만 받는다. 오프라인 저장 목록에 넣으면 앱을 열 때 50MB를 받게 된다
        expect(read('sw.js')).not.toContain('.m4a');
    });
    it('낭독 음원 목록과 파일이 맞고, 앱이 음원을 먼저 튼다(2027-01-02)', () => {
        const index = JSON.parse(read('voice/index.json'));
        const files = fs.readdirSync('daily-office/voice').filter(f => f.endsWith('.m4a'));
        expect(files.map(f => f.slice(0, -4)).sort()).toEqual(index);
        expect(files.length).toBeGreaterThan(0);
        const js = read(`assets/${name}`);
        expect(js).toContain('if(dv.speak(this,this.rate/.95))return;');
        expect(js).toContain('fetch("voice/index.json"');
        expect(js, '라이선스에 따른 AI 음성 표시').toContain('AI로 만든 음성');
        // 밤기도는 날마다 같은 글이라 모든 줄에 음원이 있어야 한다. 본문을 고쳤으면 scripts/build-daily-office-voice.py를 다시 돌린다
        const dv = new Function(js.match(/const dv=[\s\S]*?stop\(\)\{dv\.el\?\.pause\(\)\}\};/)[0] + 'return dv')();
        const ic = s => s.replace(/[○●◎†‡¶✛✠]/g, ', ').replace(/\s{2,}/g, ' ').replace(/,\s*,/g, ',').trim();
        const night = JSON.parse(read('data/offices.json')).offices.find(o => o.office === 'night');
        const silent = night.blocks.filter(b => !['title', 'rubric'].includes(b.type)).map(b => ic(b.text ?? b.title ?? ''))
            .filter(t => /[가-힣]/.test(t) && !index.includes(dv.id(t)));
        expect(silent).toEqual([]);
    });
    it('낭독하는 줄을 화면이 따라가고, 시편·독서도 줄마다 자리가 있다(2027-01-02)', () => {
        const js = read(`assets/${name}`);
        for (const [what, code] of [
            ['따라가기', 'follow=useFollow(w)'],
            ['손으로 움직이면 멈춤', '["touchmove",hand]'],
            ['순서로 옮기면 멈춤', 'new Event("hand-scroll")'],
            ['시편 절', 'id:`${pid(c)}-${b.k}`'],
            ['시편 절 낭독', 'say(`${pid(q)}-${P.verses.indexOf(x)}`'],
            ['독서 절', 'id:`rd-${c}-${q}`'],
            ['독서 절 낭독', 'say(`rd-${rd.ref}-${n}`'],
        ]) expect(js, what).toContain(code);
        expect(js.split('new Event("follow-line")'), '시작·이전·다음과 이어듣기').toHaveLength(3);
    });
    it('순서 바로 가기가 있고, 별세자를 위한 기도는 고를 때만 읽는다', () => {
        const js = read(`assets/${name}`);
        expect(js).toContain('"aria-label":"예식 순서"');
        expect(js).toContain('skip=!r.departed');
        expect(js, '지침 쪽 기호 안내').toContain('children:"기호 안내"');
        expect(js).not.toContain('children:[O.n,")"]}),O.title]');
    });
});
