#!/usr/bin/env python3
"""
성가 단성판 원본에서 악보 쪽을 뽑는다(순서지 제작용, 2026-11-29 사용자 지시 「성가는 늘 이 파일」).

원본 찾는 순서
  1. 로컬 디스크: 환경변수 HYMNAL_UNISON_PDF, 없으면 ~/Downloads/교회자료/성공회_성가2015_단성판.pdf
     (SHA-256이 data/hymnal-2015/sources/manifest.json의 unisonWhole과 같을 때만 쓴다)
  2. 저장소: data/hymnal-2015/sources/unison/의 3분할 PDF(같은 782쪽, 쪽마다 내장 그림이 바이트까지 같다)

사용
  python3 scripts/hymnal-unison.py source                 어느 원본을 쓰는지 보여 준다
  python3 scripts/hymnal-unison.py page 111 112 --out DIR 원본 쪽(782쪽 기준)을 PNG로 뽑아 눈으로 확인한다
  python3 scripts/hymnal-unison.py add 65 111 112         곡 번호와 쪽을 대조한 뒤 unison-images/에 저장하고
                                                          unison-verified.json에 등록한다(생성기가 이 그림을 쓴다)
  python3 scripts/hymnal-unison.py guess 131 248          등록된 곡을 기준으로 쪽 범위를 짐작한다(번호 찾기 출발점)
  python3 scripts/hymnal-unison.py heads 166 186 --out F  쪽마다 윗부분(곡 번호·제목 줄)만 모아 한 장으로 만든다
                                                          (F.png, F-2.png …). 그림을 보고 곡 번호가 있는 쪽을 고른다

쪽 번호는 PDF에 글자층이 없어 자동으로 찾지 못한다. `page`로 뽑아 곡 번호·제목을 눈으로 대조한 뒤 `add`한다.
한 쪽에 다른 곡이 함께 있으면 `add` 뒤 그 곡 부분만 잘라 낸다(SKILL 「성가 악보 옆 찬송 제거」).
그림은 원본 해상도(1527×2352, 300ppi) 그대로 무손실 PNG(회색조)로 저장한다. 필요: pdfimages(poppler), Pillow.
"""
import hashlib, json, os, shutil, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HYM = ROOT / 'data/hymnal-2015'
MANIFEST = HYM / 'sources/manifest.json'
VERIFIED = HYM / 'unison-verified.json'
OUT_DIR = HYM / 'unison-images'
DEFAULT_LOCAL = Path.home() / 'Downloads/교회자료/성공회_성가2015_단성판.pdf'


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def manifest():
    return json.loads(MANIFEST.read_text(encoding='utf-8'))


def resolve():
    """(설명, [(pdf 경로, 첫 쪽, 끝 쪽)]) — 로컬 전체본이 맞으면 그것, 아니면 저장소 분할본."""
    m = manifest()
    whole = m['unisonWhole']
    local = Path(os.environ.get('HYMNAL_UNISON_PDF') or DEFAULT_LOCAL).expanduser()
    if local.is_file():
        if sha256(local) == whole['sha256']:
            return f'로컬 {local}', [(local, 1, whole['pages'])]
        print(f'주의: {local}의 해시가 기록과 달라 저장소 원본을 씁니다.', file=sys.stderr)
    parts = [(HYM / 'sources' / f['path'], *f['pages']) for f in m['files'] if f['path'].startswith('unison/')]
    missing = [str(p) for p, _, _ in parts if not p.is_file()]
    if missing:
        sys.exit('단성판 원본이 로컬에도 저장소에도 없습니다: ' + ', '.join(missing))
    return '저장소 data/hymnal-2015/sources/unison/ (3분할)', parts


def extract(page, dest):
    """원본 page쪽(782쪽 기준)의 내장 그림을 회색조 무손실 PNG로 dest에 저장한다."""
    from PIL import Image
    _, files = resolve()
    for pdf, first, last in files:
        if first <= page <= last:
            local_page = page - first + 1
            break
    else:
        sys.exit(f'{page}쪽은 원본 범위(1~782) 밖입니다.')
    if not shutil.which('pdfimages'):
        sys.exit('pdfimages가 없습니다(brew install poppler).')
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['pdfimages', '-png', '-f', str(local_page), '-l', str(local_page), str(pdf), f'{tmp}/x'],
                       check=True, stderr=subprocess.DEVNULL)
        got = sorted(Path(tmp).glob('x-*.png'))
        if len(got) != 1:
            sys.exit(f'{page}쪽에서 그림을 {len(got)}개 찾았습니다(1개여야 함). 손으로 확인하세요.')
        Image.open(got[0]).convert('L').save(dest, optimize=True)


