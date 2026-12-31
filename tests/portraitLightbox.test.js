import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const source = app.slice(app.indexOf('const PortraitLightbox = {'), app.indexOf('/* ── BulletinRenderer'));

function setup() {
    const made = [];
    const listeners = {};
    const node = () => ({ setAttribute() {}, appendChild() {}, addEventListener() {}, focus() {}, classList: { add() {}, remove() {}, contains: () => true } });
    const document = {
        createElement: tag => { const n = node(); if (tag === 'img') made.push(n); return n; },
        body: { appendChild() {}, style: {} },
        addEventListener: (type, fn) => { listeners[type] = fn; }
    };
    const loads = [];
    class Image { set src(v) { this.url = v; loads.push(this); } }
    const lightbox = new Function('document', 'Image', 'BackClose', `${source}; return PortraitLightbox;`)(document, Image, { opened() {}, closed() {} });
    lightbox.init();
    const photo = { src: 'small.jpg', alt: '초상', dataset: { full: 'big.webp' }, focus() {} };
    const tap = () => listeners.click({ target: { closest: () => photo } });
    return { shown: made[0], loads, tap, lightbox };
}

describe('초상 확대 보기', () => {
    it('받아 둔 작은 그림을 바로 보이고, 원본을 다 받으면 바꾼다', () => {
        const { shown, loads, tap } = setup();
        tap();
        expect(shown.src).toBe('small.jpg');
        expect(loads[0].url).toBe('big.webp');
        loads[0].onload();
        expect(shown.src).toBe('big.webp');
    });

    it('닫은 뒤에 도착한 원본은 끼우지 않는다', () => {
        const { shown, loads, tap, lightbox } = setup();
        tap();
        lightbox.close();
        loads[0].onload();
        expect(shown.src).toBe('small.jpg');
    });
});
