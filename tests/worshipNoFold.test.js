import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const targets = app.slice(app.indexOf('const MoreToggle'), app.indexOf('_MIN_HIDDEN_PX'));

describe('예배 페이지 접기', () => {
    it('예배와 기도 쪽은 아무것도 접지 않는다(2027-01-01)', () => {
        expect(targets).not.toContain('#worship-');
    });
});
