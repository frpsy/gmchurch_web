import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const dir = new URL('../data/score/', import.meta.url);
const text = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const json = f => JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
const names = d => readdirSync(new URL(d, dir)).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort();
const songs = json('songs.json');

describe('반주용 악보(score/)', () => {
    it('홈 화면에서 반주 악보 전용 범위로 열리고 설치 아이콘이 있다', () => {
        const manifest = JSON.parse(text('../score/manifest.webmanifest'));
        expect(manifest).toMatchObject({ start_url: './', scope: './', display: 'standalone' });
        expect(text('../score/index.html')).toContain('href="./manifest.webmanifest"');
        const html = text('../score/index.html'), sw = text('../score/sw.js');
        for (const src of ['./icons/favicon.svg', './icons/favicon-32.png', './icons/score-180.png']) {
            expect(html).toContain('href="' + src + '"');
            expect(sw).toContain(src);
            expect(existsSync(new URL('../score/' + src, import.meta.url))).toBe(true);
        }
        for (const icon of manifest.icons) {
            expect(icon.src).toMatch(/^\.\/icons\/score-/);
            expect(sw).toContain(icon.src);
            const png = readFileSync(new URL('../score/' + icon.src, import.meta.url));
            expect(icon.sizes).toBe(png.readUInt32BE(16) + 'x' + png.readUInt32BE(20));
        }
    });

    it('곡 목록이 src와 같고 그림이 빠짐없이 있다(아니면 scripts/score.py build)', () => {
        expect(Object.keys(songs).sort()).toEqual(names('src/'));
        for (const id of Object.keys(songs)) {
            expect(id).toMatch(/^[a-z0-9-]+$/);
            const { title, key } = json(`src/${id}.json`);
            expect([songs[id].title, songs[id].key]).toEqual([title, key]);
        }
    });

    it('그림 크기·판 번호·단 위치가 맞는다', () => {
        for (const [id, s] of Object.entries(songs)) {
            const png = readFileSync(new URL(`songs/${id}.png`, dir));
            expect([png.readUInt32BE(16), png.readUInt32BE(20)], id).toEqual([s.width, s.height]);
            expect(createHash('md5').update(png).digest('hex').slice(0, 8), id).toBe(s.v);
            const end = s.lines.reduce((y, [top, h, mid]) => {
                expect(top).toBe(y);
                expect(mid).toBeGreaterThanOrEqual(0);
                expect(mid).toBeLessThan(s.width);
                return y + h;
            }, 0);
            expect(end).toBe(s.height);
        }
    });

    it('예배 목록이 weeks와 같고, 없는 곡을 가리키지 않는다', () => {
        expect(json('index.json').weeks).toEqual(names('weeks/').map(d => {
            const w = json(`weeks/${d}.json`);
            expect(w.date).toBe(d);
            w.songs.forEach(s => expect(songs, s.id).toHaveProperty([s.id]));
            return { date: w.date, name: w.name, songs: w.songs.map(s => s.id) };
        }));
    });

    it('원본 파일이 저장소에 있다', () => {
        for (const id of names('src/')) for (const p of json(`src/${id}.json`).parts) {
            expect(existsSync(new URL(`../${p.pdf || p.file}`, import.meta.url)), id).toBe(true);
        }
    });

    it('하단에는 목록과 곡 탭을 두고 보기 전환은 악보 목록에 둔다', () => {
        const html = text('../score/index.html');
        const nav = html.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/)[1];
        const sheet = html.match(/<dialog id="sheet"[^>]*>([\s\S]*?)<\/dialog>/)[1];
        expect(nav).toContain('id="list"');
        expect(nav).toContain('id="tabs"');
        expect(nav).not.toContain('id="big"');
        expect(sheet).toContain('id="big"');
    });

    it('iPad WebKit에서 목록이 여백만 남도록 접히지 않게 내용 높이를 기준으로 줄인다', () => {
        const items = text('../score/index.html').match(/#items\s*\{([^}]+)\}/)[1];
        expect(items).toMatch(/flex:\s*0 1 auto;/);
        expect(items).toMatch(/overflow-y:\s*auto;/);
    });

    it('크게 볼 때 멈추는 자리는 빠뜨리는 단 없이 끝까지 간다', () => {
        const src = text('../score/index.html').match(/function stops\(heights, view\) \{[\s\S]*?\n  \}/)[0];
        const stops = new Function(src + '; return stops;')();
        expect(stops([100, 100], 400)).toEqual([0]);
        for (const view of [90, 250, 700]) {
            const heights = Array(10).fill(120), list = stops(heights, view);
            expect(list.at(-1)).toBe(10 * 134 - 8 - view);
            list.slice(1).forEach((y, i) => {
                expect(y).toBeGreaterThan(list[i]);
                expect(y).toBeLessThanOrEqual(list[i] + view);
            });
        }
    });

    it('검색에 나오지 않고 홈페이지에서 링크하지 않는다', () => {
        expect(text('../score/index.html')).toContain('noindex');
        expect(text('../scripts/robots.official.txt')).toContain('Disallow: /data/score/');
        expect(text('../data.js')).not.toMatch(/['"]score\//);
        expect(text('../sitemap.xml')).not.toContain('/score');
    });
});
