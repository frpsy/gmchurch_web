import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const css = read('style.css');
const app = read('app.js');
const rule = selector => css.slice(css.indexOf(`\n${selector} {`)).split('}')[0];
const renderer = name => app.slice(app.indexOf(`const ${name} = {`)).split('\n};')[0];

describe('읽기와 누르기', () => {
    it.each(['CommunityRenderer', 'GivingRenderer', 'VisitRenderer', 'MediaRenderer', 'WorshipRenderer'])(
        '%s는 h1과 h3 사이에 화면 낭독기용 h2를 둔다', name => {
            expect(renderer(name)).toMatch(/<h2 class="sr-only"[ >]/);
        });

    it.each(['.faq-cat-title', '.links-group-title', '.sermon-archive-header h2', '.privacy-h2', '.section-title--sub'])(
        '%s는 작은 구역 제목 크기를 쓴다', selector => {
            expect(rule(selector)).toContain('font-size: var(--fs-sub)');
        });

    it.each(['.press-link', '.link-plain'])('%s의 누름 높이는 24px 이상이다', selector => {
        expect(rule(selector)).toMatch(/padding-block: \d/);
    });
});

describe('다음 걸음 버튼', () => {
    it('칸을 나눠 넓게 채우고 높이는 큰 단추 공통 값(48px)을 쓴다', () => {
        expect(css.slice(css.indexOf('\n.next-step-cta .next-step-cta-actions,')).split('}')[0]).toMatch(/width: 100%;[\s\S]*max-width: 30rem;/);
        const button = css.slice(css.indexOf('\n.next-step-cta .btn-next,')).split('}')[0];
        expect(button).toContain('flex: 1 1 8rem');
        expect(button).not.toContain('min-height');
        expect(css).toMatch(/--btn-height:\s*48px;/);
        expect(css.slice(css.indexOf('\n.btn-next {')).split('}')[0]).toMatch(/min-height: var\(--btn-height\);[\s\S]*font-size: var\(--fs-body\);/);
        expect(css).not.toMatch(/\.next-step-cta \.btn-next \{ width: auto;/);
    });
});

describe('마무리 버튼 개수', () => {
    it.each(['ChildrenRenderer', 'HopeCenterRenderer'])('%s의 참여 버튼은 두 개다', name => {
        const body = renderer(name);
        const join = body.slice(body.indexOf('id="join"')).split('</section>')[0];
        expect(join.match(/<a class="btn-next/g)).toHaveLength(2);
    });

    it('참여 버튼과 다음 걸음 버튼은 같은 모양을 쓴다', () => {
        expect(css).toMatch(/\.next-step-cta \.btn-next,\n\.children-join \.btn-next,\n#visit-contact \.btn-next \{\n    flex: 1 1 8rem;/);
        expect(css).not.toContain('.children-join .btn-next--primary { grid-column');
    });
});

describe('녹색 버튼은 오른쪽', () => {
    it.each(['HomeRenderer', 'ChildrenRenderer', 'HopeCenterRenderer'])('%s: 버튼 두 개 가운데 뒤의 것이 녹색이다', name => {
        const start = name === 'HomeRenderer' ? app.indexOf('<div class="home-actions">') : app.indexOf('id="join"', app.indexOf(`const ${name} = {`));
        const group = app.slice(app.indexOf('-actions">', start - 20)).split('</div>')[0];
        expect([...group.matchAll(/<a class="btn-next( btn-next--(?:primary|tonal))?"/g)].map(m => m[1] === ' btn-next--primary')).toEqual([false, true]);
    });

    it('「다음 걸음」은 data.js의 첫 버튼을 녹색으로 만들어 오른쪽에 놓는다', () => {
        expect(renderer('NextStepRenderer')).toMatch(/\}\)\.reverse\(\)\.join\(''\)/);
    });
});
