#!/usr/bin/env node
// 정렬 점검(수동): 각 페이지를 PC·휴대폰 폭으로 렌더링해 「가운데 정렬 여러 줄」 글을 센다.
// 규칙은 docs/dev-guide.md 「정렬」 절. 첫 화면(히어로)과 페이지 끝 「다음 걸음」·푸터는 세지 않는다.
//
// 사용: node scripts/audit-alignment.js [--list] [--base https://…]
//   서버는 스스로 띄운다(빈 포트, 외부 요청 차단). --base를 주면 그 주소(배포 사이트 등)를 잰다.
//   Playwright는 PW_MODULE(옛 이름 PLAYWRIGHT_MODULE) 또는 영구 설치 경로에서 찾는다(scripts/lib/pw-harness.mjs).
//   ALIGN_CONCURRENCY로 동시에 여는 페이지 수를 조절한다(기본 4).
// 「세 줄+」이 0이어야 한다(가운데 글은 휴대폰에서 두 줄까지).
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { loadPlaywright, launchBrowser, listPages, startServer, blockExternal, pool } from './lib/pw-harness.mjs';

const pw = loadPlaywright();
const args = process.argv.slice(2);
const baseArg = args.includes('--base') ? args[args.indexOf('--base') + 1] : null;
const list = args.includes('--list');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const pages = listPages(root, { jubo: false });
const widths = [['PC', 1280], ['휴대폰', 390]];
const CONCURRENCY = Math.max(1, Number(process.env.ALIGN_CONCURRENCY) || 4);

function measure() {
  const EXCLUDE = '.hero, [class*="-hero"], .page-hero, [class*="next-step"], .cta, footer, nav, header, .site-header, .sermon-body, .sermon-text';
  const out = [];
  document.querySelectorAll('main h1, main h2, main h3, main h4, main p, main li, main dd, main blockquote, main figcaption').forEach((el) => {
    if (el.closest(EXCLUDE)) return;
    if (el.querySelector('p, li, h2, h3')) return;
    const cs = getComputedStyle(el);
    if (cs.textAlign !== 'center') return;
    const r = el.getBoundingClientRect();
    if (!r.height || cs.display === 'none' || cs.visibility === 'hidden') return;
    const text = el.textContent.trim().replace(/\s+/g, ' ');
    if (!text) return;
    // 출처(cite)처럼 따로 줄을 차지하는 블록은 본문 줄 수에 넣지 않는다.
    const rects = [];
    el.childNodes.forEach((n) => {
      if (n.nodeType === 1 && n.tagName === 'CITE') return;
      const range = document.createRange();
      range.selectNode(n);
      rects.push(...range.getClientRects());
    });
    const tops = new Set(rects.filter((b) => b.width > 1).map((b) => Math.round(b.top)));
    const lines = tops.size;
    if (lines >= 2) out.push({ lines, cls: el.className || el.tagName.toLowerCase(), text: text.slice(0, 40) });
  });
  return out;
}

const server = baseArg ? null : await startServer(root);
const base = baseArg ? baseArg.replace(/\/$/, '') + '/' : `http://127.0.0.1:${server.address().port}/`;
const browser = await launchBrowser(pw);
let bad = 0;
try {
  const rows = await pool(pages, async (file) => {
    const cells = [];
    const details = [];
    let three = 0;
    for (const [label, width] of widths) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 } });
      if (!baseArg) await blockExternal(ctx, base);
      const page = await ctx.newPage();
      let found;
      try {
        await page.goto(base + file, { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts?.ready);
        await page.waitForTimeout(300);
        found = await page.evaluate(measure);
      } catch (err) {
        // 못 잰 쪽을 0건으로 넘기지 않는다: 실패로 센다
        await ctx.close();
        cells.push('오류');
        details.push(`  - ${label} 측정 실패: ${String(err.message).split('\n')[0]}`);
        three += 1;
        continue;
      }
      await ctx.close();
      const t = found.filter((f) => f.lines >= 3);
      three += t.length;
      cells.push(`${found.length - t.length} / ${t.length}`);
      for (const f of found) details.push(`  - ${label} ${f.lines}줄 .${String(f.cls).split(' ')[0]} 「${f.text}」`);
    }
    return { file, cells, details, three };
  }, CONCURRENCY);
  console.log('| 페이지 | PC 두 줄 / 세 줄+ | 휴대폰 두 줄 / 세 줄+ |\n|---|---|---|');
  for (const r of rows) {
    bad += r.three;
    console.log(`| ${r.file} | ${r.cells.join(' | ')} |`);
    if (list && r.details.length) console.log(r.details.join('\n'));
  }
} finally {
  await browser.close();
  server?.close();
}
console.log(`\n가운데 세 줄 이상(측정 실패 포함): ${bad}건`);
process.exit(bad ? 1 : 0);
