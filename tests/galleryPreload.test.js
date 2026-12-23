import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { expect, it } from 'vitest';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

// 첫 사진을 바꾸고 preload를 두면 안 쓰는 그림을 받아 오히려 느려진다
it('사진 갤러리가 미리 받는 그림은 첫 사진과 같다', () => {
    const data = runInContext(`${read('data.js')}\nCHURCH_DATA`, createContext({ Intl }));
    const href = read('gallery.html').match(/<link rel="preload" as="image"[^>]*href="([^"]+)"/)?.[1];
    expect(href).toBe(data.photoGallery.photos[0].thumb);
});
