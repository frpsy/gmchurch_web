#!/usr/bin/env node
/*
 * 사이트 점검 도구 (성능·버그·리팩토링 작업의 안전망, docs/perf-refactor-plan.md 0단계)
 *
 *   node scripts/site-check.mjs smoke              모든 페이지: 콘솔 오류·404·요청 실패·가로 넘침(390·1280)·화면 흔들림(CLS 0.1)·페이지 전환 리스너 누적
 *                                                 + 순서지(jubo) 날짜별: 준비 중 문구·빈 본문·뜨지 않는 악보(2026-11-29)
 *     smoke --part pages-1 | pages-2 | rest       셋으로 나눠 돌린다(pages-1·2=페이지를 번갈아 반씩, rest=푸터·순서지·전환). CI가 동시에 돌린다
 *   검사 범위는 루트 HTML과 jubo/index.html이다. presentation/(예배 화면)은 프로젝터용이라 넣지 않는다.
 *   node scripts/site-check.mjs shots <폴더>        모든 페이지 스크린샷(390·1280 × 라이트·다크, 전체 길이)
 *   node scripts/site-check.mjs compare <기준> <비교> [차이폴더]   픽셀 비교, 다르면 종료 코드 1
 *   node scripts/site-check.mjs perf [md 파일]      휴대폰 조건 실측(LCP·CLS·TBT·전송량·미사용 CSS/JS)
 *                                                   TBT는 근사값: 불러온 뒤 1.5초까지 모든 긴 작업의 50ms 초과분 합
 *   node scripts/site-check.mjs layout             배치 버그(390·1024·1280·1920): 히어로 그림 가로 잘림, PC 히어로 그림이 본문 선 밖으로 넘침,
 *                                                 히어로 제목·버튼 왼쪽 선 어긋남(실패) + 격자 마지막 줄 빈칸(후보, 판단 필요). 2026-12-08
 *   node scripts/site-check.mjs why                전송량 종류별 분해·큰 파일·흔들림 원인·LCP 요소·첫 화면 밖 즉시 로딩 이미지
 *
 * 옵션: --pages index.html,worship.html  (일부 페이지만)
 * 환경변수 SITE_ROOT=<폴더>: 그 폴더의 사이트를 대상으로 한다(변경 전 main을 같은 도구로 찍을 때)
 * Playwright는 package.json에 두지 않는다. CI는 `npm i --no-save playwright`로 받고,
 * 로컬은 PW_MODULE=<경로>(source ~/.claude/tools/pw/env.sh) 또는 영구 설치 경로를 쓴다(scripts/lib/pw-harness.mjs).
 * 서버는 이 스크립트가 직접 띄운다(빈 포트). 외부 요청은 모두 막는다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, launchBrowser, listPages as listSitePages, startServer, blockExternal as block, pool as runPool, setTheme, assertTheme } from './lib/pw-harness.mjs';

// SITE_ROOT로 다른 폴더(예: main 체크아웃)를 같은 방식으로 찍어 비교할 수 있다
const ROOT = path.resolve(process.env.SITE_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const pw = loadPlaywright();

const FIXED_NOW = new Date('2026-11-28T10:00:00+09:00');   // 교회력·주보 표시를 고정
// 글꼴도 자체 제공(fonts/pretendard)이라 외부 요청은 모두 막는다
const ALLOWED_EXTERNAL = /^$/;
const MAX_CLS = 0.1;
const VIEWPORTS = { m: { width: 390, height: 844 }, d: { width: 1280, height: 900 } };

const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : null; };
const onlyPages = opt('--pages');
const part = opt('--part');
if (part && !['pages-1', 'pages-2', 'rest'].includes(part)) { console.error(`--part는 pages-1, pages-2, rest 중 하나입니다: ${part}`); process.exit(2); }
const [cmd, ...rest] = args;

const listPages = () => listSitePages(ROOT, { only: onlyPages });
const blockExternal = (ctx, base) => block(ctx, base, ALLOWED_EXTERNAL);

/* 지연 이미지·등장 효과까지 그려지도록 끝까지 내렸다가 맨 위로 */
async function settle(page) {
    await page.evaluate(async () => {
        await document.fonts?.ready;
        const step = innerHeight * 0.8;
        for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
            window.scrollTo(0, y);
            await new Promise(r => setTimeout(r, 60));
        }
        window.scrollTo(0, 0);
        await Promise.all([...document.images].map(img => img.complete ? null :
            new Promise(r => { img.onload = img.onerror = r; setTimeout(r, 3000); })));
        // 위치 표시 탭처럼 스크롤 뒤 늦게 바뀌는 화면을 기다린다: DOM 변화가 300ms 없을 때까지(최대 3초)
        await new Promise(done => {
            let quiet;
            const mo = new MutationObserver(() => { clearTimeout(quiet); quiet = setTimeout(finish, 300); });
            const finish = () => { mo.disconnect(); clearTimeout(cap); done(); };
            const cap = setTimeout(finish, 3000);
            mo.observe(document.documentElement, { subtree: true, attributes: true, childList: true, characterData: true });
            quiet = setTimeout(finish, 300);
        });
    });
}

