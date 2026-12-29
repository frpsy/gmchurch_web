// 검색 결과 발췌가 낱말 가운데서 잘리지 않는다(2026-12-29: 「광명시」가 「… 명시」로 보였다).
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
const plain = html => html.replace(/<\/?mark>/g, '');

const text = '1월 3일까지는 지금 성당(경기도 광명시 아방리 2길 10)에서 예배합니다. 버스 노선과 주차 정보는 새 성당 안내에서 확인하실 수 있습니다. 그 뒤로는 부천 새 성당에서 예배하며 내비게이션에서는 남부수자원생태공원 주차장을 검색하시면 됩니다.';

it('앞쪽을 낱말 첫머리에서 자른다', () => {
    const out = plain(overlay._excerpt(text, '주차'));
    expect(out.startsWith('… ')).toBe(true);
    const first = out.slice(2).split(/\s/)[0];
    expect(text.split(/\s/)).toContain(first);
});

it('뒤쪽을 낱말 끝에서 자른다', () => {
    const out = plain(overlay._excerpt(text, '주차'));
    expect(out.endsWith(' …')).toBe(true);
    const last = out.slice(0, -2).split(/\s/).pop();
    expect(text.split(/\s/)).toContain(last);
});

it('검색어는 그대로 강조한다', () => {
    expect(overlay._excerpt(text, '주차')).toContain('<mark>주차</mark>');
});

it('짧은 글은 줄임표 없이 그대로 보인다', () => {
    expect(overlay._excerpt('주차는 교회 앞에 하실 수 있습니다.', '주차')).toBe('<mark>주차</mark>는 교회 앞에 하실 수 있습니다.');
});
