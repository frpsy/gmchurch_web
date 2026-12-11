import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const targets = app.slice(app.indexOf('const MoreToggle'), app.indexOf('_MIN_HIDDEN_PX'));

describe('예배 페이지 접기', () => {
    it('전례 공간과 감사성찬례 순서는 접지 않는다', () => {
        expect(targets).not.toContain('#worship-space');
        expect(targets).not.toContain('#worship-eucharist');
    });
});