const FREEZE_CSS = `*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}
.reveal,[data-reveal]{opacity:1!important;transform:none!important}`;

/* 페이지마다 따로 여는 점검을 n개씩 동시에 돌린다. 결과는 원래 순서대로 돌려준다.
 * 한 개씩 돌리면 CI에서 2분 넘게 걸렸다(48곳 × 약 2.5초, 2026-12-09). SMOKE_CONCURRENCY로 조절한다. */
const CONCURRENCY = Math.max(1, Number(process.env.SMOKE_CONCURRENCY) || 4);
const pool = (items, fn, n = CONCURRENCY) => runPool(items, fn, n);

/* ---------- smoke ---------- */
async function smoke(browser, base) {
    const problems = [];
    const pageResults = part === 'rest' ? [] : await pool(listPages().filter((_, i) => !part || i % 2 === Number(part.at(-1)) - 1), async p => {
        const ctx = await browser.newContext({ viewport: VIEWPORTS.m });
        await blockExternal(ctx, base);
        const page = await ctx.newPage();
        const issues = [];
        page.on('console', m => { if (m.type() === 'error' && !/ERR_BLOCKED_BY_CLIENT|net::ERR_FAILED/.test(m.text())) issues.push('console: ' + m.text().slice(0, 200)); });
        page.on('pageerror', e => issues.push('pageerror: ' + e.message.slice(0, 200)));
        page.on('response', r => { if (r.url().startsWith(base) && r.status() >= 400) issues.push(`${r.status()}: ${r.url().slice(base.length)}`); });
        page.on('requestfailed', r => { if (r.url().startsWith(base)) issues.push(`요청 실패(${r.failure()?.errorText}): ${r.url().slice(base.length)}`); });
        // 그림이 늦게 와도 글이 밀리지 않는지: 그림을 0.4초 늦추고 첫 화면의 흔들림(CLS)을 잰다(2026-12-22, 순서지 0.845를 놓친 뒤)
        await page.addInitScript(() => {
            window.__cls = 0;
            new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
        });
        await page.route(/\.(?:jpe?g|png|webp)(?:\?|$)/, async route => { await new Promise(r => setTimeout(r, 400)); await route.fallback(); });
        await page.goto(base + p, { waitUntil: 'networkidle' });
        const cls = await page.evaluate(() => window.__cls);
        if (cls > MAX_CLS) issues.push(`화면 흔들림(CLS) ${cls.toFixed(3)} — 기준 ${MAX_CLS}`);
        await settle(page);
        const overflowAt = async () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        let overflow = await overflowAt();
        if (overflow > 1) issues.push(`가로 넘침(390px) ${overflow}px`);
        await page.setViewportSize(VIEWPORTS.d);
        await page.waitForTimeout(200);
        overflow = await overflowAt();
        if (overflow > 1) issues.push(`가로 넘침(1280px) ${overflow}px`);
        await ctx.close();
        return { page: p, issues: [...new Set(issues)] };
    });
    for (const r of pageResults) {
        if (r.issues.length) problems.push(r);
        console.log(`${r.issues.length ? '✗' : '✓'} ${r.page}${r.issues.length ? '\n    ' + r.issues.join('\n    ') : ''}`);
    }
    if (part?.startsWith('pages')) return problems;
    // 공통 푸터: 휴대폰·태블릿·PC와 라이트/다크 모드에서 링크·그리드 검증.
    const footerIssues = [];
    for (const colorScheme of ['light', 'dark']) {
        const ctx = await browser.newContext({ viewport: VIEWPORTS.m, colorScheme });
        await setTheme(ctx, colorScheme);
        await blockExternal(ctx, base);
        const page = await ctx.newPage();
        await page.goto(base + 'index.html', { waitUntil: 'networkidle' });
        await assertTheme(page, colorScheme);
        await page.locator('#main-footer .footer-inner').waitFor();
        await page.evaluate(() => document.fonts.ready);
        for (const width of [320, 390, 600, 768, 900, 1280]) {
            await page.setViewportSize({ width, height: 844 });
            const result = await page.locator('#main-footer').evaluate((footer) => {
                const cols = [...footer.querySelectorAll('.footer-col')];
                const boxes = cols.map(c => c.getBoundingClientRect());
                const links = [...footer.querySelectorAll('a')];
                return {
                    columns: getComputedStyle(footer.querySelector('.footer-inner')).gridTemplateColumns.split(' ').length,
                    stacked: boxes.every((b, i) => Math.abs(b.width - boxes[0].width) < 1 && Math.abs(b.left - boxes[0].left) < 1 && (!i || b.top > boxes[i - 1].top)),
                    overflow: footer.scrollWidth - footer.clientWidth,
                    minTarget: Math.min(...links.map(a => a.getBoundingClientRect().height)),
                    headings: [...footer.querySelectorAll('h2')].map(h => h.textContent).join('|')
                };
            });
            if (result.columns !== (width > 900 ? 4 : width > 600 ? 2 : 1) || (width <= 600 && !result.stacked) || result.overflow > 1 || result.minTarget < 35.5 || result.headings !== '대한성공회 광명교회|위치와 문의|예배 자료|채널') {
                footerIssues.push(colorScheme + ' ' + width + 'px: ' + JSON.stringify(result));
            }
        }
        await ctx.close();
    }
    console.log(footerIssues.length ? '✗ 푸터: ' + footerIssues.join('; ') : '✓ 푸터: 320·390·600·768·900·1280px / 라이트·다크');
    if (footerIssues.length) problems.push({ page: '공통 푸터', issues: footerIssues });
    const jubo = await juboSmoke(browser, base);
    problems.push(...jubo);
    const growth = await pageSwitchListeners(browser, base);
    console.log(`페이지 전환 리스너(document+window): ${growth.counts.join(' → ')}`);
    if (growth.issues.length) problems.push({ page: '페이지 전환', issues: growth.issues });
    for (const i of growth.issues) console.log('✗ ' + i);
    return problems;
}

