import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

// 다른 쪽으로 갈 때 메뉴를 먼저 닫으면 지금 쪽이 잠깐 다시 보였다(2026-12-24).
function tap(href, target = '') {
    const calls = [];
    const menu = vm.runInNewContext(app.slice(app.indexOf('const MenuOverlay = {')) + '\nMenuOverlay;', {
        BackClose: { release: () => false },
        NavRenderer: { _updateActive() {} },
        App: { _scrollToHash() {} },
        history: { pushState() {}, replaceState() {} },
        location: {},
        window: { location: { pathname: '/about.html', hash: '' } },
        requestAnimationFrame: () => {},
    });
    menu.close = () => calls.push('close');
    menu._handleLinkClick({ preventDefault() {} }, {
        target, getAttribute: () => href, classList: { add: c => calls.push(c) },
    });
    return calls;
}

describe('전체 메뉴 링크', () => {
    it('다른 쪽으로 갈 때는 열어 둔 채 누른 표시를 남긴다', () => {
        expect(tap('worship.html')).toEqual(['is-going']);
        expect(tap('worship.html#guide')).toEqual(['is-going']);
    });
    it('같은 쪽 구역·새 창·바깥 주소는 메뉴를 닫는다', () => {
        expect(tap('about.html#history')).toEqual(['close']);
        expect(tap('news.html', '_blank')).toEqual(['close']);
        expect(tap('https://example.com/')).toEqual(['close']);
    });
});

describe('전체 메뉴 등장 효과', () => {
    // 흐림(filter)으로 나타나게 하면 아이폰 사파리에서 마지막 줄이 흐린 채 남았다(2026-12-24).
    it('filter를 쓰지 않는다', () => {
        const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
        const frames = css.match(/@keyframes menu-row-in \{[\s\S]*?\n\}/)[0];
        expect(frames).not.toMatch(/filter/);
    });
});
