// 첫 화면이 자바스크립트를 기다리지 않게 하는 장치들(2026-12-09)
import { describe, expect, it } from 'vitest';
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
        expect(hero).toContain('images/hero/about-paper-cross-v4-672.webp');
    });
});

describe('자바스크립트가 넣는 첫 그림은 미리 받는다', () => {
    const app = read('app.js');
    const heroes = [...app.matchAll(/<img class="hero-illustration" src="(images\/hero\/wide\/([a-z0-9-]+)\.webp)" srcset="([^"]+)" sizes="([^"]+)"/g)];
    it.each(heroes.map(m => [m[2].replace(/-v\d+$/, ''), m[1], m[3], m[4]]))('%s.html', (page, src, srcset, sizes) => {
        expect(read(`${page}.html`)).toContain(`<link rel="preload" as="image" fetchpriority="high" href="${src}" imagesrcset="${srcset}" imagesizes="${sizes}">`);
    });
    it('대상이 있다', () => expect(heroes.length).toBeGreaterThanOrEqual(2));
});

it('빈 「다음 걸음」 상자는 채워지기 전에 보이지 않는다(흔들림 방지)', () => {
    expect(read('style.css')).toContain('.next-step-cta:empty { display: none; }');
});
