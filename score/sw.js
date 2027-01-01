// 반주용 악보를 인터넷이 끊긴 곳에서도 연다.
// 화면과 목록은 인터넷에서 먼저 받고, 실패하거나 3초 넘게 답이 없으면 저장한 것을 준다. 악보 그림은 주소에 판 번호(?v=)가 있어 저장한 것을 바로 준다.
// 저장할 목록은 score/index.html이 보낸다. 본 악보는 쌓아 두고 그림이 LIMIT장을 넘으면 오래된 것부터 지운다.
// 그만 쓰려면 파일을 지우지 말고 내용을 `self.registration.unregister()`로 바꿔 올린다(지우면 휴대폰에 남는다).
const CACHE = 'score-v1', WAIT = 3000, LIMIT = 80;
const isImage = url => /\/data\/score\/songs\/.+\.png\?/.test(url);

// 아이콘을 받지 못해도 악보 저장에는 영향이 없다.
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    await self.skipWaiting();
    const cache = await caches.open(CACHE);
    await Promise.allSettled(['./manifest.webmanifest', './icons/score-180.png', './icons/favicon.svg',
      './icons/favicon-32.png', './icons/score-192.png', './icons/score-512.png'].map(url => cache.add(url)));
  })());
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function answer(r) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(r.mode === 'navigate' ? self.registration.scope : r.url);
  if (hit && isImage(r.url)) return hit;
  const net = fetch(r);
  if (!hit) return net;
  net.catch(() => {});
  let timer;
  const late = new Promise((_, no) => { timer = setTimeout(no, WAIT); });
  try { const response = await Promise.race([net, late]); return response.ok ? response : hit; } catch { return hit; } finally { clearTimeout(timer); }
}

self.addEventListener('fetch', e => {
  const { request: r } = e;
  if (r.method === 'GET' && r.url.startsWith(self.location.origin + '/')) e.respondWith(answer(r));
});

self.addEventListener('message', e => {
  if (!Array.isArray(e.data?.save)) return;
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // 다 받은 뒤에 한꺼번에 바꾼다. 새 목록과 옛 악보가 섞이지 않는다
    const got = await Promise.all(e.data.save.map(async url => {
      if (isImage(url) && await cache.match(url)) return null;
      const r = await fetch(url, { cache: isImage(url) ? 'default' : 'no-cache' });
      if (!r.ok) throw new Error(url);
      return [url, r];
    }));
    for (const item of got) if (item) await cache.put(...item);
    const now = new Set(e.data.save), old = (await cache.keys()).filter(k => isImage(k.url));
    for (const k of old.filter(k => !now.has(k.url)).slice(0, Math.max(0, old.length - LIMIT))) await cache.delete(k);
    e.ports[0]?.postMessage('ok');
  })().catch(() => e.ports[0]?.postMessage('fail')));
});
