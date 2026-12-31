import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import crypto from 'node:crypto';

const read = p => fs.readFileSync(`daily-office/${p}`, 'utf8');
const html = read('index.html');
const name = html.match(/assets\/(index-[\w-]+\.js)/)[1];

describe('성무일과 앱(daily-office)', () => {
    it('밝은 화면이 기본이고 교회용 문구를 쓴다. 새 판을 넣었으면 scripts/prepare-daily-office.mjs를 돌린다', () => {
        const js = read(`assets/${name}`);
        expect(js).toContain('{theme:"light",fontScale:');
        expect(js).not.toContain('개인 기도용으로 만든 앱입니다');
    });
    it('성서 본문을 내려받거나 기기에 저장하지 않는다', () => {
        expect(read(`assets/${name}`)).not.toContain('전체 내려받기');
        expect(read('sw.js')).not.toContain('/data/bible/');
    });
    it('오프라인 저장 목록이 실제 파일과 맞는다', () => {
        const sw = read('sw.js');
        expect(sw).toContain(name);
        expect(sw).toContain(crypto.createHash('md5').update(html).digest('hex'));
    });
});
