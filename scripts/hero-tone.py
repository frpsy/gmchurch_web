#!/usr/bin/env python3
"""첫 화면 그림(images/hero/wide)의 종이 바탕 밝기를 재고 맞춘다(2026-12-10).

  python3 scripts/hero-tone.py check            모든 그림의 종이 바탕을 재고 기준을 벗어나면 실패(종료 코드 1)
  python3 scripts/hero-tone.py fix <입력> <출력>  종이 화소만 기준색으로 옮긴다(소재·초록 천은 그대로)

종이 바탕 = 밝고(최댓값 150 초과) 채도 낮은(0.16 미만) 화소의 채널별 중앙값.
기준색은 세트 중앙값 (235,230,222). 채널마다 ±8 안이어야 한다.
홈 그림(home-forest)은 세이지 바탕(#f3f4ed)으로 정한 것이라 「어둡지 않은지」만 본다.
"""
import glob, statistics, sys
from PIL import Image, ImageFilter

TARGET = (235, 230, 222)
TOL = 8
HOME_MIN = 224   # 홈 그림 종이 바탕 채널 평균 하한

def paper(im):
    sm = im.convert('RGB').resize((216, 144))
    px = [p for p in sm.getdata() if max(p) > 150 and (max(p) - min(p)) / max(p) < 0.16]
    return tuple(int(statistics.median(p[i] for p in px)) for i in range(3))

def check():
    bad = []
    for f in sorted(glob.glob('images/hero/wide/*.webp')):
        pm = paper(Image.open(f))
        off = [pm[i] - TARGET[i] for i in range(3)]
        ok = all(abs(d) <= TOL for d in off)
        print(f"{'✓' if ok else '✗'} {f} 종이{pm} 차이{tuple(off)}")
        if not ok: bad.append(f)
    for f in sorted(glob.glob('images/hero/home-forest/*.webp')):
        pm = paper(Image.open(f)); ok = sum(pm) / 3 >= HOME_MIN
        print(f"{'✓' if ok else '✗'} {f} 종이{pm}")
        if not ok: bad.append(f)
    if bad:
        print(f"\n종이 바탕이 기준 {TARGET}±{TOL}을 벗어난 그림 {len(bad)}개. `python3 scripts/hero-tone.py fix`로 맞추고 파일 이름을 바꾼다.")
        sys.exit(1)
    print('모든 첫 화면 그림의 종이 바탕이 기준 안에 있습니다.')

def fix(src, dst):
    im = Image.open(src).convert('RGB'); W, H = im.size
    pm = paper(im); g = [TARGET[i] / pm[i] for i in range(3)]
    px = list(im.getdata())
    wl = []
    for r, gg, b in px:
        mx = max(r, gg, b); mn = min(r, gg, b); s = (mx - mn) / mx if mx else 0
        wl.append(int(255 * min(1, max(0, (0.30 - s) / 0.16)) * min(1, max(0, (mx / 255 - 0.35) / 0.15))))
    wm = Image.new('L', (W, H)); wm.putdata(wl); wl = list(wm.filter(ImageFilter.GaussianBlur(2)).getdata())
    def curve(c, i):   # 종이색까지는 곱으로 밝히고, 그 위는 255로 부드럽게 모아 흰 부분이 날아가지 않게
        p = pm[i]; t = p * g[i]
        return c * g[i] if c <= p else t + (c - p) * (255 - t) / (255 - p)
    lut = [[curve(c, i) for c in range(256)] for i in range(3)]
    out = [tuple(min(255, int(p[i] + (lut[i][p[i]] - p[i]) * w / 255 + 0.5)) for i in range(3)) for p, w in zip(px, wl)]
    o = Image.new('RGB', (W, H)); o.putdata(out)
    q = dict(quality=90, method=6) if dst.endswith('.webp') else {}
    o.save(dst, **q)
    print(f'{src} 종이{pm} → {paper(o)}')

if __name__ == '__main__':
    if sys.argv[1:2] == ['check']: check()
    elif sys.argv[1:2] == ['fix'] and len(sys.argv) == 4: fix(sys.argv[2], sys.argv[3])
    else: print(__doc__); sys.exit(2)
