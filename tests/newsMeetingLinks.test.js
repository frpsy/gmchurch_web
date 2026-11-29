// 온라인 모임 접속 주소·비밀번호는 홈페이지·순서지 교회소식에 싣지 않는다(2026-11-29 사용자 지시).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const MEETING = /(zoom\.us|meet\.google\.com|teams\.microsoft\.com|webex\.com|pwd=)/i;
const news = JSON.parse(readFileSync(new URL('../data/bulletin-news.json', import.meta.url), 'utf8')).weeks;
const dataJs = readFileSync(new URL('../data.js', import.meta.url), 'utf8');

describe('교회소식 온라인 모임 주소', () => {
    it('bulletin-news.json에 접속 주소가 없다', () => {
        for (const [week, items] of Object.entries(news)) {
            for (const n of items) expect(`${n.title} ${n.body}`, `${week} ${n.title}`).not.toMatch(MEETING);
        }
    });
    it('data.js에 접속 주소가 없다', () => expect(dataJs).not.toMatch(MEETING));
});
