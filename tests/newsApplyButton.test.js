import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// 2027-01-02 사용자 보고: 교회소식의 「신청하기」 단추 글자가 글 속 링크 색(파랑)을 받아 파란 바탕에서 안 보였다.
const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
// [선택자, 선언] 목록. @media 안의 규칙도 안쪽 중괄호로 잡힌다.
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .flatMap(([, sel, body]) => sel.split(/,(?![^()]*\))/).map(s => [s.trim(), body]));
// 우선순위 [id, class·속성·의사클래스, 요소]. :where는 0, :not·:is·:has는 안의 첫 항목을 센다(목록 항목은 무게가 같다).
const weight = sel => {
    const s = sel.replace(/:where\([^)]*\)/g, '').replace(/:(not|is|has)\(([^),]*)[^)]*\)/g, ' $2').replace(/::[\w-]+/g, '');
    return [
        (s.match(/#[\w-]+/g) || []).length,
        (s.match(/\.[\w-]+|\[[^\]]*\]|:[\w-]+/g) || []).length,
        (s.match(/(^|[\s>+~])[a-z][\w-]*/g) || []).length,
    ];
};
const score = ([a, b, c]) => a * 10000 + b * 100 + c;
const BUTTON = 'a.btn-next.btn-next--primary:any-link';
// 메뉴·바닥글 안에는 채운 단추를 두지 않는다
const MENUS = /\.(dropdown|nav-mega)\b|#main-footer/;

describe('채운 링크 단추의 글자색', () => {
    it('단추 글자색 규칙이 있다', () => {
        expect(rules.some(([s, b]) => s === BUTTON && /(^|;)\s*color:\s*var\(--md-on-cta\)/.test(b))).toBe(true);
    });

    it('글 속 링크 색은 단추 글자색보다 우선하지 않는다', () => {
        const stronger = rules
            .filter(([s, b]) => /(^|[\s>+~])a(:[\w-]+(\([^)]*\))?)*$/.test(s) && /(^|;)\s*color\s*:/.test(b))
            .filter(([s]) => !MENUS.test(s) && !s.includes(':not(.btn-next)') && score(weight(s)) >= score(weight(BUTTON)))
            .map(([s]) => s);
        expect(stronger).toEqual([]);
    });

    it('교회소식 글 속 링크 색은 단추를 빼고 적용한다', () => {
        expect(rules.map(([s]) => s)).not.toContain('.news-post a');
    });
});
