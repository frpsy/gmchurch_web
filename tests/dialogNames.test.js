// 확대창·목차 같은 대화상자는 낭독기가 용도를 알 수 있게 이름(aria-label·aria-labelledby)이 있어야 한다.
// 주보 확대창(#bulletin-lb)에 이름이 빠져 있던 것을 Codex 검토로 찾았다(2026-12-08).
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

describe('대화상자 이름', () => {
    it('app.js가 만드는 대화상자는 만든 뒤 몇 줄 안에 이름을 붙인다', () => {
        const lines = app.split('\n');
        const made = lines.flatMap((l, i) => /createElement\('dialog'\)|setAttribute\('role', 'dialog'\)/.test(l) ? [i] : []);
        expect(made.length).toBeGreaterThan(0);
        for (const i of made) {
            const near = lines.slice(Math.max(0, i - 4), i + 6).join('\n');
            expect(near, `app.js:${i + 1}`).toMatch(/\.setAttribute\('aria-label(ledby)?'/);   // 안쪽 단추의 aria-label은 대화상자 이름이 아니다
        }
    });
    it('HTML의 role="dialog"에도 이름이 있다', () => {
        const root = new URL('../', import.meta.url);
        for (const f of readdirSync(root).filter(f => f.endsWith('.html'))) {
            const html = readFileSync(new URL(f, root), 'utf8');
            for (const tag of html.match(/<[^>]*role="dialog"[^>]*>/g) || []) expect(tag, f).toMatch(/aria-label(ledby)?=/);
        }
    });
});
