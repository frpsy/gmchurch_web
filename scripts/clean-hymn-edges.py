#!/usr/bin/env python3
"""순서지 악보 이미지의 가장자리 검은 선·띠를 흰색으로 지운다(2026-11-29).

    python3 scripts/clean-hymn-edges.py 20261129

- trim-hymn-scores.py가 자른 뒤에도 남는 스캔 가장자리 자국(세로선, 아래쪽 검은 띠)을 지운다.
  trim-hymn-scores.py는 모서리 7px 안쪽만 검사해서 이런 띠를 놓친다.
- 상·하·좌·우 가장자리에서 안쪽으로, 평균 밝기가 어두운 줄이 이어지는 동안만 지운다.
  깊이는 짧은 변의 3%까지만 본다. 악보 내용과 출처 표기는 그보다 안쪽에 있어 건드리지 않는다.
- 다시 돌려도 안전하다. 지운 뒤에는 어두운 줄이 없으므로 바뀌지 않는다.
- 처리한 파일은 data/hymnal-2015/edge-cleaned.json에 적고, manifest.json의 해시·크기·imageBytes를 갱신한다.
"""

import hashlib
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
HYMNAL = ROOT / 'data/hymnal-2015'
DONE = HYMNAL / 'edge-cleaned.json'
LINE_MEAN_MAX = 235   # 이 밝기보다 어두운 줄만 자국으로 본다
DEPTH_RATIO = 0.03    # 가장자리에서 짧은 변의 3%까지만 본다


def line_mean(gray, axis, idx):
    w, h = gray.size
    px = gray.load()
    if axis == 'row':
        return sum(px[x, idx] for x in range(w)) / w
    return sum(px[idx, y] for y in range(h)) / h


def clean(path: Path) -> tuple:
    im = Image.open(path)
    mode = 'L' if im.mode == 'L' else 'RGB'
    gray = im.convert('L')
    w, h = gray.size
    depth = max(1, int(min(w, h) * DEPTH_RATIO))
    white = 255 if mode == 'L' else (255, 255, 255)
    out = im.convert(mode)
    px = out.load()
    cleared = 0

    def paint(axis, idx):
        if axis == 'row':
            for x in range(w):
                px[x, idx] = white
        else:
            for y in range(h):
                px[idx, y] = white

    # 위·아래 (행), 왼쪽·오른쪽 (열) 순서로 각 가장자리를 안쪽으로 훑는다
    for axis, order in [('row', [range(0, depth), range(h - 1, h - 1 - depth, -1)]),
                        ('col', [range(0, depth), range(w - 1, w - 1 - depth, -1)])]:
        size = h if axis == 'row' else w
        for seq in order:
            for idx in seq:
                if idx < 0 or idx >= size:
                    break
                if line_mean(gray, axis, idx) >= LINE_MEAN_MAX:
                    break
                paint(axis, idx)
                cleared += 1
            # 같은 축의 반대편을 훑을 때 이미 흰색으로 바뀐 줄은 gray 정보가 낡았으므로 다시 읽는다
            gray = out.convert('L')

    if cleared:
        if path.suffix == '.jpg':
            out.save(path, quality=92)
        else:
            out.save(path, optimize=True)
    return cleared


def main() -> None:
    if len(sys.argv) != 2 or not sys.argv[1].isdigit():
        sys.exit('사용법: python3 scripts/clean-hymn-edges.py YYYYMMDD')
    book = json.loads((ROOT / f'data/worship/{sys.argv[1]}.book.json').read_text())
    files = sorted({s for sec in book['sections'] for it in sec['items']
                    for s in (it.get('scores') or ([it['score']] if it.get('score') else []))
                    if s.startswith('data/hymnal-2015/')})
    done = json.loads(DONE.read_text()) if DONE.exists() else {'note': '', 'files': {}}
    done['note'] = 'scripts/clean-hymn-edges.py로 가장자리 검은 자국을 지운 악보. 다시 돌려도 안전하다.'
    changed = []
    for rel in files:
        key = rel.removeprefix('data/hymnal-2015/')
        n = clean(ROOT / rel)
        if n:
            changed.append(key)
            done['files'][key] = n
            print(f'{key}: 가장자리 줄 {n}개 지움')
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
