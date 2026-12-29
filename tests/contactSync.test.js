import { describe, it, expect } from 'vitest';
import fs from 'fs';
import { CHURCH_DATA } from './helpers/loadData.js';
import { churchInfo, withoutStatic } from '../scripts/build-page-static.js';

// JSON-LD(검색엔진용 구조화 데이터)는 정적이어야 하므로 data.js와 같은 값인지 테스트로 보장한다
// 새 성당으로 옮기는 날(2027-01-10)에 전화가 바뀐다. data.js 글자를 그대로 읽으면 그날부터 이 검사가 실패해
// 자동 갱신(bulletin-sync)이 새 주소와 주보를 올리지 못한다. 새벽 갱신 전까지는 어제 값도 맞다(pageStatic과 같은 기준)
const infos = [undefined, new Date(Date.now() - 86400000)].map(now => churchInfo(now));
const { email } = infos[0];
// 구조화 데이터는 국제 표기(+82-2-…)라 숫자만 비교한다
const digits = (v) => v.replace(/\D/g, '').replace(/^82/, '0');

describe('연락처 단일 출처', () => {
    it('민숙희 사제 연락 이메일은 대표 이메일과 같다', () => {
        const priest = CHURCH_DATA.clergy.find(person => person.name.startsWith('민숙희'));
        expect(priest.contact).toBe(CHURCH_DATA.info.email);
    });
    it('HTML의 JSON-LD 이메일·전화가 data.js info와 같다', () => {
        for (const f of fs.readdirSync('.').filter(n => n.endsWith('.html'))) {
            const html = fs.readFileSync(f, 'utf8');
            for (const m of html.matchAll(/"email":\s*"([^"]+)"/g)) expect(m[1], f).toBe(email);
            for (const m of html.matchAll(/"telephone":\s*"([^"]+)"/g)) expect(infos.map(i => digits(i.phone)), f).toContain(digits(m[1]));
        }
    });
    it('본문 HTML에 연락처를 직접 적지 않는다(JSON-LD와 data.js로 만든 구간 제외)', () => {
        for (const f of fs.readdirSync('.').filter(n => n.endsWith('.html'))) {
            const body = withoutStatic(fs.readFileSync(f, 'utf8')).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
            expect(body.includes(email), f).toBe(false);
            for (const { phone } of infos) expect(body.includes(phone), f).toBe(false);
        }
    });
});
