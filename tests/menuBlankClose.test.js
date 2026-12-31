import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

// 휴대폰 전체 메뉴에서 빈 곳을 누르면 닫힌다(2026-12-31 사용자 지시)
it('전체 메뉴의 빈 곳은 닫기로 이어지고, 검색 결과가 있을 때는 없다', () => {
    const app = read('app.js'), css = read('style.css');
    expect(app.match(/<div class="menu-overlay-rest" data-close aria-hidden="true"><\/div>/g)).toHaveLength(2);
    expect(app).toContain("target.closest('button, a, .menu-overlay-rest')");
    expect(css).toContain('.menu-results:not([hidden]) ~ .menu-overlay-rest { display: none; }');
});

// 사파리는 칸을 쌓는 순간의 화면을 밀어서 돌아올 때 보여 준다. 메뉴를 그린 뒤에 쌓으면 X가 비쳤다가 ☰로 튄다(2026-12-31)
it('뒤로 가기 칸은 메뉴를 그리기 전에 쌓는다', () => {
    const open = read('app.js').match(/\n    open\(\) \{\n        if \(this\._overlay[\s\S]*?\n    \},/)[0];
    expect(open.match(/BackClose\.opened/g)).toHaveLength(1);
    expect(open.indexOf('BackClose.opened')).toBeLessThan(open.indexOf("classList.add('is-open'"));
});
