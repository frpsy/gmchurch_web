#!/usr/bin/env node
/* 성무일과 앱(daily-office/)을 교회 홈페이지용으로 맞춘다(2026-12-31 사용자 지시).
 * 앱은 변주연 카타리나 님이 만든 빌드 파일이다. 새 판을 받으면 폴더째 바꾼 뒤 이 스크립트를 한 번 돌린다.
 *   ① 화면 밝기 기본값: 기기 설정 → 항상 밝게(이용자가 설정에서 바꿀 수 있다)
 *   ② 설정 화면의 「개인 기도용」 문구
 *   ③ 성서 본문 내려받기 빼기: 설정의 전체 내려받기 단추와, 읽은 장을 기기에 저장하던 기능(sw.js).
 *      이미 저장된 본문은 앱을 다시 열 때 지운다. 예식문·시편·성서정과는 그대로 오프라인에서 쓴다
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
    ["f.jsxs(Il,{title:\"오프라인으로 쓰기\",hint:`예식문·시편·성서정과는 이미 기기에 저장되어 있습니다. 성서 본문 1,329장은 읽은 곳부터 저장되며, 여기서 한꺼번에 받아 둘 수도 있습니다.${h!==null?` (현재 ${h}장 저장됨)`:\"\"}`,children:[f.jsx(\"button\",{className:\"tap rounded-full border px-4 py-2 text-sm\",style:{borderColor:\"var(--control)\",color:\"var(--accent)\"},disabled:v!==null,onClick:async()=>{y(\"내려받는 중… 0%\");const g=await Xp(z=>y(`내려받는 중… ${Math.round(z.done/z.total*100)}% (${z.done}/${z.total})`));y(`${g.total}장을 모두 저장했습니다.`),m(await ih())},children:\"성서 본문 전체 내려받기 (약 10MB)\"}),v&&f.jsx(\"p\",{className:\"mt-2 text-sm\",style:{color:\"var(--ink-muted)\"},children:v})]})",
     'f.jsx(Il,{title:"오프라인으로 쓰기",hint:"예식문·시편·성서정과는 인터넷이 닿지 않는 곳에서도 보실 수 있습니다. 성서 본문은 인터넷에 연결되어 있을 때 보입니다."})'],
    // 인터넷이 끊기면 독서 자리에 「Failed to fetch」가 나오던 것
    ['verses:h,error:v.message}}', 'verses:h,error:v instanceof TypeError?"인터넷에 연결되면 성서 본문이 보입니다.":v.message}}'],
];
const SW_EDITS = [
    [",e.registerRoute(({url:e})=>e.pathname.includes(\"/data/bible/\"),new e.StaleWhileRevalidate({cacheName:\"bible-chapters\",plugins:[new e.ExpirationPlugin({maxEntries:1400,maxAgeSeconds:31536e3}),new e.CacheableResponsePlugin({statuses:[0,200]})]}),\"GET\")",
     ',self.addEventListener("activate",t=>t.waitUntil(caches.delete("bible-chapters")))'],
];
const md5 = text => crypto.createHash('md5').update(text).digest('hex');
const read = name => fs.readFileSync(path.join(APP, name), 'utf8');

function apply(text, edits, where) {
    for (const [from, to] of edits) {
        if (text.includes(to)) continue;
        if (text.split(from).length !== 2) throw new Error(`${where}에서 고칠 자리를 찾지 못했습니다: ${from.slice(0, 80)}`);
        text = text.replace(from, () => to);
    }
    return text;
}

const html = read('index.html');
const sw = read('sw.js');
const oldName = html.match(/assets\/(index-[\w-]+\.js)/)[1];
const oldJs = read(`assets/${oldName}`);
if (!sw.includes(oldName) || !sw.includes(md5(html))) throw new Error('sw.js에서 파일 이름이나 index.html 지문을 찾지 못했습니다');

const js = apply(oldJs, EDITS, '앱');
const newName = js === oldJs ? oldName : `index-${md5(js).slice(0, 8)}.js`;
const newHtml = html.replaceAll(oldName, newName);
const newSw = apply(sw, SW_EDITS, 'sw.js').replaceAll(oldName, newName).replace(md5(html), md5(newHtml));
if (js === oldJs && newSw === sw) {
    console.log('이미 맞춰져 있습니다.');
} else {
    if (newName !== oldName) fs.unlinkSync(path.join(APP, 'assets', oldName));
    fs.writeFileSync(path.join(APP, 'assets', newName), js);
    fs.writeFileSync(path.join(APP, 'index.html'), newHtml);
    fs.writeFileSync(path.join(APP, 'sw.js'), newSw);
    console.log(`${oldName} → ${newName}`);
}
