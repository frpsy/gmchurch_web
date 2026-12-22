import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { CHURCH_DATA } from './helpers/loadData.js';

// ──────────────────────────────────────────────
// info
// ──────────────────────────────────────────────
describe('CHURCH_DATA.info', () => {
    it('has required text fields', () => {
        const { name, address, phone, email } = CHURCH_DATA.info;
        expect(name).toBeTruthy();
        expect(address).toBeTruthy();
        expect(phone).toBeTruthy();
        expect(email).toBeTruthy();
    });

    it('email contains @', () => {
        expect(CHURCH_DATA.info.email).toContain('@');
    });

    it('phone matches Korean landline/mobile format', () => {
        expect(CHURCH_DATA.info.phone).toMatch(/^\d{2,3}-\d{3,4}-\d{4}$/);
    });

    it('geo coordinates are within South Korea bounds', () => {
        const { latitude, longitude } = CHURCH_DATA.info.geo;
        // South Korea: lat 33–38.6, lon 124–132
        expect(latitude).toBeGreaterThanOrEqual(33);
        expect(latitude).toBeLessThanOrEqual(38.6);
        expect(longitude).toBeGreaterThanOrEqual(124);
        expect(longitude).toBeLessThanOrEqual(132);
    });

    // 예전 값(철산3동)은 실제 성당에서 약 4km 떨어져 있었다. 카카오맵 장소 26363119 기준(2026-12-22)
    // 2027년 1월 10일에 옮기는 새 성당 자리도 함께 적어, 주소와 좌표가 짝이 맞는지 본다
    it('좌표가 주소의 성당 자리이고 검색용 구조화 데이터와 같다', () => {
        const places = {
            '경기도 광명시 아방리 2길 10': [37.442936, 126.845818, '14335', '노온사동 373-1'],
            '경기도 부천시 소사구 연동로 109': [37.47155, 126.82608, '14785', '옥길동 481-9'],
        };
        const { address, addressShort, addressJibun, addressDetail, postalCode } = CHURCH_DATA.info;
        const [lat, lng, postal, jibun] = places[address];
        expect(addressShort).toBe(address);
        expect(postalCode).toBe(postal);
        expect(addressJibun).toContain(jibun);
        expect(`${addressDetail.eupmyeondong} ${addressDetail.jibun}`).toBe(jibun);
        const { latitude, longitude } = CHURCH_DATA.info.geo;
        expect(Math.abs(latitude - lat)).toBeLessThan(0.001);
        expect(Math.abs(longitude - lng)).toBeLessThan(0.001);
        for (const file of ['index.html', 'about.html', 'visit.html']) {
            const html = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
            // 옮기는 날 새벽에는 HTML이 하루 늦을 수 있어 두 성당 자리 중 하나면 된다. 오늘 내용과 같은지는 pageStatic이 본다
            expect(Object.values(places).some(([lat, lng]) => html.includes(`"latitude": ${lat},`) && html.includes(`"longitude": ${lng}`)), file).toBe(true);
        }
    });

    it('postalCode is a 5-digit string', () => {
        expect(CHURCH_DATA.info.postalCode).toMatch(/^\d{5}$/);
    });
});

// ──────────────────────────────────────────────
// clergy
// ──────────────────────────────────────────────
describe('CHURCH_DATA.clergy', () => {
    it('has at least one clergy member', () => {
        expect(CHURCH_DATA.clergy.length).toBeGreaterThanOrEqual(1);
    });

    it('clergy[0] has name and title (required by FooterRenderer)', () => {
        const { name, title } = CHURCH_DATA.clergy[0];
        expect(name).toBeTruthy();
        expect(title).toBeTruthy();
    });

    it('every clergy member has name, title, and desc', () => {
        CHURCH_DATA.clergy.forEach((c, i) => {
            expect(c.name,  `clergy[${i}].name`).toBeTruthy();
            expect(c.title, `clergy[${i}].title`).toBeTruthy();
            expect(c.desc,  `clergy[${i}].desc`).toBeTruthy();
        });
    });

    it('email-style contact fields are valid', () => {
        CHURCH_DATA.clergy
            .filter(c => c.contact && c.contact.includes('@'))
            .forEach(c => {
                expect(c.contact).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
            });
    });

    it('bio.milestones with first:true have a year', () => {
        CHURCH_DATA.clergy
            .filter(c => c.bio?.milestones)
            .forEach(c => {
                c.bio.milestones
                    .filter(m => m.first)
                    .forEach(m => {
                        expect(m.year).toBeTruthy();
                        expect(m.text).toBeTruthy();
                    });
            });
    });
});

// ──────────────────────────────────────────────
// giving
// ──────────────────────────────────────────────
describe('CHURCH_DATA.giving', () => {
    it('has all required financial fields', () => {
        const { bankName, bank, holder } = CHURCH_DATA.giving;
        expect(bankName).toBeTruthy();
        expect(bank).toBeTruthy();
        expect(holder).toBeTruthy();
    });

    it('bank account number matches digits-digits-digits format', () => {
        expect(CHURCH_DATA.giving.bank).toMatch(/^\d+-\d+-\d+$/);
    });

    it('holder name includes the church name', () => {
        expect(CHURCH_DATA.giving.holder).toContain('광명교회');
    });
});

