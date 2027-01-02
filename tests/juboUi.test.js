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
        expect(html).toMatch(/<h2 class="part" id="part-/);
    });

    it('악보는 지연 로딩하지 않고 누르면 크게 본다', () => {
        const fn = /const scoreHtml = [^\n]+/.exec(html)[0];
        expect(fn).not.toContain('loading="lazy"');
        expect(fn).toContain('<button type="button" class="score"');
        expect(html).toContain('<dialog id="viewer"');
    });

    // 2027-01-02 사용자 지시 「이어 붙이는 걸로」로, 한 화면을 넘으면 나누던 규칙(2026-12-06)을 바꿨다
    it('여러 쪽 악보는 길어도 나누지 않고 카드 하나로 잇는다', () => {
        expect(html).toContain('scoreHtml(scores,');
        expect(html).not.toContain('scores.forEach');
        expect(html).toContain('joinScore(c)');
        const join = /async function joinScore[\s\S]*?\n {2}\}\n/.exec(html)[0];
        expect(join).not.toMatch(/innerHeight|cloneNode|\.after\(/);
        expect(html).toContain('mix-blend-mode:darken');
    });

    it('크게 본 악보는 누르면 닫히고 읽던 자리로 돌아간다', () => {
        expect(html).toContain("vBody.addEventListener('click'");
        expect(html).toMatch(/savedY = window\.scrollY/);
        expect(html).toMatch(/window\.scrollTo\(0, savedY\)/);
        expect(html).toContain('preventScroll: true');
    });

    // 2026-12-25 사용자 요청 「화면꺼짐 방지」로 당일 제한을 없애고, 한 시간 동안 만지지 않으면 푸는 것으로 배터리를 지킨다
    it('화면 켜 두기는 날짜를 가리지 않고, 한 시간 동안 만지지 않으면 푼다', () => {
        expect(html).not.toContain('today !== iso');
        expect(html).toContain('IDLE = 3600e3');
        expect(html).toContain('setTimeout(() => lock?.release(), IDLE)');
    });

    it('상단에는 설정 단추 하나만 둔다', () => {
        const header = /<header class="appbar">[\s\S]*?<\/header>/.exec(html)[0];
        expect(header.match(/<button/g)).toHaveLength(1);
        expect(header).toContain('id="viewBtn"');
        // 2026-12-25 사용자 요청: 「가」 대신 톱니바퀴. 세 곳이 같은 그림과 이름을 쓴다
        expect(html.match(/aria-controls="sheet" aria-label="보기 설정"/g)).toHaveLength(3);
        expect(html).toContain('<symbol id="gear"');
        expect(html).toContain('<dialog id="sheet"');
    });

    // 2027-01-02 사용자 요청으로 다시 둔다
    it('맨 위로 단추는 내려갔을 때만 작게 나오고, 아래 큰 단추와 겹치지 않는다', () => {
        expect(html.match(/<button type="button" id="toTop" aria-label="맨 위로">/g)).toHaveLength(1);
        expect(html).toMatch(/#toTop\{[^}]*width:44px;height:44px[^}]*visibility:hidden/);
        expect(html).toContain('.cta:not([hidden]) ~ #toTop{display:none}');
        expect(html).toContain("classList.toggle('on', window.scrollY > innerHeight)");
    });

    it('인쇄할 때 나타나기 효과를 꺼서 예배 순서가 백지로 찍히지 않는다', () => {
        const print = /@media print\{[\s\S]*?\n\}/.exec(html)[0];
        expect(print).toContain('.view{animation:none!important}');
    });

    it('교회 안내 구분선은 끊기지 않고, 예배 순서 옆에는 읽는 방법을 알린다(2026-12-30)', () => {
        const kv = html.match(/^\.kv\{[^}]*\}/m)[0];
        expect(kv).not.toMatch(/gap/);
        expect(html).toMatch(/\.kv dt\{padding-right:16px/);
        expect(html).toContain("'누르면 펼쳐집니다' : '아래로 밀면 이어집니다'");
    });

    // 2026-12-13 사용자 요청 「본문 말씀 복사 버튼 작게」: 성서 본문(독서·복음·성시)에만 복사 단추를 둔다.
    // 주소에는 복사 단추를 두지 않고 봉헌계좌는 번호만 복사한다(2026-12-30)
    it('복사 단추는 성서 본문과 봉헌계좌에만 작게 둔다', () => {
        const btns = html.match(/<button[^>]*class="cpy"/g) || [];
        expect(btns).toHaveLength(1);
        expect(html).toMatch(/readingHtml = \(it, p\) => [^\n]*copyBtn\(/);
        expect(html).toMatch(/psalmHtml = \(lines, ref\) => [^\n]*copyBtn\(/);
        expect(html).toContain("copyBtn('봉헌계좌', giving.bank.replace(/-/g, ''), '봉헌계좌 번호 복사')");
        expect((html.match(/copyBtn\(/g) || []).length).toBe(3);
        expect(html).toMatch(/\.cpy::after\{content:"";position:absolute;inset:-8px -6px\}/);
    });

    // 2026-12-13 사용자 요청 「교회소식 본 후 파송성가로 바로 이동하는 버튼 작게 추가」
    it('교회소식 끝에 파송성가로 가는 작은 단추를 둔다', () => {
        expect(html).toMatch(/sendoff \? `<div class="news-end"><a class="jmp" href="#sendoff">/);
        expect(html).toContain("it.label === '파송성가' ? ' id=\"sendoff\"'");
        expect(html).toMatch(/const sendoff = ctx\.hasNews && sections\.some/);
        expect(html).toMatch(/\.cpy,\.jmp\{position:relative;/);
        expect(html).toMatch(/\.jmp::after\{content:"";position:absolute;inset:-8px -6px\}/);
    });

    it('성시 복사는 절마다 한 줄이고 영광송은 뺀다', () => {
        const src = /  const psalmCopy = [\s\S]*?\n  };/.exec(html)[0];
        const psalmCopy = new Function(`${src}; return psalmCopy;`)();
        const out = psalmCopy('시편 126편', [
            { text: '주께서 시온의 포로들을 풀어 주시던 날,', n: 1 }, { text: '꿈이든가 생시든가!' },
            { text: '그 날 우리의 입에서는', n: 2 }, { text: '영광이 성부와' }, { text: '그리고 영원히 아멘' },
        ]);
        expect(out).toBe('시편 126편 (공동번역)\n1 주께서 시온의 포로들을 풀어 주시던 날, 꿈이든가 생시든가!\n2 그 날 우리의 입에서는');
    });

    // 주보에서 자동으로 들어오는 교회소식의 줄바꿈 깨짐 재발 방지(2026-11-30, 홈페이지 #1027과 같은 규칙)
    it('교회소식의 괄호·주소·전화번호를 끊기지 않게 그린다', () => {
        const src = /const esc = [^\n]+\n/.exec(html)[0]
            + /  const linkLabel = [\s\S]*?\n  const linkify = [\s\S]*?join\(''\);\n/.exec(html)[0];
        const linkify = new Function(`${src}; return linkify;`)();
        expect(linkify('같습니다. (월~토/밴드 참조)')).toBe('같습니다. <span class="nowrap">(월~토/밴드 참조)</span>');
        expect(linkify('https://us06web.zoom.us/j/89527059012?pwd=a&b=1.1'))
            .toBe('<a href="https://us06web.zoom.us/j/89527059012?pwd=a&amp;b=1.1" target="_blank" rel="noopener">us06web.zoom.us/j/89527059012</a>');
        expect(linkify('문의 010-1234-5678')).toBe('문의 <a href="tel:01012345678">010-1234-5678</a>');
        expect(linkify('<b> A&B(1층)')).toBe('&lt;b&gt; <span class="nowrap">A&amp;B(1층)</span>');
        expect(html).not.toContain('word-break:break-all');
    });
});

// 2026-12-12 사용자 요청 「주보도 개선」: 지난 주보로 옮겨 가는 목록과, 지난 주보를 열었을 때 최신 주보로 돌아오는 줄
describe('순서지 지난 주보 이동', () => {
    it('교회 안내에 지난 주보 목록이 있고 ?date= 주소로 연다', () => {
        expect(html).toContain('<details class="past" id="past">');
        expect(html).toContain('href="./?date=${d}"');
    });
    it('지난 주보를 열면 최신 주보로 가는 줄을 보인다', () => {
        expect(html).toMatch(/class="pastnote"[^>]*>지난 주보입니다\.<a href="\.\/">최신 주보 보기<\/a>/);
    });
    it('맨 위로 한 번에 올라가도 첫 구역 탭이 켜진다', () => {
        expect(html).toContain('window.scrollY <= 8 ? 0');
    });
});

