#!/usr/bin/env python3
"""반주용 모바일 악보(score/) 자료를 만든다. 자세한 순서는 .agents/skills/gmchurch-score/SKILL.md

  python3 scripts/score.py draft YYYYMMDD 찬양.pdf   받은 PDF를 보관하고 그림 목록과 미리보기를 만든다
  python3 scripts/score.py build [곡ID ...]          곡 그림을 만들고 목록을 갱신한다(ID가 없으면 목록만)
  python3 scripts/score.py check 곡ID ... -o 폴더    단을 자른 자리와 나눌 마디 줄을 표시한 확인용 그림

data/score/
  src/<곡ID>.json        사람이 적는 곡 정보(제목, 키, PDF 속 그림 번호). cuts·mids는 자동이 틀릴 때만 적는다
  weeks/YYYYMMDD.json    사람이 적는 예배별 순서(곡ID, 탭 이름, 연주 메모)
  songs/<곡ID>.png, songs.json, index.json   이 스크립트가 만든다. 손으로 고치지 않는다
"""
import argparse, hashlib, json, shutil, subprocess, tempfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data/score'
KEEP = ROOT / 'data/hymnal-2015/sources/praise'
WIDTH = 2000


def read(p):
    return json.loads(Path(p).read_text())


def dump(p, o):
    Path(p).write_text(json.dumps(o, ensure_ascii=False, indent=1) + '\n')


# ── 원본 읽기 ──
def pdf_images(pdf, tmp):
    out = Path(tmp) / hashlib.md5(str(pdf).encode()).hexdigest()
    if not out.exists():
        out.mkdir()
        subprocess.run(['pdfimages', '-png', str(pdf), f'{out}/i'], check=True)
    return sorted(out.glob('i-*.png'))


def load_part(part, tmp):
    """image: PDF 속 그림 번호 / page: PDF 쪽(1부터, 300dpi로 그림) / file: 그림 파일. box는 자를 범위(0~1 비율)."""
    if 'file' in part:
        im = Image.open(ROOT / part['file'])
    elif 'image' in part:
        im = Image.open(pdf_images(ROOT / part['pdf'], tmp)[part['image']])
    else:
        n = str(part['page'])
        subprocess.run(['pdftoppm', '-r', '300', '-f', n, '-l', n, '-singlefile', '-png', str(ROOT / part['pdf']), f'{tmp}/page'], check=True)
        im = Image.open(f'{tmp}/page.png')
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        im = Image.alpha_composite(Image.new('RGBA', im.size, 'white'), im)
    im = im.convert('L')
    if 'box' in part:
        x0, y0, x1, y1 = part['box']
        im = im.crop((round(x0 * im.width), round(y0 * im.height), round(x1 * im.width), round(y1 * im.height)))
        # 여백이 다른 악보와 폭이 맞도록 좌우 흰 띠를 버린다
        xs = np.where((np.asarray(im) < 150).any(0))[0]
        im = im.crop((max(0, xs[0] - 6), 0, min(im.width, xs[-1] + 7), im.height))
    return im


def tidy(im):
    """바탕을 흰색으로 맞추고, 작은 스캔은 부드럽게 키운다."""
    if im.width < 1000:
        im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
        lo, hi = 50, 205
    else:
        lo, hi = 0, 235
    a = np.asarray(im).astype(float)
    return Image.fromarray((np.clip((a - lo) / (hi - lo), 0, 1) * 255).astype('uint8'))


