#!/usr/bin/env node
import fs   from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import PDFDocument from 'pdfkit';
import { sundayLabel } from './lib/liturgical-names.js';
import { resolveReadings, isToggleWeek, nextSundayKey, koreanDate, STANDARD_FILES, mergeStandards } from './lib/lectionary.js';


// ── PDF 생성 ──────────────────────────────────────────────────
// 임시 파일에 쓴 뒤 다 끝나면 이름을 바꾼다. 중간에 실패하면 임시 파일을 지운다.
// (전에는 실패해도 반쯤 쓴 PDF가 남아, 다음 실행이 「이미 있음」으로 보고 깨진 파일을 계속 두었다.)
async function generatePdf(imageFiles, outputPath) {
    const tmp = `${outputPath}.tmp`;
    try {
        await writePdf(imageFiles, tmp);
        fs.renameSync(tmp, outputPath);
    } catch (err) {
        fs.rmSync(tmp, { force: true });
        throw err;
    }
}

function writePdf(imageFiles, outputPath) {
    return new Promise((resolve, reject) => {
        const doc    = new PDFDocument({ autoFirstPage: false, margin: 0 });
        const stream = fs.createWriteStream(outputPath);
        // 실패하면 파일을 닫은 뒤에 알린다. 닫기 전에 지우면 늦게 열린 파일이 다시 생긴다.
        const fail = err => {
            if (stream.closed) return reject(err);
            stream.once('close', () => reject(err));
            stream.destroy();
        };
        stream.on('finish', resolve);
        stream.on('error', reject);
        doc.on('error', fail);
        doc.pipe(stream);
        try {
            for (const imgPath of imageFiles) {
                doc.addPage({ size: 'A4' });
                doc.image(imgPath, 0, 0, {
                    fit: [doc.page.width, doc.page.height],
                    align: 'center',
                    valign: 'center'
                });
            }
            doc.end();
        } catch (err) {
            fail(err);
        }
    });
}

// ── 경로 설정 ─────────────────────────────────────────────────
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT      = path.resolve(__dirname, '..');
const BULLETINS = path.join(ROOT, 'bulletins');
const DATA_JS   = path.join(ROOT, 'data.js');
const OVERRIDES = path.join(ROOT, 'data', 'lectionary-overrides.json');
const NEWS      = path.join(ROOT, 'data', 'bulletin-news.json');
const VERSES    = path.join(ROOT, 'data', 'bulletin-verses.json');
// 보관 규칙: 최근 5개 주보만 남긴다(2026-11-22 사용자 지시, 기간 제한 없음).
// 새 주보가 올라오면 가장 오래된 것부터 밀려나 삭제된다.
const MAX_BULLETINS = 5;

// 지정한 마커 사이 구간을 통째로 교체 (data.js 손질용)
function replaceRegion(text, startMarker, endMarker, replacement) {
    const s = text.indexOf(startMarker);
    if (s === -1) return null;
    const e = text.indexOf(endMarker, s + startMarker.length);
    if (e === -1) return null;
    return text.slice(0, s) + replacement + text.slice(e);
}

// resolveReadings 결과 → data.js currentReadings/nextReadings 객체 문자열
function readingsBlock(key, resolved, standardYear, withNote) {
    const items = [
        ['제1독서', resolved.first],
        ['시편',    resolved.psalm],
        ['서신서',  resolved.second],
        ['복음',    resolved.gospel]
    ].filter(([, ref]) => ref).map(([role, ref]) => `                { role: "${role}", ref: "${ref}" }`).join(',\n');
    const note = withNote
        ? `\n            note: "주보 기준 · 대한성공회 공동 전례독서에 따릅니다.",`
        : '';
    return [
        `        ${key}: {`,
        `            week: "${resolved.week}",`,
        `            year: "${standardYear}년",`,
        `            date: "${koreanDate(resolved.date)}",${note}`,
        `            items: [`,
        items,
        `            ]`,
        `        },`
    ].join('\n');
}

