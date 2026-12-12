// 방문자가 흔히 치는 말(예배 시간·헌금·버스 …)로 검색하면 해당 안내가 나온다(2026-12-12 점검).
import { it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createContext, runInContext } from 'node:vm';
import { CHURCH_DATA } from './helpers/loadData.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sandbox = createContext({ window: { addEventListener() {} }, CHURCH_DATA });
runInContext(readFileSync(join(__dirname, '..', 'app.js'), 'utf-8'), sandbox);
const overlay = runInContext('MenuOverlay', sandbox);

const items = overlay._visitorItems(CHURCH_DATA, (...p) => p.flat().filter(Boolean).join(' '));
const squash = t => t.toLowerCase().replace(/\s+/g, '');
const hrefs = q => items.filter(i => squash(`${i.label} ${i.keys} ${i.text}`).includes(squash(q))).map(i => i.href);

it.each([
    ['예배 시간', 'worship.html#guide'],
    ['예배시간', 'worship.html#guide'],
    ['새신자', 'worship.html#firsttime'],
    ['영성체', 'worship.html#communion'],
    ['계좌', 'giving.html'],
    ['기부금', 'giving.html'],
    ['전화', 'visit.html#location'],
    ['버스', 'visit.html#parking'],
    ['주차장', 'visit.html#parking'],
])('「%s」 검색은 %s를 찾는다', (q, href) => {
    expect(hrefs(q)).toContain(href);
});

it('발췌에 HTML 태그가 섞이지 않는다', () => {
    expect(items.every(i => !/[<>]/.test(i.text))).toBe(true);
});
