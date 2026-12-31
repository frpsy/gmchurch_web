import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { sermonPages, sitemapWithSermons } from '../scripts/build-sermons.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = p => readFileSync(resolve(root, p), 'utf8');

// data.js는 브라우저 전역 스크립트라 샌드박스에서 CHURCH_DATA만 꺼낸다
const ctx = {};
vm.runInNewContext(read('data.js') + '\n;this.CHURCH_DATA = CHURCH_DATA;', ctx);
const { sermons, navigation } = ctx.CHURCH_DATA;
// data.js에 본문이 없어야 하므로, 본문을 붙이기 전의 목록 항목을 따로 보관한다
const sermonsWithoutBodies = structuredClone(sermons.items);
const sermonBodies = JSON.parse(read('data/sermon-bodies.json'));
// 아래 본문 검사는 목록 항목과 본문 파일을 합쳐서 한다
for (const s of sermons.items) Object.assign(s, sermonBodies[s.pageId]);

describe('설교 말씀 데이터', () => {
  it('읽기 페이지마다 검색용 글 정보가 있고, 부제를 나눈 제목도 글자는 그대로다', () => {
    const pages = sermonPages();
    for (const item of sermonsWithoutBodies) {
      const html = pages.get(`sermon-${item.pageId}.html`);
      const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
      expect(data).toMatchObject({ '@type': 'Article', headline: item.title, datePublished: item.date });
      expect(data.url).toBe(html.match(/<link rel="canonical" href="([^"]+)"/)[1]);
      const base = data.url.replace(/[^/]+$/, '');
      const shares = [...html.matchAll(/(?:og|twitter):image" content="([^"]+)"/g)].map(m => m[1]);
      expect(shares, item.pageId).toEqual(Array(2).fill(`${base}images/sermons/share/${item.pageId}.jpg`));
      const figure = sermonBodies[item.pageId].figures?.[0];
      if (figure) expect(data.image).toBe(new URL(figure.src, data.url).href);
      const heading = html.match(/<h1 id="sermon-title">(.+?)<\/h1>/)[1].replace(/<[^>]+>/g, '');
      expect(heading).toBe(item.title.replaceAll("'", '&#39;'));
    }
  });

  it('data.js에는 본문이 없고 본문 파일과 설교 항목이 한 쌍이다', () => {
    for (const s of sermonsWithoutBodies) {
      expect(s, s.date).not.toHaveProperty('paragraphs');
      expect(s, s.date).not.toHaveProperty('footnotes');
      expect(s.quote, s.date).toBeTruthy();
    }
    const ids = sermonsWithoutBodies.map(s => s.pageId).sort();
    expect(Object.keys(sermonBodies).sort()).toEqual(ids);
  });

  it('목록 카드 인용(quote)은 본문의 첫 강조 문장과 같다', () => {
    for (const s of sermonsWithoutBodies) {
      const first = (sermonBodies[s.pageId].paragraphs.join('\n').match(/\*\*(.+?)\*\*/) || [])[1];
      expect(s.quote, s.date).toBe(first.replace(/\[\^\d+\]/g, '').trim());
    }
  });

  // 2026-11-29 사용자 지시: 목차가 없는 설교는 편집자가 목차를 만들고, 그 소제목을 본문에도 제목으로 넣는다
  it('강연을 뺀 설교는 모두 편집자 목차를 갖고, 목차의 소제목이 본문 제목으로 보인다', () => {
    const pages = sermonPages();
    for (const s of sermons.items.filter(item => (item.kind || '설교') === '설교')) {
      expect(s.toc?.length, s.pageId).toBeGreaterThanOrEqual(3);
      const html = pages.get(`sermon-${s.pageId}.html`);
      const headings = [...html.matchAll(/<h2 class="[^"]*sermon-editor-heading[^"]*"[^>]*>([^<]+)<\/h2>/g)].map(m => m[1]);
      expect(headings, s.pageId).toEqual(s.toc.map(entry => entry.label.replaceAll("'", '&#39;')));
    }
  });

  it('각 설교는 날짜·제목·문단·설교자를 갖는다', () => {
    expect(sermons.items.length).toBeGreaterThan(0);
    for (const s of sermons.items) {
      expect(s.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(s.title.trim()).not.toBe('');
      expect(s.preacher.trim()).not.toBe('');
      expect(s.paragraphs.length).toBeGreaterThan(0);
      for (const p of s.paragraphs) expect(p.trim()).not.toBe('');
    }
  });

  it('설교 날짜는 겹치지 않는다 (펼치기 주소·정렬 키가 날짜로 정해진다)', () => {
    const dates = sermons.items.map(s => s.date);
    expect(new Set(dates).size).toBe(dates.length);
  });

  it('편집자 각주 표시 [^n]와 주석 목록이 1번부터 순서대로 짝이 맞는다', () => {
    for (const s of sermons.items) {
      const text = s.paragraphs.join('\n');
      const marks = [...text.matchAll(/\[\^(\d+)\]/g)].map(m => Number(m[1]));
      const notes = s.footnotes || [];
      expect(marks, s.date).toEqual(notes.map((_, i) => i + 1));
      for (const n of notes) expect(n.trim(), s.date).not.toBe('');
    }
  });

  it('편집자 강조(**)는 짝이 맞고 문단마다 두 개를 넘지 않는다', () => {
    for (const s of sermons.items) {
      for (const p of s.paragraphs) {
        const count = (p.match(/\*\*/g) || []).length;
        expect(count % 2, s.date).toBe(0);
        expect(count / 2, s.date).toBeLessThanOrEqual(2);
      }
    }
  });

  // 설교와 강연 모두 같은 형식이다(2026-11-26 사용자 지시). 긴 강연은 분량에 맞춰 더 넣는다.
  it('설교·강연마다 강조와 각주가 분량에 맞게 들어 있다 (1,800자마다 1개, 최소 3개)', () => {
    for (const s of sermons.items) {
      const text = s.paragraphs.join('\n');
      const need = Math.max(3, Math.floor(text.length / 1800));
      const emphasis = (text.match(/\*\*/g) || []).length / 2;
      const notes = (s.footnotes || []).length;
      expect(emphasis, `${s.date} 강조`).toBeGreaterThanOrEqual(need);
      expect(notes, `${s.date} 각주`).toBeGreaterThanOrEqual(need);
    }
  });

  it('모든 설교의 독립 HTML이 최신이며 목차와 각주 링크가 실제 위치를 가리킨다', () => {
    const pages = sermonPages();
    expect(pages.size).toBe(sermons.items.length);
    for (const [file, expected] of pages) {
      const html = read(file).replaceAll('\r\n', '\n');
      expect(html, file).toBe(expected);
      expect(html, file).not.toContain('noindex'); // 설교는 검색에 공개한다(2026-12-22 사용자 지시)
      const targets = [...html.matchAll(/href="#(sermon-section-[^"]+|fn(?:ref)?-[^"]+)"/g)];
      expect(targets.some(match => match[1].startsWith('sermon-section-')), file).toBe(true);
      const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
      expect(new Set(ids).size, file).toBe(ids.length);
      for (const [, target] of targets) expect(ids, file).toContain(target);
    }
    expect(readdirSync(root).filter(name => /^sermon-\d{4}-\d{2}-\d{2}\.html$/.test(name)).sort())
      .toEqual([...pages.keys()].sort());
  });

  it('사이트맵에 설교 목록과 모든 설교가 들어 있다', () => {
    expect(read('sermons.html')).not.toContain('noindex');
    const xml = read('sitemap.xml').replaceAll('\r\n', '\n');
    expect(xml).toBe(sitemapWithSermons(xml));
    for (const file of ['sermons.html', ...sermonPages().keys()]) expect(xml.split(`/${file}</loc>`).length, file).toBe(2);
  });

  it('원문 출처 링크가 있으면 https 주소다', () => {
    for (const s of sermons.items) {
      if (s.source) expect(s.source.url).toMatch(/^https:\/\//);
    }
  });

  it('설교 페이지가 내비게이션에서 연결된다', () => {
    const links = navigation.flatMap(g => (g.items || []).map(i => i.href));
    expect(links).toContain('sermons.html');
    expect(read('sermons.html')).toContain('id="sermons-full"');
  });
});

describe('사이트 검색에서 설교와 강연 찾기', () => {
  it('문단에서 찾은 구절과 이동 링크를 글마다 한 번 보여준다', () => {
    const app = read('app.js');
    const search = vm.runInNewContext(app.slice(app.indexOf('const MenuOverlay = {')) + '\nMenuOverlay;', {
      CHURCH_DATA: { navigation: [], sermons }, isEnglish: () => false
    });
    search._buildIndex();
    search._results = {};
    search._sitemap = {};
    search._scroller = {};
    search._status = {};
    const pages = sermonPages();
    // 본문은 검색을 처음 할 때 받으므로, 받기 전에는 본문 문장으로 설교가 잡히지 않는다
    search._search('바빌론 유배 시대');
    expect(search._results.innerHTML).not.toContain('sermon-2026-11-22.html#');
    search._applySermonBodies(sermonBodies);
    for (const [date, term] of [
      ['2026-11-22', '바빌론 유배 시대'],
      ['2026-11-26', '1988년에 신학과에 입학']
    ]) {
      search._search(term);
      const matches = [...search._results.innerHTML.matchAll(new RegExp('href="(sermon-' + date + '\\.html)#([^"]+)"', 'g'))];
      expect(matches).toHaveLength(1);
      const [, file, anchor] = matches[0];
      expect(pages.get(file)).toContain(`id="${anchor}"`);
      expect(search._results.innerHTML).toContain(`<mark>${search._escape(term)}</mark>`);
    }
  });
});

describe('설교 페이지 제목과 공유 정보', () => {
  it('페이지마다 설교 제목과 설교자 설명을 쓴다', () => {
    for (const [file, html] of sermonPages()) {
      const heading = html.match(/<h1 id="sermon-title">(.+?)<\/h1>/)[1].replace(/<[^>]+>/g, '');
      expect(html, file).toContain(`<title>${heading} — 대한성공회 광명교회</title>`);
      expect(html, file).toContain(`property="og:title" content="${heading} — 대한성공회 광명교회"`);
      expect(html, file).not.toContain('content="광명교회 주일 설교와 강연을');
    }
  });
});

describe('설교 읽기 도구', () => {
  it('하단 도구에서 설교 목록으로 이동할 수 있다', () => {
    const app = read('app.js');
    const source = app.slice(app.indexOf('const ReadingTools = {'), app.indexOf("window.addEventListener('DOMContentLoaded'", app.indexOf('const ReadingTools = {')));
    expect(source).toMatch(/href="sermons\.html#sermons-full"[^>]*>[^<]*<svg/);   // 히어로를 건너뛰고 목록으로(2026-12-10)
    expect(source).toContain('<span>설교</span>');
  });

  it('설교 읽기 페이지가 아니면 하단 도구를 만들지 않는다', () => {
    const app = read('app.js');
    const source = app.slice(app.indexOf('const ReadingTools = {'), app.indexOf("window.addEventListener('DOMContentLoaded'", app.indexOf('const ReadingTools = {')));
    const run = hasReadingLayout => {
      const created = [];
      const main = { querySelector: sel => (sel === '.sermon-reading-layout' && hasReadingLayout ? {} : null) };
      const document = {
        getElementById: id => (id === 'main-content' ? main : null),
        createElement: tag => { created.push(tag); throw new Error('stop'); }
      };
      const ReadingTools = new Function('document', `${source}; return ReadingTools;`)(document);
      try { ReadingTools.render({}); } catch (e) { /* 설교 페이지면 만들기 시작한 것만 확인한다 */ }
      return created.length;
    };
    expect(run(false)).toBe(0);
    expect(run(true)).toBeGreaterThan(0);
  });

  it('모든 성경 봉독 구절이 공동번역 본문 주소로 바뀐다', () => {
    const app = read('app.js');
    const books = app.slice(app.indexOf('    _bibleBooks: {'), app.indexOf('    _refLink(ref)'));
    const bible = new Function(`return {${books}};`)();
    const refs = sermons.items.flatMap(s => (s.scripture || '').split(' / ').filter(Boolean));
    expect(refs.length).toBeGreaterThan(0);
    for (const ref of refs) expect(bible._bibleUrl(ref), ref).toMatch(/^https:\/\/viamedia\.anglican\.kr\/[0-9a-z]+\/\d+(\/[\d,-]+)?$/);
    expect(bible._bibleUrl('에제 34:11-16')).toBe('https://viamedia.anglican.kr/ezek/34/11-16');
    expect(bible._bibleUrl('시편 98')).toBe('https://viamedia.anglican.kr/ps/98');
    expect(bible._bibleUrl('이사 52:13-53:12')).toBe('https://viamedia.anglican.kr/isa/52/13');
  });

  it('두 장에 걸친 성서 일과 구절은 장마다 따로 잇는다', () => {
    const app = read('app.js');
    const bible = new Function(`return {${app.slice(app.indexOf('    _bibleBooks: {'), app.indexOf('    _lectionaryCardHtml('))}};`)();
    const hrefs = ref => [...bible._refLink(ref).matchAll(/href="([^"]+)"/g)].map(m => m[1].replace('https://viamedia.anglican.kr/', ''));
    expect(hrefs('창세 2:15-17; 3:1-7')).toEqual(['gen/2/15-17', 'gen/3/1-7']);
    expect(hrefs('요한 15:26-27; 16:4하-15')).toEqual(['john/15/26-27', 'john/16/4-15']);
    expect(hrefs('마태 5:1-12')).toEqual(['matt/5/1-12']);
  });

  it('글 끝에서 날짜 순서로 이전·다음 글로 이어진다', () => {
    const pages = sermonPages();
    const byDate = [...sermons.items].sort((a, b) => a.date.localeCompare(b.date));
    byDate.forEach((item, i) => {
      const html = pages.get(`sermon-${item.pageId}.html`);
      const prev = html.match(/href="(sermon-[\d-]+\.html)" rel="prev"/)?.[1];
      const next = html.match(/href="(sermon-[\d-]+\.html)" rel="next"/)?.[1];
      expect(prev, item.date).toBe(i ? `sermon-${byDate[i - 1].pageId}.html` : undefined);
      expect(next, item.date).toBe(byDate[i + 1] ? `sermon-${byDate[i + 1].pageId}.html` : undefined);
    });
  });

  it('성경 봉독 항목은 각 구절을 묶어서 표시한다', () => {
    const html = sermonPages().get('sermon-2026-11-22.html');
    const meta = html.match(/<dd>(.*?)<\/dd>/)[1];
    expect(meta).toContain('<span class="sermon-scripture-ref">에제 34:11-16,20-24</span>');
    expect(meta).toContain('<span class="sermon-scripture-ref">마태 25:31-46</span>');
  });
  // 2026-12-13 사용자 요청: 편집자 보충(말씀 배경·함께 읽을 책)은 원문과 따로, 표시를 달아 넣는다. 묵상 질문은 같은 날 사용자 지시로 넣지 않는다
  it('편집자 보충은 본문 앞뒤에 따로 두고 「편집자 보충」으로 표시한다', () => {
    const pages = sermonPages();
    for (const s of sermons.items) {
      const html = pages.get(`sermon-${s.pageId}.html`);
      const extras = s.extras;
      if (!extras) {
        expect(html, s.date).not.toContain('sermon-reflect');
        expect(html, s.date).not.toContain('sermon-context');
        continue;
      }
      expect(extras.questions, s.date).toBeUndefined();
      expect(html, s.date).not.toContain('묵상 질문');
      const body = html.slice(html.indexOf('<div class="sermon-body">'), html.indexOf('<section class="sermon-notes"'));
      expect(body, s.date).not.toContain('편집자 보충');
      if (extras.context) expect(html.indexOf('class="sermon-context"')).toBeGreaterThan(html.indexOf('class="sermon-notes"'));
      if (extras.books) {
        expect(html.indexOf('sermon-reflect')).toBeGreaterThan(html.indexOf('sermon-body'));
        expect(html).toContain('함께 읽으면 좋은 책<span class="sermon-extra-badge">편집자 보충</span>');
      }
      for (const b of extras.books || []) expect(b.title && b.author && b.note, b.title).toBeTruthy();
    }
  });
});
