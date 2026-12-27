import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('옛 아이폰', () => {
    // 정규식 lookbehind는 사파리 16.4부터다. 그 전에는 파일 전체가 읽히지 않는다(2026-12-27)
    it.each(['app.js', 'data.js', 'jubo/index.html', 'jubo/sw.js'])('%s에 lookbehind가 없다', file => {
        expect(readFileSync(new URL('../' + file, import.meta.url), 'utf8')).not.toMatch(/\(\?<[=!]/);
    });
});
