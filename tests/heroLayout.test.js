import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const data = vm.runInNewContext(`${read('data.js')}\n;CHURCH_DATA`, {});
// 읽는 문서는 그림 없이 글이 먼저다.
const textOnly = new Set(['privacy.html']);
const heroPages = readdirSync(root).filter(f => f.endsWith('.html') && /class="page-hero[ "]/.test(read(f)));
const heroOf = html => html.slice(html.indexOf('class="page-hero'), html.search(/<(nav|section)\b[^>]*class="(gc-page-nav|section)/));

describe('페이지 히어로', () => {
    // AI 그림 대신 글판(사진 판·글자 판)을 둔다. 교회 건물 그림(about)만 그림으로 남긴다(2026-12-06 사용자 지시).
    it.each(heroPages.filter(f => !textOnly.has(f)))('%s: 글판(또는 교회 건물 그림)과 한 줄 설명이 있다', file => {
        const hero = heroOf(read(file));
        expect(hero).toContain('page-hero--illustrated');
        expect(hero).toContain('page-hero--plate');
        if (file === 'about.html') expect(hero).toContain('hero-illustration');
        else {
            expect(hero).toContain('class="hero-plate hero-plate--');
            expect(hero).not.toContain('images/hero/wide/');
        }
        expect(hero.match(/<p(?=[\s>])(?![^>]*section-eyebrow)[^>]*>/g)).toHaveLength(1);
        for (const [, src] of hero.matchAll(/(?:src|srcset)="(images\/[^" ]+)/g)) expect(existsSync(new URL(src, root)), src).toBe(true);
    });

    it('코드에서 그리는 어린이 예배·희망터 히어로도 사진 판이다', () => {
        const app = read('app.js');
        for (const name of ['ChildrenRenderer', 'HopeCenterRenderer']) {
            const body = app.slice(app.indexOf(`const ${name}`)).split('</section>')[0];
            expect(body, name).toContain('page-hero page-hero--illustrated page-hero--plate');
            expect(body, name).toContain('hero-plate hero-plate--photo');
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

    it.each(['bulletin.html', 'news.html', 'emmaus.html', 'smallgroup.html'])('%s: 형제 페이지 탭이 있다', file => {
        expect(read(file)).toMatch(/<nav class="gc-page-nav"[^>]*data-swipe-tabs/);
    });

    it('희망터 히어로 아래에도 공동체 형제 탭을 넣는다', () => {
        const app = read('app.js');
        const body = app.slice(app.indexOf('const HopeCenterRenderer')).split('<section')[0];
        expect(body).toContain("siblingTabs('community.html', 'hopecenter.html'");
    });

    it('주일 애찬은 공동체 메뉴에 있고 녹색교회 탭은 「언론보도」로 쓴다', () => {
        const community = data.navigation.find(n => n.href === 'community.html');
        expect(community.items.map(i => i.href)).toContain('community.html#agape');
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
    const sources = [...heroPages.filter(f => !textOnly.has(f)), 'index.html', 'app.js'];
    const tags = sources.flatMap(f => (read(f).match(/<img[^>]*class="hero-illustration[^>]*>/g) || []).map(tag => [f, tag]));
    it.each(tags)('%s: 3:2 원본과 800px 후보를 쓴다', (file, tag) => {
        const w = Number(tag.match(/ width="(\d+)"/)[1]);
        const h = Number(tag.match(/ height="(\d+)"/)[1]);
        expect(w * 2).toBe(h * 3);
        const set = tag.match(/ srcset="([^"]+)"/)[1];
        expect(set).toContain('-800.webp 800w');
        expect(set).toContain(`.webp ${w}w`);
        for (const [, src] of set.matchAll(/(images\/\S+\.webp)/g)) expect(existsSync(new URL(src, root)), src).toBe(true);
    });
    // AI 그림은 글판으로 바꾸고 교회 건물 그림 한 장만 남긴다(2026-12-06).
    it('그림은 교회 소개의 건물 그림 한 장이다', () => expect(tags.map(([f]) => f)).toEqual(['about.html']));
    const photos = sources.flatMap(f => (read(f).match(/<div class="hero-plate hero-plate--photo"[^>]*><img[^>]*>/g) || []).map(tag => [f, tag]));
    it.each(photos)('%s: 사진 판은 3:2 원본과 720px 후보를 쓴다', (file, tag) => {
        expect(tag).toContain(' width="1080" height="720"');
        const set = tag.match(/ srcset="([^"]+)"/)[1];
        expect(set).toContain('-720.webp 720w');
        for (const [, src] of set.matchAll(/(images\/\S+\.webp)/g)) expect(existsSync(new URL(src, root)), src).toBe(true);
    });
    it('홈 예배 시각은 라벨과 시각이 따로 있어 데스크톱에서 크게 세울 수 있다', () => expect(read('app.js')).toMatch(/home-hero-when-label[\s\S]*home-hero-when-time/));
    it('홈 첫 화면에는 그림이 없다(실제 사진만)', () => expect(read('index.html')).not.toMatch(/<img[^>]*hero-illustration/));
});

describe('광명 희망터 그림과 사진', () => {
    const body = read('app.js').slice(read('app.js').indexOf('const HopeCenterRenderer')).split('\n};')[0];
    const [hero, rest] = body.split("siblingTabs('community.html'");
    it('첫 화면은 사진 판, 원본 사진은 본문과 갤러리에 둔다', () => {
        expect(hero).toContain('images/hero/plate/hopecenter.webp');
        expect(hero).not.toContain('d.kitchenImage');
        expect(rest).toContain('<figure class="hope-intro-photo">');
        expect(rest).toContain('picture(d.kitchenImage');
        expect(data.hopeCenter.kitchenImage.src).toBe('kitchen');
        expect(data.photoGallery.photos.map(i => i.src)).toContain('images/hopecenter/kitchen.webp');
    });
});

describe('글자 판', () => {
    const plates = heroPages.flatMap(f => [...read(f).matchAll(/<span class="hero-plate-word" style="--w: ([\d.]+)">([^<]+)<\/span>/g)].map(m => [f, +m[1], m[2]]));
    it('글자 판의 낱말은 폭 값(--w)이 있고 영문 머리말에서 온다', () => {
        expect(plates.length).toBeGreaterThan(10);
        for (const [file, w, word] of plates) {
            expect(w, file).toBeGreaterThan(1);
            expect(heroOf(read(file)).toLowerCase(), file).toContain(word.toLowerCase());
        }
    });
});
