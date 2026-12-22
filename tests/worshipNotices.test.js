import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// 특별한 날의 예배는 날짜가 지나면 빠져야 하므로 정적 HTML에 굳어 있으면 안 된다
describe('예배와 기도의 특별한 날 예배', () => {
    it('정적 HTML에는 빈 자리만 둔다', () => {
        const html = readFileSync(new URL('../worship.html', import.meta.url), 'utf8');
        expect(html).toContain('<div class="worship-notices"></div>');
        expect(html).not.toContain('home-worship-notices');
    });

    it('홈과 오시는 길의 새 성당 이전 날짜가 같다', () => {
        const data = readFileSync(new URL('../data.js', import.meta.url), 'utf8');
        const linkWhen = data.match(/linkWhen: "([^"]+)"/)?.[1];
        if (!linkWhen) return; // 옮긴 뒤 visit.move를 지우면 볼 것이 없다
        expect(data).toContain(`when: "${linkWhen}"`);
        expect(data).toContain(`summary: "${linkWhen} `);
    });
});
