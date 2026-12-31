// 홈 첫 화면 건물 그림의 새벽·낮·밤 전환(2026-12-24, 새벽은 2026-12-31 사용자 지시)
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const app = read('app.js');
const html = read('index.html');
const start = app.indexOf('const ChurchSky = {');
const ChurchSky = vm.runInNewContext(`${app.slice(start, app.indexOf('\n};', start) + 3)}\nChurchSky`, {});
const kst = s => Date.parse(`${s}+09:00`);
const inline = html.match(/<script>(\(\(\)=>\{const r=Math\.PI[\s\S]*?)<\/script>/)[1];

function runHead(time) {
    const context = { Date: { now: () => time }, Image: class {} };
    context.window = context;
    vm.runInNewContext(inline, context);
    return { sky: context.churchSky, pic: context.churchPic };
}

describe('해 뜨고 지는 시각', () => {
    // 부천·서울의 일출·일몰(분 단위 반올림)에서 10분 앞뒤를 본다
    it.each([
        ['2026-12-24', '07:44', '17:19'],
        ['2027-03-21', '06:35', '18:44'],
        ['2027-06-21', '05:11', '19:57'],
        ['2027-09-23', '06:20', '18:28'],
    ])('%s: %s에 뜨고 %s에 진다', (day, rise, set) => {
        const at = (hm, min) => ChurchSky.phase(kst(`${day}T${hm}:00`) + min * 60000);
        // 새벽은 해 뜨기 30분쯤 전부터 뜬 뒤 40분쯤까지. 저녁에는 새벽 그림이 나오지 않는다
        expect([-50, -20, 0, 25, 60].map(m => at(rise, m))).toEqual(['night', 'dawn', 'dawn', 'dawn', 'day']);
        expect([-10, 10].map(m => at(set, m))).toEqual(['day', 'night']);
    });

    it('index.html 머리 스크립트가 app.js와 같은 판단을 한다', () => {
        for (let i = 0; i < 2000; i++) {
            const time = kst('2026-12-24T00:00:00') + i * 263 * 60000;
            expect(runHead(time).sky, new Date(time).toISOString()).toBe(ChurchSky.phase(time));
        }
    });
});

describe('그림 바꾸기', () => {
    const tag = html.match(/<img class="hero-illustration home-hero-image"[^>]*>/)[0];
    const attr = name => tag.match(new RegExp(`\\s${name}="([^"]*)"`))[1];
    const image = () => {
        const map = { src: attr('src'), srcset: attr('srcset'), sizes: attr('sizes'), class: attr('class'), loading: 'lazy' };
        return { map, getAttribute: n => map[n] ?? null, setAttribute: (n, v) => { map[n] = v; }, removeAttribute: n => { delete map[n]; } };
    };

    it('밤, 새벽, 낮 차례로 그림이 바뀐다', () => {
        const img = image();
        const doc = { querySelector: () => img };
        ChurchSky.apply(doc, kst('2026-12-24T20:00:00'));
        expect(img.map.src).toBe('images/hero/church-night-sign3-720.webp');
        expect(img.map.srcset).not.toContain('church-day');
        expect(img.map.loading).toBeUndefined();
        ChurchSky.apply(doc, kst('2026-12-25T07:44:00'));
        expect(img.map.src).toBe('images/hero/church-dawn-sign3-720.webp');
        expect(img.map.srcset).not.toMatch(/church-(day|night)/);
        ChurchSky.apply(doc, kst('2026-12-25T11:00:00'));
        expect([img.map.src, img.map.srcset]).toEqual([attr('src'), attr('srcset')]);
    });

    it('머리에서 받는 그림이 HTML의 후보·크기와 같다', () => {
        const day = runHead(kst('2026-12-25T11:00:00')).pic;
        expect(day.srcset).toBe(attr('srcset'));
        expect(day.sizes).toBe(attr('sizes'));
        const night = runHead(kst('2026-12-24T20:00:00')).pic;
        expect(night.srcset).toBe(attr('srcset').replaceAll('church-day-', 'church-night-'));
        const dawn = runHead(kst('2026-12-25T07:44:00')).pic;
        expect(dawn.srcset).toBe(attr('srcset').replaceAll('church-day-', 'church-dawn-'));
        for (const [src] of `${day.srcset} ${dawn.srcset} ${night.srcset}`.matchAll(/images\/\S+\.webp/g)) expect(existsSync(new URL(src, root)), src).toBe(true);
    });

    it('고르기 전에 낮 그림을 먼저 받지 않게 loading="lazy"로 두고, 받아 둔 그림으로 바로 바꿔 끼운다', () => {
        expect(attr('loading')).toBe('lazy');
        expect(html.split(tag)[1].trimStart()).toMatch(/^<script>.*i\.replaceWith\(p\)/);
        expect(html).not.toMatch(/rel="preload"[^>]*church-/);   // WebKit이 같은 그림을 두 번 받는다
    });

    it('새 그림을 못 받으면 지금 그림을 두고, 다음에 받으면 바꾼다', async () => {
        let online = false;
        const shown = { map: { srcset: attr('srcset'), sizes: attr('sizes'), class: attr('class') } };
        shown.getAttribute = n => shown.map[n] ?? null;
        shown.attributes = Object.entries(shown.map).map(([name, value]) => ({ name, value }));
        let replaced = null;
        shown.replaceWith = next => { replaced = next; };
        class Image { constructor() { this.set = {}; } setAttribute(n, v) { this.set[n] = v; } decode() { return online ? Promise.resolve() : Promise.reject(new Error('offline')); } }
        const sky = vm.runInNewContext(`${app.slice(start, app.indexOf('\n};', start) + 3)}\nChurchSky`, { document: { querySelector: () => shown }, Image });
        await sky.refresh(kst('2026-12-24T14:00:00'));
        await sky.refresh(kst('2026-12-24T20:00:00'));
        expect(replaced).toBeNull();
        online = true;
        await sky.refresh(kst('2026-12-24T20:01:00'));
        expect(replaced.srcset).not.toContain('church-day');
        expect(replaced.set).toEqual({ class: attr('class') });
    });
});
