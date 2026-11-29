import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// 순서지 전면 개선(2026-11-29)에서 정한 화면 규칙이 되돌아가지 않게 지킨다
const html = readFileSync(new URL('../jubo/index.html', import.meta.url), 'utf8');

describe('순서지 화면 규칙', () => {
    it('글자 크기는 세 칸에서 바로 고른다', () => {
        const seg = /<div class="seg" id="sizeSeg"[\s\S]*?<\/div>/.exec(html)?.[0] || '';
        expect(seg.match(/data-size="[012]"/g)).toHaveLength(3);
        expect(html).toContain("setAttribute('aria-pressed'");
    });

    it('바로가기 탭은 예배 구역 이름으로 채운다', () => {
        expect(html).toContain('href="#part-${i + 1}"');
        expect(html).toMatch(/<h3 class="part" id="part-/);
    });

    it('악보는 지연 로딩하지 않고 누르면 크게 본다', () => {
        const fn = /const scoreHtml = [^\n]+/.exec(html)[0];
        expect(fn).not.toContain('loading="lazy"');
        expect(fn).toContain('<button type="button" class="score"');
        expect(html).toContain('<dialog id="viewer"');
    });

    it('크게 본 악보는 누르면 닫히고 읽던 자리로 돌아간다', () => {
        expect(html).toContain("vBody.addEventListener('click'");
        expect(html).toMatch(/savedY = window\.scrollY/);
        expect(html).toMatch(/window\.scrollTo\(0, savedY\)/);
        expect(html).toContain('preventScroll: true');
    });

    it('화면 켜짐은 예배 당일에만 건다', () => {
        expect(html).toMatch(/if \(today !== iso\) return;/);
    });

    it('상단에는 글자 크기 단추 하나만 둔다', () => {
        const header = /<header class="appbar">[\s\S]*?<\/header>/.exec(html)[0];
        expect(header.match(/<button/g)).toHaveLength(1);
        expect(header).toContain('id="viewBtn"');
        expect(html).toContain('<dialog id="sheet"');
    });

    it('떠 있는 맨 위로 버튼과 복사 버튼은 두지 않는다', () => {
        expect(html).not.toMatch(/맨 위로|totop|복사<\/button>/);
    });
});
