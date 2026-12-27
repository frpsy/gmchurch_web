"""순서지(jubo/) 사용성 점검: 아이폰 화면(WebKit)에서 모든 순서를 실제로 눌러 본다.

    python ux_check.py <저장소 경로> [YYYYMMDD ...]   # 날짜를 빼면 전부

기본인 「한 번에 보기」와 설정에서 고르는 「순서별로 보기」를 차례로 본다.
보는 것: 화면 오류·없는 파일·깨진 그림, 가로 넘침, 44px보다 작은 누르는 곳, 「다음」으로 끝까지 가기,
뒤로 가기, 새로고침 뒤 자리, 「지금 순서」 표시, 소식 바로 가기, 글자 크기 창, 악보 창, 마구 누르기, 표지 양옆 빈칸.
가장 앞 날짜 하나로는 신호가 약할 때(글 자료·악보를 놓침)와 휴대폰을 눕혔을 때도 본다(weak).
Playwright(WebKit)가 있는 Python으로 돌린다. 문제가 있으면 종료 코드 1이다.
"""
import json, mimetypes, os, random, sys
from concurrent.futures import ProcessPoolExecutor
from itertools import chain
from pathlib import Path

U = 'http://t.test/jubo/?date='
# #ctaMain i는 단추 테두리를 도는 빛이다. 단추가 잘라 내므로(overflow:hidden) 넘쳐 보이지 않는다
WIDE = """()=>{const b=document.documentElement.clientWidth;return [...document.querySelectorAll('body *')].filter(e=>e.getClientRects().length&&!e.closest('.sr,dialog,.reel,#ctaMain i')&&e.getBoundingClientRect().right>b+1).map(e=>e.className||e.tagName).slice(0,3)}"""
# .cpy·.jmp는 보이는 크기는 작지만 ::after로 위아래 8px씩 더 눌린다. 글 속 링크는 뺀다
SMALL = """()=>[...document.querySelectorAll('button,.item>a,.go-row,.btn,.tab,.quick a,.now-row button')].filter(e=>e.getClientRects().length&&!e.matches('.cpy')&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>(e.id||e.className)+e.offsetWidth+'x'+e.offsetHeight).slice(0,3)"""

# 「크게」 표지가 악보 그림 위에 얹히면 음표와 가사를 가린다
COVER = """()=>[...document.querySelectorAll('.score')].filter(s=>s.getClientRects().length&&s.querySelector('.zm').getBoundingClientRect().top<Math.max(...[...s.querySelectorAll('img')].map(i=>i.getBoundingClientRect().bottom))-1).map(s=>s.dataset.title)"""


# 표지는 어떤 비율이든 카드 폭을 꽉 채운다
GAP = """()=>{const i=document.querySelector('.cover img');return i?Math.round(i.getBoundingClientRect().left-i.closest('.cover').getBoundingClientRect().left):0}"""


