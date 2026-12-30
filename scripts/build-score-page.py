#!/usr/bin/env python3
"""반주용 악보(score/) 자료를 만든다: python3 scripts/build-score-page.py YYYYMMDD

data/score/YYYYMMDD.src.json 에 PDF 속 그림 번호(pdfimages 순서)와 단을 나눌 세로 위치(cuts)를 적으면
단마다 여백을 잘라 data/score/YYYYMMDD/N.png 와 data/score/YYYYMMDD.json 을 만든다.
「크게」 보기에서 단을 둘로 나눌 자리(mid)는 가운데에 가까운 마디 줄에서 찾는다.
src 에 "mids": {"단 번호(0부터)": 가로 비율} 을 적으면 그 값이 우선한다.
"""
import json, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
WIDTH = 2000


def tidy(im):
    """바탕을 흰색으로 맞추고, 작은 스캔은 부드럽게 키운다."""
    if im.width < 1000:
        im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
        lo, hi = 50, 205
    else:
        lo, hi = 0, 235
    a = np.asarray(im).astype(float)
    return Image.fromarray((np.clip((a - lo) / (hi - lo), 0, 1) * 255).astype('uint8'))


def squeeze(im, keep=14):
    """오선과 가사 사이처럼 완전히 빈 가로 띠가 길면 줄여, 한 화면에 더 크게 들어가게 한다."""
    a = np.asarray(im)
    rows, blank = [], 0
    for y, has in enumerate((a < 225).any(1)):
        blank = 0 if has else blank + 1
        if blank <= keep:
            rows.append(y)
    return Image.fromarray(a[rows])


def clean_cut(ink, y, reach):
    """적어 둔 자리 가까이에서 글자가 가장 적게 걸리는 줄을 고른다."""
    lo, hi = max(0, y - reach), min(len(ink), y + reach + 1)
    if y <= 0 or y >= len(ink) - 1 or ink[y] == 0:
        return y
    return min(range(lo, hi), key=lambda r: (ink[r], abs(r - y)))


def cut_strips(im, cuts, reach):
    """윗단 가사와 아랫단 코드가 높이로 겹쳐도 잘리지 않게, 경계에 걸친 글자는 한 덩어리째 가까운 단에 준다."""
    a = np.asarray(im)
    label, n = ndimage.label(a < 200, structure=np.ones((3, 3)))
    boxes = ndimage.find_objects(label)
    top = np.array([0] + [b[0].start for b in boxes])
    bot = np.array([0] + [b[0].stop for b in boxes])
    owner = np.searchsorted(cuts, (top + bot) / 2, side='right') - 1
    for i, (y0, y1) in enumerate(zip(cuts, cuts[1:])):
        lo, hi = max(0, y0 - reach), min(im.height, y1 + reach)
        part, lab = a[lo:hi].copy(), label[lo:hi]
        strange = (lab > 0) & (owner[lab] != i)
        part[ndimage.binary_dilation(strange, iterations=3) & ~((lab > 0) & (owner[lab] == i))] = 255
        edge = (np.arange(lo, hi) < y0) | (np.arange(lo, hi) >= y1)
        part[edge[:, None] & (lab == 0) & (part > 200)] = 255
        yield Image.fromarray(part)


def find_mid(a):
    """가운데 근처 마디 줄의 오른쪽 끝. 줄 바깥 글자(코드·가사)를 자르지 않는 곳을 앞세운다."""
    h, w = a.shape
    d = a < 150
    rows = np.where((a[:, int(w * .12):int(w * .85)] < 190).mean(1) > .7)[0]
    if not len(rows):
        return None
    top, bot = rows[0], rows[-1]
    full = d[top:bot + 1].mean(0) > .97
    out = np.concatenate([d[:max(0, top - 6)], d[bot + 7:]]).sum(0)
    best, x = None, int(w * .3)
    while x < w * .7:
        if not full[x]:
            x += 1
            continue
        e = x
        while full[e + 1]:
            e += 1
        if e - x < w * .012:
            near = max(d[top:bot + 1, x - 14:x - 6].mean(0).max(), d[top:bot + 1, e + 7:e + 15].mean(0).max())
            cost = abs((x + e) / 2 / w - .5) * 100 + out[e + 1:e + 4].sum() + (60 if near > .6 else 0)
            if best is None or cost < best[0]:
                best = (cost, e + 3)
        x = e + 1
    return best and best[1]


def main(key):
    src = json.loads((ROOT / f'data/score/{key}.src.json').read_text())
    dest = ROOT / f'data/score/{key}'
    dest.mkdir(parents=True, exist_ok=True)
    songs = []
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['pdfimages', '-png', str(ROOT / src['pdf']), f'{tmp}/i'], check=True)
        for n, song in enumerate(src['songs'], 1):
            strips = []
            for part in song['parts']:
                raw = Image.open(f"{tmp}/i-{part['image']:03d}.png").convert('L')
                im = tidy(raw)
                k = im.width / raw.width
                ink = (np.asarray(im) < 150).sum(1)
                cuts = [clean_cut(ink, min(im.height, round(c * k)), round(8 * k)) for c in part['cuts']]
                for strip in cut_strips(im, cuts, round(20 * im.width / WIDTH)):
                    ys = np.where((np.asarray(strip) < 150).any(1))[0]
                    s = strip.crop((0, max(0, ys[0] - 4), im.width, min(strip.height, ys[-1] + 5)))
                    strips.append(squeeze(s.resize((WIDTH, round(s.height * WIDTH / s.width)), Image.LANCZOS)))
            sheet = Image.new('L', (WIDTH, sum(s.height for s in strips)), 255)
            lines, y = [], 0
            for i, s in enumerate(strips):
                sheet.paste(s, (0, y))
                forced = song.get('mids', {}).get(str(i))
                mid = round(forced * WIDTH) if forced else find_mid(np.asarray(s))
                lines.append([y, s.height, int(mid or 0)])
                y += s.height
            # 회색 16단계면 악보에는 충분하고 용량이 크게 준다
            pal = sheet.point(lambda v: round(v / 17)).convert('P')
            pal.putpalette([v for i in range(16) for v in [i * 17] * 3])
            pal.save(dest / f'{n}.png', bits=4, optimize=True)
            item = {k: song[k] for k in ('tab', 'short', 'title', 'key', 'note') if k in song}
            item.update(src=f'{key}/{n}.png', width=WIDTH, height=y, lines=lines)
            songs.append(item)
            print(n, song['title'], (WIDTH, y), [round(l[2] / WIDTH, 2) for l in lines], (dest / f'{n}.png').stat().st_size // 1024, 'KB')
    (ROOT / f'data/score/{key}.json').write_text(
        json.dumps({'date': src['date'], 'name': src['name'], 'songs': songs}, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    main(sys.argv[1])
