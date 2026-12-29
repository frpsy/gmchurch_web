import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

// 전 쪽 점검에서 찾은 정렬·줄바꿈 결함(2026-12-29)
const css = fs.readFileSync('style.css', 'utf8');
const app = fs.readFileSync('app.js', 'utf8');

describe('정렬과 줄바꿈', () => {
    it('예배 카드의 단추 자리 규칙이 단추 공통 규칙보다 점수가 높다', () => {
        expect(css).toMatch(/\.newcomer-visit \.info-card \.btn-next--go \{[^}]*justify-self: end/);
    });
    it('교회력 절기 카드는 남는 높이를 줄마다 나누지 않는다', () => {
        expect(css).toMatch(/\.season-cards \.resource-desc \{ flex-grow: 0; \}/);
    });
    it('버스 번호는 정류장 이름 아랫줄에서 시작한다', () => {
        expect(css).toMatch(/\.bus-list \{\s*display: flex;/);
    });
    it('연혁의 지번은 붙임표에서 갈라지지 않는다', () => {
        const source = app.match(/const lot = text => text\.replace\(\/(.+)\/g, '(.+)'\);/);
        const lot = text => text.replace(new RegExp(source[1], 'g'), source[2]);
        expect(lot('중심상업지구 3-5, 성보프라자')).toBe('중심상업지구 <span class="nowrap">3-5,</span> 성보프라자');
        expect(lot('본교회 승격')).toBe('본교회 승격');
    });
});
