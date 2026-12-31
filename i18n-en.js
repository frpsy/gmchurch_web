/* ── 영어 화면(2026-12-31) ─────────────────────────────────
   전체 메뉴 창의 「English」 단추로 켠다(localStorage gm-lang=en). 영어를 고른 사람만 이 파일과 i18n-en-dict.js를 받는다.
   data.js·app.js·HTML은 한국어 원본 그대로 두고, 화면에 그려진 문장을 사전에서 찾아 바꾼다.
   사전에 없는 문장은 한국어로 남긴다(설교·기도서·주보 원문). 빠진 문구 찾기: node scripts/en-check.mjs */
const GmEn = (() => {
    const HAN = /[가-힣]/;
    const ATTRS = ['alt', 'aria-label', 'title', 'placeholder', 'data-label'];
    // 문장 안에 섞여 한 문장으로 옮길 태그. 나머지(목록·단추·그림)는 문장을 끊고 따로 옮긴다
    const INLINE = /^(A|STRONG|B|EM|I|SPAN|MARK|CITE|Q|SMALL|TIME|U|SUP|ABBR|DFN)$/;
    const missed = new Map();
    const norm = s => s.replace(/[\u2060\u200b]/g, '').replace(/\s+/g, ' ').trim();

    /* 글자 옮기기: 사전 → 날짜·숫자 규칙 → 구분 기호로 나눠 모두 옮겨질 때만 */
    const cache = new Map();
    const lookup = key => {
        if (!HAN.test(key)) return key;
        if (Object.hasOwn(EN_DICT, key)) return EN_DICT[key];
        for (const [re, to, mixed] of EN_RULES) {
            const m = key.match(re);
            const out = m && (typeof to === 'function' ? to(m, text) : key.replace(re, to));
            if (out && (mixed || !HAN.test(out))) return out;
        }
        for (const mark of [' — ', ' · ', ' / ', ': ', ', ']) {
            if (!key.includes(mark)) continue;
            const parts = key.split(mark).map(text);
            if (parts.every(p => p !== null)) return parts.join(mark);
        }
        return null;
    };
    function text(raw) {
        const key = norm(raw);
        if (!cache.has(key)) cache.set(key, lookup(key));
        return cache.get(key);
    }
    const miss = (key, node) => {
        if (missed.has(key)) return;
        const el = node.nodeType === 1 ? node : node.parentElement;
        missed.set(key, el?.closest('[id]')?.id || el?.tagName || '');
    };

    const plain = el => [...el.querySelectorAll('*')].every(c => INLINE.test(c.tagName) || /^(BR|WBR|svg|use|path|circle|rect)$/i.test(c.tagName));
    // 원문 그대로 둘 칸. 사이에 낀 날짜만 영어로 바뀌면 읽기 어렵다
    const RAW = '.sermon-reading-text > :not(.sermon-reading-footer), .sermon-toc li, #sermon-title, .sermon-pager-title, .reading-contents-list, .reading-contents-source, .sermon-card-quote, .sermon-card-title, .sermon-row-title, .shorts-card-title, .shorts-card-desc, .shorts-all, .news-post, .press-link, .press-summary, .video-title, .video-desc, .weekly-prayer dl';
    // 한국어 줄바꿈만 막는 껍데기는 벗긴다
    const transparent = el => el.tagName === 'WBR' || (el.matches('span.nowrap, span.nowrap-pair') && !el.querySelector('a') && plain(el));
    const inline = el => INLINE.test(el.tagName) && !el.matches('.sr-only, [aria-hidden="true"]') && el.textContent.trim() !== '' && plain(el)
        && !(el.children.length > 1 && [...el.childNodes].every(n => n.nodeType !== 3 || !n.data.trim()));   // 표처럼 조각만 늘어놓은 칸은 문장이 아니다

    /* 한 문장(글자와 문장 안 태그가 이어진 묶음)을 「글 <0>링크</0> 글」 꼴 열쇠로 만든다 */
    const describe = nodes => {
        const els = [];
        const read = list => list.map(node => {
            if (node.nodeType === 3) return node.data;
            if (node.nodeType !== 1) return '';
            if (transparent(node)) return node.tagName === 'SPAN' ? read([...node.childNodes]) : ' ';
            if (!inline(node)) return '';
            const i = els.push(node) - 1;
            return `<${i}>${read([...node.childNodes])}</${i}>`;
        }).join('');
        return { key: norm(read(nodes)), els };
    };
    const rebuild = (value, els, document) => {
        const holder = document.createDocumentFragment();
        const keep = els.map(el => [...el.querySelectorAll(':scope > :is(.sr-only, svg, .ext-mark), :scope > .nowrap > .ext-mark')]);
        const stack = [holder];
        for (const part of value.split(/(<\/?\d+>)/)) {
            const tag = part.match(/^<(\/?)(\d+)>$/);
            if (!tag) { if (part) stack.at(-1).append(part); continue; }
            if (tag[1]) { stack.pop().append(...keep[tag[2]]); continue; }
            const el = els[tag[2]];
            el.replaceChildren();
            stack.at(-1).append(el);
            stack.push(el);
        }
        return holder;
    };
    const runOf = (nodes, parent) => {
        const { key, els } = describe(nodes);
        if (!HAN.test(key)) return;
        const direct = nodes.some(n => HAN.test(n.nodeType === 3 ? n.data : n.nodeType === 1 && transparent(n) ? n.textContent : ''));
        if (!direct && !Object.hasOwn(EN_DICT, key)) { nodes.forEach(n => n.nodeType === 1 && walk(n)); return; }
        const out = text(key);
        if (out === null) {
            miss(key, nodes[0]);
            if (nodes.every(n => n.nodeType === 3)) { if (parent.childNodes.length === nodes.length) parent.lang = 'ko'; return; }
            for (const n of nodes) {
                if (n.nodeType === 1) walk(n);
                else if (n.nodeType === 3 && HAN.test(n.data)) { const t = text(n.data); if (t !== null) n.data = n.data.replace(/\S[\s\S]*\S|\S/, () => t); }
            }
            return;
        }
        const raw = nodes.map(n => n.textContent).join('');
        const lead = /^\s/.test(raw) ? ' ' : '', trail = /\s$/.test(raw) ? ' ' : '';
        const kept = nodes.flatMap(n => n.nodeType === 1 && transparent(n) ? [...n.querySelectorAll('svg, .ext-mark, .sr-only')] : []);
        if (nodes.length === 1 && nodes[0].nodeType === 3) { nodes[0].data = lead + out + trail; return; }
        const at = nodes.at(-1).nextSibling;
        const made = rebuild(out, els, parent.ownerDocument);
        nodes.forEach(n => { if (!els.includes(n)) n.remove(); else if (!made.contains(n)) n.remove(); });
        made.prepend(lead);
        made.append(...kept, trail);
        parent.insertBefore(made, at);
        // 링크에 붙인 화면 낭독기용 「(새 창)」은 문장 열쇠에 들지 않아 따로 옮긴다
        els.forEach(el => { attrs(el); el.querySelectorAll('.sr-only').forEach(walk); });
    };
    function walk(el) {
        if (/^(SCRIPT|STYLE|NOSCRIPT|IFRAME)$/.test(el.tagName) || el.getAttribute('translate') === 'no' || !HAN.test(el.textContent)) return;
        if (el.matches(RAW)) { el.lang = 'ko'; return; }
        let run = [];
        const flush = () => { const nodes = run; run = []; if (nodes.length) runOf(nodes, el); };
        for (const node of [...el.childNodes]) {
            if (node.nodeType === 3 || node.nodeType === 1 && (transparent(node) || inline(node))) { run.push(node); continue; }
            flush();
            if (node.nodeType === 1) walk(node);
        }
        flush();
    }
    const attrs = el => {
        for (const name of ATTRS) {
            const value = el.getAttribute?.(name);
            if (!value || !HAN.test(value) || el.closest(RAW)) continue;
            const out = text(value);
            if (out === null) miss(norm(value), el);
            else el.setAttribute(name, out);
        }
    };
    const apply = root => {
        if (!root.isConnected && root !== document.documentElement) return;
        if (root.closest(RAW)) return;
        // 문장 가운데 조각만 바뀌었으면 문장 전체를 본다
        walk(INLINE.test(root.tagName) && root.parentElement ? root.parentElement : root);
        attrs(root);
        root.querySelectorAll(ATTRS.map(a => `[${a}]`).join()).forEach(attrs);
    };

    /* 한국어로만 있는 원문 위에 영어 안내를 한 줄 붙인다 */
    const notes = () => {
        for (const [selector, note] of EN_NOTES) {
            const at = document.querySelector(selector);
            if (!at || at.previousElementSibling?.classList.contains('en-note')) continue;
            const p = document.createElement('p');
            p.className = 'en-note';
            p.textContent = note;
            at.before(p);
        }
    };

    const start = () => {
        const all = () => { apply(document.head.querySelector('title')); apply(document.body); notes(); };
        const observer = new MutationObserver(records => {
            const roots = new Set(records.map(r => r.target.nodeType === 1 ? r.target : r.target.parentElement).filter(Boolean));
            roots.forEach(root => { if (![...roots].some(other => other !== root && other.contains(root))) apply(root); });
            notes();
            observer.takeRecords();
        });
        const watch = { childList: true, subtree: true, characterData: true };
        all();
        observer.observe(document.head.querySelector('title'), watch);
        observer.observe(document.body, { ...watch, attributes: true, attributeFilter: ATTRS });
        document.documentElement.classList.remove('en-pending');
    };
    // 검색 색인처럼 화면에 없는 글을 옮긴다. HTML이 섞이면 문장 단위로 바꾼 뒤 글자만 돌려준다
    const plainText = html => html.split(/\n{2,}/).map(plainPart).join(' ');
    const plainPart = html => {
        if (!/[<&]/.test(html)) return text(html) ?? html;
        const box = new DOMParser().parseFromString(html, 'text/html').body;
        walk(box);
        return box.textContent;
    };
    return { text: s => text(s) ?? s, plainText, translate: walk, start, missed };
})();
if (typeof document !== 'undefined') GmEn.start();