// ── 메인 (비동기) ─────────────────────────────────────────────
(async () => {
    // ── 1. JPG 스캔 및 날짜별 그룹화 ────────────────────────────
    const allJpgs = fs.readdirSync(BULLETINS).filter(f => /^\d{8}_\d+\.jpe?g$/i.test(f));

    const groups = new Map();
    for (const file of allJpgs) {
        const ds = file.slice(0, 8);
        if (!groups.has(ds)) groups.set(ds, []);
        groups.get(ds).push(file);
    }

    // data.js 구간을 찾지 못하면 아무것도 지우기 전에 멈춘다(전에는 파일을 지운 뒤 실패했다)
    const SECTION_OPEN  = '    bulletins: {\n';
    const SECTION_CLOSE = '    navigation: [\n';
    const ITEMS_OPEN  = '        items: [\n';
    const ITEMS_CLOSE = '\n        ]';
    {
        const pre = fs.readFileSync(DATA_JS, 'utf8');
        const bs = pre.indexOf(SECTION_OPEN), be = pre.indexOf(SECTION_CLOSE);
        const sec = bs === -1 || be === -1 ? '' : pre.slice(bs, be);
        const io = sec.indexOf(ITEMS_OPEN);
        const ic = io === -1 ? -1 : sec.indexOf(ITEMS_CLOSE, io + ITEMS_OPEN.length);
        if (bs === -1 || be === -1 || io === -1 || ic === -1) {
            console.error('data.js에서 bulletins.items 구간을 찾을 수 없습니다. 파일을 지우지 않고 멈춥니다.');
            process.exit(1);
        }
    }

    // ── 2. 보관 규칙을 넘긴 주보 삭제 (이미지 + PDF) ─────────────
    // PDF만 있는 항목(직접 업로드된 PDF)도 같은 기준으로 센다
    const allPdfs = fs.readdirSync(BULLETINS).filter(f => /^\d{8}\.pdf$/i.test(f));
    const allDates = new Set([...groups.keys(), ...allPdfs.map(f => f.slice(0, 8))]);
    const keep = new Set([...allDates].sort((a, b) => b.localeCompare(a)).slice(0, MAX_BULLETINS));

    const valid = new Map();
    for (const ds of allDates) {
        const files = groups.get(ds) || [];
        if (!keep.has(ds)) {
            files.forEach(f => {
                fs.unlinkSync(path.join(BULLETINS, f));
                console.log(`  삭제: ${f}`);
            });
            const pdfFile = path.join(BULLETINS, `${ds}.pdf`);
            if (fs.existsSync(pdfFile)) {
                fs.unlinkSync(pdfFile);
                console.log(`  삭제: ${ds}.pdf`);
            }
            continue;
        }
        files.sort((a, b) => {
            const na = +a.replace(/^\d{8}_(\d+)\.jpe?g$/i, '$1');
            const nb = +b.replace(/^\d{8}_(\d+)\.jpe?g$/i, '$1');
            return na - nb;
        });
        valid.set(ds, files);
    }

    // ── 3. PDF 생성 (이미지 있는 경우, 없는 경우만) ──────────────
    for (const [ds, files] of valid) {
        if (files.length === 0) continue;
        const pdfPath = path.join(BULLETINS, `${ds}.pdf`);
        if (!fs.existsSync(pdfPath)) {
            try {
                await generatePdf(files.map(f => path.join(BULLETINS, f)), pdfPath);
                console.log(`  PDF 생성: ${ds}.pdf`);
            } catch (err) {
                console.error(`  PDF 생성 실패 (${ds}):`, err.message);
            }
        }
    }

    // ── 4. items 목록 구성 ────────────────────────────────────────
    // 특별 주일명(맥추감사주일 등)은 주보 기준 기록에서 가져온다
    let overrides = {};
    if (fs.existsSync(OVERRIDES)) {
        try {
            overrides = JSON.parse(fs.readFileSync(OVERRIDES, 'utf8')).sundays || {};
        } catch (err) {
            console.error('  lectionary-overrides.json 파싱 실패:', err.message);
        }
    }

    let newsByWeek = {};
    let newsNote = '';
    if (fs.existsSync(NEWS)) {
        try {
            const parsed = JSON.parse(fs.readFileSync(NEWS, 'utf8'));
            newsByWeek = parsed.weeks || {};
            newsNote = parsed.note || '';
        } catch (err) {
            console.error('  bulletin-news.json 파싱 실패:', err.message);
        }
    }

    let versesByWeek = {};
    let versesNote = '';
    if (fs.existsSync(VERSES)) {
        try {
            const parsed = JSON.parse(fs.readFileSync(VERSES, 'utf8'));
            versesByWeek = parsed.weeks || {};
            versesNote = parsed.note || '';
        } catch (err) {
            console.error('  bulletin-verses.json 파싱 실패:', err.message);
        }
    }

    const newItems = [...valid.keys()]
        .sort((a, b) => b.localeCompare(a))
        .map(ds => {
            const y  = +ds.slice(0, 4);
            const mo = +ds.slice(4, 6);
            const d  = +ds.slice(6, 8);
            const pdfPath = path.join(BULLETINS, `${ds}.pdf`);
            const dateKey = `${ds.slice(0,4)}-${ds.slice(4,6)}-${ds.slice(6,8)}`;
            const ov = overrides[dateKey];
            return {
                date:   dateKey,
                label:  `${y}년 ${mo}월 ${d}일`,
                season: (ov && ov.koreanName) || sundayLabel(ds),
                images: valid.get(ds).map(f => `bulletins/${f}`),
                pdf:    fs.existsSync(pdfPath) ? `bulletins/${ds}.pdf` : null,
                news:   newsByWeek[dateKey] || [],
                verse:  versesByWeek[dateKey] || null
            };
        });

    // 보관하지 않는 주보의 교회소식은 원본 파일에서도 지운다 (data.js와 같은 기준)
    // 성탄밤처럼 주보 이미지 없이 순서지만 있는 날의 소식은 가장 오래된 주보보다 새로우면 남긴다(2026-12-24)
    const oldest = newItems.map(it => it.date).sort()[0] || '';
    const keptNews = Object.fromEntries(Object.entries(newsByWeek)
        .filter(([date, list]) => list.length && date >= oldest)
        .sort(([a], [b]) => b.localeCompare(a)));
    if (fs.existsSync(NEWS) && JSON.stringify(keptNews) !== JSON.stringify(
        Object.fromEntries(Object.entries(newsByWeek).sort(([a], [b]) => b.localeCompare(a))))) {
        const weeksJson = Object.entries(keptNews).map(([date, list]) =>
            `    ${JSON.stringify(date)}: [\n${list.map(n => `      ${JSON.stringify(n)}`).join(',\n')}\n    ]`).join(',\n');
        fs.writeFileSync(NEWS, `{\n  "note": ${JSON.stringify(newsNote)},\n  "weeks": {\n${weeksJson}\n  }\n}\n`);
        console.log('  bulletin-news.json: 보관 기간이 지난 주 정리');
    }

    // 핵심구절도 같은 기준으로 정리한다
    const keptVerses = Object.fromEntries(
        newItems.filter(it => it.verse).map(it => [it.date, it.verse]));
    if (fs.existsSync(VERSES) && JSON.stringify(keptVerses) !== JSON.stringify(
        Object.fromEntries(Object.entries(versesByWeek).sort(([a], [b]) => b.localeCompare(a))))) {
        const weeksJson = Object.entries(keptVerses).map(([date, v]) =>
            `    ${JSON.stringify(date)}: ${JSON.stringify(v, null, 2).replace(/\n/g, '\n    ')}`).join(',\n');
        fs.writeFileSync(VERSES, `{\n  "note": ${JSON.stringify(versesNote)},\n  "weeks": {\n${weeksJson}\n  }\n}\n`);
        console.log('  bulletin-verses.json: 보관 기간이 지난 주 정리');
    }

    // ── 5. data.js items 배열 교체 ───────────────────────────────
    const src = fs.readFileSync(DATA_JS, 'utf8');

    const bStart = src.indexOf(SECTION_OPEN);
    const bEnd   = src.indexOf(SECTION_CLOSE);

    if (bStart === -1 || bEnd === -1) {
        console.error('data.js에서 bulletins 섹션을 찾을 수 없습니다.');
        process.exit(1);
    }

    const section = src.slice(bStart, bEnd);
    const iOpen  = section.indexOf(ITEMS_OPEN);
    const iClose = section.indexOf(ITEMS_CLOSE, iOpen + ITEMS_OPEN.length);

    if (iOpen === -1 || iClose === -1) {
        console.error('bulletins.items 배열을 찾을 수 없습니다.');
        process.exit(1);
    }

    const newItemsStr = newItems
        .map(it => {
            const imagesStr = it.images.map(img => `"${img}"`).join(', ');
            const pdfLine   = it.pdf ? `,\n                pdf: "${it.pdf}"` : '';
            const newsLine  = it.news.length
                ? `,\n                news: [\n${it.news.map(n => `                    { title: ${JSON.stringify(n.title)}, body: ${JSON.stringify(n.body)} }`).join(',\n')}\n                ]`
                : '';
            const verseLine = it.verse
                ? `,\n                verse: { ref: ${JSON.stringify(it.verse.ref)}, text: ${JSON.stringify(it.verse.text)} }`
                : '';
            return [
                '            {',
                `                date: "${it.date}",`,
                `                label: ${JSON.stringify(it.label)},`,
                `                season: ${JSON.stringify(it.season)},`,
                `                images: [${imagesStr}]${pdfLine}${newsLine}${verseLine}`,
                '            }'
            ].join('\n');
        })
        .join(',\n');

    const newSection =
        section.slice(0, iOpen + ITEMS_OPEN.length) +
        newItemsStr +
        section.slice(iClose);

    let out = src.slice(0, bStart) + newSection + src.slice(bEnd);

    // ── 6. 최신 주보 주간 → worship.currentReadings/nextReadings 자동 파생 ──
    //    (표준 독서 위에 주보 기록 병합. 화면 fallback + 데이터 일관성 유지)
    // 연도별 표준 파일을 날짜순 단일 목록으로 병합 (나해 등 연도 경계를 넘어 동작)
    const standardFiles = [];
    for (const f of STANDARD_FILES) {
        const p = path.join(ROOT, 'data', f);
        if (!fs.existsSync(p)) continue;
        try {
            standardFiles.push(JSON.parse(fs.readFileSync(p, 'utf8')));
        } catch (err) {
            console.error(`  ${f} 파싱 실패:`, err.message);
        }
    }
    const standard = standardFiles.length ? mergeStandards(standardFiles) : null;

    // 표준 전례독서가 120일 안에 끝나면 다음 해 파일(다해 등)을 미리 넣으라고 알린다.
    // 파일이 끝나면 교회력 달력의 주일명과 전례독서 카드가 비게 된다.
    if (standard && standard.length) {
        const lastDate = standard[standard.length - 1].date;
        const daysLeft = Math.round((new Date(lastDate) - new Date()) / 86400000);
        if (daysLeft < 120) {
            console.error(`\n⚠️  표준 전례독서가 ${lastDate}에 끝납니다(${daysLeft}일 남음). ` +
                '다음 해 파일(data/lectionary-year-*.json)을 기도서 표기로 추가하고 STANDARD_FILES·app.js _LECTIONARY_FILES에 등록하세요.');
        }
    }

    if (standard && newItems.length > 0) {
        const latest  = newItems[0].date;                    // 목록은 최신순 정렬
        const current = resolveReadings(standard, overrides, latest);
        const next    = resolveReadings(standard, overrides, nextSundayKey(latest));

        if (current && next) {
            const block = readingsBlock('currentReadings', current, current.year, true)
                        + '\n' + readingsBlock('nextReadings', next, next.year, false)
                        + '\n';
            const rewritten = replaceRegion(out,
                '        currentReadings: {', '        main: [', block);
            if (rewritten) out = rewritten;
            else console.error('  ⚠️  worship 독서 구간을 찾지 못해 자동 파생을 건너뜁니다.');
        }
    }

    fs.writeFileSync(DATA_JS, out, 'utf8');

    // ── 7. 주보 주간 전례독서 커버리지 검증 ──────────────────────
    //    이미지 주보가 있는데 트랙/시편 기록이 빠지면 화면·fallback이 어긋난다
    const gaps = [];      // 트랙 자체가 없음 → 기본 A로 표시, 시편 생략
    const psalmGaps = []; // 트랙 A인데 시편 없음 → 표준(트랙 B 시편)과 어긋남
    for (const it of newItems) {
        if (!it.images.length) continue;                     // PDF 전용 항목은 제외
        if (!standard) break;
        const ov = overrides[it.date];
        if (!isToggleWeek(standard, it.date)) continue;
        if (ov && ov.readings) continue;                     // 특별 주일은 전체 지정됨
        if (!ov || !ov.track) { gaps.push(it); continue; }
        if (ov.track === 'A' && !ov.psalm) psalmGaps.push(it);
    }

    console.log(`\n주보 동기화 완료: ${newItems.length}건`);
    newItems.forEach(it => {
        const pdfMark = it.pdf ? ' [PDF]' : '';
        console.log(`  + ${it.label}  ${it.season}  (${it.images.length}장)${pdfMark}`);
    });
    if (newItems.length === 0) console.log('  (등록된 주보 없음)');

    if (gaps.length) {
        console.log('\n⚠️  전례독서 트랙 미기록 (기본 연속 독서 A로 표시, 시편 생략):');
        gaps.forEach(it => console.log(
            `   - ${it.date}  → 주보 예배 순서면 확인 후 data/lectionary-overrides.json에 "track" 기록`));
    }
    const newsGaps = newItems.filter(it => it.news.length === 0);
    if (newsGaps.length) {
        console.log('\nℹ️  교회소식 미기록 (주보·소식 화면에 표시되지 않음):');
        newsGaps.forEach(it => console.log(
            `   - ${it.date}  → 주보 '교회소식' 란을 data/bulletin-news.json에 추가`));
    }
    if (psalmGaps.length) {
        console.log('\nℹ️  트랙 A 주간 시편 미기록 (표준 트랙 B 시편으로 표시됨):');
        psalmGaps.forEach(it => console.log(
            `   - ${it.date}  → 주보 성시가 표준과 다르면 "psalm" 추가`));
    }
})();
