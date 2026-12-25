// 포인트 색(저녁 하늘 파랑)은 누르면 이동하는 곳에만 쓴다(docs/dev-guide.md, 2026-12-25)
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const values = name => [...css.matchAll(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, 'g'))].map(m => m[1]);   // [밝은 화면, 어두운 화면]

const luminance = hex => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
};

describe('포인트 색', () => {
    it('버튼 글자는 평소·올림·누름, 밝은·어두운 화면에서 모두 4.5:1을 넘는다', () => {
        for (const name of ['--md-cta', '--md-cta-hover', '--md-cta-pressed']) {
            const pair = values(name);
            expect(pair, name).toHaveLength(2);
            for (const hex of pair) expect(contrast('#ffffff', hex), `${name} ${hex}`).toBeGreaterThanOrEqual(4.5);
        }
    });

    it('링크 글자는 카드 면과 옅은 면에서 4.5:1을 넘는다', () => {
        const [light, dark] = values('--point');
        for (const face of ['#ffffff', '#f5f5f5', '#ececec']) expect(contrast(light, face), face).toBeGreaterThanOrEqual(4.5);
        for (const face of ['#1e1e1e', '#292828', '#353434']) expect(contrast(dark, face), face).toBeGreaterThanOrEqual(4.5);
    });

    it('면에는 핵심 버튼 말고 쓰지 않는다', () => {
        const fills = [...css.matchAll(/([^{}]+)\{[^{}]*background(?:-color)?:[^;}]*var\(--(?:point|md-cta)[^;}]*/g)].map(m => m[1].trim());
        expect(fills.length).toBeGreaterThan(0);
        for (const selector of fills) expect(selector).toMatch(/btn-next--primary|btn-hero-primary/);
    });
});
