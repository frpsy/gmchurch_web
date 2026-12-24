"""순서지(jubo/) 사용성 점검: 아이폰 화면(WebKit)에서 모든 순서를 실제로 눌러 본다.

    python ux_check.py <저장소 경로> [YYYYMMDD ...]   # 날짜를 빼면 전부

보는 것: 화면 오류·없는 파일·깨진 그림, 가로 넘침, 44px보다 작은 누르는 곳, 「다음」으로 끝까지 가기,
뒤로 가기, 새로고침 뒤 자리, 펼쳐 읽기, 소식 바로 가기, 글자 크기 창, 악보 창, 마구 누르기.
Playwright(WebKit)가 있는 Python으로 돌린다. 문제가 있으면 종료 코드 1이다.
"""
import json, mimetypes, os, random, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

U = 'http://t.test/jubo/?date='
WIDE = """()=>{const b=document.documentElement.clientWidth;return [...document.querySelectorAll('body *')].filter(e=>e.getClientRects().length&&!e.closest('.sr,dialog')&&e.getBoundingClientRect().right>b+1).map(e=>e.className||e.tagName).slice(0,3)}"""
# .cpy·.jmp는 보이는 크기는 작지만 ::after로 위아래 8px씩 더 눌린다. 글 속 링크는 뺀다
SMALL = """()=>[...document.querySelectorAll('button,.item>a,.go-row,.btn,.tab,.quick a')].filter(e=>e.getClientRects().length&&!e.matches('.cpy')&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>(e.id||e.className)+e.offsetWidth+'x'+e.offsetHeight).slice(0,3)"""

# 「크게」 표지가 악보 그림 위에 얹히면 음표와 가사를 가린다
COVER = """()=>[...document.querySelectorAll('.score')].filter(s=>s.getClientRects().length&&s.querySelector('.zm').getBoundingClientRect().top<Math.max(...[...s.querySelectorAll('img')].map(i=>i.getBoundingClientRect().bottom))-1).map(s=>s.dataset.title)"""