// ──────────────────────────────────────────────
// navigation
// ──────────────────────────────────────────────
describe('CHURCH_DATA.navigation', () => {
    it('has top-level nav items', () => {
        expect(CHURCH_DATA.navigation.length).toBeGreaterThan(0);
    });

    it('every top-level item has label and href', () => {
        CHURCH_DATA.navigation.forEach((item, i) => {
            expect(item.label, `nav[${i}].label`).toBeTruthy();
            expect(item.href,  `nav[${i}].href`).toBeTruthy();
        });
    });

    it('every dropdown item has label and href', () => {
        CHURCH_DATA.navigation.forEach(navItem => {
            (navItem.items || []).forEach(sub => {
                expect(sub.label, `sub-nav label under "${navItem.label}"`).toBeTruthy();
                expect(sub.href,  `sub-nav href under "${navItem.label}"`).toBeTruthy();
            });
        });
    });

    it('all hrefs reference a .html page', () => {
        CHURCH_DATA.navigation.forEach(item => {
            expect(item.href, `top href "${item.href}"`).toContain('.html');
            (item.items || []).forEach(sub => {
                expect(sub.href, `sub href "${sub.href}"`).toContain('.html');
            });
        });
    });
});

// ──────────────────────────────────────────────
// press
// ──────────────────────────────────────────────
describe('CHURCH_DATA.press', () => {
    it('has at least one press item', () => {
        expect(CHURCH_DATA.press.length).toBeGreaterThan(0);
    });

    it('every item has year, media, title, url', () => {
        CHURCH_DATA.press.forEach((item, i) => {
            expect(item.year,  `press[${i}].year`).toBeTruthy();
            expect(item.media, `press[${i}].media`).toBeTruthy();
            expect(item.title, `press[${i}].title`).toBeTruthy();
            expect(item.url,   `press[${i}].url`).toBeTruthy();
        });
    });

    it('press URLs start with http(s)', () => {
        CHURCH_DATA.press.forEach(item => {
            expect(item.url).toMatch(/^https?:\/\//);
        });
    });
});

// ──────────────────────────────────────────────
// sns
// ──────────────────────────────────────────────
describe('CHURCH_DATA.sns', () => {
    it('all SNS entries are non-empty https URLs', () => {
        Object.entries(CHURCH_DATA.sns).forEach(([key, url]) => {
            expect(url, `sns.${key}`).toMatch(/^https?:\/\//);
        });
    });
});

// ──────────────────────────────────────────────
// worship
// ──────────────────────────────────────────────
describe('CHURCH_DATA.worship', () => {
    it('liturgicalSeason is pre-computed and has required fields', () => {
        const s = CHURCH_DATA.worship.liturgicalSeason;
        expect(s.name).toBeTruthy();
        expect(s.color).toMatch(/^#[0-9a-f]{6}$/i);
        expect(s.colorLight).toMatch(/^#[0-9a-f]{6}$/i);
        expect(s.symbol).toBeTruthy();
        expect(s.year).toBeTypeOf('number');
    });

    it('main worship services have id, title, and time', () => {
        CHURCH_DATA.worship.main.forEach((s, i) => {
            expect(s.id,    `worship.main[${i}].id`).toBeTruthy();
            expect(s.title, `worship.main[${i}].title`).toBeTruthy();
            expect(s.time,  `worship.main[${i}].time`).toBeTruthy();
        });
    });
});

// ──────────────────────────────────────────────
// community
// ──────────────────────────────────────────────
describe('CHURCH_DATA.community', () => {
    it('has community groups', () => {
        expect(CHURCH_DATA.community.groups.length).toBeGreaterThan(0);
    });

    it('every group has id, title, and desc', () => {
        CHURCH_DATA.community.groups.forEach((g, i) => {
            expect(g.id,    `groups[${i}].id`).toBeTruthy();
            expect(g.title, `groups[${i}].title`).toBeTruthy();
            expect(g.desc,  `groups[${i}].desc`).toBeTruthy();
        });
    });
});

// ──────────────────────────────────────────────
// 성직자 초상: 목록은 썸네일, 확대는 원본
// ──────────────────────────────────────────────
describe('clergy portraits', () => {
    const entries = [...CHURCH_DATA.clergy, CHURCH_DATA.bishop].filter(c => c.photo);

    it('has portraits to check', () => {
        expect(entries.length).toBeGreaterThan(0);
    });

    it('every portrait has a thumbnail that exists and is smaller than the original', () => {
        for (const c of entries) {
            expect(c.photoThumb, c.name).toBeTruthy();
            expect(existsSync(c.photoThumb), c.photoThumb).toBe(true);
            expect(existsSync(c.photo), c.photo).toBe(true);
            expect(statSync(c.photoThumb).size, c.photoThumb).toBeLessThan(statSync(c.photo).size);
        }
    });
});

describe('media.shorts', () => {
  const sh = CHURCH_DATA.media.shorts;
  it('대표 10개가 전체 목록에 포함된다', () => {
    expect(sh.featured).toHaveLength(10);
    const ids = new Set(sh.all.map(v => v.id));
    sh.featured.forEach(v => expect(ids.has(v.id)).toBe(true));
    // 최신(all[0])은 화면에서 항상 맨 앞에 따로 나오므로 대표 10개와 겹치지 않아도 된다
    expect(ids.size).toBe(sh.all.length);
  });
});
