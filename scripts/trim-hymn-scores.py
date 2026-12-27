#!/usr/bin/env python3
"""순서지에 쓰는 성가 악보 이미지의 흰 여백을 줄인다(2026-11-29 사용자 승인).

    python3 scripts/trim-hymn-scores.py 20261129

- data/worship/YYYYMMDD.book.json이 쓰는 data/hymnal-2015/ 악보만 다룬다(build-worship-slides.js 뒤에 실행).
- 악보 내용의 바깥 상자에 여백(폭의 4%)만 남기고 자르고, 악보와 출처 표기 사이처럼 긴 빈 띠는 짧게 줄인다.
  가사·곡조 출처 표기는 남긴다. 모서리의 검은 스캔 자국은 흰색으로 덮는다.
- 한 번 처리한 파일은 data/hymnal-2015/trimmed.json에 적고 다시 자르지 않는다(되풀이하면 모서리 글자가 잘릴 수 있다).
- 원본 스캔(images/)을 바꾸면 manifest.json의 해시·크기·imageBytes를 갱신한다(tests/hymnalImages.test.js).
- 옆 찬송이 같은 쪽에 섞여 있으면 이 스크립트가 아니라 손으로 먼저 잘라 낸다(docs/bulletin-procedure.md 6-1).
"""

import hashlib
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
HYMNAL = ROOT / 'data/hymnal-2015'
DONE = HYMNAL / 'trimmed.json'


def trim(path: Path) -> tuple:
    im = Image.open(path)
    mode = 'L' if im.mode == 'L' else 'RGB'
    gray = im.convert('L')
    w, h = gray.size
    mask = gray.point(lambda v: 255 if v < 150 else 0)
    c = int(min(w, h) * 0.06)
    e = int(min(w, h) * 0.012)
    # 모서리 자국과 가장자리 검은 띠는 내용으로 치지 않는다
    for box in [(0, 0, c, c), (w - c, 0, w, c), (0, h - c, c, h), (w - c, h - c, w, h),
                (0, 0, w, e), (0, h - e, w, h), (0, 0, e, h), (w - e, 0, w, h)]:
        mask.paste(0, box)
    bx = mask.getbbox()
    if not bx:
        return im.size, im.size
    pad = int(w * 0.04)
    box = (max(0, bx[0] - pad), max(0, bx[1] - pad), min(w, bx[2] + pad), min(h, bx[3] + pad))
    out = im.convert(mode).crop(box)
    white = 255 if mode == 'L' else (255, 255, 255)

    # 잘라낸 뒤 모서리에 남은 검은 점은 흰색으로. 여백 안쪽만 지워 출처 줄 첫 글자(「곡조」)를 깎지 않는다(2026-12-27)
    ow, oh = out.size
    cc = int(min(ow, oh) * 0.05)
    g = out.convert('L').load()
    px = out.load()
    for y0, y1, x0, x1 in [(0, cc, 0, cc), (0, cc, ow - cc, ow), (oh - cc, oh, 0, cc), (oh - cc, oh, ow - cc, ow)]:
        for y in range(y0, y1):
            for x in range(x0, x1):
                inside = bx[0] - box[0] <= x < bx[2] - box[0] and bx[1] - box[1] <= y < bx[3] - box[1]
                if g[x, y] < 90 and not inside:
                    px[x, y] = white

    # 긴 빈 띠(어두운 점 4개 이하인 줄이 이어진 구간)는 폭의 5%로 줄인다
    m2 = out.convert('L').point(lambda v: 255 if v < 150 else 0)
    keep = int(ow * 0.05)
    rows, run = [], []
    for y in range(oh):
        if m2.crop((0, y, ow, y + 1)).histogram()[255] <= 4:
            run.append(y)
            continue
        rows += run if len(run) <= keep * 1.5 else run[:keep]
        run = []
        rows.append(y)
    rows += run[:keep]
    if len(rows) < oh:
        packed = Image.new(mode, (ow, len(rows)), white)
        for i, y in enumerate(rows):
            packed.paste(out.crop((0, y, ow, y + 1)), (0, i))
        out = packed

    if path.suffix == '.jpg':
        out.save(path, quality=92)
    else:
        out.save(path, optimize=True)
    return (w, h), out.size


def main() -> None:
    if len(sys.argv) != 2 or not sys.argv[1].isdigit():
        sys.exit('사용법: python3 scripts/trim-hymn-scores.py YYYYMMDD')
    book = json.loads((ROOT / f'data/worship/{sys.argv[1]}.book.json').read_text())
    files = sorted({s for sec in book['sections'] for it in sec['items']
                    for s in (it.get('scores') or ([it['score']] if it.get('score') else []))
                    if s.startswith('data/hymnal-2015/')})
    done = json.loads(DONE.read_text()) if DONE.exists() else {'note': '', 'files': []}
    done['note'] = 'scripts/trim-hymn-scores.py로 여백을 줄인 악보. 다시 자르지 않는다.'
    changed = []
    for rel in files:
        key = rel.removeprefix('data/hymnal-2015/')
        if key in done['files']:
            continue
        before, after = trim(ROOT / rel)
        done['files'].append(key)
        changed.append(key)
        print(f'{key}: {before} -> {after}')
    done['files'].sort()
    DONE.write_text(json.dumps(done, ensure_ascii=False, indent=2) + '\n')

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
    print(f'처리 {len(changed)}개, 이미 처리됨 {len(files) - len(changed)}개')


if __name__ == '__main__':
    main()
