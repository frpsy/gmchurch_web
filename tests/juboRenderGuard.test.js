import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';

// 순서지가 화면에 그릴 때 빈 칸·준비 중 문구가 나오지 않는지 검사한다(2026-11-29 렌더링 실수 재발 방지).
// jubo/index.html의 실제 규칙을 그대로 따른다.
//  - 성경 본문: refKey로 책 이름을 바꾼 뒤 readings.json에서 본문을 찾아야 한다(찾지 못하면 "말씀 본문을 준비 중입니다").
//  - 성가: 악보 이미지가 하나라도 있어야 한다(없으면 "악보를 준비 중입니다").
//  - 성시: 절이 있어야 한다.
//  - 그 밖의 순서: 본문 줄이 있어야 한다. 설교·교회소식은 따로 그린다.
//  - 악보·표지 이미지는 파일이 있어야 한다.
const root = new URL('../', import.meta.url);
const read = rel => readFileSync(new URL(rel, root), 'utf8');
const json = rel => JSON.parse(read(rel));
const exists = rel => existsSync(new URL(rel, root));

const html = read('jubo/index.html');
const BIBLE = JSON.parse(/const BIBLE = (\{.*?\});/s.exec(html)[1]);

// jubo/index.html의 refKey와 같은 규칙
const refKey = ref => {
    const m = /^(.+?)\s+(\d+.*)$/.exec(String(ref || '').trim());
    return m && BIBLE[m[1]] ? `${BIBLE[m[1]]} ${m[2]}` : '';
};

// jubo/index.html의 readings 준비와 같은 규칙: readings.json 키를 책 id 기준으로 바꾼다
const readingsRaw = json('data/worship-texts/readings.json').readings || {};
const readings = {};
Object.entries(readingsRaw).forEach(([k, v]) => {
    const key = refKey(k);
    if (key) readings[key] = v;
});

const dates = json('data/jubo/index.json').dates;
const NO_BODY_OK = new Set(['설교', '교회소식']);

describe.each(dates)('순서지 화면 렌더 검사 %s', key => {
    const jubo = json(`data/jubo/${key}.json`);
    const book = json(`data/worship/${key}.book.json`);
    const items = book.sections.flatMap(s => s.items);

    it('성경 본문 항목은 readings.json에서 본문을 찾는다', () => {
        items.filter(i => i.kind).forEach(i => {
            const passage = readings[refKey(i.ref)];
            expect(passage, `${i.label} "${i.ref}"`).toBeTruthy();
            expect(passage.verses?.length, `${i.label} "${i.ref}" 절 수`).toBeGreaterThan(0);
        });
    });

    it('성시는 절이 있다', () => {
        items.filter(i => i.label === '성시').forEach(i => {
            expect((i.lines || []).length, '성시 절').toBeGreaterThan(0);
        });
    });

    it('성가는 악보 이미지가 있고 파일도 있다', () => {
        items.filter(i => /^성가 /.test(i.ref || '')).forEach(i => {
            const scores = [i.score, ...(i.scores || [])].filter(Boolean);
            expect(scores.length, `${i.label} ${i.ref} 악보`).toBeGreaterThan(0);
            scores.forEach(s => expect(exists(s), s).toBe(true));
        });
    });

    it('본문 줄이 없는 항목은 설교·교회소식 말고는 없다', () => {
        items
            .filter(i => !i.kind && !NO_BODY_OK.has(i.label) && !(i.scores || []).length && !i.score)
            .forEach(i => {
                expect((i.lines || []).length, `${i.label} 본문`).toBeGreaterThan(0);
            });
    });

    it('표지 그림 파일이 있다', () => {
        expect(jubo.cover ? exists(jubo.cover.src) : true).toBe(true);
    });
});
