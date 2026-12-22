import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { withoutStatic } from '../scripts/build-page-static.js';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const data = vm.runInNewContext(`${read('data.js')}\n;CHURCH_DATA`, {});
// 읽는 문서는 그림 없이 글이 먼저다.
const textOnly = new Set(['privacy.html']);
const heroPages = readdirSync(root).filter(f => f.endsWith('.html') && /class="page-hero[ "]/.test(read(f)));
const heroOf = html => html.slice(html.indexOf('class="page-hero'), html.search(/<(nav|section)\b[^>]*class="(gc-page-nav|section)/));

describe('페이지 히어로', () => {
    it.each(heroPages.filter(f => !textOnly.has(f)))('%s: 그림과 한 줄 설명이 있다', file => {
        const hero = heroOf(read(file));
        expect(hero).toContain('page-hero--illustrated');
        expect(hero).toContain('hero-illustration');
        expect(hero.match(/<p(?=[\s>])(?![^>]*section-eyebrow)[^>]*>/g)).toHaveLength(1);
        for (const [, src] of hero.matchAll(/(?:src|srcset)="(images\/[^" ]+)/g)) expect(existsSync(new URL(src, root)), src).toBe(true);
    });

    it('코드에서 그리는 어린이 예배·희망터 히어로도 그림형이다', () => {
        const app = read('app.js');
        for (const name of ['ChildrenRenderer', 'HopeCenterRenderer']) {
            const body = app.slice(app.indexOf(`const ${name}`)).split('</section>')[0];
            expect(body, name).toContain('page-hero page-hero--illustrated');
            expect(body, name).toContain('hero-illustration');
        }
    });

    it.each(heroPages)('%s: 페이지 안 탭은 히어로 바로 아래에 있다', file => {
        const html = read(file);
        const nav = html.indexOf('<nav class="gc-page-nav"');
        if (nav < 0) return;
        expect(html.slice(html.indexOf('class="page-hero'), nav)).not.toContain('<section');
    });

    it('탭 이름과 순서는 상단 메뉴와 같다', () => {
        const items = data.navigation.flatMap(n => n.items);
        const nameOf = new Map(items.map(it => [it.href, it.short || it.label]));
        for (const file of heroPages) {
            const nav = read(file).match(/<nav class="gc-page-nav"[\s\S]*?<\/nav>/)?.[0];
            if (!nav) continue;
            const tabs = [...nav.matchAll(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)]
                .map(([, href, text]) => [href.startsWith('#') ? file + href : href, text.trim()])
                .filter(([href]) => nameOf.has(href));
            tabs.forEach(([href, text]) => expect(text, `${file} ${href}`).toBe(nameOf.get(href)));
            const order = tabs.map(([href]) => items.findIndex(it => it.href === href));
            expect(order, file).toEqual([...order].sort((a, b) => a - b));
        }
    });

    it.each(['emmaus.html', 'smallgroup.html'])('%s: 형제 페이지 탭이 있다', file => {
        expect(read(file)).toMatch(/<nav class="gc-page-nav"[^>]*data-swipe-tabs/);
    });

    it('희망터 히어로 아래에도 공동체 형제 탭을 넣는다', () => {
        const app = read('app.js');
        const body = app.slice(app.indexOf('const HopeCenterRenderer')).split('<section')[0];
        expect(body).toContain("siblingTabs('community.html', 'hopecenter.html'");
    });

    it('주일 애찬은 공동체 메뉴에 두지 않고 녹색교회 탭은 「언론보도」로 쓴다', () => {
        const community = data.navigation.find(n => n.href === 'community.html');
        expect(community.items.map(i => i.href)).not.toContain('community.html#agape');
        expect(read('greenchurch.html')).not.toContain('언론 보도\n                </a>');
        expect(read('greenchurch.html')).not.toMatch(/data-gc-section="press">언론 보도</);
    });
});

describe('히어로 그림은 자르지 않는다', () => {
    const rules = read('style.css').match(/\.page-hero-layout \.hero-illustration[^{}]*\{[^}]*\}/g);
    it('어느 폭에서도 object-fit: cover나 고정 높이를 쓰지 않는다', () => {
        expect(rules.length).toBeGreaterThan(0);
        for (const rule of rules) {
            expect(rule).not.toContain('cover');
            expect(rule).not.toMatch(/(?<![-\w])height:\s*\d/);
        }
    });
});

describe('히어로 그림은 모두 3:2라 페이지마다 높이가 같다', () => {
    // 홈은 2026-12-12 복구한 16:10 십자가·풀잎 그림이라 3:2 검사에서 뺀다.
    const sources = [...heroPages.filter(f => !textOnly.has(f)), 'app.js'];
    const tags = sources.flatMap(f => (withoutStatic(read(f)).match(/<img[^>]*class="hero-illustration[^>]*>/g) || []).map(tag => [f, tag]));
    it.each(tags)('%s: 3:2 원본과 800px 후보를 쓴다', (file, tag) => {
        const w = Number(tag.match(/ width="(\d+)"/)[1]);
        const h = Number(tag.match(/ height="(\d+)"/)[1]);
        // 어린이 예배만 2:1(허벅지 위로 자른 그림, 2026-12-11 사용자 지시). 나머지는 3:2.
        if (tag.includes('hero/wide/children-')) expect(w).toBe(h * 2);
        else expect(w * 2).toBe(h * 3);
        const set = tag.match(/ srcset="([^"]+)"/)[1];
        expect(set).toContain('-800.webp 800w');
        expect(set).toContain(`.webp ${w}w`);
        for (const [, src] of set.matchAll(/(images\/\S+\.webp)/g)) expect(existsSync(new URL(src, root)), src).toBe(true);
    });
    // 참여 안내는 예배 안내로 합쳐 옛 주소만 남겼다(2026-12-09).
    it('하위 쪽은 19장이고 홈은 십자가·풀잎 그림이다', () => {
        expect(tags).toHaveLength(19);
        expect(read('index.html')).toContain('images/hero/about-paper-cross-v4-672.webp');
    });
});

describe('광명 희망터 그림과 사진', () => {
    const body = read('app.js').slice(read('app.js').indexOf('const HopeCenterRenderer')).split('\n};')[0];
    const [hero, rest] = body.split("siblingTabs('community.html'");
    it('첫 화면은 일러스트, 원본 사진은 본문에 두고 갤러리에는 희망터 사진을 두지 않는다', () => {
        expect(hero).toContain('images/hero/wide/hopecenter.webp');
        expect(hero).not.toContain('d.kitchenImage');
        expect(rest).toContain('<figure class="hope-intro-photo">');
        expect(rest).toContain('picture(d.kitchenImage');
        expect(data.hopeCenter.kitchenImage.src).toBe('kitchen');
        expect(data.photoGallery.photos.some(i => /hopecenter/.test(i.src))).toBe(false);
    });
});