def run(job):
    from playwright.sync_api import sync_playwright
    root, date, width, size, dark = job
    bad = []
    tag = f'{date} {width}px 글자{size}{" 어두움" if dark else ""}'
    ok = lambda c, m: None if c else bad.append(f'{tag}: {m}')

    def serve(r):
        u = r.request.url.split('?')[0].split('#')[0]
        if not u.startswith('http://t.test/'):
            return r.abort()
        f = os.path.join(root, u[14:])
        f = os.path.join(f, 'index.html') if f.endswith('/') else f
        if os.path.isfile(f):
            r.fulfill(path=f, content_type=mimetypes.guess_type(f)[0] or 'text/plain')
        else:
            bad.append(f'{tag}: 없는 파일 {u[14:]}')
            r.fulfill(status=404, body='')

    with sync_playwright() as p:
        br = p.webkit.launch()
        cx = br.new_context(viewport={'width': width, 'height': 660}, has_touch=True, is_mobile=True, color_scheme='dark' if dark else 'light')
        cx.add_init_script(f"try{{localStorage.getItem('jubo-size')||localStorage.setItem('jubo-size','{size}')}}catch{{}}")
        pg = cx.new_page()
        pg.set_default_timeout(8000)
        pg.route('**/*', serve)
        pg.on('pageerror', lambda e: bad.append(f'{tag}: 오류 {str(e)[:120]}'))
        w = pg.wait_for_timeout
        js = pg.evaluate
        view = lambda: js('document.documentElement.dataset.view')

        def open_page(h=''):
            pg.goto('about:blank')
            pg.goto(U + date + h)
            pg.wait_for_selector('#ctaMain', state='attached')
            pg.wait_for_function("document.querySelector('.item')&&[...document.images].filter(i=>i.getAttribute('src')).every(i=>i.complete)")
            w(450)

        def look(where):
            ok(not (x := js(WIDE)), f'{where} 가로 넘침 {x}')
            ok(not (x := js(SMALL)), f'{where} 누르는 곳이 작음 {x}')
            ok(not (x := js(COVER)), f'{where} 「크게」가 악보를 가림 {x}')

        try:
            open_page()
            look('첫 화면')
            # 스크롤로 주소창이 접혀 화면이 길어져도 첫 화면의 크기는 그대로여야 한다
            size_of = "(()=>{const h=document.getElementById('home'),i=h.querySelector('.cover img');return [i?i.offsetHeight:0,h.offsetHeight]})()"
            before = js(size_of)
            pg.set_viewport_size({'width': width, 'height': 860}); w(150)
            ok(js(size_of) == before, f'화면 높이가 바뀌면 첫 화면이 출렁임 {before}→{js(size_of)}')
            pg.set_viewport_size({'width': width, 'height': 660}); w(100)
            broken = js("[...document.images].filter(i=>i.getAttribute('src')&&!i.naturalWidth).map(i=>i.src)")
            ok(not broken, f'깨진 그림 {broken}')
            ok('준비 중' not in js("document.getElementById('app').textContent"), '「준비 중」 문구')
            # 목록 → 첫 순서 → 「다음」으로 끝까지
            pg.tap('#ctaMain'); w(400)
            look('예배 순서')
            n = js("document.querySelectorAll('.item').length")
            pg.tap('.item > a'); w(400)
            for i in range(1, n + 1):
                ok(f'{i}/{n}' in pg.inner_text('#navTitle'), f'{i}번째 순서로 못 감')
                look(f'{i}번째 순서')
                ok(js('scrollY') == 0, f'{i}번째 순서가 맨 위에서 열리지 않음')
                # 앞의 셋은 손가락으로, 나머지는 빠르게 넘긴다(누름 막기 350ms는 손가락 누름에만 걸린다)
                if i <= 3 or i == n:
                    w(360); pg.tap('#ctaMain'); w(370)
                else:
                    js("document.getElementById('ctaMain').click()"); w(40)
            ok(view() == 'home' and '예배 순서' in pg.inner_text('#ctaMain'), '끝까지 본 뒤 첫 화면이 아님')
            # 하나 보고 뒤로 가면 목록의 그 줄, 새로고침해도 그 순서
            pg.tap('#ctaMain'); w(400)
            js("document.querySelectorAll('.item > a')[4].click()"); w(400)
            pg.reload(); w(700)
            ok(f'5/{n}' in pg.inner_text('#navTitle'), '새로고침 뒤 다른 순서')
            pg.tap('#navBack'); w(400)
            ok(view() == 'order' and js("document.querySelector('.item.now')?.dataset.n") == '5', '뒤로 갔을 때 읽던 줄 표시 없음')
            # 펼쳐 읽기: 모두 보이고, 새로고침해도 같은 자리
            pg.tap('#flowBtn'); w(500)
            look('펼쳐 읽기')
            ok(js("[...document.querySelectorAll('#order .item > .body')].every(b=>b.offsetHeight>10)"), '펼치지 않은 본문이 있음')
            js("()=>{const e=document.querySelectorAll('.item')[8];scrollTo(0,scrollY+e.getBoundingClientRect().top-140)}"); w(300)
            top = "document.querySelectorAll('.item')[8].getBoundingClientRect().top"
            a = js(top)
            pg.reload(); w(1500)
            ok(abs(js(top) - a) < 6, f'새로고침 뒤 펼쳐 읽던 자리가 밀림 {a:.0f}→{js(top):.0f}')
            # 악보 창과 글자 크기 창: 뒤로 가면 창만 닫힌다
            if js("!!document.querySelector('#order .score')"):
                js("document.querySelector('#order .score').click()"); w(300)
                pg.go_back(); w(400)
                ok(view() == 'order' and not js("!!document.querySelector('dialog[open]')"), '악보 창에서 뒤로 가기')
            pg.tap('#navSize'); w(300)
            pg.tap('#sizeSeg [data-size="2"]'); w(200)
            pg.tap('#sheetClose'); w(200)
            look('아주 크게 펼쳐 읽기')
            pg.tap('#flowBtn'); w(300)
            if js("!!document.querySelector('.tab[href=\"#news\"]')"):
                js("document.querySelector('.tab[href=\"#news\"]').click()"); w(400)
                t = js("document.getElementById('h-news').getBoundingClientRect().top")
                ok(view() == 'home' and 0 <= t < 300, f'소식 바로 가기 {t}')
            # 마구 누르기: 어떤 순서로 눌러도 빈 화면이나 오류가 없어야 한다
            rnd = random.Random(int(date) + width)
            for _ in range(40):
                els = [e for e in pg.query_selector_all('dialog[open] button, #cta button, #nav button, #home a[href^="#"], .tab, .item > a, .score') if e.is_visible()]
                if js("!!document.querySelector('dialog[open]')"):
                    els = [e for e in pg.query_selector_all('dialog[open] button:not(#shareBtn)') if e.is_visible()]
                if rnd.random() < .15:
                    js('history.state?.inApp&&history.back()')
                elif els:
                    rnd.choice(els).evaluate('e=>e.click()')
                w(rnd.choice([20, 60, 150]))
                ok(js("['home','order','item'].filter(i=>!document.getElementById(i).hidden).length") == 1, '화면이 하나가 아님')
                ok(js("document.getElementById('app').innerText.trim().length") > 2, '빈 화면')
        except Exception as e:
            bad.append(f'{tag}: 멈춤 {str(e)[:200]}')
        br.close()
    return tag, sorted(set(bad))


if __name__ == '__main__':
    root = str(Path(sys.argv[1]).resolve())
    dates = sys.argv[2:] or json.load(open(f'{root}/data/jubo/index.json'))['dates']
    jobs = [(root, d, 390, 0, i % 2 == 1) for i, d in enumerate(dates)]
    jobs += [(root, d, wd, sz, False) for d in dates[:3] for wd, sz in ((320, 2), (360, 1))]
    failed = 0
    with ProcessPoolExecutor(min(6, os.cpu_count() or 4)) as ex:
        for tag, bad in ex.map(run, jobs):
            print('✓' if not bad else '✗', tag, *(['\n   ' + b for b in bad[:8]]))
            failed += bool(bad)
    print('문제 없음' if not failed else f'{failed}개에서 문제')
    sys.exit(bool(failed))
