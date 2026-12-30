#!/usr/bin/env node
// data.js로 그리는 본문을 HTML에 미리 넣는다(2026-12-22).
// 자바스크립트를 돌리지 않는 검색 로봇도 예배 시간·주소·질문과 답을 읽고, 느린 망에서도 글이 먼저 보인다.
// 브라우저에서는 app.js가 같은 내용을 다시 그리므로 화면은 바뀌지 않는다.
// data.js나 렌더러를 고치면 다시 돌린다. 테스트(pageStatic)가 어긋남을 잡는다.
//
// 사용:  node scripts/build-page-static.js          HTML 갱신
//        node scripts/build-page-static.js --check  다르면 종료 코드 1
import { readFileSync, writeFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');

// data.js 끝의 새 성당 자동 전환(applyChurchMove)은 오늘 날짜로 돈다. now를 주면 그 날짜의 내용을 돌려준다
const dataSource = now => now
    ? read('data.js').replace(/\napplyChurchMove\(CHURCH_DATA\);/, `\napplyChurchMove(CHURCH_DATA, new Date(${now.getTime()}));`)
    : read('data.js');
export const churchInfo = now => runInContext(`${dataSource(now)}\nCHURCH_DATA.info`, createContext({}));

// 쪽마다 [렌더러, 채울 칸]. 날짜에 따라 내용이 바뀌는 쪽(교회력·주보)은 넣지 않는다.
export const PAGES = {
    // 맨 위 「우리가 지향하는 교회」가 비어 있으면 느린 망에서 글이 늦게 채워지며 아래 카드가 밀린다(2026-12-29)
    'about.html': [['ClergyRenderer', ['philosophy-motto', 'philosophy-full', 'philosophy-closing']],
        ['AnglicanRenderer', ['church-identity-meta', 'anglican-what', 'anglican-korea']]],
    'children.html': [['ChildrenRenderer', ['children-full']]],
    'community.html': [['CommunityRenderer', ['community-full']]],
    'faq.html': [['FaqRenderer', ['faq-full']]],
    'giving.html': [['GivingRenderer', ['giving-full']]],
    'hopecenter.html': [['HopeCenterRenderer', ['hopecenter-full']]],
    'press.html': [['PressRenderer', ['press-table']]],
    'sermons.html': [['SermonsRenderer', ['sermons-full']]],
    'smallgroup.html': [['SmallGroupRenderer', ['smallgroup-full']]],
    'visit.html': [['VisitRenderer', ['visit-full', 'visit-contact']]],
    'worship.html': [['BcpRenderer', ['worship-bcp']], ['WorshipRenderer', ['worship-services', 'worship-eucharist', 'worship-prayer']]],
};

// 검색용 구조화 데이터(JSON-LD)의 주소·좌표·전화도 data.js info에서 채운다. 주소를 옮길 때 한 곳만 고치면 된다
export const LD_PAGES = ['index.html', 'about.html', 'visit.html'];

function withJsonLd(html, now) {
    const { addressDetail: a, postalCode, geo, phone, email } = churchInfo(now);
    const values = {
        streetAddress: a.road, addressLocality: a.sigungu, addressRegion: a.sido, postalCode, email,
        telephone: phone.replace(/^0/, '+82-'), latitude: geo.latitude, longitude: geo.longitude,
    };
    return html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, block =>
        Object.entries(values).reduce((out, [key, value]) =>
            out.replace(new RegExp(`("${key}": )(?:"[^"]*"|[\\d.]+)`), (_, k) => k + JSON.stringify(value)), block));
}

function render(html, name, ids, now) {
    const ver = (html.match(/app\.js\?v=([\w-]+)/) || [])[1];
    const els = Object.fromEntries(ids.map(id => [id, { innerHTML: '', textContent: '' }]));
    const noop = () => {};
    const document = {
        getElementById: id => els[id] || null,
        querySelector: () => (ver ? { getAttribute: () => `app.js?v=${ver}` } : null),
        querySelectorAll: () => [],
        addEventListener: noop,
        documentElement: { classList: { add: noop, remove: noop, contains: () => false } },
    };
    const window = { addEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }) };
    const context = createContext({ document, window, addEventListener: noop, matchMedia: window.matchMedia,
        location: { hash: '', hostname: '', pathname: '/' }, navigator: {}, console, URL });
    runInContext(`${dataSource(now)}\n${read('app.js')}\n${name}.render();`, context);
    return Object.fromEntries(ids.map(id => [id, tidy(els[id].innerHTML || els[id].textContent)]));
}

const tidy = html => html
    .replace(/<iframe[\s\S]*?<\/iframe>/g, '')                                       // 지도는 app.js가 한 번만 부른다
    .replace(/<img [^>]*\?v=[^>]*>/g, '')                                              // cache-bust가 HTML의 ?v=를 모두 바꿔 사진을 두 번 받게 된다
    .replace(/(<div class="worship-notices">)[\s\S]*?<\/div>/g, '$1</div>') // 성탄 같은 특별한 날의 예배도 날짜에 따라 바뀐다
    .replace(/<div class="liturgy-season-badge[^"]*">[\s\S]*?<\/div>/g, '<div class="liturgy-season-badge">&nbsp;</div>') // 절기는 날짜에 따라 바뀐다
    .replace(/<div class="weekly-prayer">[\s\S]*?<!-- \/weekly-prayer -->/g, '') // 이번 주 기도도 날짜에 따라 바뀐다
    .split('\n').map(line => line.trim()).filter(Boolean).join('\n');

export function build(file, html, now) {
    if (LD_PAGES.includes(file)) html = withJsonLd(html, now);
    for (const [name, ids] of PAGES[file] || []) {
        for (const [id, body] of Object.entries(render(html, name, ids, now))) {
            if (!body) throw new Error(`${file}: ${name}이(가) #${id}를 채우지 않았습니다.`);
            const slot = new RegExp(`(<(div|p)\\b[^>]*\\bid="${id}"[^>]*>)(?:</\\2>|[\\s\\S]*?</\\2><!-- /${id} -->)`);
            if (!slot.test(html)) throw new Error(`${file}: #${id} 칸을 찾지 못했습니다.`);
            html = html.replace(slot, (_, open, tag) => (tag === 'p' ? `${open}${body}</p>` : `${open}\n${body}\n</div>`) + `<!-- /${id} -->`);
        }
    }
    return html;
}

// 문구·연락처 검사처럼 원본만 볼 때, 미리 넣은 구간을 비운 HTML을 돌려준다
export const withoutStatic = html => Object.values(PAGES).flat().flatMap(([, ids]) => ids)
    .reduce((out, id) => out.replace(new RegExp(`(<(div|p)\\b[^>]*\\bid="${id}"[^>]*>)[\\s\\S]*?(</\\2><!-- /${id} -->)`), '$1$3'), html);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const check = process.argv.includes('--check');
    let stale = 0;
    for (const file of new Set([...LD_PAGES, ...Object.keys(PAGES)])) {
        const before = read(file).replaceAll('\r\n', '\n');
        const after = build(file, before);
        if (before === after) continue;
        stale++;
        if (!check) writeFileSync(new URL(file, root), after);
        console.log(`${file} ${check ? '다름' : '갱신'}`);
    }
    if (!stale) console.log('바뀐 것 없음');
    if (check && stale) process.exit(1);
}
