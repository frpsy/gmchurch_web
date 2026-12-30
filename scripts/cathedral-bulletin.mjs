#!/usr/bin/env node
// 서울주교좌성당 주보 게시판에서 그 주일 주보를 찾아 쪽 이미지를 받는다(2026-12-30 사용자 지시).
// 목록 1번, 글 1번, 이미지 몇 장만 차례로 받는다. 검색 로봇 이름을 쓰지 않는다. 막히면 우회하지 않고 멈춘다.
//
// 사용:  node scripts/cathedral-bulletin.mjs 2027-01-03 <받을 폴더>
// 종료 코드: 0 받음 | 3 아직 안 올라옴 | 1 접속·형식 오류
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SITE = 'https://www.cathedral.or.kr';
const LIST = `${SITE}/main/sub.html?pageCode=17`;

// 목록에서 제목이 「2027년 1월 3일」로 시작하는 글 번호를 찾는다. 1월 3일이 1월 30일에 걸리지 않게 「일」까지 본다
export function findPost(html, date) {
    const [y, m, d] = date.split('-').map(Number);
    const title = new RegExp(`^${y}년\\s*0?${m}월\\s*0?${d}일`);
    for (const [, href, inner] of html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)) {
        const num = /boardID=www17&(?:amp;)?num=(\d+)/.exec(href)?.[1];
        if (num && title.test(inner.replace(/<[^>]+>|&nbsp;/g, ' ').trim())) return num;
    }
    return null;
}

export const findImages = (html, num) =>
    [...new Set([...html.matchAll(new RegExp(`/user/saveDir/board/www17/${num}_[\\w-]+\\.(?:png|jpe?g)`, 'gi'))].map(m => m[0]))];

async function get(url) {
    const res = await fetch(url, { signal: AbortSignal.timeout(40000) });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return res;
}

async function main([date, dir]) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !dir) throw new Error('사용: cathedral-bulletin.mjs YYYY-MM-DD 폴더');
    const list = await (await get(LIST)).text();
    if (!/boardID=www17/.test(list)) throw new Error('주보 목록을 읽지 못했습니다. 게시판 모양이 바뀌었는지 확인하세요.');
    const num = findPost(list, date);
    if (!num) { console.log(`${date} 주보가 아직 없습니다.`); return 3; }
    const images = findImages(await (await get(`${SITE}/main/sub.html?Mode=view&boardID=www17&num=${num}`)).text(), num);
    if (!images.length) throw new Error(`글 ${num}에서 주보 이미지를 찾지 못했습니다.`);
    mkdirSync(dir, { recursive: true });
    for (const [i, src] of images.entries()) {
        const file = join(dir, `${i + 1}${/\.\w+$/.exec(src)[0].toLowerCase()}`);
        writeFileSync(file, Buffer.from(await (await get(SITE + src)).arrayBuffer()));
        console.log(file);
    }
    return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main(process.argv.slice(2)).then(code => { process.exitCode = code; }, err => { console.error(err.message); process.exitCode = 1; });
}
