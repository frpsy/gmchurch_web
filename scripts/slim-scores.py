#!/usr/bin/env python3
"""순서지 악보 그림(data/worship/scores/*.png)을 가볍게 한다(2026-12-25).

    python3 scripts/slim-scores.py [--check] [파일 …]

- 가로·세로 크기는 그대로 두고, 회색을 16단계로 줄이고 종이의 옅은 얼룩을 흰색으로 편다.
  느린 인터넷에서 악보가 다 뜨는 시간이 크게 준다. 글자와 음표의 선명함은 그대로다.
- 색이 있는 그림과 이미 가벼운 그림(16단계 이하)은 건드리지 않는다. 다시 돌려도 안전하다.
"""

import io
import sys
from pathlib import Path

from PIL import Image, ImageChops

SCORES = Path(__file__).resolve().parent.parent / 'data/worship/scores'
WHITE = 238  # 이보다 밝으면 종이로 본다
LUT = [255 if v >= WHITE else round(v / WHITE * 15) * 17 for v in range(256)]


def colored(im):
    """눈에 띄는 색이 있는 점이 0.2%를 넘으면 색이 있는 그림으로 본다."""
    r, g, b = im.convert('RGB').split()
    diff = ImageChops.lighter(ImageChops.difference(r, g), ImageChops.difference(g, b))
    return sum(diff.histogram()[48:]) > im.width * im.height * .002


def slim(path):
    """가볍게 만든 PNG 바이트. 손댈 것이 없으면 None."""
    im = Image.open(path)
    if im.mode in ('1', 'P') or (im.mode == 'L' and len(im.getcolors()) <= 16) or 'A' in im.mode or colored(im):
        return None
    gray = im.convert('L').point(LUT)
    out = gray.point(lambda v: v // 17).convert('P')
    out.putpalette([c for i in range(16) for c in (i * 17,) * 3])
    buf = io.BytesIO()
    out.save(buf, 'PNG', bits=4, optimize=True)
    return buf.getvalue() if buf.tell() < path.stat().st_size * .9 else None


if __name__ == '__main__':
    check = '--check' in sys.argv
    files = [Path(a) for a in sys.argv[1:] if a != '--check'] or sorted(SCORES.glob('*.png'))
    total = 0
    for f in files:
        data = slim(f)
        if not data:
            continue
        old = f.stat().st_size
        total += old - len(data)
        print(f'{f.name}: {old // 1024}KB → {len(data) // 1024}KB')
        if not check:
            f.write_bytes(data)
    print(f'{total // 1024}KB {"줄일 수 있음" if check else "줄임"}')