/* 교회소식의 신청하기 버튼: 보이는 것이 있고 글자와 바탕의 대비가 4.5:1 이상인지 본다. */
const applyButtonIssues = (page, view) => page.evaluate(v => {
    const shown = [...document.querySelectorAll('.news a.jmp')].filter(a => a.getBoundingClientRect().height > 0);
    if (!shown.length) return [`${v}: 신청하기 버튼이 보이지 않습니다`];
    const lum = c => {
        const [r, g, b] = c.match(/[\d.]+/g).map(x => (x / 255 <= 0.04045 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    return shown.some(a => {
        const s = getComputedStyle(a);
        const [hi, lo] = [lum(s.color), lum(s.backgroundColor)].sort((x, y) => y - x);
        return (hi + 0.05) / (lo + 0.05) < 4.5;
    }) ? [`${v}: 신청하기 버튼 글자가 바탕과 구분되지 않습니다`] : [];
}, view);

/* 순서지: 등록된 날짜마다 열어 빈 칸·준비 중 문구·깨진 악보를 본다(2026-11-29 렌더링 실수 재발 방지).
 * 본문은 순서 하나 화면(#item-n)에서 읽는다. 목록 안의 숨은 본문이 같은 내용이라 그것으로 빈 칸과 악보를 본다(2026-12-24). */
async function juboSmoke(browser, base) {
    const dates = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/jubo/index.json'), 'utf8')).dates;
    const problems = [];
    const results = await pool(dates, async d => {
        const ctx = await browser.newContext({ viewport: VIEWPORTS.m });
        await blockExternal(ctx, base);
        const page = await ctx.newPage();
        const issues = [];
        page.on('console', m => { if (m.type() === 'error' && !/ERR_BLOCKED_BY_CLIENT|net::ERR_FAILED/.test(m.text())) issues.push('console: ' + m.text().slice(0, 200)); });
        page.on('pageerror', e => issues.push('pageerror: ' + e.message.slice(0, 200)));
        page.on('response', r => { if (r.url().startsWith(base) && r.status() >= 400) issues.push(`${r.status()}: ${r.url().slice(base.length)}`); });
        page.on('requestfailed', r => { if (r.url().startsWith(base)) issues.push(`요청 실패(${r.failure()?.errorText}): ${r.url().slice(base.length)}`); });
        await page.goto(`${base}jubo/index.html?date=${d}`, { waitUntil: 'networkidle' });
        await settle(page);
        // 소식이 있는 주에는 표지에서 실제로 눌러 파송 안의 첫 소식까지 도달해야 한다.
        if (await page.locator('.item .news article').count()) {
            try {
                await page.locator('.quick a[href="#news"]').click({ timeout: 4000 });
                await page.waitForFunction(() => {
                    const title = document.querySelector('.item .news article h3')?.getBoundingClientRect();
                    return title && title.height > 0 && title.top >= document.querySelector('.tabs').getBoundingClientRect().bottom && title.top < innerHeight;
                }, null, { timeout: 4000 });
            } catch (e) { issues.push('교회소식 바로가기 이동 실패: ' + e.message.slice(0, 120)); }
        }
        // 악보는 지연 로딩이라 펼친 항목의 이미지를 바로 받게 한 뒤 기다린다
        await page.evaluate(async () => {
            const imgs = [...document.querySelectorAll('.item .score img')];
            imgs.forEach(i => { i.loading = 'eager'; });
            await Promise.all(imgs.map(i => i.complete ? null : new Promise(r => { i.onload = r; i.onerror = r; })));
        });
        const found = await page.evaluate(() => {
            const app = document.getElementById('app');
            const text = app ? app.textContent : '';
            const out = [];
            const hint = /(준비 중입니다|불러오지 못했습니다)/.exec(text);
            if (hint) out.push(`문구 "${hint[1]}"가 보입니다`);
            const items = [...document.querySelectorAll('.item')];
            if (!items.length) out.push('순서 항목이 하나도 없습니다');
            document.querySelectorAll('.item').forEach(el => {
                const body = el.querySelector('.body');
                if (!body) return; // 설교·교회소식처럼 본문이 없는 순서
                const name = el.querySelector('.lbl b')?.textContent || '?';
                const reference = body.querySelector('.rt > span')?.textContent.match(/\d+.*$/)?.[0];
                if (reference && el.querySelector('.lbl').innerText.includes(reference)) out.push(`성경 구절 중복: ${name}`);
                if (!body.textContent.trim() && !body.querySelector('img')) out.push(`본문이 비었습니다: ${name}`);
            });
            document.querySelectorAll('.item .score').forEach(score => {
                const zoom = score.querySelector('.zm')?.getBoundingClientRect();
                if (!zoom || zoom.bottom > score.querySelector('img').getBoundingClientRect().top + 1) out.push('악보 위 확대 표시 위치 오류');
            });
            if (!document.querySelector('#info .kv a[href$="visit.html"]')) out.push('주소 아래 오시는 길 누락');
            if (document.querySelector('.kv .account') && !document.querySelector('.account button[aria-label="봉헌계좌 번호 복사"]')) out.push('계좌번호 복사 누락');
            document.querySelectorAll('.item .score img').forEach(i => {
                if (!(i.complete && i.naturalWidth > 0)) out.push(`악보가 뜨지 않습니다: ${(i.getAttribute('src') || '').slice(-40)}`);
            });
            return out;
        });
        issues.push(...found);
        // 신청하기 버튼은 두 보기 모두에서 글자가 보여야 한다(순서별로 보기에서만 흰 바탕에 흰 글씨였다, 2026-12-30)
        if (await page.locator('.news a.jmp').count()) {
            issues.push(...await applyButtonIssues(page, '한 번에 보기'));
            await page.evaluate(() => localStorage.setItem('jubo-view', 'step'));
            await page.goto(`${base}jubo/index.html?date=${d}&view=step`, { waitUntil: 'networkidle' });
            await settle(page);
            await page.locator('.quick a[href="#news"]').click({ timeout: 4000 }).catch(() => issues.push('순서별로 보기: 교회소식 바로가기를 누를 수 없습니다'));
            issues.push(...await applyButtonIssues(page, '순서별로 보기'));
        }
        await ctx.close();
        return { page: `jubo/index.html?date=${d}`, issues: [...new Set(issues)] };
    });
    for (const r of results) {
        if (r.issues.length) problems.push(r);
        console.log(`${r.issues.length ? '✗' : '✓'} ${r.page}${r.issues.length ? '\n    ' + r.issues.join('\n    ') : ''}`);
    }
    return problems;
}

/* 홈에서 출발해 전환 가능한 페이지를 두 바퀴 돌며 document·window 리스너 수를 센다 */
async function pageSwitchListeners(browser, base) {
    const ROUTE = ['worship.html', 'about.html', 'community.html', 'sundays.html',
        'media.html', 'visit.html', 'bulletin.html', 'index.html'];
    const ctx = await browser.newContext({ viewport: VIEWPORTS.d });
    await blockExternal(ctx, base);
    const page = await ctx.newPage();
    const issues = [];
    page.on('pageerror', e => issues.push('전환 중 pageerror: ' + e.message.slice(0, 200)));
    await page.goto(base + 'index.html', { waitUntil: 'networkidle' });
    const cdp = await ctx.newCDPSession(page);
    const count = async () => {
        let n = 0;
        for (const expr of ['document', 'window']) {
            const { result } = await cdp.send('Runtime.evaluate', { expression: expr });
            const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
            n += listeners.length;
        }
        return n;
    };
    const counts = [await count()];
    for (let round = 0; round < 2; round++) {
        for (const file of ROUTE) {
            // 지금 <main>에 표시를 달아 두고, 새 <main>으로 바뀔 때까지 기다린다(URL만 바뀐 상태로 판정하지 않음)
            await page.evaluate(f => {
                document.querySelector('main')?.setAttribute('data-site-check-old', '');
                const a = document.createElement('a');
                a.href = f; document.body.appendChild(a); a.click(); a.remove();
            }, file);
            await page.waitForFunction(f => location.pathname.endsWith('/' + f)
                && document.querySelector('main') && !document.querySelector('main[data-site-check-old]'), file, { timeout: 8000 })
                .catch(() => issues.push(`전환 실패: ${file}`));
            await page.waitForTimeout(150);
        }
        counts.push(await count());
    }
    if (counts[2] > counts[1]) issues.push(`페이지 전환을 한 바퀴 더 돌 때마다 리스너가 늘어남: ${counts.join(' → ')}`);
    await ctx.close();
    return { counts, issues };
}

/* ---------- shots ---------- */
async function shots(browser, base, outDir) {
    fs.mkdirSync(outDir, { recursive: true });
    for (const p of listPages()) {
        for (const [vk, vp] of Object.entries(VIEWPORTS)) {
            for (const scheme of ['light', 'dark']) {
                const ctx = await browser.newContext({ viewport: vp, colorScheme: scheme, reducedMotion: 'reduce', deviceScaleFactor: 1 });
                await setTheme(ctx, scheme);
                await blockExternal(ctx, base);
                const page = await ctx.newPage();
                await page.clock.setFixedTime(FIXED_NOW);
                await page.goto(base + p, { waitUntil: 'networkidle' });
                await assertTheme(page, scheme);
                await page.addStyleTag({ content: FREEZE_CSS });
                await settle(page);
                const name = `${p.replace(/\//g, '__')}.${vk}.${scheme}.png`;
                await page.screenshot({ path: path.join(outDir, name), fullPage: true });
                await ctx.close();
            }
        }
        console.log('찍음 ' + p);
    }
}

/* ---------- compare (브라우저 캔버스로 픽셀 비교) ---------- */
async function compare(browser, dirA, dirB, diffDir) {
    const pngs = d => fs.readdirSync(d).filter(f => f.endsWith('.png'));
    const files = [...new Set([...pngs(dirA), ...pngs(dirB)])].sort();
    const page = await browser.newPage();
    let bad = 0;
    for (const f of files) {
        const fa = path.join(dirA, f), fb = path.join(dirB, f);
        if (!fs.existsSync(fa)) { console.log(`✗ ${f}: 기준에 없음(새로 생긴 화면)`); bad++; continue; }
        if (!fs.existsSync(fb)) { console.log(`✗ ${f}: 비교본 없음`); bad++; continue; }
        const a = 'data:image/png;base64,' + fs.readFileSync(fa).toString('base64');
        const b = 'data:image/png;base64,' + fs.readFileSync(fb).toString('base64');
        const r = await page.evaluate(async ([a, b]) => {
            const load = src => new Promise((res, rej) => {
                const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('PNG를 읽지 못함'));
                setTimeout(() => rej(new Error('PNG 읽기 시간 초과')), 20000); i.src = src;
            });
            let ia, ib;
            try { [ia, ib] = await Promise.all([load(a), load(b)]); } catch (e) { return { diff: -1, size: e.message }; }
            if (ia.width !== ib.width || ia.height !== ib.height)
                return { size: `${ia.width}x${ia.height} → ${ib.width}x${ib.height}`, diff: -1 };
            const c = document.createElement('canvas'); c.width = ia.width; c.height = ia.height;
            const x = c.getContext('2d', { willReadFrequently: true });
            x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, c.width, c.height);
            x.drawImage(ib, 0, 0); const db = x.getImageData(0, 0, c.width, c.height);
            let diff = 0; const out = x.createImageData(c.width, c.height);
            for (let k = 0; k < da.data.length; k += 4) {
                const d = Math.abs(da.data[k] - db.data[k]) + Math.abs(da.data[k + 1] - db.data[k + 1]) + Math.abs(da.data[k + 2] - db.data[k + 2]);
                if (d > 0) { diff++; out.data[k] = 255; out.data[k + 3] = 255; }
                else { out.data[k] = out.data[k + 1] = out.data[k + 2] = da.data[k] / 3 + 170; out.data[k + 3] = 255; }
            }
            let png = null;
            if (diff) { x.putImageData(out, 0, 0); png = c.toDataURL('image/png'); }
            return { diff, png };
        }, [a, b]);
        if (r.diff === 0) continue;
        bad++;
        console.log(`✗ ${f}: ${r.diff < 0 ? '크기 다름 ' + r.size : r.diff + '픽셀 다름'}`);
        if (diffDir && r.png) {
            fs.mkdirSync(diffDir, { recursive: true });
            fs.writeFileSync(path.join(diffDir, f), Buffer.from(r.png.split(',')[1], 'base64'));
        }
    }
    console.log(bad ? `다른 이미지 ${bad}/${files.length}` : `모두 같음 (${files.length}장)`);
    return bad;
}

/* ---------- perf ---------- */
async function perfOne(browser, base, p) {
    const ctx = await browser.newContext({ viewport: VIEWPORTS.m, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await blockExternal(ctx, base);
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    // 휴대폰 느린 4G 근사(Lighthouse 기본값): 150ms·1.6Mbps 내려받기, CPU 4배 느리게
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    let bytes = 0, reqs = 0;
    cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; reqs++; });
    await page.addInitScript(() => {
        window.__m = { lcp: 0, cls: 0, tbt: 0 };
        new PerformanceObserver(l => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver(l => { for (const e of l.getEntries()) window.__m.tbt += Math.max(0, e.duration - 50); }).observe({ type: 'longtask', buffered: true });
    });
    await page.coverage.startCSSCoverage();
    await page.coverage.startJSCoverage({ resetOnNavigation: false });
    await page.goto(base + p, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    const m = await page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0];
        const fcp = performance.getEntriesByName('first-contentful-paint')[0];
        return { fcp: Math.round(fcp?.startTime || 0), lcp: Math.round(window.__m.lcp), cls: +window.__m.cls.toFixed(3),
            tbt: Math.round(window.__m.tbt), dcl: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd),
            dom: document.getElementsByTagName('*').length,
            imgNoSize: [...document.images].filter(i => !i.getAttribute('width') && !i.getAttribute('height') && !i.closest('[hidden]')).length };
    });
    const unused = list => {
        let total = 0, used = 0;
        for (const e of list) {
            if (!e.url.startsWith(base)) continue;
            total += e.text.length;
            for (const r of e.ranges) used += r.end - r.start;
        }
        return total ? Math.round(100 * (1 - used / total)) : 0;
    };
    const css = await page.coverage.stopCSSCoverage();
    const js = await page.coverage.stopJSCoverage();
    let jsTotal = 0, jsUsed = 0;
    for (const e of js) {
        if (!e.url.startsWith(base)) continue;
        jsTotal += e.source.length;
        // 블록 단위: count>0 인 범위에서 count==0 하위 범위를 뺀다(근사)
        const marks = new Uint8Array(e.source.length);
        for (const f of e.functions) for (const r of f.ranges) marks.fill(r.count > 0 ? 1 : 0, r.startOffset, r.endOffset);
        for (const v of marks) jsUsed += v;
    }
    await ctx.close();
    return { ...m, kb: Math.round(bytes / 1024), reqs, cssUnused: unused(css), jsUnused: jsTotal ? Math.round(100 * (1 - jsUsed / jsTotal)) : 0 };
}

