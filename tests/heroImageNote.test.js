// 홈 첫 화면 그림 설명(2026-12-24): 그림은 새 성당, 예배는 아직 지금 성당이라 언제부터인지 밝힌다
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const app = read('app.js');
const start = app.indexOf('const IndexRenderer = {');
const code = `${app.slice(start, app.indexOf('\n};', start) + 3)}\nIndexRenderer`;

function note(now) {
    const RealDate = Date;
    class FakeDate extends RealDate {
        constructor(...args) { super(...(args.length ? args : [RealDate.parse(now)])); }
        static now() { return RealDate.parse(now); }
    }
    const el = {};
    const context = { Date: FakeDate, Intl, document: { getElementById: id => (id === 'hero-image-note' ? el : null) } };
    context.CHURCH_DATA = vm.runInNewContext(`${read('data.js')}\nCHURCH_DATA`, context);
    vm.runInNewContext(code, context)._imageNote();
    return el.innerHTML.replace(/<[^>]+>/g, '');
}

describe('홈 그림 설명', () => {
    it.each([
        ['성탄 안내가 떠 있으면 날짜까지', '2026-12-24T21:00:00+09:00', '새 성당 예상 모습 · 1월 10일(주일)부터'],
        ['이전 안내가 떠 있으면 날짜를 되풀이하지 않음', '2026-12-28T12:00:00+09:00', '새 성당 예상 모습'],
        ['옮기기 전날까지 보임', '2027-01-09T23:00:00+09:00', '새 성당 예상 모습'],
        ['옮긴 날부터 빠짐', '2027-01-10T00:10:00+09:00', ''],
    ])('%s', (_, now, text) => expect(note(now)).toBe(text));

    it('홈에 설명 자리가 있다', () => expect(read('index.html')).toContain('id="hero-image-note"'));
});