def main(argv):
    if not argv or argv[0] not in ('source', 'page', 'add', 'guess', 'heads'):
        sys.exit(__doc__)
    cmd, rest = argv[0], argv[1:]
    if cmd == 'source':
        print(resolve()[0])
        return
    if cmd == 'guess':
        known = sorted((int(k), int(Path(v['images'][0]).stem[5:]))
                       for k, v in json.loads(VERIFIED.read_text(encoding='utf-8'))['hymns'].items())
        known += [(101, 149)]  # 101장이 149쪽에서 시작한다(분할 경계, sources/unison/README.md)
        known.sort()
        for n in (int(x) for x in rest):
            hit = [pg for k, pg in known if k == n]
            if hit:
                print(f'{n}장: 등록됨 {hit[0]}쪽'); continue
            lo = max([kp for kp in known if kp[0] < n], default=(1, 1))
            hi = min([kp for kp in known if kp[0] > n], default=(800, 782))
            est = lo[1] + (n - lo[0]) * (hi[1] - lo[1]) / (hi[0] - lo[0])
            a, b = max(lo[1], int(est) - 6), min(hi[1], int(est) + 6)
            print(f'{n}장: 약 {int(est)}쪽 — heads {a} {b} 로 확인 (기준 {lo[0]}장={lo[1]}쪽, {hi[0]}장={hi[1]}쪽)')
        return
    if cmd == 'heads':
        from PIL import Image, ImageDraw, ImageFont
        if '--out' not in rest:
            sys.exit('사용: hymnal-unison.py heads <첫 쪽> <끝 쪽> --out <파일 이름(확장자 없이)>')
        i = rest.index('--out'); base = Path(rest[i + 1]); first, last = int(rest[0]), int(rest[1])
        try:
            font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 40)
        except OSError:
            font = ImageFont.load_default()
        print('원본:', resolve()[0])
        tiles = []
        with tempfile.TemporaryDirectory() as tmp:
            for pg in range(first, last + 1):
                extract(pg, Path(tmp) / 'p.png')
                im = Image.open(Path(tmp) / 'p.png'); w, h = im.size
                top = im.crop((0, 0, w, int(h * .13))); top = top.resize((760, int(760 * top.height / w)))
                tile = Image.new('L', (900, top.height), 255); tile.paste(top, (140, 0))
                ImageDraw.Draw(tile).text((5, 20), str(pg), fill=0, font=font)
                tiles.append(tile)
        base.parent.mkdir(parents=True, exist_ok=True)
        for k in range(0, len(tiles), 20):
            grp = tiles[k:k + 20]
            sheet = Image.new('L', (900, sum(t.height for t in grp)), 255); y = 0
            for t in grp:
                sheet.paste(t, (0, y)); y += t.height
            out = Path(f'{base}.png' if k == 0 else f'{base}-{k // 20 + 1}.png')
            sheet.save(out); print(out)
        return
    if cmd == 'page':
        out = None
        if '--out' in rest:
            i = rest.index('--out'); out = Path(rest[i + 1]); rest = rest[:i] + rest[i + 2:]
        out = out or Path(tempfile.mkdtemp(prefix='hymn-'))
        pages = [int(x) for x in rest]
        out.mkdir(parents=True, exist_ok=True)
        print('원본:', resolve()[0])
        for p in pages:
            dest = out / f'page-{p:04d}.png'
            extract(p, dest)
            print(dest)
        return
    # add <곡 번호> <쪽> [쪽...]
    if len(rest) < 2 or not all(x.isdigit() for x in rest):
        sys.exit('사용: hymnal-unison.py add <곡 번호> <쪽> [쪽...]')
    number, pages = rest[0], [int(x) for x in rest[1:]]
    print('원본:', resolve()[0])
    data = json.loads(VERIFIED.read_text(encoding='utf-8'))
    images = []
    for p in pages:
        rel = f'data/hymnal-2015/unison-images/page-{p:04d}.png'
        dest = ROOT / rel
        if dest.exists():
            print(f'이미 있음(손댄 그림일 수 있어 덮어쓰지 않음): {rel}')
        else:
            extract(p, dest)
            print('저장:', rel)
        images.append(rel)
    old = data['hymns'].get(number)
    if old and old['images'] != images:
        print(f'{number}장 기존 등록을 바꿉니다: {old["images"]} → {images}')
    data['hymns'][number] = {'images': images}
    data['hymns'] = dict(sorted(data['hymns'].items(), key=lambda kv: int(kv[0])))
    VERIFIED.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{number}장 등록. 이어서 node scripts/build-worship-slides.js 와 trim-hymn-scores.py를 실행하세요.')


if __name__ == '__main__':
    main(sys.argv[1:])
