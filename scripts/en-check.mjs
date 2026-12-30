#!/usr/bin/env node
/* 영어 화면에 남은 한국어를 찾는다(2026-12-31).
 * 모든 쪽을 영어로 열고, 메뉴·단추·달력까지 눌러 본 뒤 i18n-en.js가 사전에서 못 찾은 문장을 모은다.
 * 절기와 새 성당 안내는 날짜에 따라 바뀌므로 여러 날짜로 연다.
 * 설교·주보·언론보도·영상 제목·매일 대도는 한국어 원문이라 결과에서 뺀다(RAW).
 *
 * 사용: node scripts/en-check.mjs [쪽 이름…] [--json 파일]   빠진 문장이 있으면 종료 코드 1 */
import fs from 'node:fs';
import { loadPlaywright, launchBrowser, startServer, blockExternal, pool } from './lib/pw-harness.mjs';

const RAW = '.sermon-reading-text > :not(.sermon-reading-footer), .sermon-toc li, #sermon-title, .sermon-pager-title, .reading-contents-list, .reading-contents-source, .sermon-card-quote, .sermon-card-title, .sermon-row-title, .shorts-card-title, .shorts-card-desc, .shorts-all, .news-post, .press-link, .press-summary, .video-title, .video-desc, .weekly-prayer dl, #recent-sermon-content';
const DATES = ['', '2027-01-06', '2027-01-12', '2027-01-26', '2027-02-20', '2027-03-23', '2027-04-10', '2027-05-18', '2027-07-10', '2027-09-12', '2027-11-30'];
const DATED = new Set(['index.html', 'worship.html', 'sundays.html', 'visit.html', 'faq.html', 'about.html', 'children.html', 'hopecenter.html', 'smallgroup.html', 'community.html']);

const args = process.argv.slice(2);
const at = args.indexOf('--json');
const out = at >= 0 ? args.splice(at, 2)[1] : null;
const root = new URL('..', import.meta.url).pathname;
const pages = (args.length ? args : fs.readdirSync(root).filter(f => f.endsWith('.html') && !/^(google|sermon-)/.test(f)));
const jobs = pages.flatMap(page => (DATED.has(page) ? DATES : ['']).map(date => ({ page, date })));

const server = await startServer(root);
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await launchBrowser(await loadPlaywright());
const found = new Map();
const errors = [];
await pool(jobs, async ({ page: file, date }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US', timezoneId: 'Asia/Seoul' });
    await blockExternal(ctx, base);
    await ctx.addInitScript(() => { try { localStorage.setItem('gm-lang', 'en'); } catch { /* 지도 틀 */ } });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`${file} ${date}: ${e.message}`));
    if (date) await page.clock.setFixedTime(new Date(`${date}T10:00:00+09:00`));
    await page.goto(`${base}/${file}`, { waitUntil: 'load' });
    await page.waitForTimeout(600);
    await page.evaluate(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms));
        document.querySelector('#nav-menu-trigger')?.click();
        await wait(150);
        document.querySelector('.menu-overlay-close')?.click();
        for (const b of [...document.querySelectorAll('main button')].slice(0, 60)) {
            if (b.closest('.lit-cal-wrap') || /copy|share/.test(b.className)) continue;
            b.click(); await wait(20);
            document.querySelector('dialog[open] button, .is-open [data-close]')?.click();
        }
        for (let i = 0; i < 12; i++) { document.querySelector('.lit-cal-wrap button:last-of-type, .lit-cal-nav:last-of-type')?.click(); await wait(60); }
    }).catch(() => {});
    await page.waitForTimeout(200);
    const missed = await page.evaluate(raw => {
        const rawText = [...document.querySelectorAll(raw)].map(e => e.textContent.replace(/[\u2060\u200b]/g, '').replace(/\s+/g, '')).join('\n');
        const rawAttr = new Set([...document.querySelectorAll(raw)].flatMap(e => [...e.querySelectorAll('*')]).flatMap(e => ['alt', 'aria-label', 'title', 'data-label'].map(a => e.getAttribute(a)).filter(Boolean)));
        return [...GmEn.missed].filter(([k]) => !rawText.includes(k.replace(/<\/?\d+>|\s/g, '')) && !rawAttr.has(k));
    }, RAW);
    for (const [key, where] of missed) {
        if (!found.has(key)) found.set(key, { key, where, page: file, date });
    }
    await ctx.close();
}, 8);
await browser.close();
server.close?.();
const list = [...found.values()];
if (out) fs.writeFileSync(out, JSON.stringify(list, null, 1));
else list.forEach(m => console.log(`${m.page}${m.date ? `(${m.date})` : ''} #${m.where}: ${m.key}`));
errors.forEach(e => console.log('오류', e));
console.log(`연 화면 ${jobs.length}곳 · 남은 한국어 문장 ${list.length}개 · 오류 ${errors.length}건`);
process.exit(list.length || errors.length ? 1 : 0);
