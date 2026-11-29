#!/usr/bin/env python3
"""순서지 악보 스캔의 글자·음표를 선명하게 한다(2026-11-29 사용자 지시).

    python3 scripts/enhance-hymn-scans.py 20261129

- 스캔 흑백화: 종이 밝기(상위 10%)는 흰색으로 맞추고, 잉크의 가장 어두운 쪽(하위 0.5%)은 검정으로 늘린다.
  연한 회색 잉크를 진하게 만들고, 종이 얼룩은 흰색으로 날린다.
- 그다음 약한 언샤프 마스크로 흐린 선의 가장자리를 살린다.
- 원본 스캔을 바꾸므로 manifest.json의 해시·크기·imageBytes를 갱신한다(tests/hymnalImages.test.js).
- 처리한 파일은 data/hymnal-2015/enhanced.json에 적는다. 다시 돌리면 같은 값이라 결과가 바뀌지 않는다.
  다만 이미 보정한 파일을 또 보정하면 선이 굵어지므로 기록된 파일은 건너뛴다.
"""

import hashlib
import json
import sys
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
HYMNAL = ROOT / 'data/hymnal-2015'
DONE = HYMNAL / 'enhanced.json'
INK_Q = 0.005   # 가장 어두운 잉크 쪽 0.5%를 검정으로
PAPER_Q = 0.90  # 종이 쪽 상위 10%를 흰색으로
UNSHARP = dict(radius=1.0, percent=60, threshold=2)


def percentile(hist, total, q):
    acc = 0
    for v, c in enumerate(hist):
        acc += c
        if acc >= total * q:
            return v
    return 255


def enhance(path: Path) -> dict:
    im = Image.open(path)
    gray = im.convert('L')
    hist = gray.histogram()
    total = sum(hist)
    ink = percentile(hist, total, INK_Q)
    paper = percentile(hist, total, PAPER_Q)
    if paper - ink < 40:
        # 대비가 거의 없는 쪽(빈 쪽)은 건드리지 않는다
        return {}
    lut = []
    for v in range(256):
        if v <= ink:
            lut.append(0)
        elif v >= paper:
            lut.append(255)
        else:
            lut.append(round((v - ink) * 255 / (paper - ink)))
    out = gray.point(lut).filter(ImageFilter.UnsharpMask(**UNSHARP))
    if path.suffix == '.jpg':
        out.save(path, quality=92)
    else:
        out.save(path, optimize=True)
    return {'ink': ink, 'paper': paper}


def main() -> None:
    if len(sys.argv) != 2 or not sys.argv[1].isdigit():
        sys.exit('사용법: python3 scripts/enhance-hymn-scans.py YYYYMMDD')
    book = json.loads((ROOT / f'data/worship/{sys.argv[1]}.book.json').read_text())
    files = sorted({s for sec in book['sections'] for it in sec['items']
                    for s in (it.get('scores') or ([it['score']] if it.get('score') else []))
                    if s.startswith('data/hymnal-2015/')})
    done = json.loads(DONE.read_text()) if DONE.exists() else {'note': '', 'files': {}}
    done['note'] = 'scripts/enhance-hymn-scans.py로 글자·음표를 선명하게 한 악보. 다시 돌리지 않는다.'
    changed = []
    for rel in files:
        key = rel.removeprefix('data/hymnal-2015/')
        if key in done['files']:
            print(f'{key}: 이미 처리됨, 건너뜀')
            continue
        info = enhance(ROOT / rel)
        if info:
            changed.append(key)
            done['files'][key] = info
            print(f'{key}: 잉크 {info["ink"]} → 0, 종이 {info["paper"]} → 255')
        else:
            done['files'][key] = {'skipped': True}
            print(f'{key}: 대비가 거의 없어 건너뜀')
    DONE.write_text(json.dumps(done, ensure_ascii=False, indent=2, sort_keys=True) + '\n')

    manifest_path = HYMNAL / 'manifest.json'
    manifest = json.loads(manifest_path.read_text())
    for page in manifest['pages']:
        if page['file'] in changed:
            p = HYMNAL / page['file']
            data = p.read_bytes()
            with Image.open(p) as im:
                page.update(width=im.width, height=im.height, bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
    manifest['imageBytes'] = sum(p['bytes'] for p in manifest['pages'])
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    print(f'처리 {len(changed)}개 (대상 {len(files)}개)')


if __name__ == '__main__':
    main()
