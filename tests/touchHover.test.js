import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import postcss from 'postcss';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

// 터치 화면은 손을 뗀 뒤에도 hover가 남아 버튼에 눌린 자국처럼 보였다(2026-12-25).
describe('마우스 오버', () => {
    it('마우스가 있는 기기에서만 켜진다', () => {
        const bare = [];
        postcss.parse(css).walkRules(rule => {
            for (let p = rule.parent; p; p = p.parent) if (p.type === 'atrule' && /hover:/.test(p.params)) return;
            rule.selectors.filter(s => s.includes(':hover')
                // 큰 화면 머리글의 펼침 메뉴는 hover가 여는 동작이라 터치 태블릿에서도 켜 둔다
                && !/\.nav-(item|link|chevron|mega)|\.dropdown/.test(s)).forEach(s => bare.push(s));
        });
        expect(bare).toEqual([]);
    });
});
