// 첫 화면이 자바스크립트를 기다리지 않게 하는 장치들(2026-12-09)
import { describe, expect, it } from 'vitest';
import { PAGES } from '../scripts/build-page-static.js';
import { readFileSync } from 'node:fs';
import { build } from '../scripts/build-home-static.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

describe('홈 첫 화면을 HTML에 미리 넣기', () => {
    it('index.html 첫 화면이 data.js로 그린 것과 같다(다르면 node scripts/build-home-static.js)', () => {
        const html = read('index.html');
        expect(build(html)).toBe(html);
    });
    it('제목·소개·예배 시각·두 버튼·그림이 HTML에 있다', () => {
        const hero = read('index.html').split('<header class="hero">')[1].split('</header>')[0];
        expect(hero).toMatch(/<h1 id="hero-title"><span class="hero-title-lead">[^<]+<\/span> <span class="hero-title-key">[^<]+<\/span><\/h1>/);
        expect(hero).toContain('href="visit.html"');
        expect(hero).toContain('href="bulletin.html#bulletin-');
        expect(hero).toContain('href="worship.html#guide"');
        expect(hero).toMatch(/<p class="hero-sub" id="hero-sub">[^<]+<\/p>/);
        expect(hero).toContain('images/hero/church-day-sign3-720.webp');
    });
});

describe('그림 없는 쪽은 첫 화면 본문을 HTML에 미리 넣는다', () => {
    // 자바스크립트가 나중에 그리면 가장 큰 글이 1초 넘게 늦게 떴다(2026-12-24 측정)
    it.each(['children', 'faq', 'giving', 'hopecenter', 'press', 'sermons', 'smallgroup'])('%s.html', page => {
        expect(Object.keys(PAGES)).toContain(`${page}.html`);
    });

    // 소그룹 자료의 항목을 바꾸자 같은 값을 쓰는 어린이 예배 쪽에 undefined가 찍힐 뻔했다(2026-12-28)
    it.each(Object.keys(PAGES))('%s: 빠진 자료가 undefined로 찍히지 않는다', file => {
        expect(read(file).replace(/<script[\s\S]*?<\/script>/g, '')).not.toMatch(/\bundefined\b/);
    });
});

it('빈 「다음 걸음」 상자는 채워지기 전에 보이지 않는다(흔들림 방지)', () => {
    expect(read('style.css')).toContain('.next-step-cta:empty { display: none; }');
});
