#!/usr/bin/env python3
"""성무일과 낭독 음원(daily-office/voice/)을 이 컴퓨터에서 만든다. 본문을 밖으로 보내지 않는다.

  준비: uv venv --python 3.12 VENV && uv pip install --python VENV/bin/python supertonic==1.3.1  (ffmpeg도 필요하다)
  전체: VENV/bin/python scripts/build-daily-office-voice.py            이미 있는 줄은 건너뛴다. 끊겨도 다시 돌리면 이어진다
  일부: VENV/bin/python scripts/build-daily-office-voice.py night      예식 하나만(morning·midday·evening·night)
  검수: python3 scripts/build-daily-office-voice.py --check 받아쓰기프로그램   음원을 받아써서 본문과 다른 줄을 보여 준다
  정리: python3 scripts/build-daily-office-voice.py --prune            본문에서 없어진 줄의 음원을 지운다

음성 모델은 Supertone/supertonic-3(OpenRAIL-M)이다. 라이선스에 따라 앱 설정에 「AI 음성」이라고 밝힌다.
성서 독서는 분량이 커서 만들지 않는다. 음원이 없는 줄은 앱이 기기 목소리로 읽는다.
음원 이름은 줄 글의 지문이라, 본문을 고치면 그 줄만 다시 만들면 된다. 만든 뒤 커밋한다.
"""
import difflib, json, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'daily-office')
OUT = os.path.join(ROOT, 'voice')
VOICE, STEPS, SPEED = 'F5', 8, 0.95
FIXED = ['기도합시다.', '주님의 말씀입니다.', '하느님께 감사합니다.']


def load(name):
    with open(os.path.join(ROOT, 'data', name + '.json'), encoding='utf-8') as f:
        return json.load(f)


def clean(text):
    """앱의 ic()와 같다. 음원 이름이 맞으려면 글자까지 같아야 한다."""
    text = re.sub(r'\s{2,}', ' ', re.sub('[○●◎†‡¶✛✠]', ', ', text or ''))
    return re.sub(r',\s*,', ',', text).strip()


def name_of(line):
    """앱의 dv.id()와 같은 지문(cyrb53)."""
    mul = lambda a, b: (a * b) & 0xFFFFFFFF
    h1, h2 = 0xDEADBEEF, 0x41C6CE57
    for ch in line:
        h1, h2 = mul(h1 ^ ord(ch), 2654435761), mul(h2 ^ ord(ch), 1597334677)
    a = mul(h1 ^ (h1 >> 16), 2246822507) ^ mul(h2 ^ (h2 >> 13), 3266489909)
    b = mul(h2 ^ (h2 >> 16), 2246822507) ^ mul(a ^ (a >> 13), 3266489909)
    return format(4294967296 * (2097151 & b) + a, 'x')


def lines(only=None):
    got = []
    for office in load('offices')['offices']:
        if only in (None, office['office']):
            got += [b.get('text') or b.get('title') for b in office['blocks'] if b['type'] not in ('title', 'rubric')]
    if only is None:
        for c in load('canticles')['canticles']:
            got += [c['name']] + [v['text'] for v in c['verses']]
        got += [t for c in load('collects')['collects'] for y in c['cycles'] for t in y['texts']]
        feasts = load('feast-collects')
        got += [x.get('text') for x in feasts['feasts'] + feasts['commons']]
        got += [f"{n}독서는 {b['name_ko']}의 말씀입니다." for b in load('bible-books') for n in (1, 2, 3)]
        got += FIXED
        for p in load('psalter')['psalms']:
            got += [f"시편 {p['number']}편", p.get('gloria')] + [v['text'] for v in p['verses'] if not v.get('part')]
    return [l for l in dict.fromkeys(map(clean, got)) if re.search('[가-힣]', l) and '( )' not in l]


