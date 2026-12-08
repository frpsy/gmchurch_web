// 화면에 보이는 교회 전화번호는 휴대폰에서 눌러 바로 걸 수 있게 늘 tel: 링크로 감싼다.
// 어린이 예배 안내의 번호만 글자로 남아 있던 것을 Codex 검토로 찾았다(2026-12-08).
import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

it('app.js가 그리는 전화번호 표시는 모두 tel: 링크 안에 있다', () => {
    const bare = app.split('\n').flatMap((line, i) => {
        // 링크 주소(tel:${...phone})·aria-label 속의 번호는 표시가 아니다. 남은 ${...phone}이 표시다
        const shown = line.replace(/tel:\$\{[^}]*phone\}/g, '').replace(/aria-label="[^"]*"/g, '')
            .match(/\$\{(?:CHURCH_DATA\.)?info\.phone\}/g);
        return shown && !/href="tel:/.test(line) ? [`app.js:${i + 1}`] : [];
    });
    expect(bare).toEqual([]);
});
