import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = name => fs.readFileSync(new URL(name, root), 'utf8');
const context = {};
vm.runInNewContext(read('data.js') + '\n;this.items = CHURCH_DATA.sermons.items;', context);
// 본문(문단·각주)은 data/sermon-bodies.json에 있다. 목록 항목과 pageId로 합친다.
const bodies = JSON.parse(read('data/sermon-bodies.json'));
context.items = context.items.map(item => {
    const body = bodies[item.pageId];
    if (!body) throw new Error(`본문이 없습니다: ${item.pageId}`);
    return { ...item, ...body };
});
const template = read('sermons.html').replaceAll('\r\n', '\n');

const escape = value => String(value).replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function section(text) {
    const number = text.trim().match(/^(\d+)\.$/);
    if (number) return { title: number[1], label: number[0] + ' 부분', depth: 2, className: 'sermon-section' };
    const heading = text.match(/^(##|###) (.+)$/);
    if (!heading) return null;
    return heading[1] === '##'
        ? { title: heading[2], label: heading[2], depth: 2, className: 'sermon-section sermon-chapter' }
        : { title: heading[2], label: heading[2], depth: 3, className: 'sermon-subsection' };
}

// 글 끝 「이전·다음 글」 칸. 날짜 순서로 앞뒤 설교·강연을 잇는다
function pagerLink(entry, dir) {
    if (!entry) return '';
    const [y, m, d] = entry.date.split('-').map(Number);
    const label = `${dir === 'prev' ? '이전' : '다음'} ${entry.kind || '설교'}`;
    return `<a class="sermon-pager-link sermon-pager-link--${dir}" href="sermon-${entry.pageId}.html" rel="${dir}">
                            <span class="sermon-pager-dir">${label}</span>
                            <span class="sermon-pager-title">${escape(entry.title)}</span>
                            <span class="sermon-pager-meta">${y}년 ${m}월 ${d}일 · ${escape(entry.preacher)}</span>
                        </a>`;
}

// 편집자 보충(2026-12-13 사용자 요청): 말씀 배경(접힘 상자), 함께 읽을 책. 묵상 질문은 넣지 않는다.
// 설교 원문과 섞이지 않게 글 말미(본문·주석 뒤)에 따로 두고 「편집자 보충」으로 표시한다. 없으면 아무것도 넣지 않는다.
function renderExtras(extras = {}, pageId) {
    const context = (extras.context || []).map(({ term, text }) =>
        `<div><dt>${escape(term)}</dt><dd>${escape(text)}</dd></div>`).join('');
    const context_box = context ? `<details class="sermon-context">
                        <summary>말씀 배경 살펴보기<span class="sermon-extra-badge">편집자 보충</span></summary>
                        <dl class="sermon-context-list">${context}</dl>
                    </details>` : '';
    const books = (extras.books || []).map(({ title, author, original, note }) =>
        `<li><p class="sermon-book-title"><cite>${escape(title)}</cite> <span>${escape(author)}</span></p>`
        + `${original ? `<p class="sermon-book-original">${escape(original)}</p>` : ''}<p>${escape(note)}</p></li>`).join('');
    const books_box = books ? `<section class="sermon-reflect" aria-labelledby="sermon-reflect-${pageId}">
                        <h2 id="sermon-reflect-${pageId}">함께 읽으면 좋은 책<span class="sermon-extra-badge">편집자 보충</span></h2>
                        <ul class="sermon-books">${books}</ul>
                    </section>` : '';
    // 둘 다 설교 본문과 편집자 주석 뒤에 둔다(2026-12-13 사용자 지시)
    return [context_box, books_box].filter(Boolean).join('\n                    ');
}

// 그림 안에 제목이 적혀 있으면 caption을 두지 않는다(같은 글이 위아래로 되풀이된다). 제목은 alt에 넣는다
function figureHtml({ src, width, height, alt, caption }) {
    return `\n<figure class="sermon-figure">
<img src="${escape(src)}" width="${width}" height="${height}" alt="${escape(alt)}" loading="lazy" decoding="async">${caption ? `
<figcaption>${escape(caption)}</figcaption>` : ''}
</figure>`;
}

// 주석 안의 [글자](https://…)만 링크로 바꾼다
function noteHtml(note) {
    return escape(note).replace(/\[([^\]]+)\]\((https:\/\/(?:[^\s()]|\([^\s()]*\))+)\)/g,
        '<a class="sermon-note-link" href="$2" target="_blank" rel="noopener">$1</a>');
}

// 「제목 - 부제」는 부제를 따로 감싼다(글자는 그대로라 공유 제목·목차 창 제목은 바뀌지 않는다)
function titleHtml(title) {
    const at = title.indexOf(' - ');
    return at < 0 ? escape(title)
        : `${escape(title.slice(0, at))}<span class="sermon-title-dash"> - </span><span class="sermon-title-sub">${escape(title.slice(at + 3))}</span>`;
}

// 검색 엔진이 제목·설교자·날짜·대표 그림(본문의 첫 그림)을 읽는 정보. 주소는 템플릿에 적힌 것을 쓴다(공식 반영 때 함께 바뀜)
function articleData(item, head) {
    const url = head.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    const image = head.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
    const figure = item.figures?.[0];
    if (!url || !image) throw new Error('sermons.html의 대표 주소 또는 공유 그림을 찾지 못했습니다.');
    const data = {
        '@context': 'https://schema.org', '@type': 'Article', headline: item.title, datePublished: item.date,
        author: { '@type': 'Person', name: item.preacher },
        publisher: { '@type': 'Organization', name: '대한성공회 광명교회' },
        inLanguage: 'ko', image: figure ? new URL(figure.src, url).href : image, url
    };
    return `    <meta property="article:published_time" content="${item.date}">
    <script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>\n`;
}

// 카톡 등에 공유할 때 뜨는 그림. scripts/sermon-share-image.py로 만든 파일이 없으면 교회 기본 그림을 그대로 둔다
function shareImage(pageId, head) {
    const file = `images/sermons/share/${pageId}.jpg`;
    if (!fs.existsSync(new URL(file, root))) return head;
    return head.replace(/((?:og|twitter):image" content=")([^"]*\/)images\/brand\/[^"]+/g, (_, tag, base) => `${tag}${base}${file}`);
}

export function renderSermon(item, { prev, next } = {}) {
    const { pageId, paragraphs, title, kind = '설교' } = item;
    const sections = paragraphs.map(section);
    const anchor = index => `sermon-section-${pageId}-${index}`;
    const headings = item.toc || sections.flatMap((entry, index) => entry
        ? [{ index, label: entry.label, sub: entry.depth === 3 }] : []);
    if (!headings.length || headings.some((entry, i) => !entry.label.trim() || !Number.isInteger(entry.index)
        || entry.index < 0 || entry.index >= paragraphs.length || (i && entry.index <= headings[i - 1].index))) {
        throw new Error(`목차를 확인하세요: ${pageId}`);
    }
    // 편집자 목차(item.toc)가 있으면 그 소제목을 본문에도 제목으로 넣는다(2026-11-29 사용자 지시).
    // 원문의 절 번호 표지(「2.」)는 그 자리의 소제목으로 바꾸므로, 표지마다 목차 항목이 있어야 한다.
    const editorHeadings = new Map((item.toc || []).map(entry => [entry.index, entry.label]));
    if (item.toc && sections.some((entry, index) => entry && !editorHeadings.has(index))) {
        throw new Error(`절 번호 표지 자리에 목차 항목이 없습니다: ${pageId}`);
    }

    const body = paragraphs.map((paragraph, index) => {
        const entry = sections[index];
        const target = `id="${anchor(index)}" tabindex="-1"`;
        const editorHeading = editorHeadings.has(index)
            ? `<h2 class="sermon-section sermon-chapter sermon-editor-heading" ${target}>${escape(editorHeadings.get(index))}</h2>` : '';
        if (editorHeading && entry) return editorHeading;
        if (entry) return `<h${entry.depth} class="${entry.className}" ${target}>${escape(entry.title)}</h${entry.depth}>`;
        const content = escape(paragraph)
            .replace(/\*\*(.+?)\*\*/g, '<strong class="sermon-em">$1</strong>')
            .replace(/\[\^(\d+)\]/g, (_, n) => `<sup class="sermon-fn-ref"><a id="fnref-${pageId}-${n}" href="#fn-${pageId}-${n}" aria-label="주석 ${n}">${n}</a></sup>`);
        const block = editorHeading ? `${editorHeading}\n<p>${content}</p>` : `<p ${target}>${content}</p>`;
        // 본문 그림(figures)은 after로 적은 문단 바로 아래에 넣는다
        return block + (item.figures || []).filter(figure => figure.after === index).map(figureHtml).join('');
    }).join('\n');
    const misplaced = (item.figures || []).find(figure => !paragraphs[figure.after] || sections[figure.after]);
    if (misplaced) throw new Error(`그림 위치를 확인하세요: ${pageId}, ${misplaced.src}`);

    const notes = (item.footnotes || []).map((note, i) =>
        `<li id="fn-${pageId}-${i + 1}" tabindex="-1">${noteHtml(note)}<a href="#fnref-${pageId}-${i + 1}" class="sermon-backref" aria-label="주석 ${i + 1}의 본문 위치로 돌아가기">↑</a></li>`).join('\n');
    const source = item.source
        ? `<p class="sermon-source"><a href="${escape(item.source.url)}" target="_blank" rel="noopener">${escape(item.source.label)} <span aria-hidden="true">↗</span></a></p>` : '';
    const meta = [['성경 봉독', item.scripture], ['강연 자리', item.occasion]]
        .filter(([, value]) => value).map(([label, value]) => {
            const content = label === '성경 봉독'
                ? value.split(' / ').map(ref => `<span class="sermon-scripture-ref">${escape(ref)}</span>`).join(' / ')
                : escape(value);
            return `<div><dt>${label}</dt><dd>${content}</dd></div>`;
        }).join('');
    const extras = renderExtras(item.extras, pageId);
    const date = item.date.split('-').map(Number);
    const titleText = escape(title);
    // 검색 결과와 공유 카드에 뜨는 설명. 카톡은 두 줄에서 자르므로 누구의 글인지 먼저 쓴다
    const day = `${date[0]}년 ${date[1]}월 ${date[2]}일`;
    const summary = escape([`${item.preacher}의 ${kind}`, item.quote && `“${item.quote}”`, day].filter(Boolean).join(' · '));
    // 목록 페이지의 제목·설명 문구가 바뀌어도 치환되도록 템플릿에서 읽는다. 없으면 멈춘다.
    const listTitle = template.match(/<title>([^<]+)<\/title>/)?.[1];
    const listSummary = template.match(/<meta name="description" content="([^"]+)"/)?.[1];
    if (!listTitle || !listSummary) throw new Error('sermons.html의 제목 또는 설명을 찾지 못했습니다.');
    const pageHead = template.slice(0, template.indexOf('<body'))
        .replaceAll(listTitle, () => `${titleText} — 대한성공회 광명교회`)
        .replaceAll(listSummary, () => summary)
        .replaceAll('/sermons.html', `/sermon-${pageId}.html`)
        .replace('og:type" content="website"', 'og:type" content="article"');
    const head = shareImage(pageId, pageHead).replace('</head>', () => `${articleData(item, pageHead)}</head>`);
    const scripts = template.slice(template.indexOf('    <footer id="main-footer">'));
    return `${head}<body>
    <!-- node scripts/build-sermons.js 로 생성한 페이지 -->
    <a href="#main-content" class="skip-link">본문으로 바로가기</a>
    <nav id="main-nav" class="nav-header"></nav>
    <main id="main-content" class="sermon-reading">
        <article aria-labelledby="sermon-title">
            <header class="sermon-reading-header">
                <a class="sermon-archive-link" href="sermons.html#sermons-full">설교와 강연 목록</a>
                <h1 id="sermon-title">${titleHtml(title)}</h1>
                <div class="sermon-reading-byline">
                    <span>${escape(item.preacher)}</span>
                    <time datetime="${item.date}">${date[0]}년 ${date[1]}월 ${date[2]}일</time>
                </div>
                ${meta ? `<dl class="sermon-reading-meta">${meta}</dl>` : ''}
            </header>
            <div class="sermon-reading-layout">
                <details class="sermon-toc" data-article-toc>
                    <summary>목차</summary>
                    <nav aria-label="${escape(kind)} 목차"><ol>
${headings.map(({ index, label, sub }) => `                        <li${sub ? ' class="sermon-toc-sub"' : ''}><a href="#${anchor(index)}">${escape(label)}</a></li>`).join('\n')}
                    </ol></nav>
                </details>
                <div class="sermon-reading-text">
                    <div class="sermon-body">
${body}
                    </div>
                    ${notes ? `<section class="sermon-notes" aria-labelledby="sermon-notes-title">
                        <h2 id="sermon-notes-title">편집자 주석</h2>
                        <ol>${notes}</ol>
                    </section>` : ''}
${extras ? `                    ${extras}\n` : ''}                    <div class="sermon-reading-footer">
                        ${item.note ? `<p>${escape(item.note)}</p>` : ''}
                        ${source}
                        ${prev || next ? `<nav class="sermon-pager" aria-label="다른 설교와 강연">
                        ${pagerLink(prev, 'prev')}
                        ${pagerLink(next, 'next')}
                        </nav>` : ''}
                        <div class="sermon-actions">
                            <a class="sermon-archive-link" href="sermons.html#sermons-full">설교와 강연 목록</a>
                        </div>
                    </div>
                </div>
            </div>
        </article>
    </main>

${scripts}`.replace(/^[ 	]+$/gm, '');
}

export function sermonPages() {
    const pages = new Map();
    const dates = new Set();
    const byDate = [...context.items].sort((a, b) => a.date.localeCompare(b.date));
    for (const item of context.items) {
        const filename = `sermon-${item.pageId}.html`;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(item.pageId) || pages.has(filename) || dates.has(item.date)) {
            throw new Error(`설교 주소 또는 날짜가 올바르지 않거나 겹칩니다: ${item.pageId}, ${item.date}`);
        }
        dates.add(item.date);
        const at = byDate.indexOf(item);
        pages.set(filename, renderSermon(item, { prev: byDate[at - 1], next: byDate[at + 1] }));
    }
    return pages;
}

// 설교 목록 주소 바로 뒤에 개별 설교 주소를 최신순으로 넣는다. 도메인은 사이트맵에 적힌 것을 그대로 쓴다(공식 반영 때 바뀜).
export function sitemapWithSermons(xml) {
    const list = /( *<url>\s*<loc>([^<]*\/)sermons\.html<\/loc>[\s\S]*?<\/url>\n)/;
    const rest = xml.replace(/ *<url>\s*<loc>[^<]*\/sermon-\d{4}-\d{2}-\d{2}\.html<\/loc>\s*<\/url>\n/g, '');
    if (!list.test(rest)) throw new Error('sitemap.xml에서 sermons.html을 찾지 못했습니다.');
    const files = [...sermonPages().keys()].sort().reverse();
    return rest.replace(list, (_, entry, base) =>
        entry + files.map(file => `  <url>\n    <loc>${base}${file}</loc>\n  </url>\n`).join(''));
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
    for (const [file, html] of sermonPages()) fs.writeFileSync(new URL(file, root), html);
    const sitemap = new URL('sitemap.xml', root);
    fs.writeFileSync(sitemap, sitemapWithSermons(fs.readFileSync(sitemap, 'utf8').replaceAll('\r\n', '\n')));
}