def weak(job):
    """신호가 약할 때: 한 번 놓친 것은 저절로 다시 받고, 끝내 못 받은 것은 사실대로 알리고, 연결되면 되살아난다."""
    from playwright.sync_api import sync_playwright
    root, date = job
    bad, tag = [], f'{date} 약한 신호·가로 화면'
    ok = lambda c, m: None if c else bad.append(f'{tag}: {m}')
    score = lambda f: f.startswith('data/') and f.endswith(('.png', '.jpg', '.webp')) and '-cover' not in f
    with sync_playwright() as p:
        br = p.webkit.launch()

        def open_page(lose, w=390, h=660, old=False):
            seen = {}

            def serve(r):
                u = r.request.url.split('?')[0].split('#')[0]
                if not u.startswith('http://t.test/'):
                    return r.abort()
                f = u[14:] + ('index.html' if u.endswith('/') else '')
                seen[f] = seen.get(f, 0) + 1
                path = os.path.join(root, f)
                if lose(f, seen[f]) or not os.path.isfile(path):
                    return r.abort()
                r.fulfill(path=path, content_type=mimetypes.guess_type(f)[0] or 'text/plain')
            # 저장해 둔 순서지(sw.js)가 끼어들지 않게 한다
            cx = br.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True, service_workers='block')
            if old:
                cx.add_init_script("""const has=CSS.supports.bind(CSS);CSS.supports=(...a)=>String(a[0]).includes('overflow-anchor')?false:has(...a);
                  document.addEventListener('DOMContentLoaded',()=>document.head.insertAdjacentHTML('beforeend','<style>*{overflow-anchor:none!important}</style>'))""")
            pg = cx.new_page()
            pg.on('pageerror', lambda e: bad.append(f'{tag}: 오류 {str(e)[:120]}'))
            pg.route('**/*', serve)
            pg.goto(U + date)
            pg.wait_for_selector('.item, #msg button', state='attached')
            return pg

        def until(pg, cond, ms=12000):
            try:
                pg.wait_for_function(cond, timeout=ms)
                return True
            except Exception:
                return False
        drawn = "[...document.querySelectorAll('.score img')].every(i=>i.complete&&i.naturalWidth)&&!document.querySelector('.score.bad')"
        try:
            pg = open_page(lambda f, n: n == 1 and (f.endswith('.json') or score(f)))
            ok(until(pg, "document.querySelector('.item')&&" + drawn), '한 번 놓친 악보를 다시 받지 않음')
            ok('못했습니다' not in pg.inner_text('#app'), '한 번 놓친 글 자료를 다시 받지 않음')
            pg.context.close()
            pg = open_page(lambda f, n: f in ('data/worship-order.json', 'data/bulletin-news.json', 'data/worship-texts/readings.json'))
            text = pg.inner_text('#app')
            ok('일부 내용을 불러오지 못했습니다' in text and '준비 중' not in text and '교회소식이 없습니다' not in text, '못 받은 글 자료를 사실대로 알리지 않음')
            pg.context.close()
            dead = [True]
            pg = open_page(lambda f, n: dead[0] and score(f))
            if pg.query_selector('.score'):
                ok(until(pg, "[...document.querySelectorAll('.score')].every(s=>s.matches('.bad'))"), '끝내 못 받은 악보를 알리지 않음')
                dead[0] = False
                pg.evaluate("document.querySelector('.score.bad')?.click()")
                ok(until(pg, "!document.querySelector('.score').matches('.bad')", 4000) and not pg.evaluate("!!document.querySelector('dialog[open]')"), '못 받은 악보를 눌러도 다시 받지 않음')
                pg.evaluate("dispatchEvent(new Event('online'))")
                ok(until(pg, drawn, 6000), '인터넷이 돌아와도 악보가 되살아나지 않음')
            pg.context.close()
            # 한 번에 보기: 자리를 스스로 지키지 못하는 옛 아이폰에서도, 위쪽 악보를 놓쳤다 다시 받거나 나눠 붙이는 동안 읽던 줄이 그대로다
            seen_line = []
            pg = open_page(lambda f, n: n < 3 and (score(f) or '-cover' in f), old=True)
            pg.evaluate("""()=>{const e=[...document.querySelectorAll('.item')],x=e[Math.floor(e.length*.6)];scrollTo(0,scrollY+x.getBoundingClientRect().top-200);window.__x=x}""")
            for _ in range(40):
                pg.wait_for_timeout(250); seen_line.append(round(pg.evaluate('__x.getBoundingClientRect().top')))
            ok(max(seen_line) - min(seen_line) <= 2, f'악보가 늦게 뜨는 동안 읽던 줄이 {max(seen_line) - min(seen_line)}px 밀림')
            ok(pg.evaluate(drawn), '두 번 놓친 악보가 되살아나지 않음')
            # 크게 본 채 휴대폰을 눕혔다 닫아도 그 악보로 돌아온다. 시계를 눌러 맨 위로 가면 「지금 순서」도 처음으로 돌아간다
            last = "[...document.querySelectorAll('#order .score')].at(-1)"
            if pg.query_selector('#order .score'):
                pg.evaluate(f"()=>{{const x={last};scrollTo(0,scrollY+x.getBoundingClientRect().top-200);x.click()}}"); pg.wait_for_timeout(300)
                pg.set_viewport_size({'width': 844, 'height': 340}); pg.wait_for_timeout(300)
                pg.tap('#viewerClose'); pg.wait_for_timeout(500)
                top = pg.evaluate(f"{last}.getBoundingClientRect().top")
                ok(150 < top < 250, f'악보를 크게 본 채 눕혔다 닫으면 그 악보가 {top:.0f}px로 밀림')
                pg.set_viewport_size({'width': 390, 'height': 660}); pg.wait_for_timeout(300)
            # 붙어 있는 악보는 이어서 열리고, 누른 악보가 맨 위에 온다. 크게 본 채 돌려도 보던 줄이 남는다(2026-12-26)
            if pg.evaluate("(()=>{const x=document.querySelector('#order .score + .score');x?.click();return !!x})()"):
                pg.wait_for_timeout(400)
                spot = "(()=>{const y=viewerBody.getBoundingClientRect().top,b=viewerPages.children[1]?.getBoundingClientRect();return b?(y-b.top)/b.height:9})()"
                ok(abs(pg.evaluate(spot)) < .02, '이어진 악보에서 누른 악보가 맨 위에 오지 않음')
                pg.tap('#viewerZoom'); pg.evaluate("viewerBody.scrollTop+=viewerPages.children[1].offsetHeight*.3"); pg.wait_for_timeout(300)
                was = pg.evaluate(spot)
                pg.set_viewport_size({'width': 844, 'height': 340}); pg.wait_for_timeout(400)
                ok(abs(pg.evaluate(spot) - was) < .03, f'크게 본 채 눕히면 보던 줄이 {was:.2f}에서 {pg.evaluate(spot):.2f}로 밀림')
                pg.set_viewport_size({'width': 390, 'height': 660}); pg.wait_for_timeout(300)
                pg.tap('#viewerClose'); pg.wait_for_timeout(400)
            pg.evaluate("document.querySelector('.tab[href=\"#part-3\"]')?.click()"); pg.wait_for_timeout(500)
            pg.evaluate('scrollTo(0,0)'); pg.wait_for_timeout(400)
            ok(pg.inner_text('#nowName') == '예배 순서', '맨 위로 돌아가도 지금 순서가 그대로 남음')
            pg.context.close()
            # 순서별로 보기: 악보를 한 번 놓쳤다가 다시 받은 뒤 인터넷이 끊겨도, 끝까지 넘기는 동안 악보가 다 보인다
            cut = [False]
            pg = open_page(lambda f, n: cut[0] or (n == 1 and score(f)))
            ok(until(pg, drawn), '다시 받은 악보가 다 뜨지 않음')
            cut[0] = True
            pg.evaluate("localStorage.setItem('jubo-guide2','1')")
            pg.tap('#viewBtn'); pg.wait_for_timeout(300); pg.tap('#modeSeg [data-mode="step"]'); pg.wait_for_timeout(500)
            gone = pg.evaluate("""async()=>{const n=document.querySelectorAll('.item').length,out=[];document.querySelector('.item > a').click();
              for(let i=1;i<=n;i++){await new Promise(r=>setTimeout(r,250));if([...document.querySelectorAll('#item img')].some(x=>!x.naturalWidth))out.push(i);document.getElementById('ctaMain').click()}return out}""")
            ok(not gone, f'인터넷이 끊기면 순서별로 보기에서 악보가 안 보임 {gone}')
            pg.context.close()
            pg = open_page(lambda f, n: False, 844, 340)
            high = pg.evaluate("document.querySelector('.tabs').offsetHeight")
            ok(high <= 80, f'눕혔을 때 위에 붙는 막대가 {high}px')
            ok(pg.evaluate('document.documentElement.scrollWidth') <= 844, '눕혔을 때 옆으로 밀림')
            # 설정 창: 눕혀도 위가 잘리지 않고, 열린 동안 뒤의 순서지가 밀리지 않는다(2026-12-26)
            pg.wait_for_timeout(400)  # 화면이 막 뜬 순간(0.35초)의 누름은 두 번 누름 방지로 받지 않는다
            pg.tap('#viewBtn'); pg.wait_for_timeout(500)
            top = pg.evaluate("Math.min(...[...document.querySelectorAll('#sheet h2,#sheet button')].map(e=>e.getBoundingClientRect().top))")
            ok(top >= 0, f'눕혔을 때 설정 창 위쪽이 {-top:.0f}px 잘림')
            ok(pg.evaluate("getComputedStyle(document.documentElement).overflowY") == 'hidden', '설정 창을 연 채 밀면 뒤의 순서지가 밀림')
            pg.tap('#sheetClose'); pg.wait_for_timeout(400)
            ok(pg.evaluate("getComputedStyle(document.documentElement).overflowY") != 'hidden', '설정 창을 닫아도 순서지가 밀리지 않음')
            # 돌려도 읽던 대목이 남고, 구역을 눌렀다가 뒤로 가면 읽던 자리로 돌아온다(2026-12-26)
            mid = "[...document.querySelectorAll('.item .tx,.item .plain')].find(x=>x.getClientRects().length&&x.getBoundingClientRect().bottom>130)"
            pg.set_viewport_size({'width': 390, 'height': 660}); pg.wait_for_timeout(500)
            pg.evaluate("()=>{const e=[...document.querySelectorAll('.item .tx')].at(-6);scrollTo(0,scrollY+e.getBoundingClientRect().top-140)}"); pg.wait_for_timeout(400)
            was = pg.evaluate(f"(()=>{{const e={mid};e.dataset.was=1;return e.getBoundingClientRect().top}})()")
            here = "document.querySelector('[data-was]').getBoundingClientRect().top"
            pg.set_viewport_size({'width': 844, 'height': 340}); pg.wait_for_timeout(600)
            now = pg.evaluate(here); ok(0 < now < 300, f'눕히니 읽던 글이 {was:.0f}px에서 {now:.0f}px로 밀림')
            pg.set_viewport_size({'width': 390, 'height': 660}); pg.wait_for_timeout(600)
            now = pg.evaluate(here); ok(abs(now - was) < 4, f'다시 세우니 읽던 글이 {was:.0f}px에서 {now:.0f}px로 밀림')
            pg.locator('.tab').last.tap(); pg.wait_for_timeout(400); pg.go_back(); pg.wait_for_timeout(500)
            ok('/jubo/' in pg.url, '구역을 누른 뒤 뒤로 가면 순서지가 닫힘')
            now = pg.evaluate(here) if '/jubo/' in pg.url else 9999
            ok(abs(now - was) < 4, f'구역을 누른 뒤 뒤로 가니 읽던 글이 {now:.0f}px에 있음')
            pg.evaluate("document.querySelector('.tab').click()"); pg.wait_for_timeout(400)
            ok(pg.inner_text('#nowName') == pg.inner_text('.item .lbl b'), f"첫 구역을 눌러도 지금 순서가 「{pg.inner_text('#nowName')}」")
        except Exception as e:
            bad.append(f'{tag}: 멈춤 {str(e)[:200]}')
        br.close()
    return tag, sorted(set(bad))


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
            ok(js('document.documentElement.scrollWidth') <= width, '화면이 옆으로 밀림')
            ok((g := js(GAP)) == 0, f'표지 양옆이 {g}px씩 빔')
            # 보는 방식 안내: 열자마자 첫 화면에 보이고, 고르거나 지나치기 전에는 다시 열어도 나온다
            shown = lambda: not js("document.getElementById('guide').hidden")
            ok(shown(), '처음 열었는데 보는 방식 안내가 없음')
            ok(js("document.querySelector('#guide .two').getBoundingClientRect().bottom<=innerHeight"), '보는 방식 안내가 첫 화면에 다 보이지 않음')
            open_page(); ok(shown(), '고르지 않았는데 다시 열면 안내가 없음')
            pg.tap('#guide [data-mode=step]'); w(250)
            ok(view() == 'order' and not shown(), '안내에서 순서별로 보기를 골라도 예배 순서로 가지 않음')
            js("localStorage.removeItem('jubo-view');sessionStorage.clear()"); open_page()
            ok(view() == 'all' and not shown(), '본 안내가 다시 나옴')
            # 스크롤로 주소창이 접혀 화면이 길어져도 첫 화면의 크기는 그대로여야 한다
            size_of = "(()=>{const h=document.getElementById('home'),i=h.querySelector('.cover img');return [i?i.offsetHeight:0,h.offsetHeight]})()"
            before = js(size_of)
            pg.set_viewport_size({'width': width, 'height': 860}); w(150)
            ok(js(size_of) == before, f'화면 높이가 바뀌면 첫 화면이 출렁임 {before}→{js(size_of)}')
            pg.set_viewport_size({'width': width, 'height': 660}); w(100)
            broken = js("[...document.images].filter(i=>i.getAttribute('src')&&!i.naturalWidth).map(i=>i.src)")
            ok(not broken, f'깨진 그림 {broken}')
            ok('준비 중' not in js("document.getElementById('app').textContent"), '「준비 중」 문구')
            # 한 번에 보기(기본): 열자마자 본문까지 모두 펼쳐져 있다
            n = js("document.querySelectorAll('.item:not(#newsRow)').length")
            ok(view() == 'all' and js("document.getElementById('cta').hidden"), '열었을 때 한 번에 보기가 아님')
            ok(js("[...document.querySelectorAll('.item > .body')].every(b=>b.offsetHeight>10)"), '펼치지 않은 본문이 있음')
            ok(js("!document.querySelector('.item > a[href]')"), '순서 이름이 눌림')
            # 순서마다 위쪽 표시가 이름·번호·구역까지 맞는지 본다
            wrong = js("""async()=>{const R=[...document.querySelectorAll('.item')],T=[...document.querySelectorAll('.tab')],n=R.filter(e=>e.id!=='newsRow').length,bad=[];
              for(const [i,e] of R.entries()){const h=document.querySelector('.tabs').offsetHeight;scrollTo(0,scrollY+e.getBoundingClientRect().top-h-(i?(innerHeight-h)*.3-10:20));const name=e.querySelector('.lbl b').textContent,part=e.closest('[data-part]').dataset.part.slice(5)-1;
              // 컴퓨터가 바쁘면 표시가 늦게 바뀐다. 맞을 때까지 최대 1.5초 기다린다
              const right=()=>{const t=T.findIndex(x=>x.getAttribute('aria-current'));return document.getElementById('nowName').textContent===name&&document.getElementById('nowNo').textContent===(i<n?`${i+1}/${n}`:'')&&t===part};
              const end=performance.now()+1500;do await new Promise(r=>setTimeout(r,60));while(!right()&&performance.now()<end);
              if(!right())bad.push(name)}return bad}""")
            ok(not wrong, f'「지금 순서」 표시가 다름 {wrong}')
            for i in range(js("document.querySelectorAll('.tab[href^=\"#part\"]').length")):
                pg.tap(f'.tab[href="#part-{i + 1}"]'); w(200)
                gap = js(f"document.getElementById('part-{i + 1}').getBoundingClientRect().top-document.querySelector('.tabs').getBoundingClientRect().bottom")
                ok(0 <= gap < 40 and js("document.querySelector('.tab[aria-current]').getAttribute('href')") == f'#part-{i + 1}', f'{i + 1}번째 구역으로 못 감 {gap}')
            # 글자 크기를 바꾸거나 새로고침해도 읽던 순서가 그대로다
            at9 = "()=>{const e=document.querySelectorAll('.item')[8];scrollTo(0,scrollY+e.getBoundingClientRect().top-140)}"
            top = "document.querySelectorAll('.item')[8].getBoundingClientRect().top"
            js(at9); w(300)
            a = js(top)
            pg.reload(); w(1200)
            for _ in range(15):  # 악보가 다 뜬 뒤 자리를 한 번 더 맞춘다. 최대 3초 기다린다
                if abs(js(top) - a) < 6: break
                w(200)
            b = js(top)
            ok(abs(b - a) < 6, f'새로고침 뒤 읽던 자리가 밀림 {a:.0f}→{b:.0f}')
            pg.tap('#nowSize'); w(300)
            pg.tap(f'#sizeSeg [data-size="{2 if size < 2 else 0}"]'); w(200)
            ok(abs(js(top) - a) < 6, f'글자 크기를 바꾸면 자리가 밀림 {a:.0f}→{js(top):.0f}')
            look('글자를 바꾼 한 번에 보기')
            pg.tap(f'#sizeSeg [data-size="{size}"]'); pg.tap('#sheetClose'); w(200)
            look('한 번에 보기')
            if js("!!document.querySelector('#order .score')"):
                js("document.querySelector('#order .score').click()"); w(300)
                pg.go_back(); w(400)
                ok(view() == 'all' and not js("!!document.querySelector('dialog[open]')"), '악보 창에서 뒤로 가기')
                y = js('scrollY')
                js("document.querySelector('#order .score').click()"); w(300)
                pg.tap('#viewerClose'); w(400)
                ok(js('scrollY') == y and not js('history.state?.dlg'), '악보 창을 닫은 뒤 자리나 기록이 어긋남')
            # 소식 탭 없이 파송 구역에 교회소식이 있고, 읽는 동안 파송이 선택된다(2026-12-27).
            ok(js("[...document.querySelectorAll('.tab')].map(e=>e.textContent).join(',')") == '개회,말씀,성찬,파송', '구역 탭이 네 개가 아님')
            news_row = """[...document.querySelectorAll('.item')].find(e=>e.querySelector('.lbl b').textContent==='교회소식')"""
            if js("!!document.querySelector('.quick a')"):
                ok(js(f"({news_row})?.closest('[data-part]')?.dataset.part") == 'part-4', '교회소식이 파송 구역에 없음')
                js("document.querySelector('.tab[href=\"#part-4\"]').click()"); w(300)
                js(f"()=>{{const e={news_row};dispatchEvent(new Event('touchmove'));scrollTo(0,scrollY+e.getBoundingClientRect().top-document.querySelector('.tabs').offsetHeight-12)}}"); w(400)
                ok(js("[...document.querySelectorAll('.news')].filter(e=>e.offsetHeight).length") == 1, '교회소식이 두 번 나옴')
                ok(js("document.querySelector('.tab[aria-current]')?.getAttribute('href')") == '#part-4' and pg.inner_text('#nowName') == '교회소식', '교회소식에서 파송 표시가 아님')
                ok(abs(js("document.querySelector('.tabs').getBoundingClientRect().top")) < 1, '교회소식에서 위쪽 줄이 밀려 나감')
                js("scrollTo(0,1e6)"); w(300); pg.evaluate("dispatchEvent(new Event('touchmove'))"); js("scrollBy(0,-3)"); w(300)
                ok(pg.inner_text('#nowName') == '교회 안내' and abs(js("document.querySelector('.tabs').getBoundingClientRect().top")) < 1, f'맨 아래 표시가 다름 {pg.inner_text("#nowName")}')
            # 다 접기: 이름만 남고, 누른 순서만 펼쳐진다. 보던 순서는 그대로다
            shown = "[...document.querySelectorAll('.item > .body')].filter(b=>b.offsetHeight).length"
            js(at9); w(300)
            name = pg.inner_text('#nowName')
            pg.tap('#foldBtn'); w(300)
            ok(js(shown) == 0 and pg.inner_text('#foldBtn') == '다 펼치기' and pg.inner_text('#nowName') == name, f'다 접기 {js(shown)} {name}→{pg.inner_text("#nowName")}')
            look('다 접기')
            row = js("[...document.querySelectorAll('.item')].findIndex(e=>e.children.length>1&&e.getBoundingClientRect().top>150)")
            y = js(f"document.querySelectorAll('.item')[{row}].getBoundingClientRect().top")
            pg.tap(f'.item[data-n="{row + 1}"] > a'); w(900)
            ok(js(shown) == 1, '접은 뒤 하나만 펼치기')
            # 펼친 내용이 화면에 다 들어오거나, 길면 이름이 머리줄 바로 아래(12px)에 온다. 이미 다 보이면 움직이지 않는다
            box = js(f"(()=>{{const r=document.querySelectorAll('.item')[{row}].getBoundingClientRect();return [r.top,r.bottom,document.querySelector('.tabs').getBoundingClientRect().bottom,innerHeight]}})()")
            ok(box[0] <= y + 2 and box[0] >= box[2] + 10 and (box[1] <= box[3] or abs(box[0] - box[2] - 12) < 3), f'펼친 순서가 화면에 안 들어옴 {y:.0f} → {box}')
            pg.reload(); w(1200)
            ok(js(shown) == 1, '새로고침하면 접은 모양이 풀림')
            pg.tap(f'.item[data-n="{row + 1}"] > a'); w(300)
            ok(js(shown) == 0, '펼친 순서를 다시 접지 못함')
            pg.tap('#foldBtn'); w(300)
            ok(js("[...document.querySelectorAll('.item > .body')].every(b=>b.offsetHeight>10)") and not js("!!document.querySelector('.item > a[href]')"), '다 펼치기')
            # 링크로 새로 열면 맨 위에서 시작하고, 「이어서」로 읽던 순서에 간다
            js(at9); w(300)
            pg.goto('about:blank'); pg2 = cx.new_page(); pg2.route('**/*', serve); pg2.goto(U + date); pg2.wait_for_selector('.item'); pg2.wait_for_timeout(1000)
            ok(pg2.evaluate('scrollY') == 0 and pg2.is_visible('#ctaMain') and '이어서' in pg2.inner_text('#ctaMain'), '새로 열었을 때 「이어서」 없음')
            pg2.tap('#ctaMain'); pg2.wait_for_timeout(300)
            ok(abs(pg2.evaluate(top) - 140) < 6 and not pg2.is_visible('#ctaMain'), f'「이어서」 자리가 다름 {pg2.evaluate(top):.0f}')
            pg2.close()
            # 설정에서 순서별로 보기로 바꾸면 보던 순서가 열린다
            open_page()
            pg.evaluate(at9); w(300)
            pg.tap('#nowSize'); w(300); pg.tap('#modeSeg [data-mode="step"]'); w(500)
            ok(view() == 'item' and f'9/{n}' in pg.inner_text('#navTitle'), '순서별로 보기로 바꿨을 때 다른 순서')
            js("localStorage.removeItem('jubo-last')"); open_page()
            js("localStorage.removeItem('jubo-last')"); pg.evaluate("location.hash=''"); w(200)
            # 목록 → 첫 순서 → 「다음」으로 끝까지
            look('순서별 첫 화면')
            # 창을 연 채 뒤로 가면 창만 닫힌다. 주보를 떠나지 않는다
            pg.tap('#viewBtn'); w(300); pg.go_back(); w(400)
            ok(js('location.pathname') == '/jubo/' and view() == 'home' and not js("!!document.querySelector('dialog[open]')"), '첫 화면에서 설정을 연 채 뒤로 가면 주보를 떠남')
            if js("!!document.querySelector('.quick a')"):
                js("document.querySelector('.quick a').click()"); w(300)
                at = js("document.getElementById('news').getBoundingClientRect().top")
                ok(-2 < at < 40, f'첫 화면에서 소식으로 가면 제목이 어긋남 {at:.1f}')
                pg.go_back(); w(400)  # 화면이 바뀐 직후 350ms 안의 누름은 받지 않는다
                ok(js('scrollY') == 0, '소식에서 뒤로 가도 그 자리에 멈춤')
            pg.tap('#ctaMain'); w(400)
            look('예배 순서')
            pg.tap('.item > a'); w(400)
            # 첫 순서에서도 「이전」 자리가 그대로라, 이어 눌러도 「다음」이 눌리지 않는다
            ok(js("document.getElementById('ctaPrev').disabled&&document.getElementById('ctaPrev').offsetWidth>=44"), '첫 순서에서 「이전」 자리에 「다음」이 옴')
            # 자리 고정 기능이 없는 옛 사파리에서도 글자를 키운 뒤 읽던 줄이 남는다
            longest = js("[...document.querySelectorAll('.item')].reduce((m,e,i,a)=>e.textContent.length>a[m].textContent.length?i:m,0)+1")
            js("document.documentElement.style.overflowAnchor=document.body.style.overflowAnchor='none'")
            js(f"location.hash='#item-{longest}'"); w(400)
            js("scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*.5)")
            # 화면 위 130px에 걸친 문단의 같은 대목이 그대로 있는지 잰다(px)
            read = "()=>{window.__at??=[...document.querySelectorAll('#item :is(.itop,.tx,.plain,.hint,.prayer,sup,.ln,.score),.news article')].find(e=>e.getClientRects().length&&e.getBoundingClientRect().bottom>130);const r=window.__at.getBoundingClientRect();return [r.top,r.height]}"
            t, h = js(read)
            js(f"document.querySelector('#sizeSeg [data-size=\"{2 if size < 2 else 0}\"]').click()"); w(100)
            t2, h2 = js(read)
            slip = t2 - t if t >= 130 else t2 + (130 - t) / h * h2 - 130
            ok(abs(slip) < 6, f'순서를 읽다 글자 크기를 바꾸면 자리가 밀림 {slip:.0f}px')
            js(f"document.querySelector('#sizeSeg [data-size=\"{size}\"]').click()")
            js("location.hash='#item-1'"); w(400)
            for i in range(1, n + 1):
                ok(f'{i}/{n}' in pg.inner_text('#navTitle'), f'{i}번째 순서로 못 감')
                look(f'{i}번째 순서')
                ok(js('scrollY') == 0, f'{i}번째 순서가 맨 위에서 열리지 않음')
                # 앞의 셋은 손가락으로, 나머지는 빠르게 넘긴다(누름 막기 350ms는 손가락 누름에만 걸린다)
                if i <= 3 or i == n:
                    w(360); pg.tap('#ctaMain'); w(370)
                else:
                    js("document.getElementById('ctaMain').click()"); w(40)
            # 예배 순서에 교회소식이 없는 주보는 마지막 순서 다음에 소식이 이어진다(2026-12-26)
            lone = js("!!document.getElementById('newsRow')")
            has = js("!!document.querySelector('.quick a')")
            ok(lone == (has and not js("[...document.querySelectorAll('.item:not(#newsRow) .lbl b')].some(e=>e.textContent==='교회소식')")), '순서 뒤에 이은 소식이 빠지거나 두 번 나옴')
            if lone:
                ok(view() == 'item' and pg.inner_text('#navTitle') == '파송예식' and js("document.querySelectorAll('#item .news article').length") > 0, '마지막 순서 다음에 소식이 안 나옴')
                look('순서 뒤의 소식')
                pg.reload(); w(700)
                ok(view() == 'item' and pg.inner_text('#navTitle') == '파송예식', '소식에서 새로고침하면 다른 화면')
                pg.tap('#ctaPrev'); w(400)
                ok(f'{n}/{n}' in pg.inner_text('#navTitle'), '소식에서 「이전」을 눌러도 마지막 순서가 아님')
                pg.tap('#ctaMain'); w(400); pg.tap('#ctaMain'); w(400)
            ok(view() == 'home' and '예배 순서' in pg.inner_text('#ctaMain'), '끝까지 본 뒤 첫 화면이 아님')
            if has:
                # 파송 탭의 교회소식 줄에서 순서별 보기로 열고 뒤로 가면 그 줄에 남는다.
                pg.tap('#ctaMain'); w(400)
                js("document.querySelector('.tab[href=\"#part-4\"]').click()"); w(400)
                js(f"({news_row}).querySelector('a').click()"); w(400)
                ok(view() == 'item' and js("document.querySelectorAll('#item .news article').length") > 0, '파송의 교회소식 줄이 본문을 열지 않음')
                pg.tap('#navBack'); w(400)
                ok(view() == 'order' and js("document.querySelector('.item.now .lbl b')?.textContent") == '교회소식', '소식에서 뒤로 가면 목록의 그 줄이 아님')
                # 소식을 보다가 보는 방식을 서로 바꾸어도 같은 항목을 읽는다.
                js(f"({news_row}).querySelector('a').click()"); w(400)
                pg.tap('#navSize'); w(300); pg.tap('#modeSeg [data-mode="all"]'); w(600)
                ok(pg.inner_text('#nowName') == '교회소식' and js("document.querySelector('.tab[aria-current]')?.getAttribute('href')") == '#part-4', '소식을 보다 한 번에 보기로 바꾸면 다른 자리')
                pg.tap('#nowSize'); w(300); pg.tap('#modeSeg [data-mode="step"]'); w(500)
                ok(view() == 'item' and js("document.querySelector('#item h2')?.textContent") == '교회소식', '소식을 보다 순서별 보기로 바꾸면 다른 자리')
                js("localStorage.removeItem('jubo-last')"); pg.evaluate("location.hash=''"); w(400)
            # 하나 보고 뒤로 가면 목록의 그 줄, 새로고침해도 그 순서
            pg.tap('#ctaMain'); w(400)
            js("document.querySelectorAll('.item > a')[4].click()"); w(400)
            pg.reload(); w(700)
            ok(f'5/{n}' in pg.inner_text('#navTitle'), '새로고침 뒤 다른 순서')
            pg.tap('#navBack'); w(400)
            ok(view() == 'order' and js("document.querySelector('.item.now')?.dataset.n") == '5', '뒤로 갔을 때 읽던 줄 표시 없음')
            pg.reload(); w(700)
            ok(view() == 'order' and js("document.querySelector('.item.now')?.dataset.n") == '5', '목록에서 새로고침하면 읽던 줄을 잃음')
            # 다시 한 번에 보기로
            pg.tap('#navSize'); w(300); pg.tap('#modeSeg [data-mode="all"]'); w(500)
            ok(view() == 'all', '한 번에 보기로 돌아가지 못함')
            # 마구 누르기: 어떤 순서로 눌러도 빈 화면이나 오류가 없어야 한다
            rnd = random.Random(int(date) + width)
            for _ in range(40):
                els = [e for e in pg.query_selector_all('dialog[open] button, #cta button, #nav button, #home a[href^="#"], .tab, .item > a[href], .score') if e.is_visible()]
                if js("!!document.querySelector('dialog[open]')"):
                    els = [e for e in pg.query_selector_all('dialog[open] button:not(#shareBtn)') if e.is_visible()]
                if rnd.random() < .15:
                    js('history.state?.inApp&&history.back()')
                elif els:
                    rnd.choice(els).evaluate('e=>e.click()')
                w(rnd.choice([20, 60, 150]))
                ok(js("['home','order','item'].filter(i=>!document.getElementById(i).hidden).length") == (2 if view() == 'all' else 1), '화면이 겹치거나 빔')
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
    with ProcessPoolExecutor(max(2, min(6, (os.cpu_count() or 4) // 2))) as ex:
        more = ex.submit(weak, (root, dates[0]))
        for tag, bad in chain(ex.map(run, jobs), (f.result() for f in [more])):
            print('✓' if not bad else '✗', tag, *(['\n   ' + b for b in bad[:8]]))
            failed += bool(bad)
    print('문제 없음' if not failed else f'{failed}개에서 문제')
    sys.exit(bool(failed))
