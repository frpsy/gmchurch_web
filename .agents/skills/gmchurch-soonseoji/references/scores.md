# 성가 악보

성가 악보는 늘 단성판 원본에서 뽑는다(2026-11-29). 옛 634쪽 JPG보다 2.5배 선명하고 파일도 작다. 상세는 `docs/bulletin-procedure.md` 「성가 원본 파일」, 검사는 `tests/hymnalUnisonSource.test.js`·`tests/hymnalImages.test.js`다.

- 원본: 로컬 `~/Downloads/교회자료/성공회_성가2015_단성판.pdf`가 먼저, 없으면 저장소 `data/hymnal-2015/sources/unison/`.
- 634쪽 이미지, 782쪽 단성판, 811쪽 전체판은 서로 다른 자료다. 쪽 번호와 색인을 섞지 않는다. `data/hymnal-2015/index.json`은 634쪽 자료의 색인이다.
- 단성판에 없는 곡만 전체판이나 옛 그림을 쓰고, `unison-verified.json`의 `missing`에 번호와 이유를 적는다. 뽑은 기록은 `sources/manifest.json`의 `unisonWhole`에 남는다.

## 순서
1. `unison-verified.json`에 있는 번호는 번호만 넣으면 악보가 이어진다. 없는 번호는 찾아서 더한다.
   - `python3 scripts/hymnal-unison.py guess <번호…>`
   - `python3 scripts/hymnal-unison.py heads <첫 쪽> <끝 쪽> --out <파일>`: 쪽 윗부분을 한 장에 모아 번호를 읽는다.
   - `python3 scripts/hymnal-unison.py add <번호> <쪽…>`
2. `worship-texts/hymns.json`에 없는 곡은 `title`과 `pdfPage`(악보 이미지 쪽 번호)를 더한다.
3. 옆 찬송이나 앞 곡 끝부분이 섞인 쪽은 빈 띠에서 잘라 그 곡만 남긴다(2026-11-22 사용자 지시). 화면에 다른 찬송 번호가 보이면 안 된다.
4. 차례로 돌린다.
   - `node scripts/build-worship-slides.js YYYY-MM-DD`
   - `python3 scripts/clean-hymn-edges.py YYYYMMDD`: 가장자리 검은 스캔 띠와 자국을 지운다(2026-11-22 사용자 지시). 악보 내용은 건드리지 않는다.
   - `python3 scripts/trim-hymn-scores.py YYYYMMDD`: 흰 여백과 긴 빈 띠를 줄인다(2026-11-29 승인). 가사·곡조 출처는 남긴다. `trimmed.json`에 적혀 다시 자르지 않는다.
   - `python3 scripts/clean-hymn-edges.py check`: 가장자리 자국이 남았는지 확인한다. 남으면 CI도 실패한다(2026-12-27 사용자 지시 「자국 재발 방지」). `all`로 지운다.
   - `node scripts/hymnal-web-exclude.js`
5. 그 주 악보를 한 장에 모아 눈으로 본다. 번호·제목·쪽 순서가 맞는지, 옆 찬송이나 검은 띠가 남았는지 보고 남았으면 손으로 마저 자른다(사례: 65·264·369장, 니케아신경).

원본 스캔(`hymnal-2015/images`)을 손으로 자르면 `manifest.json`의 `sha256`·`bytes`·`width`·`height`와 `imageBytes`를 새 파일에 맞춘다.

## 화면
여러 쪽 악보는 휴대폰 한 화면에 들어오면 카드 하나로 이어 붙이고, 넘으면 쪽 경계에서 나눈다(2026-12-06 사용자 지시). `scoreHtml`과 `joinScore`가 처리하니 데이터는 쪽별 `scores` 배열 그대로 둔다. 처음부터 한 쪽이었던 것처럼 보여야 하므로 새 악보는 이음매를 눈으로 확인한다.
