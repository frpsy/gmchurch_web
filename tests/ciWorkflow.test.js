import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/* 검사를 나눠 돌려도 빠지는 것이 없고, 하나라도 실패하면 병합 기준인 test가 통과하지 못한다(2026-12-24) */
describe('CI 검사 구성', () => {
    const yml = fs.readFileSync('.github/workflows/test.yml', 'utf8');
    it('단위 테스트·그림 색·화면 점검 세 묶음을 모두 돌린다', () => {
        expect(yml).toContain('run: npm test');
        expect(yml).toContain('hero-tone.py check');
        expect(yml).toMatch(/part: \[pages-1, pages-2, rest\]/);
        expect(yml).toContain('site-check.mjs smoke --part ${{ matrix.part }}');
    });
    it('test는 나머지 결과가 모두 success일 때만 통과한다', () => {
        const last = yml.slice(yml.indexOf('\n  test:'));
        expect(last).toContain('needs: [unit, smoke]');
        expect(last).toContain('if: always()');
        expect(last).toContain('[ "${{ needs.unit.result }}" = "success" ] && [ "${{ needs.smoke.result }}" = "success" ]');
    });

    it('브라우저 점검은 멈추면 5분에서 끊는다', () => {
        expect(yml.slice(yml.indexOf('  smoke:'), yml.indexOf('  test:'))).toMatch(/^    timeout-minutes: 5$/m);
    });
});
