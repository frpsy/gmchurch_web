import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const app = read('app.js');
const css = read('style.css');
const slice = (from, to) => app.slice(app.indexOf(from), app.indexOf(to));

const data = {};
vm.runInNewContext(read('data.js') + '\n;this.d = CHURCH_DATA;', data);
const CHURCH_DATA = data.d;

function renderList() {
    const el = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
    const Renderer = vm.runInNewContext(slice('const SermonsRenderer = {', 'const NextStepRenderer = {') + '\nSermonsRenderer;', {
        CHURCH_DATA,
        NewsRenderer: { _weekdayOf: () => '주일' },
        document: { getElementById: () => el },
        location: { hash: '' },
        window: { addEventListener: () => {} }
    });
    Renderer.render();
    return el.innerHTML;
}

describe('설교와 강연 목록', () => {
    const html = renderList();

    it('카드는 최신 1편뿐이고 지난 글은 모두 같은 목록 줄이다', () => {
        expect(html.match(/<article class="sermon-card /g)).toHaveLength(1);
        expect(html.match(/class="bulletin-item sermon-item"/g)).toHaveLength(CHURCH_DATA.sermons.items.length - 1);
    });

    it('정렬 버튼을 두지 않는다', () => {
        expect(html).not.toContain('sermon-sort');
        expect(css).not.toContain('.sermon-sort');
    });

    it('편집 안내문은 목록 뒤에 온다', () => {
        expect(html.indexOf('sermon-editor-note')).toBeGreaterThan(html.lastIndexOf('sermon-item'));
    });

    it('카드의 봉독 구절은 구절마다 한 덩어리로 묶는다', () => {
        const latest = [...CHURCH_DATA.sermons.items].sort((a, b) => b.date.localeCompare(a.date))[0];
        for (const ref of (latest.scripture || '').split(' / ').filter(Boolean)) {
            expect(html).toMatch(new RegExp(`<span class="sermon-card-ref">${ref}(&nbsp;/)?</span>`));
        }
        expect(css).toMatch(/\.sermon-card-ref\s*\{[^}]*white-space:\s*nowrap/);
    });

    it('다음 걸음은 영상 갤러리와 주보·소식이다', () => {
        expect([...CHURCH_DATA.nextStep.pages.sermons.actions]).toEqual(['videos', 'bulletin']);
    });
});

describe('설교 공유', () => {
    const share = vm.runInNewContext(slice('const SermonShare = {', '/* 설교·강연 읽기 페이지(sermon-*.html): 넓은') + '\nSermonShare;', {});
    const target = { title: '제목', url: 'https://example.test/sermon.html' };

    it('공유 창이 있으면 공유 창을 연다', async () => {
        const sent = [];
        expect(await share.send(target, { share: async v => sent.push(v) })).toBe('shared');
        expect(sent).toEqual([target]);
    });

    it('공유 창이 없으면 주소를 복사한다', async () => {
        const copied = [];
        expect(await share.send(target, { clipboard: { writeText: async v => copied.push(v) } })).toBe('copied');
        expect(copied).toEqual([target.url]);
    });

    it('공유를 취소하면 아무것도 하지 않는다', async () => {
        const nav = { share: async () => { throw Object.assign(new Error('x'), { name: 'AbortError' }); } };
        expect(await share.send(target, nav)).toBe('cancelled');
    });

    it('복사도 안 되면 실패를 알린다', async () => {
        expect(await share.send(target, {})).toBe('failed');
    });
});

describe('하단 읽기 도구', () => {
    it('바닥글 아래에 도구 자리를 비워 링크를 가리지 않는다', () => {
        expect(css).toMatch(/\.reading-tools-active #main-footer::after\s*\{/);
    });
});
