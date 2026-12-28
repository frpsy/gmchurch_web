import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

// 가운뎃점이 줄 맨 앞에 오지 않게 하는 이음 처리(app.js Middot)와 되풀이되는 그림 설명 방지
const app = fs.readFileSync('app.js', 'utf8');
const pattern = new RegExp(app.match(/PATTERN: \/(.+)\/g,/)[1], 'g');
const join = text => text.replace(pattern, '$1\u2060·');

describe('가운뎃점 이음', () => {
    it('한글 사이 가운뎃점은 앞말에 붙인다', () => {
        expect(join('구약·서신서·복음서')).toBe('구약\u2060·서신서\u2060·복음서');
    });
    it('이미 붙인 글과 빈칸을 둔 가운뎃점은 바꾸지 않는다', () => {
        const once = join('구약·서신서');
        expect(join(once)).toBe(once);
        expect(join('2026년 12월 20일 · 민숙희')).toBe('2026년 12월 20일 · 민숙희');
    });
    it('원본 데이터에는 이음 문자를 넣지 않는다', () => {
        expect(fs.readFileSync('data.js', 'utf8')).not.toContain('\u2060');
    });
});

describe('닫는 괄호·따옴표 뒤 조사 이음', () => {
    const closer = new RegExp(app.match(/CLOSER: \/(.+)\/g,/)[1], 'g');
    const glue = text => text.replace(closer, '$1\u2060');
    it('조사가 다음 줄에 홀로 남지 않게 괄호·따옴표에 붙인다', () => {
        expect(glue('결혼(이혼)을 위해')).toBe('결혼(이혼)\u2060을 위해');
        expect(glue('‘교제와 일치’의 관계')).toBe('‘교제와 일치’\u2060의 관계');
    });
    it('띄어 쓴 자리와 이미 붙인 글은 바꾸지 않는다', () => {
        expect(glue('강복(축복 기도) 순서')).toBe('강복(축복 기도) 순서');
        expect(glue(glue('강복(축복 기도)을'))).toBe(glue('강복(축복 기도)을'));
    });
});

describe('설교 그림 설명', () => {
    it('설명글이 그 글의 소제목을 그대로 되풀이하지 않는다', () => {
        const bodies = JSON.parse(fs.readFileSync('data/sermon-bodies.json', 'utf8'));
        Object.values(bodies).forEach(({ figures = [], sections = {} }) => {
            const titles = Object.values(sections).flat().map(String);
            figures.forEach(({ caption, alt }) => {
                expect(alt).toBeTruthy();
                if (caption) expect(titles).not.toContain(caption);
            });
        });
    });
});
