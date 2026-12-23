import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const app = read('app.js');
const css = read('style.css');

describe('교회 로고(BI 방패)', () => {
    it('주홍은 원안, 초록은 홈페이지용 진초록이다', () => {
        expect(app).toContain("{ red: '#F14624', green: 'var(--logo-green)' }");
        expect(css).toMatch(/--logo-green:\s+#1c6637/);
        expect(css).toMatch(/html\[data-theme="dark"\] \{\s*--logo-green:\s+#2e8b3d/);
        for (const file of ['favicon.svg', 'scripts/brand/og.html', 'scripts/brand/icon.html']) {
            expect(read(file), file).toContain('#F14624');
            expect(read(file), file).toContain('#1C6637');
        }
    });

    it('로고 소개는 BI 원안 색을 보인다', () => {
        expect(css).toMatch(/#logo-intro \{ --logo-green: #59c134; \}/);
        const hexes = [...read('data.js').matchAll(/name: "(?:주홍|연두)", hex: "(#\w{6})"/g)].map(m => m[1]);
        expect(hexes).toEqual(['#F14624', '#59C134']);
    });

    it('주홍은 메뉴 선택 선에만 쓴다', () => {
        expect(css.match(/var\(--accent\)/g)).toHaveLength(1);
        expect(css).toMatch(/\.nav-link\.active \{[^}]*inset 0 -2px 0 var\(--accent\)/);
    });

    it('로고 설명의 상징은 모두 그림이 있다', () => {
        const marks = [...read('data.js').matchAll(/\{ mark: "(\w+)"/g)].map(m => m[1]);
        expect(marks).toEqual(['cup', 'cross', 'heart', 'g']);
        marks.forEach(m => expect(app).toMatch(new RegExp(`\\b${m}: \\{ color:`)));
    });

    it('모든 쪽의 공유 이미지 파일이 있다', () => {
        for (const page of readdirSync(root).filter(f => f.endsWith('.html'))) {
            const m = read(page).match(/og:image" content="https:\/\/[^/]+\/gmchurch_web\/(images\/brand\/[^"]+)"/);
            if (m) expect(existsSync(new URL(m[1], root)), `${page} ${m[1]}`).toBe(true);
        }
    });
});
