import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

// 순서지 표지 그림은 잘라 내지 않는다(2026-12-19 사용자 지시 「표지 이미지 짤리는 거 해결해」).
// 화면이 원래 비율로 자리를 잡도록 그림의 실제 가로·세로를 데이터에 적는다.
const dir = new URL('../data/jubo/', import.meta.url);
const weeks = readdirSync(dir).filter(f => /^\d{8}\.json$/.test(f));

function jpegSize(buf) {
    for (let i = 2; i < buf.length;) {
        const marker = buf[i + 1];
        const len = buf.readUInt16BE(i + 2);
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
            return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
        i += 2 + len;
    }
    throw new Error('JPEG 크기를 찾지 못했습니다');
}
function imageSize(path) {
    const buf = readFileSync(new URL(`../${path}`, import.meta.url));
    if (buf.readUInt32BE(0) === 0x89504e47) return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    return jpegSize(buf);
}

describe('순서지 표지 그림', () => {
    it.each(weeks)('%s: 실제 크기를 적었다', f => {
        const { cover } = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
        if (!cover) return;
        expect(imageSize(cover.src), '그림의 실제 크기와 cover.width·height가 다릅니다').toEqual({ width: cover.width, height: cover.height });
    });
    it('표지를 고정 비율로 잘라 내지 않는다', () => {
        const html = readFileSync(new URL('../jubo/index.html', import.meta.url), 'utf8');
        const rule = html.match(/\.cover img\{[^}]*\}/)[0];
        expect(rule).not.toMatch(/object-fit:\s*cover/);
        expect(rule).not.toMatch(/aspect-ratio/);
    });
    it('그림이 오기 전에 너비를 정해 아래 글이 밀리지 않는다', () => {
        const html = readFileSync(new URL('../jubo/index.html', import.meta.url), 'utf8');
        expect(html.match(/\.cover img\{[^}]*\}/)[0]).toContain('width:100%');
        expect(html).toContain('width="${jubo.cover.width || 616}" height="${jubo.cover.height || 410}" style="--r:');
    });
});
