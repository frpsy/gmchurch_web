import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const data = vm.runInNewContext(`${read('data.js')}\n;CHURCH_DATA`, {});
const heroPages = readdirSync(root).filter(f => f.endsWith('.html') && /class="page-hero[ "]/.test(read(f)));
const heroOf = html => html.slice(html.indexOf('class="page-hero'), html.search(/<(nav|section)\b[^>]*class="(gc-page-nav|section)/));

describe('페이지 히어로', () => {
    // 하위 쪽 첫 화면은 흰 바탕에 제목과 한 줄만 둔다(2026-12-26 사용자 확정). 그림은 홈에만 있다.
    it.each(heroPages)('%s: 그림 없이 제목 하나와 설명 한 줄만 있다', file => {
        const hero = heroOf(read(file));
        expect(hero).not.toMatch(/<img|<picture|page-hero--/);
        expect(hero.match(/<h1[\s>]/g)).toHaveLength(1);
        expect(hero.match(/<p(?=[\s>])(?![^>]*section-eyebrow)[^>]*>/g)).toHaveLength(1);
    });

    it('홈은 새 성당 그림을 그대로 쓴다', () => {
        expect(read('index.html')).toContain('images/hero/church-day-sign3-720.webp');
        expect(read('app.js')).not.toContain('<img class="hero-illustration"');
    });

    it('첫 화면에 색을 칠하지 않는다', () => {
        const rules = read('style.css').match(/^\.page-hero(?:--[\w-]+)? \{[^}]*\}/gm);
        expect(rules.length).toBeGreaterThan(0);
        for (const rule of rules) expect(rule).not.toMatch(/gradient|#[0-9a-f]{3,8}\b|url\(/i);
        expect(rules.join('')).toContain('background: var(--white)');
    });

    it('휴대폰 하위 쪽은 위만 둥근 흰 종이 한 장으로 끝까지 이어지고, 목차는 머리글에 붙은 뒤에만 바탕을 깐다(2026-12-31)', () => {
        const css = read('style.css');
        const cards = css.slice(css.indexOf('휴대폰 하위 쪽: 위만 둥근'));
        expect(cards).toContain('@media screen and (max-width: 768px)');
        expect(cards).toMatch(/\.page-hero::before \{[^}]*inset: var\(--nav-h\) 0 0;[^}]*border-radius: var\(--radius-card\) var\(--radius-card\) 0 0;[^}]*background: var\(--white\)/);
        expect(cards).toMatch(/main:has\(\.page-hero\) \{[^}]*background: linear-gradient\(var\(--white\)/);
        expect(cards).toContain('#main-nav:not(.tabs-stuck) ~ main .gc-page-nav { background: none;');
        expect(read('app.js')).toContain("classList.toggle('tabs-stuck'");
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

describe('광명 희망터 그림과 사진', () => {
    const body = read('app.js').slice(read('app.js').indexOf('const HopeCenterRenderer')).split('\n};')[0];
    const [hero, rest] = body.split("siblingTabs('community.html'");
    it('첫 화면은 글만, 원본 사진은 본문에 두고 갤러리에는 희망터 사진을 두지 않는다', () => {
        expect(hero).not.toContain('d.kitchenImage');
        expect(rest).toContain('<figure class="hope-intro-photo">');
        expect(rest).toContain('picture(d.kitchenImage');
        expect(data.hopeCenter.kitchenImage.src).toBe('kitchen');
        expect(data.photoGallery.photos.some(i => /hopecenter/.test(i.src))).toBe(false);
    });

    it('홈 구역 카드는 어느 구역에서나 흰 면이다(예배 안내 카드가 배경에 묻힌 적이 있다)', () => {
        expect(read('style.css')).toMatch(/\.home main > \.section > \.container \{[^}]*background: var\(--white\)/);
    });
});
