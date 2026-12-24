// 화면 모드(2026-12-07 사용자 지시 「네이버 앱처럼 기본은 흰 화면, 다크는 단추로」)
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const read = name => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const pages = fs.readdirSync(new URL('../', import.meta.url))
    .filter(name => name.endsWith('.html'))
    .filter(name => read(name).includes('app.js'));

describe('화면 모드', () => {
    it('style.css는 시스템 다크 설정을 따르지 않는다', () => {
        expect(read('style.css')).not.toMatch(/prefers-color-scheme/);
        expect(read('style.css')).toContain('html[data-theme="dark"] {');
    });

    it('app.js를 쓰는 모든 페이지가 그리기 전에 저장된 화면 모드를 붙이고 흰 theme-color 하나만 둔다', () => {
        expect(pages.length).toBeGreaterThan(20);
        for (const name of pages) {
            const head = read(name).split('</head>')[0];
            expect(head, name).toContain("localStorage.getItem('gm-theme')==='dark'");
            expect(head, name).not.toMatch(/prefers-color-scheme/);
            expect(head.match(/name="theme-color"/g), name).toHaveLength(1);
        }
    });

    it('화면 모드 단추는 머리글이 아니라 전체 메뉴 창에 있다', () => {
        const app = read('app.js');
        expect(app.match(/id="nav-theme-toggle"/g)).toHaveLength(1);
        expect(app.indexOf('id="nav-theme-toggle"')).toBeGreaterThan(app.indexOf('class="menu-overlay-foot"'));
        expect(app).toContain("localStorage.setItem('gm-theme', 'dark')");
    });
});
