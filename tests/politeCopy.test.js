// 교회가 쓰는 안내문에는 「~하세요」 「~해 주세요」 「~하십시오」처럼 시키는 말투를 쓰지 않는다(2026-12-29 사용자 지시).
// 영상·설교 제목, 주보에서 온 소식, 성서·전례 응답은 원문이라 보지 않는다.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { CHURCH_DATA } from './helpers/loadData.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(root, f), 'utf-8').replace(/<!--[\s\S]*?-->/g, '');
const ORDER = /[가-힣]*(?:세요|십시오)(?![가-힣])/g;
const QUOTES = ['늘 기도하십시오'];
const orders = text => (QUOTES.reduce((t, q) => t.replaceAll(q, ''), text).match(ORDER) || []);

describe('안내문은 시키는 말투를 쓰지 않는다', () => {
    it('data.js', () => {
        const { bulletins, sermons, media, press, sundays, ...own } = CHURCH_DATA;
        expect(orders(JSON.stringify(own))).toEqual([]);
    });

    it.each(['app.js', 'jubo/index.html'])('%s', file => {
        expect(orders(read(file).replace(/^\s*(?:\/\/|\*|\/\*).*$/gm, ''))).toEqual([]);
    });

    const pages = readdirSync(root).filter(f => f.endsWith('.html') && !/^(sermon-\d|sermons|videos|media|index|bulletin)/.test(f));
    it.each(pages)('%s', file => {
        expect(orders(read(file))).toEqual([]);
    });
});
