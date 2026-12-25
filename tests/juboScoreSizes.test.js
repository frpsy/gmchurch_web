import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { build, OUT } from '../scripts/jubo-score-sizes.js';

// 크기가 없거나 낡으면 악보가 늦게 뜰 때 읽던 줄이 밀린다(2026-12-25)
describe('순서지 악보 크기 목록', () => {
    it('실제 그림과 같다(다르면 node scripts/jubo-score-sizes.js)', () => {
        expect(readFileSync(OUT, 'utf8')).toBe(build());
    });
});
