#!/usr/bin/env python3
"""첫 화면 그림(images/hero/wide)의 종이 바탕 밝기를 재고 맞춘다(2026-12-10).

  python3 scripts/hero-tone.py check            모든 그림의 종이 바탕을 재고 기준을 벗어나면 실패(종료 코드 1)
  python3 scripts/hero-tone.py fix <입력> <출력> [색 맞춤 0~1]  그림 전체를 선형광에서 노출만 올린다(기본 0.5)

종이 바탕 = 밝고(최댓값 150 초과) 채도 낮은(0.16 미만) 화소의 채널별 중앙값.
기준색은 세트 중앙값 (235,230,222). R·G는 ±8, B는 ±12 안이어야 한다(크림빛 따뜻함은 화풍이라 B를 조금 더 허용).
fix는 원본(이전 판이 아닌 처음 그림)에 쓰고, 1080과 -800을 각자의 원본에서 따로 만든다(1080을 줄이면 결이 거칠어진다). 2026-12-10 첫 판은 종이 화소만 골라 옮겨서 명암이 눌리고 물 빠진 듯 보였다.
지금은 선형광에서 모든 화소에 같은 배율을 곱해 명암 비율·빛 줄기·질감을 지키고, 맨 위만 부드럽게 눌러 흰 부분이 날아가지 않게 한다.
홈 그림(home-forest)은 세이지 바탕(#f3f4ed)으로 정한 것이라 「어둡지 않은지」만 본다.
"""
import glob, statistics, sys
import math
from PIL import Image, ImageFilter, ImageStat

TARGET = (235, 230, 222)
TOL = (8, 8, 12)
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
        ok = all(abs(d) <= TOL[i] for i, d in enumerate(off))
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

def _lin(v):
    v /= 255
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

def _enc(x):
    x = max(0.0, x); v = 12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055
    return max(0, min(255, round(v * 255)))

def fix(src, dst, wb=0.5):
    im = Image.open(src).convert('RGB'); pm = paper(im)
    lp = [_lin(c) for c in pm]; lt = [_lin(c) for c in TARGET]
    Y = lambda c: 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
    g = [(Y(lt) / Y(lp)) ** (1 - wb) * (lt[i] / lp[i]) ** wb for i in range(3)]   # wb 0 = 밝기만, 1 = 종이색까지
    k = 0.8
    sh = lambda x: x if x <= k else k + (1 - k) * (1 - math.exp(-(x - k) / (1 - k)))
    lut = [_enc(sh(_lin(v) * g[i])) for i in range(3) for v in range(256)]
    o = im.point(lut)
    # 밝히면 종이 결이 함께 커져 거칠어 보인다. 결의 세기(경계 평균)를 원본과 같게 되돌린다.
    hf = lambda x: ImageStat.Stat(x.convert('L').filter(ImageFilter.FIND_EDGES)).mean[0]
    low = o.filter(ImageFilter.GaussianBlur(0.8)); a = 1.0; base = hf(im)
    for _ in range(12):
        r = hf(Image.blend(low, o, a)) / base
        if abs(r - 1) < 0.01: break
        a = min(1.0, a / r)
    o = Image.blend(low, o, a)
    o.save(dst, **(dict(quality=94, method=6) if dst.endswith('.webp') else {}))
    print(f'{src} 종이{pm} → {paper(o)}')

if __name__ == '__main__':
    if sys.argv[1:2] == ['check']: check()
    elif sys.argv[1:2] == ['fix'] and len(sys.argv) in (4, 5): fix(sys.argv[2], sys.argv[3], float(sys.argv[4]) if len(sys.argv) == 5 else 0.5)
    else: print(__doc__); sys.exit(2)
