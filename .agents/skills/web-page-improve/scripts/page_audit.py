#!/usr/bin/env python3
"""웹페이지 화면 점검: 가로 넘침, 글자 대비, 누름 크기, 가운데 정렬 긴 글, 대체 글, CLS, 오류.

  python3 page_audit.py --dir ./site [--pages index.html,about.html] [--shots out/]
  python3 page_audit.py --url https://example.com/ [--url ...] [--shots out/]

폭 320·390·1280, 라이트·다크. 결과는 후보 목록이다. 가상 요소로 넓힌 누름 영역은 재지 않는다. 사진·그라데이션 위 글자는 계산하지
않고 건수만 알린다. 실행에는 Python Playwright와 Chromium이 필요하다.
"""
import argparse, functools, http.server, json, pathlib, re, socketserver, sys, threading

MEASURE = r"""
() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', {willReadFrequently: true});
  const rgba = c => { cx.clearRect(0,0,1,1); cx.fillStyle = c; cx.fillRect(0,0,1,1);
    const d = cx.getImageData(0,0,1,1).data; return [d[0], d[1], d[2], d[3]/255]; };
  const over = (f, b) => [0,1,2].map(i => f[i]*f[3] + b[i]*(1-f[3])).concat(1);
  const lum = c => { const v = [0,1,2].map(i => { const x = c[i]/255;
    return x <= 0.04045 ? x/12.92 : ((x+0.055)/1.055)**2.4; });
    return 0.2126*v[0] + 0.7152*v[1] + 0.0722*v[2]; };
  const ratio = (a, b) => { const [h, l] = [lum(a), lum(b)].sort((x,y) => y-x); return (h+0.05)/(l+0.05); };
  const shown = el => { const r = el.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) return false;
    for (let n = el; n; n = n.parentElement) { const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; }
    return r.right > 0 && r.left < innerWidth; };
  const name = el => el.tagName.toLowerCase() + (el.id ? '#'+el.id : '') +
    (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0,2).join('.') : '');
  const text = el => (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g,' ').slice(0,30);
  const background = el => { const layers = [];
    for (let n = el; n; n = n.parentElement) { const s = getComputedStyle(n);
      if (s.backgroundImage !== 'none') return null;
      const c = rgba(s.backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] >= 1) break; }
    const dark = matchMedia('(prefers-color-scheme: dark)').matches &&
      getComputedStyle(document.documentElement).colorScheme.includes('dark');
    return layers.reduceRight((b, f) => over(f, b), dark ? [18,18,18,1] : [255,255,255,1]); };

  const contrast = []; let unmeasured = 0;
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg, script, style, [aria-hidden="true"], :disabled')) continue;
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    if (!shown(el)) continue;
    const s = getComputedStyle(el), bg = background(el);
    if (!bg) { unmeasured++; continue; }
    const size = parseFloat(s.fontSize), large = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700);
    const r = ratio(over(rgba(s.color), bg), bg);
    if (r < (large ? 3 : 4.5)) contrast.push(`${name(el)} ${r.toFixed(2)}:1 「${text(el)}」`);
  }
  const targets = [];
  for (const el of document.querySelectorAll('a[href], button, input:not([type=hidden]), select, summary, [role=button]')) {
    if (!shown(el)) continue;
    if (getComputedStyle(el).display === 'inline' && el.closest('p, li, dd, blockquote, figcaption')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 24 || r.height < 24) targets.push(`${name(el)} ${Math.round(r.width)}×${Math.round(r.height)} 「${text(el)}」`);
  }
  const centered = [];
  for (const el of document.querySelectorAll('h1,h2,h3,h4,p,li,dd,blockquote,figcaption')) {
    if (el.querySelector('p,li') || !shown(el) || getComputedStyle(el).textAlign !== 'center') continue;
    const range = document.createRange(); range.selectNodeContents(el);
    const lines = new Set([...range.getClientRects()].filter(b => b.width > 1).map(b => Math.round(b.top))).size;
    if (lines >= 3) centered.push(`${name(el)} ${lines}줄 「${text(el)}」`);
  }
  const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  const structure = [];
  if (!document.documentElement.lang) structure.push('html lang 없음');
  const h1 = document.querySelectorAll('h1').length; if (h1 !== 1) structure.push(`h1 ${h1}개`);
  for (const i of document.querySelectorAll('img:not([alt])')) structure.push(`alt 없음 ${i.getAttribute('src')}`);
  return {overflow: wide > 1 ? [`가로 ${wide}px 넘침`] : [], contrast, targets, centered, structure,
          unmeasured, cls: +(window.__cls || 0).toFixed(3)};
}
"""
CLS = """window.__cls = 0; try { new PerformanceObserver(l => { for (const e of l.getEntries())
  if (!e.hadRecentInput) window.__cls += e.value; }).observe({type:'layout-shift', buffered:true}); } catch (e) {}"""

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--dir'); ap.add_argument('--url', action='append', default=[])
    ap.add_argument('--pages'); ap.add_argument('--shots'); ap.add_argument('--json')
    a = ap.parse_args()
    urls = [(u, u) for u in a.url]
    if a.dir:
        root = pathlib.Path(a.dir).resolve()
        srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root)))
        srv.daemon_threads = True
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        pages = a.pages.split(',') if a.pages else sorted(p.name for p in root.glob('*.html') if not re.fullmatch(r'google[0-9a-f]+\.html', p.name))
        urls += [(p, f'http://127.0.0.1:{srv.server_address[1]}/{p}') for p in pages]
    if not urls: ap.error('--dir 또는 --url이 필요합니다')
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        sys.exit('Python Playwright가 없습니다: pip install playwright && playwright install chromium')
    shots = pathlib.Path(a.shots) if a.shots else None
    if shots: shots.mkdir(parents=True, exist_ok=True)
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for width in (320, 390, 1280):
            for scheme in ('light', 'dark'):
                ctx = browser.new_context(viewport={'width': width, 'height': 844 if width < 700 else 900},
                                          color_scheme=scheme, reduced_motion='reduce',
                                          is_mobile=width < 700, has_touch=width < 700)
                ctx.add_init_script(CLS)
                # 이 사이트의 화면 모드는 기기 설정이 아니라 gm-theme로 켠다
                ctx.add_init_script("try { localStorage.setItem('gm-theme', '%s') } catch {}" % scheme)
                for label, url in urls:
                    page = ctx.new_page(); errors = []
                    page.on('pageerror', lambda e: errors.append(str(e)[:120]))
                    row = {'page': label, 'width': width, 'scheme': scheme}
                    try:
                        res = page.goto(url, wait_until='load', timeout=30000)
                        page.wait_for_timeout(800)
                        row.update(page.evaluate(MEASURE)); row['errors'] = errors
                        if res and res.status >= 400: row['errors'].append(f'HTTP {res.status}')
                        if shots:
                            slug = re.sub(r'[^\w.-]+', '_', label)
                            page.screenshot(path=str(shots / f'{slug}-{width}-{scheme}.png'), full_page=True)
                    except Exception as e:
                        row['failed'] = str(e).splitlines()[0][:160]
                    results.append(row); page.close()
                ctx.close()
        browser.close()
    keys = ['overflow', 'contrast', 'targets', 'centered', 'structure', 'errors']
    print('| 페이지 | 폭·모드 | 넘침 | 대비 | 누름<24 | 가운데3줄+ | 구조 | 오류 | CLS | 대비 미측정 |')
    print('|---|---|---|---|---|---|---|---|---|---|')
    for r in results:
        if 'failed' in r:
            print(f"| {r['page']} | {r['width']} {r['scheme']} | 점검 실패: {r['failed']} |"); continue
        print(f"| {r['page']} | {r['width']} {r['scheme']} | " + ' | '.join(str(len(r[k])) for k in keys)
              + f" | {r['cls']} | {r['unmeasured']} |")
    seen = {}
    for r in results:
        for k in keys:
            for item in r.get(k, []):
                seen.setdefault((r['page'], k, item), []).append(f"{r['width']}{r['scheme'][0]}")
    print('\n## 상세 (l=라이트, d=다크)')
    for (pg, k, item), where in seen.items():
        print(f'- {pg} [{k}] {item} — {", ".join(where)}')
    if a.json: pathlib.Path(a.json).write_text(json.dumps(results, ensure_ascii=False, indent=1))
    if any('failed' in r for r in results): sys.exit(1)

if __name__ == '__main__':
    main()
