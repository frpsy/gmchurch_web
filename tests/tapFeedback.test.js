import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import postcss from 'postcss';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

// 스크롤하려고 손만 댄 줄이 회색으로 눌려 보였다(2026-12-28 사용자 지적).
describe('누름 표시', () => {
    it('미는 동안에는 켜지지 않고, 톡 누르면 .is-pressed로 보인다', () => {
        const bare = [];
        postcss.parse(css).walkRules(rule => rule.selectors
            .filter(s => /:active(?![-\w])/.test(s) && !s.includes(':is(:active:where(:not(.no-press, .is-touch *)), .is-')
                // 머리글과 떠 있는 단추는 스크롤하려고 손을 대는 자리가 아니다
                && !/\.nav-|\.dropdown|#nav-menu-trigger|#back-to-top/.test(s)
                // 누르는 동안 hover를 끄는 규칙은 누름 표시가 아니다
                && !/:not\([^)]*:active\):hover/.test(s))
            .forEach(s => bare.push(s)));
        expect(bare).toEqual([]);
    });

    // 사파리는 touchstart보다 먼저 :active를 칠한다. 다른 쪽으로 가는 링크는 아예 칠하지 않는다(2027-01-02 「버튼 누르면 번쩍거린다」).
    it('터치 화면은 JS 표시만 쓰고, 톡 누른 것은 밀기 마무리를 타지 않는다', () => {
        const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
        expect(app).toContain("classList.toggle('is-touch', matchMedia('(hover: none)').matches)");
        expect(app).toContain('if (!this._moved && !this._quiet) this._timer');
        expect(app).toContain('if (!origin.horizontal && !intentional) return;');
    });
});
