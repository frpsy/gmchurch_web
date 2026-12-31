---
name: gmchurch-score
description: 광명교회 반주자용 모바일 악보(score/)에 새 예배의 찬양 악보를 올리거나 곡·연주 메모·순서를 고칠 때 쓴다. "모바일 악보", "반주 악보", "찬양 악보 올려", 찬양 PDF가 오면 이 스킬을 따른다. 순서지(jubo/)는 gmchurch-soonseoji 스킬이다.
---

# 반주자용 모바일 악보 올리기

주소는 개발 `/score/`, 공식 `/score/`이다. 기본 화면은 다가오는 예배 중 가장 가까운 날이고, 지난 예배는 `?date=YYYYMMDD`, 곡 하나는 `?song=곡ID`다.

## 구조
곡은 한 번만 저장하고 예배가 곡ID로 가리킨다. 같은 곡을 다시 부르면 그림을 새로 만들지 않는다.

| 파일 | 내용 | 누가 |
|---|---|---|
| `data/score/src/<곡ID>.json` | `title`, `key`, `parts`(PDF와 그림 번호), 필요할 때만 `cuts`·`mids` | 사람·AI |
| `data/score/weeks/YYYYMMDD.json` | `date`, `name`, `songs`(`id`, `tab`, `short`, `note`) | 사람·AI |
| `data/score/songs/*.png`, `songs.json`, `index.json` | 만들어지는 파일. 손으로 고치지 않는다 | `scripts/score.py` |

## 순서
1. `python3 scripts/score.py draft YYYYMMDD 받은.pdf`. PDF를 `data/hymnal-2015/sources/praise/`에 보관하고 그림 번호와 쪽 미리보기를 보여 준다. 미리보기를 눈으로 보고 곡·쓰임·연주 지시를 읽는다.
2. 「이미 있는 곡」 목록에서 같은 곡을 찾는다. 키나 악보가 다르면 새 곡ID(예: `…-in-c`)로 만든다.
3. 새 곡마다 `src/<곡ID>.json`을 적는다. 곡ID는 영문 소문자와 `-`만 쓴다.
   - PDF 속 그림: `{"pdf": "…", "image": 0}`
   - 그림이 없는(벡터) PDF나 한 쪽에 여러 곡: `{"pdf": "…", "page": 1, "box": [왼쪽, 위, 오른쪽, 아래]}` (0~1 비율)
   - 사진·캡처: `{"file": "저장소 안 경로"}`
   - 한 곡이 여러 그림이면 `parts`에 차례로 적는다.
4. `weeks/YYYYMMDD.json`을 적는다. `tab`은 쓰임(입당 1), 탭이 길면 `short`(봉헌), 연주 지시는 `note`(「B♭ 키로」, 「후렴 2번」, 「앞 곡에 이어서」). 악보 위 한 줄(18px)에 제목(진하게)·성가 번호·키(회색)가 나오고, `note`가 있으면 키 대신 파란 글씨로 나온다. 번호는 `title` 끝 괄호(「(성가 92)」)에서 읽는다. **인쇄되었거나 받은 지시만 적고 추측하지 않는다.**
5. `python3 scripts/score.py build <새 곡ID …>` → `python3 scripts/score.py check <새 곡ID …>`. 확인용 그림에서 파란 선(단 경계)이 코드·가사를 자르지 않는지, 빨간 선이 마디 줄에 있는지 본다. 틀리면 `cuts`(원본 그림의 세로 픽셀, 끝 포함)나 `mids`(`{"단 번호": 가로 비율}`)를 적고 다시 만든다. 2026-12-30 기준 자동 검출은 6곡 49곳의 단 경계를 모두 맞혔고, 마디 줄은 42곳 중 2~3곳을 손으로 고쳤다.
6. 원본 PDF와 화면을 나란히 놓고 곡 수·순서·빠진 단을 대조한다. 390px 화면에서 넘겨 본다.
7. `npm test` → PR → `scripts/merge-when-green.sh`. 완료 보고는 개발 주소와 화면 캡처로 한다.

## 지킬 것
- 교회 안에서만 본다. 홈페이지에서 링크하지 않고 `noindex`와 `robots.official.txt`의 `/data/score/` 차단을 그대로 둔다.
- 밝은 화면만 쓴다. 아래 막대에 색 번짐을 넣지 않는다(사용자가 거슬린다고 함).
- 악보를 화면에 최대한 채우고 곡 이동은 한 번에 되어야 한다.
- 원본 그림 폭이 1,000px보다 작으면 흐리다고 알리고 큰 원본을 부탁한다.
- 오프라인 저장(`score/sw.js`)은 그림 주소의 `?v=`로 새 판을 구분한다. `songs.json`을 손으로 고치면 옛 그림이 남는다.
