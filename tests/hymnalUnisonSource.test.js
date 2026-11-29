import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';

// 성가는 늘 단성판 원본에서 뽑는다(2026-11-29). 로컬 한 파일본이 없을 때 쓸 저장소 분할본이 빠짐없이 있는지 지킨다.
const root = new URL('../', import.meta.url);
const m = JSON.parse(readFileSync(new URL('data/hymnal-2015/sources/manifest.json', root), 'utf8'));

describe('성가 단성판 원본', () => {
    it('한 파일본 기록이 있다', () => {
        expect(m.unisonWhole.sha256).toMatch(/^[0-9a-f]{64}$/);
        expect(m.unisonWhole.pages).toBe(782);
        expect(m.unisonWhole.localPath).toContain('성공회_성가2015_단성판.pdf');
    });

    it('저장소 분할본이 1~782쪽을 빈틈없이 덮고 파일도 있다', () => {
        const parts = m.files.filter(f => f.path.startsWith('unison/')).sort((a, b) => a.pages[0] - b.pages[0]);
        let next = 1;
        parts.forEach(f => {
            expect(f.pages[0], f.path).toBe(next);
            next = f.pages[1] + 1;
            expect(existsSync(new URL(`data/hymnal-2015/sources/${f.path}`, root)), f.path).toBe(true);
        });
        expect(next - 1).toBe(m.unisonWhole.pages);
    });

    it('추출 도구가 로컬을 먼저, 없으면 저장소를 쓴다', () => {
        const py = readFileSync(new URL('scripts/hymnal-unison.py', root), 'utf8');
        expect(py).toContain("Downloads/교회자료/성공회_성가2015_단성판.pdf");
        expect(py.indexOf('local.is_file()')).toBeLessThan(py.indexOf("f['path'].startswith('unison/')"));
    });
});
