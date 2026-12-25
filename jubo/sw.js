// 순서지를 인터넷이 끊긴 곳에서도 연다(2026-12-25).
// 늘 인터넷에서 먼저 받고, 연결에 실패하거나 4초 넘게 답이 없을 때만 저장해 둔 이번 주 순서지를 준다. 그래서 옛 내용이 새 내용을 가리지 않는다.
// 저장할 목록은 순서지를 다 연 뒤 jubo/index.html이 보낸다. 새로 저장할 때 지난 것은 지운다.
// 그만 쓰려면 파일을 지우지 말고 내용을 `self.registration.unregister()`로 바꿔 올린다(지우면 휴대폰에 남는다).
const CACHE = 'jubo-week';
const bare = url => url.split(/[?#]/)[0];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const WAIT = 4000; // 저장해 둔 것이 있을 때 인터넷을 기다리는 시간. 신호가 약하면 요청이 끝나지 않기도 한다
let weakUntil = 0; // 화면이나 글 자료가 한 번 늦었으면 15초 동안은 0.3초만 기다린다. 단계마다 4초씩 쌓이지 않는다

async function answer(r) {
  const net = fetch(r);
  net.catch(() => {}); // 저장분을 먼저 준 뒤에 실패해도 오류로 남기지 않는다
  const hit = await (await caches.open(CACHE)).match(r.mode === 'navigate' ? self.registration.scope : bare(r.url));
  if (!hit) return net;
  const json = bare(r.url).endsWith('.json');
  let timer;
  const late = new Promise((_, no) => { timer = setTimeout(() => { if (json || r.mode === 'navigate') weakUntil = Date.now() + 15000; no(); }, Date.now() < weakUntil ? 300 : WAIT); });
  try { return await Promise.race([net, late]); } catch {
    if (!json) return hit;
    // 화면이 「저장해 둔 순서지」라고 알리도록 표시한다
    return new Response(await hit.text(), { headers: { 'content-type': 'application/json', 'x-saved': '1' } });
  } finally { clearTimeout(timer); }
}

self.addEventListener('fetch', e => {
  const { request: r } = e;
  if (r.method === 'GET' && r.url.startsWith(self.location.origin + '/')) e.respondWith(answer(r));
});

self.addEventListener('message', e => {
  if (!Array.isArray(e.data?.save)) return;
  e.waitUntil((async () => {
    // 하나라도 못 받으면 저장해 둔 것을 그대로 둔다. 새것과 옛것이 섞이지 않는다
    const got = await Promise.all(e.data.save.map(async url => {
      // 휴대폰 인터넷은 한두 개를 놓치기 쉽다. 놓친 것은 3초 쉬고 두 번 더 받는다
      for (let left = 2; ; left--) {
        const r = await fetch(url, { cache: /\.json$|\/$/.test(bare(url)) ? 'no-cache' : 'default' }).catch(() => null);
        if (r?.ok) return [bare(url), r];
        if (!left) throw new Error(url);
        await new Promise(ok => setTimeout(ok, 3000));
      }
    }));
    const c = await caches.open(CACHE), keep = new Set(got.map(([u]) => u));
    await Promise.all(got.map(([u, r]) => c.put(u, r)));
    await Promise.all((await c.keys()).filter(k => !keep.has(k.url)).map(k => c.delete(k)));
  })().catch(() => {}));
});
