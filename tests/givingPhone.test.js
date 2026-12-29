// 헌금 쪽 기부금 영수증 안내에서 교회 사무실 번호를 바로 누를 수 있다(2026-12-29).
import { it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createContext, runInContext } from 'node:vm';
import { CHURCH_DATA } from './helpers/loadData.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sandbox = createContext({ window: { addEventListener() {} }, CHURCH_DATA });
runInContext(readFileSync(join(__dirname, '..', 'app.js'), 'utf-8'), sandbox);
const giving = runInContext('GivingRenderer', sandbox);
const { phone } = CHURCH_DATA.info;

it('영수증 안내의 교회 사무실 옆에 전화 연결이 붙는다', () => {
    const html = giving._receipt(CHURCH_DATA.giving.receiptInfo);
    expect(html).toContain(`교회 사무실(<a href="tel:${phone}" class="link-plain">${phone}</a>)로`);
    expect(html).toContain('.<br>');
});

it('미리 넣은 헌금 쪽에도 같은 전화 연결이 있다', () => {
    const html = readFileSync(join(__dirname, '..', 'giving.html'), 'utf-8');
    expect(html).toContain(`href="tel:${phone}"`);
});
