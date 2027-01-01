// 페이지 끝 「다음 걸음」 영역: data.js nextStep 하나로 모든 페이지 문구·버튼을 관리한다(2026-11-26).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createContext, runInContext } from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = createContext({ window: { addEventListener() {} } });
runInContext(readFileSync(join(root, 'data.js'), 'utf-8') + ';this.D = CHURCH_DATA;', ctx);
const { nextStep } = ctx.D;
const pagesInHtml = readdirSync(root).filter(f => f.endsWith('.html'))
    .flatMap(f => [...readFileSync(join(root, f), 'utf-8').matchAll(/data-next-step="([\w-]+)"/g)].map(m => [f, m[1]]));

describe('다음 걸음 영역', () => {
    it('HTML에 남은 옛 문구 블록이 없다(문구는 data.js에서만 관리)', () => {
        for (const f of readdirSync(root).filter(f => f.endsWith('.html')))
            expect(readFileSync(join(root, f), 'utf-8'), f).not.toMatch(/next-step-cta-title/);
    });

    it('HTML이 가리키는 페이지 키마다 데이터가 있고, 쓰이지 않는 데이터가 없다', () => {
        const keys = pagesInHtml.map(([, k]) => k);
        for (const [f, k] of pagesInHtml) expect(nextStep.pages[k], f).toBeTruthy();
        expect(Object.keys(nextStep.pages).sort()).toEqual([...new Set(keys)].sort());
    });

    it('버튼은 2개, 사전에 있는 목적지만 쓰고 한 페이지에서 겹치지 않는다', () => {
        for (const [k, p] of Object.entries(nextStep.pages)) {
            expect(p.actions.length, k).toBe(2);
            expect(new Set(p.actions).size, k).toBe(p.actions.length);
            for (const a of p.actions) expect(nextStep.links[a], `${k}:${a}`).toBeTruthy();
        }
    });

    it('목적지마다 이름·아이콘·주소가 있고 아이콘은 icons.svg에 있다', () => {
        const svg = readFileSync(join(root, 'images', 'icons.svg'), 'utf-8');
        for (const [k, l] of Object.entries(nextStep.links)) {
            expect(l.label && l.href, k).toBeTruthy();
            expect(svg, k).toContain(`id="${l.icon}"`);
        }
    });

    it('제목 없이 머리말 「다음 걸음」과 버튼만 쓴다(2026-11-29)', () => {
        expect(nextStep.eyebrow).toBe('다음 걸음');
        for (const [k, p] of Object.entries(nextStep.pages)) expect(Object.keys(p).filter(key => key !== 'lead'), k).toEqual(['actions']);
        const app = readFileSync(join(root, 'app.js'), 'utf-8');
        expect(app).not.toMatch(/next-step-cta-title/);
    });

    it('자기 페이지로 돌아가는 버튼이 없다', () => {
        for (const [k, p] of Object.entries(nextStep.pages))
            for (const a of p.actions) expect(nextStep.links[a].href.split('#')[0], `${k}:${a}`).not.toBe(`${k}.html`);
    });

    it('첫 버튼만 따라가도 모든 안내 페이지를 한 번씩 돌아 제자리로 온다', () => {
        const pageOf = key => nextStep.links[key].href.split('#')[0].replace('.html', '');
        const seen = [];
        for (let page = 'faq'; !seen.includes(page); page = pageOf(nextStep.pages[page].actions[0])) seen.push(page);
        // 헌금 안내와 G.F.S. 소개(관련 기관 카드에서만 들어가는 쪽)는 둘러보기에 넣지 않는다
        expect([...seen].sort()).toEqual(Object.keys(nextStep.pages).filter(k => !['giving', 'gfs'].includes(k)).sort());
        expect(pageOf(nextStep.pages[seen.at(-1)].actions[0])).toBe('faq');
    });

    it('핵심 버튼(파란 면)은 방문자에게 가장 필요한 하나다(2027-01-01)', () => {
        const app = readFileSync(join(root, 'app.js'), 'utf-8');
        expect(app).toMatch(/key === lead \? ' btn-next--primary'/);
        for (const [k, p] of Object.entries(nextStep.pages)) if (p.lead) expect(p.actions, k).toContain(p.lead);
        expect(Object.entries(nextStep.pages).filter(([, p]) => p.lead === null).map(([k]) => k)).toEqual(['hopecenter']);   // 본문 끝에 파란 문의 버튼이 있다
        for (const k of ['about', 'community', 'sundays', 'giving']) expect(nextStep.pages[k].lead, k).toBe('worship');
        expect(nextStep.pages.worship.lead).toBe('visit');
        expect(nextStep.pages.smallgroup.lead).toBe('contact');
    });
});
