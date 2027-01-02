import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const code = app.slice(app.indexOf('const FreshPage = {'), app.indexOf('const App = {'));

// mine: 지금 돌고 있는 app.js의 번호, latest: 서버에 있는 HTML의 번호
function run({ mine = 'old', latest = 'new', ok = true, last = null, offline = false, noStore = false, touched = false } = {}) {
    const store = new Map(last === null ? [] : [['fresh-page-reload', String(last)]]);
    const env = {
        navigator: { userActivation: { hasBeenActive: touched } },
        document: { querySelector: () => (mine ? { getAttribute: () => `app.js?v=${mine}` } : null) },
        location: { pathname: '/worship.html', reload: vi.fn() },
        sessionStorage: {
            getItem: k => store.get(k) ?? null,
            setItem: (k, v) => { if (noStore) throw new Error('quota'); store.set(k, v); },
        },
        fetch: vi.fn(async () => {
            if (offline) throw new Error('offline');
            return { ok, text: async () => `<script src="app.js?v=${latest}" defer></script>` };
        }),
    };
    const page = new Function(...Object.keys(env), `${code}; return FreshPage;`)(...Object.values(env));
    return page.check().then(() => env);
}

describe('옛 화면이 다시 떴을 때', () => {
    it('서버의 판과 다르면 한 번 새로고침한다', async () => {
        const env = await run();
        expect(env.fetch).toHaveBeenCalledWith('/worship.html', { cache: 'no-cache' });
        expect(env.location.reload).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['판이 같다', { latest: 'old' }],
        ['이미 화면을 누르고 있다', { touched: true }],
        ['번호가 없는 스크립트다', { mine: '' }],
        ['인터넷이 없다', { offline: true }],
        ['서버가 오류를 준다', { ok: false }],
        ['방금 새로고침했다(되풀이 방지)', { last: Date.now() }],
        ['저장소를 쓸 수 없다(되풀이를 막지 못한다)', { noStore: true }],
    ])('%s: 새로고침하지 않는다', async (_, options) => {
        expect((await run(options)).location.reload).not.toHaveBeenCalled();
    });

    it('한참 전에 새로고침했으면 다시 할 수 있다', async () => {
        expect((await run({ last: Date.now() - 3600000 })).location.reload).toHaveBeenCalledTimes(1);
    });

    it('화면을 열 때 확인한다', () => {
        expect(app).toMatch(/App\.init\(\);\s*FreshPage\.check\(\);/);
    });
});
