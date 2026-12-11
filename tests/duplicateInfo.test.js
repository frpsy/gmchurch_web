// 한 화면 안에서 같은 정보·같은 목적지가 겹치지 않게(2026-12-11 사용자 「중복 요소 조심」).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const root = new URL('..', import.meta.url);
const app = readFileSync(new URL('app.js', root), 'utf8');
const ctx = createContext({ window: { addEventListener() {} } });
runInContext(readFileSync(new URL('data.js', root), 'utf8') + ';this.D = CHURCH_DATA;', ctx);

describe('겹치는 정보', () => {
    it('홈 예배 안내의 어린이 예배 줄은 어린이 예배 페이지로 바로 간다', () => {
        const child = ctx.D.worship.main.find(w => w.id === 'children');
        expect(child.href).toBe('children.html');
        // 모든 줄을 예배 안내로만 보내던 옛 방식이 돌아오지 않게
        expect(app).not.toMatch(/main\.map\(w => \(\{ \.\.\.w, href: 'worship\.html#main' \}\)\)/);
    });

    it('어린이 예배 참여 안내는 첫 화면 요약의 시간·장소를 되풀이하지 않는다', () => {
        const start = app.indexOf('<section class="section" id="join"><div class="container children-join">');
        expect(start).toBeGreaterThan(0);
        const join = app.slice(start, app.indexOf('</section>', start));
        expect(join).not.toContain('${service.time}');
        expect(join).not.toContain('${d.place}');
        expect(app).toContain('children-service-summary');
    });
});