# ── 단 나누기 ──
def find_systems(a):
    """오선 다섯 줄을 찾고, 왼쪽 세로줄로 이어진 오선(높은음·낮은음)은 한 단으로 묶는다."""
    w = a.shape[1]
    # 스캔이 조금 기울었거나 선이 흐려도 찾도록 위아래로 살짝 번지게 해서 센다
    dark = ndimage.maximum_filter1d((a < 235).astype('uint8'), max(3, w // 400), axis=0)
    rows = np.where(dark[:, int(w * .12):int(w * .85)].mean(1) > .72)[0]
    lines = []
    for r in rows:
        if lines and r - lines[-1][-1] <= 2:
            lines[-1].append(r)
        else:
            lines.append([r])
    c = [float(np.mean(l)) for l in lines]
    staves, i = [], 0
    while i + 4 < len(c):
        d = np.diff(c[i:i + 5])
        if d.max() < 1.5 * d.min() + 2:
            staves.append([int(c[i]), int(c[i + 4])])
            i += 5
        else:
            i += 1
    out = []
    for s in staves:
        if out and ((a[out[-1][1]:s[0], :int(w * .12)] < 150).mean(0) > .95).any():
            out[-1][1] = s[1]
        else:
            out.append(list(s))
    return out, (np.median([b - t for t, b in staves]) if staves else 0)


def blanks(ink, start):
    out, z = [], None
    for y, v in enumerate(np.append(ink <= 2, False)):
        if v and z is None:
            z = y
        if not v and z is not None:
            out.append((start + z, start + y))
            z = None
    return out


def auto_cuts(a):
    """윗단 가사와 아랫단 코드 사이의 빈 띠를 찾는다. 코드는 오선 위 0.75~1.8배 높이에 있다."""
    systems, sh = find_systems(a)
    if not systems:
        raise SystemExit('오선을 찾지 못했습니다. src에 cuts를 직접 적어 주세요.')
    cuts, prev = [], 0
    for n, (top, bottom) in enumerate(systems):
        ink = (a[prev:top] < 150).sum(1)
        bands = blanks(ink, prev)
        far = lambda b: (top - b[1]) / sh   # 띠 아래 끝에서 오선까지
        near = lambda b: (top - b[0]) / sh  # 띠 위 끝에서 오선까지
        ok = [b for b in bands if near(b) > .8 and far(b) <= 1.6] or [b for b in bands if near(b) > .8 and far(b) <= 1.85]
        if ok:
            b = max(ok, key=lambda b: b[1] - b[0])
            i = bands.index(b)
            # 도돌이 괄호처럼 가는 줄 하나가 띠를 갈랐으면 위쪽 띠까지 본다
            if i and (b[0] - bands[i - 1][1]) / sh < .15 and bands[i - 1][1] - bands[i - 1][0] > b[1] - b[0]:
                b = bands[i - 1]
            # 첫 단 위의 빠르기표는 왼쪽에만 있다. 제목은 가운데, 작곡자는 오른쪽이다
            while n == 0 and bands.index(b):
                up = bands[bands.index(b) - 1]
                xs = np.where((a[up[1]:b[0]] < 150).any(0))[0]
                if not len(xs) or xs[-1] > a.shape[1] * .35 or (top - up[1]) / sh > 2.6:
                    break
                b = up
            cuts.append((b[0] + b[1]) // 2)
        else:
            lo, hi = max(prev, int(top - 1.6 * sh)), max(prev + 1, int(top - .8 * sh))
            seg = (a[lo:hi] < 150).sum(1)
            cuts.append(lo + int(np.argmin(seg)))
        prev = bottom + 1
    return cuts + [a.shape[0]]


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
    label, _ = ndimage.label(a < 200, structure=np.ones((3, 3)))
    boxes = ndimage.find_objects(label)
    top = np.array([0] + [b[0].start for b in boxes])
    bot = np.array([0] + [b[0].stop for b in boxes])
    owner = np.searchsorted(cuts, (top + bot) / 2, side='right') - 1
    for i, (y0, y1) in enumerate(zip(cuts, cuts[1:])):
        lo, hi = max(0, y0 - reach), min(im.height, y1 + reach)
        part, lab = a[lo:hi].copy(), label[lo:hi]
        mine = (lab > 0) & (owner[lab] == i)
        strange = (lab > 0) & ~mine
        part[ndimage.binary_dilation(strange, iterations=3) & ~mine] = 255
        ys = np.arange(lo, hi)
        edge = (ys < y0) | (ys >= y1)
        part[edge[:, None] & (lab == 0) & (part > 200)] = 255
        yield Image.fromarray(part)


def find_mid(a):
    """가운데 근처 마디 줄의 오른쪽 끝. 줄 바깥 글자(코드·가사)를 자르지 않는 곳을 앞세운다."""
    h, w = a.shape
    d = a < 150
    rows = np.where((a[:, int(w * .12):int(w * .85)] < 190).mean(1) > .7)[0]
    if not len(rows):
        return 0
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
            # 마디 줄은 오선 안에서 끝난다. 위아래로 삐져나오면 음표 기둥이다
            stem = d[max(0, top - 9):top - 4, x:e + 1].any() or d[bot + 5:bot + 10, x:e + 1].any()
            cost = abs((x + e) / 2 / w - .5) * 100 + out[e + 1:e + 4].sum() + (60 if near > .34 else 0) + (200 if stem else 0)
            if best is None or cost < best[0]:
                best = (cost, e + 3)
        x = e + 1
    return best[1] if best else 0


# ── 만들기 ──
def build_song(sid, tmp):
    song, strips = read(DATA / f'src/{sid}.json'), []
    for part in song['parts']:
        raw = load_part(part, tmp)
        im = tidy(raw)
        k = im.width / raw.width
        a = np.asarray(im)
        ink = (a < 150).sum(1)
        if part.get('cuts'):
            cuts = [clean_cut(ink, min(im.height, round(c * k)), round(8 * k)) for c in part['cuts']]
        else:
            cuts = auto_cuts(a)
        for strip in cut_strips(im, cuts, round(20 * im.width / WIDTH)):
            ys = np.where((np.asarray(strip) < 150).any(1))[0]
            s = strip.crop((0, max(0, ys[0] - 4), im.width, min(strip.height, ys[-1] + 5)))
            strips.append(squeeze(s.resize((WIDTH, round(s.height * WIDTH / s.width)), Image.LANCZOS)))
    sheet = Image.new('L', (WIDTH, sum(s.height for s in strips)), 255)
    lines, y = [], 0
    for i, s in enumerate(strips):
        sheet.paste(s, (0, y))
        forced = song.get('mids', {}).get(str(i))
        lines.append([y, s.height, int(round(forced * WIDTH) if forced else find_mid(np.asarray(s)))])
        y += s.height
    # 회색 16단계면 악보에는 충분하고 용량이 크게 준다
    pal = sheet.point(lambda v: round(v / 17)).convert('P')
    pal.putpalette([v for i in range(16) for v in [i * 17] * 3])
    dest = DATA / f'songs/{sid}.png'
    dest.parent.mkdir(exist_ok=True)
    pal.save(dest, bits=4, optimize=True)
    print(f'{sid}: {len(lines)}단, {dest.stat().st_size // 1024}KB, 나눌 자리', [round(l[2] / WIDTH, 2) for l in lines])
    return {'width': WIDTH, 'height': y, 'lines': lines, 'v': hashlib.md5(dest.read_bytes()).hexdigest()[:8]}


def staff_gap(path):
    """완성 그림의 긴 가로선 간격 중앙값. 검출되지 않으면 화면에서 기본 비율을 쓴다."""
    with Image.open(path) as image:
        ink = np.asarray(image.convert('L')) < 175
    rows = np.flatnonzero(ink.mean(axis=1) > .48)
    rows = rows[np.diff(rows, prepend=-10) > 4]
    gaps = np.diff(rows)
    gaps = gaps[(gaps >= WIDTH * .005) & (gaps <= WIDTH * .016)]
    return int(np.median(gaps)) if len(gaps) >= 4 else None


def build(ids):
    path = DATA / 'songs.json'
    made = read(path) if path.exists() else {}
    out = {}
    with tempfile.TemporaryDirectory() as tmp:
        for src in sorted((DATA / 'src').glob('*.json')):
            sid, info = src.stem, read(src)
            size = build_song(sid, tmp) if sid in ids or sid not in made else {k: made[sid][k] for k in ('width', 'height', 'lines', 'v')}
            gap = staff_gap(DATA / 'songs' / f'{sid}.png')
            if gap:
                size['staffGap'] = gap
            out[sid] = {k: info[k] for k in ('title', 'key') if k in info} | size
    # 곡마다 한 줄로 적어 곡이 늘어도 바뀐 곳이 한눈에 보이게 한다
    path.write_text('{\n' + ',\n'.join(f' {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in out.items()) + '\n}\n')
    weeks = [read(p) for p in sorted((DATA / 'weeks').glob('*.json'))]
    for w in weeks:
        for s in w['songs']:
            if s['id'] not in out:
                raise SystemExit(f"{w['date']}: 곡 {s['id']}의 src가 없습니다")
    dump(DATA / 'index.json', {'weeks': [{'date': w['date'], 'name': w['name'], 'songs': [s['id'] for s in w['songs']]} for w in weeks]})
    print(f'곡 {len(out)}개, 예배 {len(weeks)}개')


def draft(date, pdf):
    dest = KEEP / f'{date}-praise-bundle.pdf'
    if Path(pdf).resolve() != dest.resolve():
        shutil.copy(pdf, dest)
    with tempfile.TemporaryDirectory() as tmp:
        ims = pdf_images(dest, tmp)
        print('보관:', dest.relative_to(ROOT))
        for i, p in enumerate(ims):
            print(f'  image {i}: {Image.open(p).size}')
        if not ims:
            print('  PDF에 그림이 없습니다. "page"와 "box"로 범위를 적으세요.')
    subprocess.run(['pdftoppm', '-r', '110', '-png', str(dest), f'/tmp/score-{date}'], check=True)
    print(f'쪽 미리보기: /tmp/score-{date}-*.png')
    print('이미 있는 곡:', ', '.join(f"{k}({v['title']})" for k, v in read(DATA / 'songs.json').items()))


def check(ids, out):
    songs = read(DATA / 'songs.json')
    Path(out).mkdir(parents=True, exist_ok=True)
    for sid in ids or songs:
        im = Image.open(DATA / f'songs/{sid}.png').convert('RGB')
        g = ImageDraw.Draw(im)
        for y, h, m in songs[sid]['lines']:
            g.line((0, y, WIDTH, y), fill='blue', width=3)
            if m:
                g.line((m, y, m, y + h), fill='red', width=4)
        im.resize((WIDTH // 2, im.height // 2)).save(Path(out) / f'{sid}.png')
        print(Path(out) / f'{sid}.png')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    p = sub.add_parser('draft'); p.add_argument('date'); p.add_argument('pdf')
    p = sub.add_parser('build'); p.add_argument('ids', nargs='*')
    p = sub.add_parser('check'); p.add_argument('ids', nargs='*'); p.add_argument('-o', default='/tmp/score-check')
    a = ap.parse_args()
    {'draft': lambda: draft(a.date, a.pdf), 'build': lambda: build(a.ids), 'check': lambda: check(a.ids, a.o)}[a.cmd]()
