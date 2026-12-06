import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

// 순서지는 「병자」 대신 「병든이들」로 적는다(2026-12-06 사용자 지시). 성서 인용 본문은 검사하지 않는다.
const root = new URL('../', import.meta.url);
const files = [
    'data/worship-texts/responses.json',
    'data/worship-order.json',
    'data/bulletin-news.json',
    ...readdirSync(new URL('data/jubo/', root)).filter(f => /^\d{8}\.json$/.test(f)).map(f => `data/jubo/${f}`),
];

describe('순서지 「병든이들」 표기', () => {
    it.each(files)('%s 에 「병자」가 없다', file => {
        expect(readFileSync(new URL(file, root), 'utf8')).not.toContain('병자');
    });
});
