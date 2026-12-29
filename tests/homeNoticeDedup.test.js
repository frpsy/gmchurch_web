// 첫 화면 버튼 아래 한 줄이 알리는 안내를 홈 「예배 안내」 카드가 되풀이하지 않는다(2026-12-29).
// 새 성당 이전 안내가 첫 화면 그림 설명, 버튼 아래 한 줄, 예배 안내 카드에 세 번 보였다.
import { it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createContext, runInContext } from 'node:vm';
import { CHURCH_DATA } from './helpers/loadData.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sandbox = createContext({ window: { addEventListener() {} }, CHURCH_DATA });
runInContext(readFileSync(join(__dirname, '..', 'app.js'), 'utf-8'), sandbox);
const home = runInContext('IndexRenderer', sandbox);

const list = [
    { title: '성탄 밤', when: '24일', until: '2026-12-24' },
    { title: '성탄 낮', when: '25일', until: '2026-12-25' },
    { title: '이전', hero: '새 성당으로 이전합니다', when: '1월 10일', until: '2027-01-24' }
];
const heroAt = iso => home._heroNotices(list, new Date(iso)).map(n => n.title);

it('성탄 안내가 있는 동안 첫 화면 한 줄은 성탄 안내만 보인다', () => {
    expect(heroAt('2026-12-24T12:00:00+09:00')).toEqual(['성탄 밤', '성탄 낮']);
});

it('성탄이 지나면 첫 화면 한 줄은 이전 안내로 바뀐다', () => {
    expect(heroAt('2026-12-29T12:00:00+09:00')).toEqual(['이전']);
});

it('안내가 모두 끝나면 첫 화면 한 줄은 비어 있다', () => {
    expect(heroAt('2027-01-25T12:00:00+09:00')).toEqual([]);
});

it('예배 안내 카드는 첫 화면 한 줄이 보이는 안내를 빼고 그린다', () => {
    const app = readFileSync(join(__dirname, '..', 'app.js'), 'utf-8');
    const start = app.indexOf('    _worship() {');
    const body = app.slice(start, app.indexOf('\n    },', start));
    expect(body).toContain('this._heroNotices(home.notices)');
    expect(body).toMatch(/filter\(n => !shown\.includes\(n\)\)/);
});
