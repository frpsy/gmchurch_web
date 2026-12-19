// HWP/HWPX → 쪽별 JPG. 실행은 scripts/hwp2img/run.sh <입력.hwp> <출력폴더> [가로픽셀=1600] (설치까지 자동)
// 렌더러는 @rhwp/core(MIT). 파일은 밖으로 보내지 않고 이 컴퓨터의 Chromium 안에서만 그린다.
import { chromium } from 'playwright';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const [input, outDir, widthArg] = process.argv.slice(2);
if (!input || !outDir) {
  console.error('사용: node hwp2img.mjs <입력.hwp> <출력폴더> [가로픽셀]');
  process.exit(2);
}
const width = Number(widthArg || 1600);
const lib = path.join(path.dirname(fileURLToPath(import.meta.url)), 'node_modules/@rhwp/core');
const files = {
  '/rhwp.js': [readFileSync(path.join(lib, 'rhwp.js')), 'text/javascript'],
  '/rhwp_bg.wasm': [readFileSync(path.join(lib, 'rhwp_bg.wasm')), 'application/wasm'],
  '/doc.hwp': [readFileSync(input), 'application/octet-stream'],
  '/': [Buffer.from('<!doctype html><meta charset="utf-8"><body style="margin:0;background:#fff"></body>'), 'text/html'],
};

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  // 가상 주소만 허용하고 그 밖의 요청은 모두 끊는다.
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    const hit = url.host === 'hwp.local' && files[url.pathname];
    return hit ? route.fulfill({ body: hit[0], contentType: hit[1] }) : route.abort();
  });
  await page.goto('http://hwp.local/');
  const sizes = await page.evaluate(async () => {
    const ctx = document.createElement('canvas').getContext('2d');
    globalThis.measureTextWidth = (font, text) => { ctx.font = font; return ctx.measureText(text).width; };
    const m = await import('/rhwp.js');
    await m.default({ module_or_path: '/rhwp_bg.wasm' });
    const buf = new Uint8Array(await (await fetch('/doc.hwp')).arrayBuffer());
    globalThis.doc = new m.HwpDocument(buf);
    return Array.from({ length: doc.pageCount() }, (_, i) => JSON.parse(doc.getPageInfo(i)));
  });
  // 오타 수정판: HWP_REPLACE="틀린말=바른말,..." (원본 파일은 바꾸지 않는다)
  for (const pair of (process.env.HWP_REPLACE || '').split(',').filter(Boolean)) {
    const [from, to] = pair.split('=');
    const res = await page.evaluate(({ from, to }) => doc.replaceAll(from, to, true), { from, to });
    console.log(`치환 ${from} → ${to}: ${res}`);
  }
  mkdirSync(outDir, { recursive: true });
  for (let i = 0; i < sizes.length; i++) {
    const box = await page.evaluate(({ i, width }) => {
      document.body.innerHTML = doc.renderPageSvg(i);
      const svg = document.body.querySelector('svg');
      const w = parseFloat(svg.getAttribute('width'));
      const h = parseFloat(svg.getAttribute('height'));
      if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.setAttribute('width', width);
      svg.setAttribute('height', Math.round((width * h) / w));
      svg.style.display = 'block';

      // 렌더러는 칸 위로 걸친 글상자를 칸 경계에서 잘라 낸다(2026-12-05 「찬」이 「잔」으로 보임).
      // 한글 뷰어처럼 보이도록, 바깥 자르기 영역을 안쪽 글상자까지 넓힌다.
      const idOf = (g) => /#([^)"']+)/.exec(g.getAttribute('clip-path'))?.[1];
      const rectOf = (g) => svg.querySelector(`clipPath[id="${idOf(g)}"] rect`);
      const nums = (r) => ['x', 'y', 'width', 'height'].map((k) => Number(r.getAttribute(k)));
      for (const box of svg.querySelectorAll('g[clip-path*="textbox-clip"]')) {
        const [bx, by, bw, bh] = nums(rectOf(box));
        for (let g = box.parentElement.closest('g[clip-path]'); g; g = g.parentElement.closest('g[clip-path]')) {
          const r = rectOf(g);
          const [x, y, cw, ch] = nums(r);
          const left = Math.min(x, bx), top = Math.min(y, by);
          r.setAttribute('x', left);
          r.setAttribute('y', top);
          r.setAttribute('width', Math.max(x + cw, bx + bw) - left);
          r.setAttribute('height', Math.max(y + ch, by + bh) - top);
        }
      }
      // 재발 감시: 글자가 자르기 영역에 걸리면 알린다.
      const clipped = [];
      for (const t of svg.querySelectorAll('text')) {
        const size = parseFloat(t.getAttribute('font-size'));
        const base = parseFloat(t.getAttribute('y'));
        if (!size || Number.isNaN(base) || !t.textContent.trim()) continue;
        for (let g = t.closest('g[clip-path]'); g; g = g.parentElement.closest('g[clip-path]')) {
          const r = rectOf(g);
          if (!r) continue;
          const [, y, , ch] = nums(r);
          if (base - size * 0.8 < y - 0.5 || base > y + ch + 0.5) { clipped.push(t.textContent); break; }
        }
      }
      const text = JSON.parse(doc.getPageTextLayout(i)).runs.map((r) => r.text).join('\n');
      return { width, height: Math.round((width * h) / w), clipped: clipped.join(''), text };
    }, { i, width });
    await page.setViewportSize({ width: box.width, height: box.height });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const file = path.join(outDir, `page_${i + 1}.jpg`);
    writeFileSync(file, await page.screenshot({ type: 'jpeg', quality: 90 }));
    // 오타 검수는 그림이 아니라 이 글자 파일(HWP 원문)로 한다.
    writeFileSync(path.join(outDir, `page_${i + 1}.txt`), box.text);
    console.log(file, `${box.width}x${box.height}`);
    if (box.clipped) {
      console.error(`경고: ${i + 1}쪽에서 잘렸을 수 있는 글자 → ${box.clipped.slice(0, 80)}`);
      process.exitCode = 3;
    }
  }
} finally {
  await browser.close();
}
