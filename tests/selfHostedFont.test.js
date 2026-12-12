import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

// 본문 글꼴 Pretendard는 jsdelivr의 같은 파일을 fonts/pretendard/에서 직접 제공한다(docs/perf-refactor-plan.md P3).
// 외부 CDN 연결과 장애 위험을 없애려는 것이다.
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const pages = [
    ...readdirSync(new URL('..', import.meta.url)).filter(f => f.endsWith('.html') && !/^google/.test(f)),
    'jubo/index.html',
];
const CSS = 'fonts/pretendard/pretendardvariable-dynamic-subset.css';

describe('글꼴 자체 제공', () => {
    // 공식 저장소에만 있는 404.html처럼 글꼴 CSS를 쓰지 않는 페이지도 있다. 그런 페이지는 자체 경로 검사에서 뺀다.
    it('어느 페이지도 jsdelivr를 부르지 않는다', () => {
        expect(pages.filter(p => read(p).includes('cdn.jsdelivr.net'))).toEqual([]);
    });

    it('Pretendard 글꼴 CSS를 쓰는 페이지는 모두 자체 경로를 쓴다', () => {
        const usesFont = pages.filter(p => /pretendard[^"']*\.css/i.test(read(p)));
        const bad = usesFont.filter(p => !read(p).includes(`href="${(p.startsWith('jubo/') ? '../' : '') + CSS}"`));
        expect(usesFont.length).toBeGreaterThan(30);
        expect(bad).toEqual([]);
    });

    it('글꼴 CSS가 가리키는 조각이 모두 저장소에 있다', () => {
        const urls = [...read(CSS).matchAll(/url\(\.\/(woff2\/[^)]+)\)/g)].map(m => m[1]);
        expect(urls.length).toBe(92);
        const missing = urls.filter(u => !existsSync(new URL('../fonts/pretendard/' + u, import.meta.url)));
        expect(missing).toEqual([]);
    });

    it('글꼴 CSS에 SIL Open Font License 고지가 남아 있다', () => {
        expect(read(CSS)).toContain('SIL Open Font License');
    });
});

// 예배 발표 화면도 외부 CDN 없이 돈다(2026-12-12): Wanted Sans는 fonts/wanted-sans/, PPT 내보내기 PptxGenJS는 vendor/에 둔다.
// 예배 중 프로젝터 화면이 외부 서비스 장애에 영향받지 않게 하고, 개인정보 처리방침에서 외부 전달 항목을 없앴다.
describe('예배 발표 화면 자체 제공', () => {
    const PRES = ['index.html', 'announce.html', 'book.html'].map(f => 'presentation/worship/' + f);
    const WCSS = 'fonts/wanted-sans/WantedSansVariable.css';

    it('발표 화면도 jsdelivr를 부르지 않는다', () => {
        expect(PRES.filter(p => read(p).includes('cdn.jsdelivr.net'))).toEqual([]);
        expect(read('presentation/worship/pptx-export.js')).not.toContain('cdn.jsdelivr.net');
    });

    it('발표 화면은 자체 Wanted Sans 글꼴 CSS를 쓴다', () => {
        expect(PRES.filter(p => !read(p).includes('href="../../' + WCSS + '"'))).toEqual([]);
    });

    it('Wanted Sans 조각과 라이선스가 모두 저장소에 있다', () => {
        const urls = [...read(WCSS).matchAll(/url\("\.\/(woff2\/[^"]+)"\)/g)].map(m => m[1]);
        expect(new Set(urls).size).toBe(92);
        expect(urls.filter(u => !existsSync(new URL('../fonts/wanted-sans/' + u, import.meta.url)))).toEqual([]);
        expect(read('fonts/wanted-sans/OFL.txt')).toContain('SIL Open Font License');
    });

    it('PPT 내보내기 라이브러리를 자체 경로에서 불러오고 MIT 라이선스를 함께 둔다', () => {
        expect(read('presentation/worship/index.html')).toContain("loadScript('vendor/pptxgen.bundle.js')");
        expect(read('presentation/worship/vendor/pptxgen.bundle.js')).toContain('PptxGenJS 3.12.0');
        expect(read('presentation/worship/vendor/pptxgen.LICENSE')).toContain('MIT');
    });
});
