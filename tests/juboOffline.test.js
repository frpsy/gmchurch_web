import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// 성당에서 인터넷이 끊겨도 이번 주 순서지를 다시 열 수 있다(2026-12-25, jubo/sw.js)
const source = readFileSync(new URL('../jubo/sw.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../jubo/index.html', import.meta.url), 'utf8');
const SCOPE = 'https://church.test/jubo/';
const INDEX = 'https://church.test/data/jubo/index.json';

function boot() {
    const store = new Map(), on = {}, net = { reply: null };
    const cache = {
        match: async u => store.get(u)?.clone(),
        put: async (u, r) => { store.set(u, r); },
        keys: async () => [...store.keys()].map(url => ({ url })),
        delete: async k => store.delete(k.url)
    };
    const self = {
        location: { origin: 'https://church.test' }, registration: { scope: SCOPE },
        clients: { claim() {} }, skipWaiting() {}, addEventListener: (n, f) => { on[n] = f; }
    };
    // 기다리는 시간은 시험에서 바로 지나간 것으로 친다
    const context = { self, caches: { open: async () => cache }, fetch: r => net.reply(r.url || r), Response, Headers, Date, Promise, Error, Set, Array, setTimeout: f => setTimeout(f, 5), clearTimeout };
    vm.runInNewContext(source, context);
    const ask = (url, mode = 'cors') => {
        let answer;
        on.fetch({ request: { url, mode, method: 'GET' }, respondWith: p => { answer = p; } });
        return answer;
    };
    const save = async urls => { let done; on.message({ data: { save: urls }, waitUntil: p => { done = p; } }); await done; };
    return { store, net, ask, save };
}

describe('인터넷이 끊긴 곳에서 순서지 열기', () => {
    it('연결되어 있으면 저장해 둔 것이 아니라 새 내용을 준다', async () => {
        const { net, ask, save } = boot();
        net.reply = async () => new Response('옛것');
        await save([INDEX]);
        net.reply = async () => new Response('새것');
        expect(await (await ask(INDEX)).text()).toBe('새것');
    });

    it('끊기거나 답이 없으면 저장해 둔 것을 주고, 자료에는 저장분 표시를 붙인다', async () => {
        const { net, ask, save } = boot();
        net.reply = async () => new Response('저장');
        await save([SCOPE, INDEX]);
        for (const reply of [async () => { throw new TypeError('끊김'); }, () => new Promise(() => {})]) {
            net.reply = reply;
            const data = await ask(INDEX);
            expect(data.headers.get('x-saved')).toBe('1');
            expect(await data.text()).toBe('저장');
            // 날짜가 붙은 주소로 열어도 같은 화면을 준다
            expect(await (await ask(`${SCOPE}?date=20261225`, 'navigate')).text()).toBe('저장');
        }
    });

    it('저장한 적이 없는 것은 실패를 그대로 알린다', async () => {
        const { net, ask } = boot();
        net.reply = async () => { throw new TypeError('끊김'); };
        await expect(ask(INDEX)).rejects.toThrow('끊김');
    });

    it('하나라도 못 받으면 전에 저장한 것을 지키고, 다 받으면 지난 것을 지운다', async () => {
        const { store, net, save } = boot();
        net.reply = async () => new Response('지난주');
        await save([SCOPE, 'https://church.test/a.png']);
        net.reply = async u => (u.endsWith('b.png') ? new Response('', { status: 500 }) : new Response('이번 주'));
        await save([SCOPE, 'https://church.test/b.png']);
        expect(await store.get(SCOPE).clone().text()).toBe('지난주');
        net.reply = async () => new Response('이번 주');
        await save([SCOPE, 'https://church.test/b.png']);
        expect([...store.keys()]).toEqual([SCOPE, 'https://church.test/b.png']);
    });

    it('파일 하나를 잠깐 놓쳐도 다시 받아 저장한다', async () => {
        const { store, net, save } = boot();
        let missed = 0;
        net.reply = async u => {
            if (u.endsWith('b.png') && missed < 2) { missed++; if (missed === 1) throw new TypeError('끊김'); return new Response('', { status: 503 }); }
            return new Response('이번 주');
        };
        await save([SCOPE, 'https://church.test/b.png']);
        expect(missed).toBe(2);
        expect(store.size).toBe(2);
    });

    it('이번 주 순서지만 저장하고, 저장분을 보여 줄 때는 알린다', () => {
        expect(html).toContain('if (key === currentKey(dates)) saveOffline();');
        expect(html).toContain("updateViaCache: 'none'");
        expect(html).toContain('저장해 둔 순서지를 보여 드립니다');
    });

    it('목록에 없는 날짜는 인터넷 탓으로 돌리지 않는다', () => {
        expect(html).toContain('이 날짜의 주보는 없습니다.');
    });
});