async function perf(browser, base, mdFile) {
    const rows = [];
    const median = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
    for (const p of listPages()) {
        const runs = [];
        for (let i = 0; i < 3; i++) runs.push(await perfOne(browser, base, p));
        const pick = k => median(runs.map(r => r[k]));
        const row = { page: p, ...runs[0], fcp: pick('fcp'), lcp: pick('lcp'), cls: pick('cls'), tbt: pick('tbt'), dcl: pick('dcl') };
        rows.push(row);
        console.log(JSON.stringify(row));
    }
    if (mdFile) {
        const head = '| 페이지 | FCP | LCP | CLS | TBT(근사) | DCL | 전송 KB | 요청 | DOM 수 | 미사용 CSS | 미사용 JS | 크기 없는 이미지 |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|\n';
        const body = rows.map(r => `| ${r.page} | ${r.fcp} | ${r.lcp} | ${r.cls} | ${r.tbt} | ${r.dcl} | ${r.kb} | ${r.reqs} | ${r.dom} | ${r.cssUnused}% | ${r.jsUnused}% | ${r.imgNoSize} |`).join('\n');
        fs.writeFileSync(mdFile, head + body + '\n');
        console.log('표 저장: ' + mdFile);
    }
}

/* ---------- why: 전송량을 종류별로 나누고, 레이아웃 흔들림을 일으킨 요소를 적는다 ---------- */
async function why(browser, base) {
    for (const p of listPages()) {
        const ctx = await browser.newContext({ viewport: VIEWPORTS.m, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
        await blockExternal(ctx, base);
        const page = await ctx.newPage();
        const cdp = await ctx.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
        const meta = {}, kinds = {}, big = [];
        cdp.on('Network.responseReceived', e => { meta[e.requestId] = [e.type, e.response.url]; });
        cdp.on('Network.loadingFinished', e => {
            const [t, u] = meta[e.requestId] || ['?', '?'];
            const k = t + (u.startsWith(base) ? '' : '(외부)');
            kinds[k] = (kinds[k] || 0) + e.encodedDataLength;
            big.push([e.encodedDataLength, u.replace(base, '')]);
        });
        await page.addInitScript(() => {
            window.__s = [];
            const name = n => !n ? '?' : n.nodeName.toLowerCase() + (n.id ? '#' + n.id : '') +
                (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
            new PerformanceObserver(l => {
                for (const e of l.getEntries()) if (!e.hadRecentInput && e.value >= 0.005)
                    window.__s.push({ v: +e.value.toFixed(3), t: Math.round(e.startTime), src: e.sources.map(s => name(s.node)).slice(0, 3) });
            }).observe({ type: 'layout-shift', buffered: true });
            window.__lcp = null;
            new PerformanceObserver(l => {
                for (const e of l.getEntries()) window.__lcp = { t: Math.round(e.startTime), el: name(e.element), url: (e.url || '').replace(location.origin, '').slice(0, 80), size: e.size };
            }).observe({ type: 'largest-contentful-paint', buffered: true });
        });
        await page.goto(base + p, { waitUntil: 'load', timeout: 60000 });
        await page.waitForTimeout(1500);
        const shifts = await page.evaluate(() => window.__s);
        const lcp = await page.evaluate(() => window.__lcp);
        // 첫 화면(844px) 밖인데 처음부터 받은 이미지
        const eager = await page.evaluate(() => [...document.images]
            .filter(i => i.loading !== 'lazy' && i.complete && i.naturalWidth && i.getBoundingClientRect().top > innerHeight)
            .map(i => (i.currentSrc || i.src).replace(location.origin, '').slice(0, 60)));
        console.log(`## ${p}  ` + Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}=${Math.round(v / 1024)}K`).join(' '));
        console.log('   큰 파일: ' + big.sort((a, b) => b[0] - a[0]).slice(0, 5).map(([n, u]) => `${Math.round(n / 1024)}K ${u.slice(0, 70)}`).join(' | '));
        for (const s of shifts) console.log(`   흔들림 ${s.v} @${s.t}ms ← ${s.src.join(', ')}`);
        if (lcp) console.log(`   LCP ${lcp.t}ms ← ${lcp.el} ${lcp.url} (넓이 ${lcp.size})`);
        if (eager.length) console.log(`   첫 화면 밖인데 바로 받은 이미지 ${eager.length}개: ${eager.slice(0, 4).join(' | ')}`);
        await ctx.close();
    }
}

/* ---------- layout ---------- */
/* 2026-12-08 PC 화면 버그 세 건(#1214 버튼 32px 어긋남, #1215 그림 잘림·창 끝까지 넘침, #1216 4+2 빈칸)이
   smoke(넘침·오류)에는 안 잡혀 만든 검사. 같은 유형을 숫자로 잡는다. */
async function layout(browser, base) {
    const problems = [], hints = [];
    // 폭마다 따로 문맥을 열어 네 폭을 동시에 잰다. 한 폭씩 돌리면 약 250초 걸렸다(2026-12-10).
    // 결과는 폭 순서대로 모아 출력 순서를 예전과 같게 둔다.
    const perWidth = await pool([390, 1024, 1280, 1920], async width => {
        const bad = [], hint = [];
        const ctx = await browser.newContext({ viewport: { width, height: 900 } });
        await blockExternal(ctx, base);
        const page = await ctx.newPage();
        for (const p of listPages().filter(p => !p.startsWith('jubo/'))) {
            await page.goto(base + p, { waitUntil: 'load' });
            await page.addStyleTag({ content: FREEZE_CSS });
            await settle(page);
            const r = await page.evaluate(() => {
                const out = { bad: [], hint: [] };
                const box = e => e.getBoundingClientRect();
                const hero = document.querySelector('.home .hero, .page-hero');
                const img = hero?.querySelector('img');
                if (img?.naturalWidth) {
                    const b = box(img), s = getComputedStyle(img);
                    const shown = s.objectFit === 'cover' ? Math.min(1, (b.width / b.height) / (img.naturalWidth / img.naturalHeight)) : 1;
                    if (shown < 0.98) out.bad.push(`히어로 그림 가로 ${Math.round(shown * 100)}%만 보임`);
                    // 본문 선 = 쪽에서 가장 넓은 본문 칸의 오른쪽(읽기용으로 좁힌 칸은 기준이 아니다)
                    const lines = [...document.querySelectorAll('main .section .container')].map(c => box(c).right).filter(x => x > 0);
                    const line = lines.length ? Math.max(...lines) : 0;
                    if (innerWidth >= 800 && line && b.right > line + 2)
                        out.bad.push(`히어로 그림 오른쪽 ${Math.round(b.right)} > 본문 선 ${Math.round(line)}`);
                }
                const h1 = hero?.querySelector('h1'), btn = hero?.querySelector('.home-actions a, .btn-next');
                if (innerWidth >= 800 && h1 && btn && getComputedStyle(h1).textAlign !== 'center') {
                    const d = Math.round(box(btn).left - box(h1).left);
                    if (Math.abs(d) > 2) out.bad.push(`히어로 제목과 버튼 왼쪽 선 ${d}px 차이`);
                }
                for (const g of document.querySelectorAll('main *')) {
                    const s = getComputedStyle(g);
                    if (!s.display.includes('grid')) continue;
                    const kids = [...g.children].filter(k => box(k).height > 2 && getComputedStyle(k).position === 'static');
                    if (kids.length < 3) continue;
                    const rows = new Map();
                    kids.forEach(k => { const t = Math.round(box(k).top); rows.set(t, (rows.get(t) || 0) + 1); });
                    const n = [...rows.values()];
                    if (n.length > 1 && n[0] >= 3 && n.at(-1) <= n[0] / 2)
                        out.hint.push(`격자 ${g.id ? '#' + g.id : g.className.split(' ')[0]} 줄당 ${n.join('+')}`);
                }
                return out;
            });
            r.bad.forEach(m => bad.push(`${width} ${p}: ${m}`));
            r.hint.forEach(m => hint.push(`${width} ${p}: ${m}`));
        }
        await ctx.close();
        return { bad, hint };
    }, 4);
    for (const w of perWidth) { problems.push(...w.bad); hints.push(...w.hint); }
    problems.forEach(m => console.log('✗ ' + m));
    [...new Set(hints)].forEach(m => console.log('? ' + m));
    return problems;
}

/* ---------- main ---------- */
const server = await startServer(ROOT);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await launchBrowser(pw);
let code = 0;
try {
    if (cmd === 'smoke') {
        const problems = await smoke(browser, base);
        console.log(problems.length ? `문제 ${problems.length}건` : '문제 없음');
        code = problems.length ? 1 : 0;
    } else if (cmd === 'shots') {
        if (!rest[0]) throw new Error('저장 폴더를 주세요');
        await shots(browser, base, path.resolve(rest[0]));
    } else if (cmd === 'compare') {
        if (!rest[1]) throw new Error('기준 폴더와 비교 폴더를 주세요');
        code = (await compare(browser, path.resolve(rest[0]), path.resolve(rest[1]), rest[2] && path.resolve(rest[2]))) ? 1 : 0;
    } else if (cmd === 'layout') {
        const problems = await layout(browser, base);
        console.log(problems.length ? `배치 문제 ${problems.length}건` : '배치 문제 없음(? 후보는 화면을 보고 판단)');
        code = problems.length ? 1 : 0;
    } else if (cmd === 'why') {
        await why(browser, base);
    } else if (cmd === 'perf') {
        await perf(browser, base, rest[0] && path.resolve(rest[0]));
    } else {
        console.log('사용법: node scripts/site-check.mjs smoke | layout | why | shots <폴더> | compare <기준> <비교> [차이폴더] | perf [md]');
        code = 2;
    }
} finally {
    await browser.close();
    server.close();
}
process.exit(code);
