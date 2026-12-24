// 자주 묻는 질문 강조: 답변마다 핵심 한 곳만, 짧게(2026-12-24 사용자 지적 「글씨 강조가 너무 심함」)
import { describe, it, expect } from 'vitest';
import { CHURCH_DATA } from './helpers/loadData.js';

const answers = [
    ...CHURCH_DATA.faq.categories.flatMap(c => c.items),
    ...Object.entries(CHURCH_DATA.visit.move?.after.faq || {}).map(([q, v]) => ({ q, ...v }))
];

describe('자주 묻는 질문 강조', () => {
    it.each(answers.map(i => [i.q, i.a]))('한 곳 이하, 25자 이내: %s', (q, a) => {
        const marks = [...a.matchAll(/<(strong|em)>(.*?)<\/\1>/g)].map(m => m[2]);
        expect(marks.length, marks.join(' / ')).toBeLessThanOrEqual(1);
        for (const m of marks) expect(m.length, m).toBeLessThanOrEqual(25);
    });
});
