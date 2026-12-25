#!/usr/bin/env python3
"""설교 공유 그림(1200x630 jpg)을 본문 그림에서 잘라 만든다.

사용: python3 scripts/sermon-share-image.py 2026-12-24 [--figure 1] [--top 0.24] [--left 0] [--width 1]
figure는 본문 그림 순서(1부터), top·left·width는 그림 크기에 대한 비율이다.
만든 뒤 node scripts/build-sermons.js를 돌리면 그 설교의 공유 그림으로 쓰인다.
"""
import argparse
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
p = argparse.ArgumentParser()
p.add_argument('page_id')
p.add_argument('--figure', type=int, default=1)
p.add_argument('--top', type=float, default=0.15)
p.add_argument('--left', type=float, default=0)
p.add_argument('--width', type=float, default=1)
a = p.parse_args()

figures = json.loads((ROOT / 'data/sermon-bodies.json').read_text(encoding='utf-8'))[a.page_id]['figures']
image = Image.open(ROOT / figures[a.figure - 1]['src']).convert('RGBA')
w, h = image.size
cw = w * a.width
ch = cw * 630 / 1200
if ch > h or a.left + a.width > 1:
    raise SystemExit('그림보다 크게 자를 수 없습니다. --width와 --left를 줄이세요.')
y = min(a.top * h, h - ch)
crop = image.crop((round(a.left * w), round(y), round(a.left * w + cw), round(y + ch)))
if crop.getextrema()[3][0] < 255:
    raise SystemExit('투명한 부분이 들어갔습니다. 자를 자리를 옮기세요.')
out = ROOT / f'images/sermons/share/{a.page_id}.jpg'
out.parent.mkdir(exist_ok=True)
crop.convert('RGB').resize((1200, 630), Image.LANCZOS).save(out, quality=84, optimize=True, progressive=True)
print(out.relative_to(ROOT), out.stat().st_size // 1024, 'KB')
