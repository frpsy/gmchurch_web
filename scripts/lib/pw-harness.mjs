/*
 * 브라우저 점검 스크립트 공용 부품(site-check.mjs, audit-alignment.js).
 * - loadPlaywright: 저장소에는 Playwright를 두지 않는다. PW_MODULE(또는 옛 이름 PLAYWRIGHT_MODULE),
 *   그다음 일반 require, 마지막으로 이 기기의 영구 설치 경로를 찾는다. 매번 새로 설치하지 않는다.
 * - startServer: 저장소 폴더를 빈 포트로 내보내는 정적 서버. 글자 파일은 GitHub Pages처럼 gzip으로 보낸다.
 * - blockExternal, pool, listPages: 외부 요청 차단, n개 동시 실행, 점검 대상 페이지 목록.
 */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/* 이 기기에 오래 두고 쓰는 설치 경로(~/.claude/tools/pw/env.sh와 같은 곳) */
const PERSISTENT = path.join(os.homedir(), '.local/share/hwp2img/node_modules/playwright');

export function loadPlaywright() {
    const tries = [process.env.PW_MODULE, process.env.PLAYWRIGHT_MODULE, 'playwright', PERSISTENT].filter(Boolean);
    for (const id of tries) {
        try { return require(id); } catch { /* 다음 후보 */ }
    }
    console.error('Playwright를 찾지 못했습니다. PW_MODULE=<설치 경로>를 주세요(source ~/.claude/tools/pw/env.sh).');
    process.exit(2);
}

export function launchBrowser(pw) {
    return pw.chromium.launch(process.env.PW_EXECUTABLE ? { executablePath: process.env.PW_EXECUTABLE } : {});
}

export function listPages(root, { only = null, jubo = true } = {}) {
    const all = fs.readdirSync(root)
        .filter(f => f.endsWith('.html') && !/^google[0-9a-f]+\.html$/.test(f))
        .sort();
    if (jubo) all.push('jubo/index.html');
    return only ? all.filter(p => only.split(',').includes(p)) : all;
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
    '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };

export function startServer(root) {
    // 같은 파일을 여러 폭·여러 페이지가 거듭 받는다. 압축 결과를 파일 수정 시각과 함께 기억해
    // 요청마다 gzipSync로 서버를 막지 않는다(동시 점검에서 응답이 줄 서던 원인).
    const gzCache = new Map();
    const server = http.createServer((req, res) => {
        let p;
        try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); }
        catch { res.writeHead(400).end(); return; }
        if (p.endsWith('/')) p += 'index.html';
        const file = path.resolve(root, '.' + p);
        const rel = path.relative(root, file);
        if (rel.startsWith('..') || path.isAbsolute(rel)) { res.writeHead(403).end(); return; }
        fs.stat(file, (statErr, st) => {
            if (statErr || !st.isFile()) { res.writeHead(404).end('not found'); return; }
            const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
            const gzip = /text|javascript|json|svg|xml/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '');
            const hit = gzip && gzCache.get(file);
            if (hit && hit.mtime === st.mtimeMs) {
                res.writeHead(200, { 'content-type': type, 'content-encoding': 'gzip', vary: 'Accept-Encoding' });
                res.end(hit.buf);
                return;
            }
            fs.readFile(file, (err, buf) => {
                if (err) { res.writeHead(404).end('not found'); return; }
                if (!gzip) { res.writeHead(200, { 'content-type': type }); res.end(buf); return; }
                zlib.gzip(buf, { level: 6 }, (zErr, gz) => {
                    if (zErr) { res.writeHead(500).end(); return; }
                    gzCache.set(file, { mtime: st.mtimeMs, buf: gz });
                    res.writeHead(200, { 'content-type': type, 'content-encoding': 'gzip', vary: 'Accept-Encoding' });
                    res.end(gz);
                });
            });
        });
    });
    return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

/* 사이트의 화면 모드는 기기 설정(colorScheme)이 아니라 localStorage의 gm-theme로 켠다(2026-12-07).
   colorScheme만 바꾸면 「다크」 캡처가 라이트와 똑같이 찍힌다(2026-12-24에 발견). */
export const setTheme = (ctx, scheme) => ctx.addInitScript(t => {
    try { localStorage.setItem('gm-theme', t); } catch { /* 저장소가 없는 빈 문서 */ }
}, scheme);

/* 화면 모드를 쓰는 쪽이 정말 그 모드로 떴는지 확인한다. 다르면 점검이 통과하지 않게 멈춘다. */
export async function assertTheme(page, scheme) {
    const { uses, dark } = await page.evaluate(() => ({
        uses: [...document.scripts].some(s => s.textContent.includes('gm-theme')),
        dark: document.documentElement.dataset.theme === 'dark'
    }));
    if (uses && dark !== (scheme === 'dark')) throw new Error(`${page.url()}: ${scheme} 화면으로 바뀌지 않음`);
}

/* base 밖으로 나가는 요청은 모두 막는다(글꼴도 자체 제공). allowed는 예외 정규식 */
export async function blockExternal(ctx, base, allowed = /^$/) {
    await ctx.route('**/*', route => {
        const u = route.request().url();
        if (u.startsWith(base) || allowed.test(u) || u.startsWith('data:')) return route.continue();
        return route.abort('blockedbyclient');
    });
}

/* items를 n개씩 동시에 처리하고 결과는 원래 순서로 돌려준다 */
export async function pool(items, fn, n = 4) {
    const out = new Array(items.length);
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(Math.max(1, n), items.length) }, async () => {
        while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
    }));
    return out;
}
