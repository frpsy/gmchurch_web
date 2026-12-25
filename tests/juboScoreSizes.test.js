import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build, OUT } from '../scripts/jubo-score-sizes.js';

// 크기가 없거나 낡으면 악보가 늦게 뜰 때 읽던 줄이 밀린다(2026-12-25)
describe('순서지 악보 크기 목록', () => {
    it('실제 그림과 같다(다르면 node scripts/jubo-score-sizes.js)', () => {
        expect(readFileSync(OUT, 'utf8')).toBe(build());
    });

    // 느린 인터넷에서 12월 20일 악보(2.2MB)가 다 뜨는 데 18초 걸렸다(2026-12-25)
    it('한 주 악보의 합계는 1MB를 넘지 않는다(넘으면 python3 scripts/slim-scores.py)', () => {
        const root = new URL('../', import.meta.url);
        const { dates } = JSON.parse(readFileSync(new URL('data/jubo/index.json', root), 'utf8'));
        for (const d of dates) {
            const book = readFileSync(new URL(`data/worship/${d}.book.json`, root), 'utf8');
            const files = new Set(book.match(/data\/[^"]+\.(?:png|jpe?g)/g) || []);
            const total = [...files].reduce((n, f) => n + statSync(new URL(f, root)).size, 0);
            expect(total / 1024, `${d} 악보 KB`).toBeLessThan(1024);
        }
    });

    it('먼저 청하는 자료는 실제로 있는 파일이다', () => {
        const html = readFileSync(new URL('../jubo/index.html', import.meta.url), 'utf8');
        const early = /const EARLY = \{\};\s*\[([^\]]+)\]/.exec(html)[1].match(/data\/[\w./-]+/g);
        expect(early.length).toBeGreaterThan(3);
        for (const f of early) {
            expect(existsSync(new URL(`../${f}`, import.meta.url)), f).toBe(true);
            // 화면이 쓰는 이름과 달라지면 두 번 받는다
            expect(html).toContain(`Json('${f}')`);
        }
    });
});
