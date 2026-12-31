#!/usr/bin/env node
/* 성무일과 앱(daily-office/)을 교회 홈페이지용으로 맞춘다(2026-12-31 사용자 지시).
 * 앱은 변주연 카타리나 님이 만든 빌드 파일이다. 새 판을 받으면 폴더째 바꾼 뒤 이 스크립트를 한 번 돌린다.
 *   ① 화면 밝기 기본값: 기기 설정 → 항상 밝게(이용자가 설정에서 바꿀 수 있다)
 *   ② 설정 화면의 「개인 기도용」 문구
 * 오프라인 저장(sw.js) 때문에 내용을 바꾸면 파일 이름과 index.html 지문도 함께 바꾼다.
 *
 * 사용: node scripts/prepare-daily-office.mjs   이미 맞춰져 있으면 아무것도 바꾸지 않는다 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'daily-office');
const EDITS = [
    ['{theme:"system",fontScale:', '{theme:"light",fontScale:'],
    ['개인 기도용으로 만든 앱입니다.', '광명교회 홈페이지에서 함께 쓰는 기도 앱입니다.'],
];
const md5 = text => crypto.createHash('md5').update(text).digest('hex');
const read = name => fs.readFileSync(path.join(APP, name), 'utf8');

const html = read('index.html');
const oldName = html.match(/assets\/(index-[\w-]+\.js)/)[1];
let js = read(`assets/${oldName}`);
let changed = false;
for (const [from, to] of EDITS) {
    if (js.includes(to)) continue;
    if (js.split(from).length !== 2) throw new Error(`앱에서 고칠 자리를 찾지 못했습니다: ${from}`);
    js = js.replace(from, () => to);
    changed = true;
}
if (!changed) {
    console.log('이미 맞춰져 있습니다.');
} else {
    const newName = `index-${md5(js).slice(0, 8)}.js`;
    const newHtml = html.replaceAll(oldName, newName);
    const sw = read('sw.js');
    if (!sw.includes(oldName) || !sw.includes(md5(html))) throw new Error('sw.js에서 파일 이름이나 index.html 지문을 찾지 못했습니다');
    fs.writeFileSync(path.join(APP, 'assets', newName), js);
    fs.unlinkSync(path.join(APP, 'assets', oldName));
    fs.writeFileSync(path.join(APP, 'index.html'), newHtml);
    fs.writeFileSync(path.join(APP, 'sw.js'), sw.replaceAll(oldName, newName).replace(md5(html), md5(newHtml)));
    console.log(`${oldName} → ${newName}`);
}