def number(m):
    n, out = int(m.group()), ''
    if n > 9999:
        return m.group()
    for unit, word in ((1000, '천'), (100, '백'), (10, '십')):
        if n >= unit:
            out += ('' if n // unit == 1 else ' 일이삼사오육칠팔구'[n // unit]) + word
            n %= unit
    return out + (' 일이삼사오육칠팔구'[n] if n else '') or '영'


def spoken(line):
    """화면 기호에서 온 쉼표와 끝의 장절 표시는 읽지 않고, 숫자는 한글로 읽는다."""
    s = re.sub(r'\s*\([^()]*\d+:[^()]*\)\s*$', '', line)
    s = re.sub(r'\([^가-힣)]*[A-Za-z][^)]*\)', '', s)
    s = re.sub(r'(\d+):([\d\s,-]*\d)', lambda m: f'{m[1]}편 ' + re.sub(r'(\d+)-(\d+)', r'\1절에서 \2절', m[2]), s)
    s = re.sub(r'([.?!,”’"])\s*,\s*', r'\1 ', s)
    return re.sub(r'\d+', number, re.sub(r'\s+,', ',', s)).strip(' ,')


def have():
    return {f[:-4] for f in os.listdir(OUT) if f.endswith('.m4a')} if os.path.isdir(OUT) else set()


def write_index():
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'index.json'), 'w') as f:
        json.dump(sorted(have()), f, separators=(',', ':'))


def build(only):
    import numpy as np
    from supertonic import TTS
    os.makedirs(OUT, exist_ok=True)
    done = have()
    todo = [l for l in lines(only) if name_of(l) not in done]
    print(f'만들 줄 {len(todo)}개, {sum(map(len, todo))}자', flush=True)
    tts = TTS()
    style = tts.get_voice_style(voice_name=VOICE)

    def save(line, wav):
        loud = np.flatnonzero(np.abs(wav) > 0.01)
        wav = wav[max(0, loud[0] - 2205):loud[-1] + 6615]
        wav = np.concatenate([wav, np.zeros(13230, wav.dtype)])
        part = os.path.join(OUT, name_of(line) + '.part')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', 'pipe:0', '-ar', '24000',
                        '-c:a', 'aac', '-b:a', '32k', '-movflags', '+faststart', '-f', 'mp4', part], input=wav.astype('<f4').tobytes(), check=True)
        os.replace(part, part[:-5] + '.m4a')

    with ThreadPoolExecutor(2) as pool:
        jobs = []
        for i, line in enumerate(todo, 1):
            wav, _ = tts.synthesize(spoken(line), voice_style=style, lang='ko', total_steps=STEPS, speed=SPEED)
            jobs.append(pool.submit(save, line, np.asarray(wav).reshape(-1)))
            if i % 50 == 0:
                print(f'{i}/{len(todo)}', flush=True)
        for job in jobs:
            job.result()
    write_index()
    print(f'끝, 음원 {len(have())}개')


def check(program, only):
    texts = {name_of(l): spoken(l) for l in lines(only)}
    names = [n for n in texts if n in have()]
    bare = lambda s: re.sub('[^가-힣]', '', s)
    low = []
    with tempfile.TemporaryDirectory() as tmp:
        wavs = [os.path.join(tmp, n + '.wav') for n in names]
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(lambda w: subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(OUT, os.path.basename(w)[:-4] + '.m4a'),
                                                    '-ar', '16000', '-ac', '1', w], check=True), wavs))
        for start in range(0, len(wavs), 200):
            out = subprocess.run([program, '--json', *wavs[start:start + 200]], capture_output=True, text=True, check=True).stdout
            for name, said in zip(names[start:], [json.loads(l)['text'] for l in out.splitlines() if l.startswith('{')]):
                score = difflib.SequenceMatcher(None, bare(texts[name]), bare(re.sub(r'\d+', number, said)), False).ratio()
                low.append((score, name, texts[name], said))
    low.sort()
    print(f'검수 {len(low)}줄, 평균 {sum(x[0] for x in low) / len(low):.3f}, 0.8 미만 {sum(x[0] < .8 for x in low)}줄')
    for score, name, text, said in low[:40]:
        print(f'{score:.2f} {name} | {text[:70]} | {said[:70]}')


def main():
    args = sys.argv[1:]
    if args[:1] == ['--check']:
        check(args[1], args[2] if len(args) > 2 else None)
    elif args[:1] == ['--prune']:
        for name in have() - {name_of(l) for l in lines()}:
            os.remove(os.path.join(OUT, name + '.m4a'))
        write_index()
    else:
        build(args[0] if args else None)


if __name__ == '__main__':
    main()
