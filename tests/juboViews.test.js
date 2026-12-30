import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// 순서지 새 디자인(2026-12-24 사용자 확정 「절기색을 테마로, 토스와 애플의 조화」)
const html = readFileSync(new URL('../jubo/index.html', import.meta.url), 'utf8');
const css = /<style>([\s\S]*?)<\/style>/.exec(html)[1];

const lum = hex => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

describe('순서지 새 디자인', () => {
    it('첫 화면·예배 순서·순서 하나, 세 화면이 있다', () => {
        for (const id of ['home', 'order', 'item']) expect(html).toMatch(new RegExp(`<(div|section)[^>]* id="${id}"`));
        expect(html).toContain('href="#item-${n}"');
        expect(html).toContain("addEventListener('popstate'");
    });

    it('절기색마다 단추 글자와 옅은 면 글자가 4.5:1을 넘는다', () => {
        const sets = [...css.matchAll(/--fill:(#[0-9a-f]{6});\s*--tc:(#[0-9a-f]{6});\s*--tint:(#[0-9a-f]{6})/g)];
        expect(sets.length).toBeGreaterThanOrEqual(8); // 네 가지 색 × 밝은·어두운 화면
        for (const [, fill, tc, tint] of sets) {
            expect(contrast(fill, '#ffffff'), `단추 ${fill}`).toBeGreaterThanOrEqual(4.5);
            expect(contrast(tc, tint), `면 위 글자 ${tc}/${tint}`).toBeGreaterThanOrEqual(4.5);
        }
    });

    it('인쇄하면 순서마다 본문이 함께 나온다', () => {
        const print = css.slice(css.indexOf('@media print'));
        expect(print).toContain('.item > .body{display:block');
        expect(print).toContain('#home,#order,#tail,.appbar{display:block!important}');
    });

    it('링크를 보낼 때는 읽던 순서가 아니라 첫 화면 주소를 보낸다', () => {
        expect(html).toContain("location.href.replace(/#.*$/, '')");
    });

    it('읽던 순서는 같은 주보에서 세 시간만 이어지고, 끝까지 보면 지운다', () => {
        expect(html).toContain('KEEP = 3 * 3600e3');
        expect(html).toContain('l.key === key && flat[l.i] && Date.now() - l.t < KEEP');
        expect(html).toContain("view = ''; forget(); at = {};");
    });

    it('창이 열린 채 뒤로 가면 창만 닫고, 두 번 누름은 한 번으로 받는다', () => {
        expect(html).toContain("document.querySelector('dialog[open]')");
        expect(html).toContain('e.detail && e.timeStamp - movedAt < 350');
    });

    // 2026-12-25 사용자 요청 「넘겨보는 순서지 오류 찾아서 수정」
    it('순서별로 보기: 머리는 비치지 않고, 받아 둔 악보를 다시 쓰며, 안내 글이 화면에 맞는다', () => {
        expect(css).not.toContain('backdrop-filter:');
        expect(html).toContain("had[k].getAttribute('src')");
        expect(html).toContain("prevBtn.disabled = view === 'item' && r.i === 0;");
        expect(html).toContain('history.pushState({ ...history.state, dlg: true }');
        // 「거룩하시다」는 넘겨 볼 때 아래가 아니라 다음 장에 있다
        for (const f of ['worship-texts/bcp.json', 'worship/20261225.book.json']) {
            const text = readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8');
            expect(text).not.toContain('아래 성가');
            expect(text).toContain('이어서 「거룩하시다」를 부르고');
        }
    });

    // 2026-12-25 사용자 요청 「열자마자 전체를 스크롤해서 한 번에」
    it('열면 바로 한 번에 보기이고, 순서별로 보기는 설정에서 고른 사람에게만 나온다', () => {
        expect(html).toContain('id="modeSeg"');
        expect(html).toContain('let flow = true, fold = false;');
        expect(css).toContain('html[data-flow] .item > .body{display:block');
        expect(html).toContain("localStorage.getItem('jubo-view') !== 'step'");
        // 악보가 늦게 떠도 같은 자리를 찾도록 순서 번호와 거리로 기억한다
        expect(html).toContain("rows[l.i].getBoundingClientRect().top - (l.f ? l.d");
    });

    // 2026-12-25 사용자 확정: 처음 온 분께 보는 방식을 움직이는 그림으로 알리되 본문은 막지 않는다
    it('보는 방식 안내는 한 번만 나오고, 움직임은 세 번에서 멈춘다', () => {
        expect(html).toContain('id="guide" aria-labelledby="h-guide" hidden');
        expect(html).toContain('guide.hidden = !!localStorage.getItem(SEEN)');
        // 표지보다 앞이라야 아이폰 첫 화면에 보인다
        expect(html).toMatch(/\$\{GUIDE\}\s*<article class="card cover">/);
        expect(css).toMatch(/\.play \.reel\{animation:reel [^}]* 3\}/);
        // 사파리가 빈 화면으로 그리지 않게 자리 값으로 옮긴다
        expect(/@keyframes reel\{.*\}/.exec(css)[0]).not.toContain('transform');
        expect(/@keyframes side\{.*\}/.exec(css)[0]).not.toContain('transform');
        expect(css.slice(css.indexOf('@media print'))).toContain('.guide');
    });

    it('미는 동안 지금 순서의 이름·번호·막대가 위에 붙어 따라온다', () => {
        for (const id of ['nowName', 'nowNo', 'nowBar', 'nowSize']) expect(html).toContain(`id="${id}"`);
        expect(css).toContain('html[data-flow] .now-row{display:flex');
    });

    // 2026-12-25 사용자 요청 「다 접기 버튼도」. 기본은 늘 펼침이다
    it('다 접기는 이 창에서만 기억하고 인쇄에는 영향을 주지 않는다', () => {
        // 글자가 「다 접기/다 펼치기」로 바뀌므로 눌림 상태(aria-pressed)는 두지 않는다
        expect(html).toContain('id="foldBtn">');
        expect(html).toContain('sessionStorage.setItem(FOLD');
        expect(css.slice(css.indexOf('@media print'))).not.toContain('data-fold');
    });

    it('자료나 악보를 놓치면 다시 받고, 끝내 못 받으면 사실대로 알린다', () => {
        expect(html).toContain("freshJson('data/worship-texts/readings.json'");
        expect(html).toContain('일부 내용을 불러오지 못했습니다.');
        expect(html).toContain('교회소식을 불러오지 못했습니다.');
        expect(html).toContain("ctx.lost.readings ? '불러오지 못했습니다' : '준비 중입니다'");
        // 사파리는 같은 주소로는 놓친 그림을 다시 받지 않는다
        expect(html).toContain("split('?')[0]}?r=${++tries}`");
        expect(html).toContain('.score.bad::before');
    });

    // 예배 중 신호가 약하면 위쪽 악보가 뒤늦게 살아나며 읽던 줄이 화면 몇 장씩 밀렸다(2026-12-25)
    it('못 받은 악보도 제 크기만큼 자리를 비워 두고, 나눠 붙일 때는 읽던 줄을 지킨다', () => {
        expect(html).toContain('style="aspect-ratio:${SIZES[p][0]}/${SIZES[p][1]}"');
        expect(css).toContain('#app img[data-miss],.score.bad .zm{visibility:hidden}');
        expect(css).not.toMatch(/\.score\.bad[^{]*\{[^}]*display:none/);
        expect(html).toContain('await steady(card,');
        expect(html).toContain("'#app img[data-miss]').forEach(again)");
    });

    it('첫 화면 단추의 테두리 빛은 자리만 옮기고 늘 같은 속도로 돈다', () => {
        const fn = /const runLight = \(\) => \{[\s\S]*?\n    \};/.exec(html)[0];
        expect(fn).toContain('prefers-reduced-motion:reduce');
        // 걸린 길이만큼 때를 나누고, 한 바퀴 시간은 길이를 속도로 나눠 정한다
        expect(fn).toContain('at[n] / len');
        expect(fn).toContain('len / SPEED * 1000');
        // 그림자·크기를 움직이면 화면을 매번 다시 칠한다
        expect(fn).not.toMatch(/boxShadow|box-shadow|width:|height:|scale/);
        expect(css).not.toMatch(/@keyframes (ring|around|nudge)/);
    });

    it('악보를 더 크게 볼 때 보던 줄을 지키고 가로 화면에서 지나치게 커지지 않는다', () => {
        expect(html).toContain("const o = vSpot(); vBody.classList.toggle('z', on); vGo(o);");
        expect(html).toContain('if (viewer.open) vGo(vAt);');
        expect(html).toContain('width:max(100%,min(200%,1100px))');
    });

    it('표지는 어떤 비율이든 카드 폭을 꽉 채운다(2026-12-25 사용자 확정)', () => {
        expect(css).toContain('.cover img{display:block;width:100%;height:auto}');
        expect(css).not.toContain('.cover img.tall');
    });

    it('순서 이름은 화면 읽어 주기에서 제목으로 찾아갈 수 있다', () => {
        expect(html).toContain('<b role="heading" aria-level="4">${esc(it.label)}</b>');
    });

    it('맨 아래 기도서 출처는 그 주 예식(1형식·2형식)을 따른다', () => {
        expect(html).toContain("const form = /2형식/.test(book.form || '') ? 2 : 1;");
        expect(html).toContain('감사성찬례 ${form}형식');
    });

    it('카카오톡 미리보기에 제목·설명·그림이 뜬다', () => {
        for (const p of ['title', 'description', 'image', 'site_name']) expect(html).toMatch(new RegExp(`<meta property="og:${p}" content="[^"]+">`));
        expect(html).toMatch(/og:image" content="https:\/\//);
    });

    it('오래 떠나 있다 돌아오면 이번 주 주보를 새로 연다', () => {
        const fn = /function keepFresh\(key, dated\)[\s\S]*?\n  \}/.exec(html)[0];
        expect(fn).toContain('3 * 3600e3');
        expect(fn).toContain("r.headers.get('x-saved')"); // 끊긴 곳에서는 보던 화면을 지키려고 다시 열지 않는다
        expect(html).toContain('keepFresh(key, !!q);');
    });

    // 2026-12-25 사용자 요청 「화면꺼짐 방지」. 아이폰은 눌렀다 뗀 뒤의 요청만 받아 준다
    it('화면 켜 두기는 받아 줄 때까지 손을 뗄 때마다 다시 청한다', () => {
        const fn = /function keepAwake\(\)[\s\S]*?\n  \}/.exec(html)[0];
        expect(fn).toContain("['touchend', 'click', 'keydown']");
        expect(fn).not.toContain('once: true');
        expect(fn).toContain("'visibilitychange', req");
        expect(html).toContain('id="awake" hidden');
        // 첫 화면을 가리지 않고, 안 되는 휴대폰에서 되풀이해 뜨지 않는다
        expect(fn).toContain('btn.hidden = !!lock || !moved || told;');
    });

    it('구역 탭은 개회·말씀·성찬·파송뿐이고, 교회소식은 파송을 표시한다', () => {
        expect(html).not.toContain('<a class="tab" href="#news">소식</a>');
        expect(html).toContain('mark(end ? -1 : x ? x.part : 0);');
        expect(html).toContain('const x = steps[i], end = x ? null : stops[i]');
        // 첫 화면의 바로 가기는 탭이 아니므로 유지하고, 인쇄와 한 번에 보기에서 중복하지 않는다.
        expect(html).toContain('<section id="news" class="dup"');
        expect(html).toMatch(/class="quick">.*href="#news"/);
        expect(css.slice(css.indexOf('@media print'))).toContain('.item > .news-in{display:none}');
    });

    it('줄 끝에 가운뎃점이 매달리지 않고, 쪽수는 순서 이름에서 뺀다', () => {
        expect(html).toContain('<small>${dots(it)}</small>');
        expect(html).toContain('(기도서 \\d+쪽)');
    });

    it('설정·악보 창을 열 때 초점은 제목에 두어 단추에 테두리가 겹치지 않는다', () => {
        expect(html).toContain('id="sheetTitle" tabindex="-1" autofocus');
        expect(html).toContain('id="viewerTitle" tabindex="-1" autofocus');
    });

    it('표지 그림은 스크롤로 주소창이 접혀도 크기가 바뀌지 않는다', () => {
        const rules = [...css.matchAll(/\.cover[^{}]*\{([^}]*)\}/g)].map(m => m[1]).join(';');
        expect(rules).not.toMatch(/\dd?vh/);
        expect(html).not.toMatch(/cover[^\n]*innerHeight/);
    });

    it('표지의 집전·설교·예식은 이름표를 붙여 한 줄씩 나눈다', () => {
        expect(html).toContain('<dl class="facts">');
        for (const k of ['집전·설교', '설교', '예식']) expect(html).toContain(`'${k}'`);
    });

    it('순서별로 보기에서도 소식까지 넘겨 본다', () => {
        // 링크가 있어도 한 번에 보기에서 바로가기 묶음을 숨기면 사용할 수 없다.
        expect(css.slice(0, css.indexOf('@media print'))).not.toMatch(/\.quick\b[^{]*\{[^}]*display\s*:\s*none/);
        // 예배 순서에 교회소식이 없는 주보만 마지막 순서 다음에 잇고, 번호에는 넣지 않는다
        expect(html).toContain("const lone = (ctx.hasNews || lost.news) && !flat.some(x => x.it.label === '교회소식');");
        expect(html).toContain('setupViews(app, steps,');
        expect(html).toContain('id="newsRow"');
        expect(html).toContain('lone && i === sections.length - 1 ? itemHtml(steps[flat.length].it, ++n, ctx, true)');
        expect(html).not.toMatch(/html\[data-flow\] :is\([^)]*#newsRow/);
        expect(html).toContain('cur < orderCount ? `${names[flat[cur].part]} ${cur + 1}/${orderCount}` : names[flat[cur].part]');
        expect(html).toContain('numbered ? `${i + 1}/${flat.length}` : x || end ?');
        // 보충 소식도 실제 .item이므로 접기·모드 전환·읽던 자리 기억이 같은 경로를 따른다.
        expect(html).toContain('orderCount: flat.length');
    });

    it('화면 읽어주기는 옮겨 간 곳부터 읽는다', () => {
        expect(html).toContain('<b id="navTitle" tabindex="-1">');
        expect(html).toContain("t.focus({ preventScroll: true, focusVisible: false });");
        expect(html).not.toContain("$('navBack')).focus(");
    });

    it('설정 창의 보는 방식도 그림으로 알린다', () => {
        const seg = html.slice(html.indexOf('id="modeSeg"'), html.indexOf('id="shareBtn"'));
        expect(seg.match(/class="ph" aria-hidden="true"/g)).toHaveLength(2);
        // zoom으로 줄이면 아이폰에서 창이 열린 직후 그림 칸이 툭 커진다(2026-12-26)
        expect(css).not.toMatch(/[;{]zoom:/);
        expect(css).toContain('.seg.mode .ph{--u:.62px');
        expect(seg).toContain('<b>한 번에 보기</b>');
        expect(seg).toContain('<b>순서별로 보기</b>');
    });

    it('눕혀 본 악보가 카메라 구멍에 가리지 않는다', () => {
        expect(css).toMatch(/\.vbody\{[^}]*margin:0 var\(--safe-r\) 0 var\(--safe-l\)/);
    });

    it('휴대폰을 돌려도 보던 제목이 머리줄에 가리지 않는다', () => {
        // 눕히면 머리줄이 한 줄로 줄어든다. 읽는 줄도 방향마다 따로 잡아야 제목이 밀려 들어가지 않는다
        expect(html).toContain("matchMedia('(orientation:landscape) and (max-height:480px)').matches ? 82 : 130");
        expect(html).toContain('was: place(el)');
        expect(html).toContain('savedAt = place(b)');
    });

    it('글자를 키워도 「일어섭니다」가 오른쪽 끝에 맞고 안내 문구가 말줄임으로 잘리지 않는다', () => {
        expect(css).toContain('html[data-flow][data-size]:not([data-fold]) .item > a{grid-template-columns:1fr auto}');
        expect(css).toContain('.now-row .tip{flex:none}');
    });

    it('순서지 악보에 스캔 자국이 남지 않게 CI가 검사한다', () => {
        const ci = readFileSync(new URL('../.github/workflows/test.yml', import.meta.url), 'utf8');
        expect(ci).toContain('python3 scripts/clean-hymn-edges.py check');
    });

    it('접어 둔 순서를 펼치면 내용이 화면 안으로 올라오고 이름은 튀지 않는다', () => {
        expect(html).toContain('if (opened.has(i)) reveal(i);');
        expect(css).toContain('html[data-flow][data-fold] .item > a{min-height:68px;padding:12px 20px}');
        expect(css).not.toContain('.item:not(.open) > a{');
    });
});
