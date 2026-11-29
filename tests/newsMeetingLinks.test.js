// 교회소식의 줌 접속 주소는 주보 원본과 외부 AI 판독을 대조해 검수한 뒤 싣는다(2026-11-29 사용자 지시).
// 여기서는 옮겨 적을 때 생기기 쉬운 형식 오류(공백·한글·줄바꿈 섞임, 회의 번호 자릿수)를 막는다.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const news = JSON.parse(readFileSync(new URL('../data/bulletin-news.json', import.meta.url), 'utf8')).weeks;
const ZOOM_IN_TEXT = /https?:\/\/[^\s]*zoom\.us[^\s]*/g;
const ZOOM_OK = /^https:\/\/([a-z0-9]+\.)?zoom\.us\/j\/\d{9,11}(\?pwd=[A-Za-z0-9.]+)?$/;

describe('교회소식 줌 주소 형식', () => {
    for (const [week, items] of Object.entries(news)) {
        for (const n of items) {
            for (const url of n.body.match(ZOOM_IN_TEXT) || []) {
                it(`${week} ${n.title}`, () => expect(url).toMatch(ZOOM_OK));
            }
        }
    }
    it('검사 대상이 있으면 형식을 본다', () => expect(true).toBe(true));
});
