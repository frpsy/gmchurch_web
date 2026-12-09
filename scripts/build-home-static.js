#!/usr/bin/env node
// 홈 첫 화면(제목·소개·예배 시각·두 버튼)을 index.html에 미리 넣는다(2026-12-09).
// 자바스크립트가 오기 전에도 글이 보이고, 네이버처럼 JS를 잘 안 돌리는 검색엔진도 읽는다.
// app.js(IndexRenderer._hero)가 같은 내용을 다시 그리므로 화면은 바뀌지 않는다.
// 원본은 data.js다. 문구를 바꾸면 이 스크립트를 다시 돌린다. 테스트(homeStaticHero)가 어긋남을 잡는다.
//
// 사용:  node scripts/build-home-static.js          index.html 갱신
//        node scripts/build-home-static.js --check  다르면 종료 코드 1
import { readFileSync, writeFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function renderHero(html) {
    const app = read('app.js');
    const ver = (html.match(/app\.js\?v=([\w-]+)/) || [])[1];
    const els = {
        'hero-title': { textContent: '' },
        'hero-sub': { textContent: '' },
        'hero-visit': { innerHTML: '' },
    };
    const document = {
        getElementById: id => els[id] || null,
        querySelector: () => (ver ? { getAttribute: () => `app.js?v=${ver}` } : null),
    };
    const iconSrc = app.slice(app.indexOf('let iconSprite = null;'), app.indexOf('// 사용자가 모션 최소화'));
    const rendererSrc = app.slice(app.indexOf('const IndexRenderer = {'), app.indexOf('/* ── BcpRenderer'));
    runInContext(`${read('data.js')}\n${iconSrc}\n${rendererSrc}\nIndexRenderer._hero();`, createContext({ document }));
    return {
        title: esc(els['hero-title'].textContent),
        sub: esc(els['hero-sub'].textContent),
        visit: els['hero-visit'].innerHTML.split('\n').map(l => l.trim()).filter(Boolean).join(''),
    };
}

export function build(html) {
    const h = renderHero(html);
    return html
        .replace(/(<h1 id="hero-title">)[\s\S]*?(<\/h1>)/, (_, a, b) => a + h.title + b)
        .replace(/(<p class="hero-sub" id="hero-sub">)[\s\S]*?(<\/p>)/, (_, a, b) => a + h.sub + b)
        .replace(/(<div class="home-hero-visit" id="hero-visit">)[\s\S]*?(<\/div><!-- \/hero-visit -->)/, (_, a, b) => a + h.visit + b);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const file = new URL('index.html', root);
    const before = readFileSync(file, 'utf8');
    const after = build(before);
    if (process.argv.includes('--check')) {
        if (before !== after) {
            console.error('index.html 첫 화면이 data.js와 다릅니다. node scripts/build-home-static.js 를 돌리세요.');
            process.exit(1);
        }
        console.log('index.html 첫 화면 일치');
    } else {
        writeFileSync(file, after);
        console.log(before === after ? '바뀐 것 없음' : 'index.html 첫 화면 갱신');
    }
}
