import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const app = read('app.js');
const css = read('style.css');

describe('교회 로고(BI 방패)', () => {
    it('주홍과 연두 모두 BI 원안이고, 핵심 버튼만 검정이다', () => {
        expect(app).toContain("{ red: '#F14624', green: 'var(--logo-green)' }");
        // 화면 모드나 구역에 따라 로고 색을 바꾸지 않는다
        expect(css.match(/--logo-green:\s*[^;]+/g).map(v => v.replace(/\s+/g, ' '))).toEqual(['--logo-green: #59c134']);
        expect(css).toMatch(/--md-fill:\s+#d9d9d8/);
        expect(css).toMatch(/--md-cta:\s+#2b2a2a/);
        expect(css.match(/background: var\(--md-cta\)/g)).toHaveLength(2);
        for (const file of ['favicon.svg', 'scripts/brand/og.html', 'scripts/brand/icon.html']) {
            expect(read(file), file).toContain('#F14624');
            expect(read(file), file).toContain('#59C134');
        }
    });

    it('로고 소개는 BI 원안 색을 보인다', () => {
        const hexes = [...read('data.js').matchAll(/name: "(?:주홍|연두)", hex: "(#\w{6})"/g)].map(m => m[1]);
        expect(hexes).toEqual(['#F14624', '#59C134']);
    });

    it('강조에 로고의 주홍·연두를 쓰지 않는다', () => {
        expect(css).not.toMatch(/var\(--accent\)|#f14624/i);
        expect(css).not.toContain('var(--logo-green)');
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
