#!/usr/bin/env node
/* 성무일과 앱(daily-office/)을 교회 홈페이지용으로 맞춘다(2026-12-31 사용자 지시).
 * 앱은 변주연 카타리나 님이 만든 빌드 파일이다. 새 판을 받으면 폴더째 바꾼 뒤 이 스크립트를 한 번 돌린다.
 *   ① 화면 밝기 기본값: 기기 설정 → 항상 밝게(이용자가 설정에서 바꿀 수 있다)
 *   ② 설정 화면의 「개인 기도용」 문구
 *   ③ 성서 본문 내려받기 빼기: 설정의 전체 내려받기 단추와, 읽은 장을 기기에 저장하던 기능(sw.js).
 *      이미 저장된 본문은 앱을 다시 열 때 지운다. 예식문·시편·성서정과는 그대로 오프라인에서 쓴다
 *   ④~⑳ 쓰면서 막히던 곳(뒤로 가기·날짜 넘김·낭독·설치 안내 등). EDITS의 설명을 본다
 * 명조 글꼴은 미리 받고(index.html preload), 받는 동안 다른 글꼴로 그리지 않는다(CSS_EDITS).
 *   열 때 글자 모양이 바뀌며 튀던 것(2027-01-02)
 * EDITS를 고쳤으면 이미 맞춘 파일이 아니라 원본에서 다시 만든다(지금 판의 원본은 커밋 9e61b409c):
 *   rm daily-office/assets/index-*.{js,css}
 *   git checkout 9e61b409c -- daily-office/assets daily-office/index.html daily-office/sw.js
 * 정과표와 송가 배정표에서 고친 곳은 DATA_EDITS에 있다.
 * 자료(data/)만 고쳤을 때도 한 번 돌리면 sw.js의 지문이 맞춰진다.
 * 오프라인 저장(sw.js) 때문에 내용을 바꾸면 파일 이름과 index.html 지문도 함께 바꾼다.
 *
 * 사용: node scripts/prepare-daily-office.mjs   이미 맞춰져 있으면 아무것도 바꾸지 않는다 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'daily-office');
// 송가 듣기 부품. 압축된 앱 안에 그대로 들어간다(et = React, f = jsx)
const SONG_JS = `const SONGS=[["시편95","psalm95","ab"],["시편100","psalm100","ab"],["부활송가","pascha","ab"],["은혜로운빛이여","phos","ab"],["즈가리야송가","zechariah","ab"],["성모마리아송가","mary","ab"],["시므온송가","simeon","ab"],["모세송가","moses","ab"],["당신은하느님","tedeum","abc"],["창조송가","creation","abc"],["이사야첫째송가","isaiah1","ab"],["이사야둘째송가","isaiah2","ab"],["이사야셋째송가","isaiah3","ab"],["참회송가","penitence","abc"],["어린양송가","lamb","ab"],["구원송가","salvation","abc"],["찬양송가","praise","ab"]];
function useAway(r,k){const[o,s]=et.useState(!1);et.useEffect(()=>{if(!k||!r.current||!window.IntersectionObserver){s(!1);return}const i=new IntersectionObserver(e=>s(!e[e.length-1].isIntersecting),{rootMargin:"-64px 0px -92px"});i.observe(r.current);return()=>i.disconnect()},[k]);return k&&o}
function Song({title:c}){const s=SONGS.find(x=>c.replace(/\\s/g,"").startsWith(x[0])),[v,setV]=et.useState(""),[on,setOn]=et.useState(!1),[t,setT]=et.useState(0),[d,setD]=et.useState(0),[err,setErr]=et.useState(!1),[live,setLive]=et.useState(!1),a=et.useRef(null),btn=et.useRef(null),away=useAway(btn,live);
et.useEffect(()=>{const A=a.current,q=e=>{e.detail!==A&&(A?.pause(),setLive(!1))};window.addEventListener("stop-song",q);return()=>{window.removeEventListener("stop-song",q),A?.pause()}},[]);
if(!s)return null;
const ico=on?"M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z":"M3 1.2v9.6L10.8 6z",play=()=>{window.dispatchEvent(new Event("stop-reading")),window.dispatchEvent(new CustomEvent("stop-song",{detail:a.current})),a.current.play().catch(e=>{e.name!=="AbortError"&&setErr(!0)})},
pick=k=>{const A=a.current;if(k===v&&!err){A.paused?play():A.pause();return}setErr(!1),setT(0),setD(0),setV(k),A.src="./audio/"+s[1]+"-"+k+".m4a",play()},
mm=x=>Math.floor(x/60)+":"+String(Math.floor(x%60)).padStart(2,"0"),name=c.replace(/\\(.*/,"").trim(),
last=()=>{try{const k=localStorage.getItem("song-take");return k&&s[2].includes(k)?k:"a"}catch{return"a"}};
return f.jsxs("span",{className:"song no-print",children:[
f.jsx("button",{ref:btn,type:"button",className:"song-btn","aria-label":name+(on?" 멈추기":" 듣기"),onClick:()=>pick(v||last()),children:f.jsxs("span",{children:[f.jsx("svg",{viewBox:"0 0 12 12","aria-hidden":!0,children:f.jsx("path",{d:ico})}),on?"멈춤":"듣기"]})}),
f.jsx("audio",{ref:a,preload:"none",onPlay:()=>{setOn(!0),setLive(!0),"mediaSession"in navigator&&(navigator.mediaSession.metadata=new MediaMetadata({title:name,artist:"성무일과 송가"}))},onPause:()=>setOn(!1),onEnded:()=>{setOn(!1),setLive(!1),setT(0),a.current.currentTime=0},onTimeUpdate:e=>setT(e.target.currentTime),onLoadedMetadata:e=>setD(e.target.duration),onError:()=>{a.current.getAttribute("src")&&(setOn(!1),setLive(!1),setErr(!0))}}),
away&&f.jsxs("span",{className:"dock",role:"group","aria-label":"송가 재생",children:[
f.jsx("button",{type:"button",className:"dock-play","aria-label":name+(on?" 멈추기":" 듣기"),onClick:()=>pick(v),children:f.jsx("svg",{viewBox:"0 0 12 12","aria-hidden":!0,children:f.jsx("path",{d:ico})})}),
f.jsx("span",{className:"dock-name",children:name}),f.jsx("span",{className:"song-time",children:mm(d?d-t:0)}),
f.jsx("button",{type:"button",className:"dock-close","aria-label":"송가 끄기",onClick:()=>{a.current.pause(),setLive(!1)},children:f.jsx("svg",{viewBox:"0 0 12 12","aria-hidden":!0,children:f.jsx("path",{d:"M2 2l8 8M10 2l-8 8"})})})]}),
v&&f.jsxs("span",{className:"song-bar",children:[
f.jsx("span",{className:"song-pick",role:"group","aria-label":"송가 음원 고르기",children:[...s[2]].map(k=>f.jsx("button",{type:"button","aria-pressed":k===v,"aria-label":"음원 "+k.toUpperCase(),onClick:()=>{if(k===v)return;try{localStorage.setItem("song-take",k)}catch{}pick(k)},children:k.toUpperCase()},k))}),
err?f.jsx("span",{className:"song-msg",role:"status",children:"인터넷에 연결되면 들으실 수 있습니다."}):f.jsxs(f.Fragment,{children:[f.jsx("input",{type:"range",min:0,max:d||1,step:"any",value:t,disabled:!d,"aria-label":"재생 위치","aria-valuetext":mm(t),onChange:e=>{a.current.currentTime=+e.target.value,setT(+e.target.value)}}),f.jsx("span",{className:"song-time",children:mm(d?d-t:0)})]})]})]})}
`;
// 낭독 음원(2027-01-02): voice/index.json에 있는 줄은 만들어 둔 AI 음성(Supertonic)으로, 없는 줄은 기기 목소리로 읽는다.
// 음원은 scripts/build-daily-office-voice.py가 만든다. 아이폰은 누른 순간에 한 번 틀어야 다음 줄도 소리가 난다(SILENT)
const VOICE_JS = `const dv={set:new Set,bad:new Set,id(s){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761),b=Math.imul(b^c,1597334677)}return a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909),b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909),(4294967296*(2097151&b)+(a>>>0)).toString(16)},el:typeof Audio<"u"?new Audio:null,ready:!1,speak(P,L){const a=dv.el;if(!a)return!1;const f=dv.id(P.chunks[P.cursor].text);if(!dv.set.has(f)||dv.bad.has(f)){dv.ready||(dv.ready=!0,a.onended=a.onerror=null,a.src="SILENT_WAV",a.play().catch(()=>{}));return!1}dv.ready=!0;const t=P.utt={voice:dv},fb=()=>{P.utt===t&&(dv.bad.add(f),P.speakCurrent())};return a.onended=()=>{P.utt===t&&(P.cursor++,P.speakCurrent())},a.onerror=fb,a.src="voice/"+f+".m4a",a.defaultPlaybackRate=a.playbackRate=L,a.play().catch(e=>{e.name!=="AbortError"&&fb()}),P.onChange?.("speaking",P.cursor),!0},stop(){dv.el?.pause()}};typeof fetch<"u"&&fetch("voice/index.json",{cache:"no-cache"}).then(r=>r.ok?r.json():[]).then(m=>dv.set=new Set(m)).catch(()=>{});`.replace('SILENT_WAV', 'data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA');
// 예식 순서 바로 가기(2027-01-02): 긴 기도에서 원하는 순서로 바로 간다. 「인쇄 · PDF」는 본문 끝으로 옮겼다
const TOC_JS = `function Toc(){const[o,s]=et.useState(null),list=()=>[...document.querySelectorAll("article .section-head")].map(e=>({e,n:e.querySelector(".section-n")?.textContent??"",t:[...e.childNodes].filter(x=>x.nodeType===3).map(x=>x.textContent).join("")}));
return f.jsxs("span",{className:"toc",children:[
f.jsx("button",{type:"button",className:"btn","aria-expanded":!!o,onClick:()=>s(o?null:list()),children:"순서"}),
o&&f.jsx("button",{type:"button",className:"toc-back","aria-label":"순서 목록 닫기",onClick:()=>s(null)}),
o&&f.jsx("span",{className:"toc-list",role:"group","aria-label":"예식 순서",children:o.map((x,i)=>f.jsxs("button",{type:"button",onClick:()=>{s(null),window.dispatchEvent(new Event("hand-scroll")),x.e.scrollIntoView({block:"start"})},children:[f.jsx("span",{className:"section-n",children:x.n}),x.t]},i))})]})}
`;
// 낭독 따라가기(2027-01-02): 읽는 줄을 강조하고 화면 가운데쯤으로 옮긴다. 손으로 움직이면 멈추고,
// 3초가 지나 읽는 줄이 다시 화면에 보이면 이어서 따라간다. 이전·다음·이어듣기를 누르면 바로 따라간다
const FOLLOW_JS = `const pid=q=>"ps-"+q.number+"-"+JSON.stringify(q.verses??"");
function goLine(e,now){const b=e.getBoundingClientRect(),bar=(document.querySelector(".top-bar")?.offsetHeight??72)+16;window.scrollTo({top:window.scrollY+b.top-Math.max(bar,window.innerHeight*.42-b.height/2),behavior:now||window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}
function useFollow(id){const st=et.useRef({hand:!1,at:0,el:null});
et.useEffect(()=>{const s=st.current,hand=()=>{s.hand=!0,s.at=Date.now()},key=e=>{/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End)$/.test(e.key)&&hand()},back=()=>{s.hand=!1,s.el&&goLine(s.el)},vis=()=>{!document.hidden&&!s.hand&&s.el&&goLine(s.el,!0)},on=[["touchmove",hand],["wheel",hand],["keydown",key],["hand-scroll",hand],["follow-line",back]];
on.forEach(([n,g])=>window.addEventListener(n,g,{passive:!0})),document.addEventListener("visibilitychange",vis);return()=>{on.forEach(([n,g])=>window.removeEventListener(n,g)),document.removeEventListener("visibilitychange",vis)}},[]);
et.useEffect(()=>{const s=st.current,e=id&&document.getElementById(id);if(!e){id||(s.el=null);return}
if(s.hand&&Date.now()-s.at>3e3){const b=(s.el??e).getBoundingClientRect();b.bottom>80&&b.top<window.innerHeight-100&&(s.hand=!1)}
s.el=e,e.classList.add("speaking"),s.hand||goLine(e);return()=>e.classList.remove("speaking")},[id])}
`;
const EDITS = [
    ['{theme:"system",fontScale:', '{theme:"light",fontScale:'],
    ['개인 기도용으로 만든 앱입니다.', '광명교회 홈페이지에서 함께 쓰는 기도 앱입니다.'],
    ["f.jsxs(Il,{title:\"오프라인으로 쓰기\",hint:`예식문·시편·성서정과는 이미 기기에 저장되어 있습니다. 성서 본문 1,329장은 읽은 곳부터 저장되며, 여기서 한꺼번에 받아 둘 수도 있습니다.${h!==null?` (현재 ${h}장 저장됨)`:\"\"}`,children:[f.jsx(\"button\",{className:\"tap rounded-full border px-4 py-2 text-sm\",style:{borderColor:\"var(--control)\",color:\"var(--accent)\"},disabled:v!==null,onClick:async()=>{y(\"내려받는 중… 0%\");const g=await Xp(z=>y(`내려받는 중… ${Math.round(z.done/z.total*100)}% (${z.done}/${z.total})`));y(`${g.total}장을 모두 저장했습니다.`),m(await ih())},children:\"성서 본문 전체 내려받기 (약 10MB)\"}),v&&f.jsx(\"p\",{className:\"mt-2 text-sm\",style:{color:\"var(--ink-muted)\"},children:v})]})",
     'f.jsx(Il,{title:"오프라인으로 쓰기",hint:"예식문·시편·성서정과는 인터넷이 닿지 않는 곳에서도 보실 수 있습니다. 성서 본문은 인터넷에 연결되어 있을 때 보입니다.",children:!x1()&&f.jsx("button",{className:"btn",onClick:()=>window.dispatchEvent(new Event("show-install")),children:"홈 화면에 추가하기"})})'],
    // 인터넷이 끊기면 독서 자리에 「Failed to fetch」가 나오던 것
    ['verses:h,error:v.message}}', 'verses:h,error:v instanceof TypeError?"인터넷에 연결되면 성서 본문이 보입니다.":v.message}}'],
    // ── 쓰면서 막히던 곳(2026-12-31 검수) ──
    // ④ 성서 본문을 한 번 못 받으면 인터넷이 돌아와도 계속 안 보이던 것
    ['Rm.set(c,i)),i}', 'Rm.set(c,i),i.catch(()=>Rm.delete(c))),i}'],
    // 공식 서버가 json을 30일 캐시해, 고친 글이 늦게 보이던 것. 바뀌지 않은 파일은 304로 끝난다
    ['fetch(`${M0}/${c}`)', 'fetch(`${M0}/${c}`,{cache:"no-cache"})'],
    ['let H=!0;return b(!0),tp(c).then(q=>H&&v(q)).finally(()=>H&&b(!1)),()=>{H=!1}},[c,o])',
     'let H=!0,done=!1;const q=()=>{done||(b(!0),tp(c).then(G=>{done=!G.error,H&&v(G)}).finally(()=>H&&b(!1)))};return q(),window.addEventListener("online",q),()=>{H=!1,window.removeEventListener("online",q)}},[c,o])'],
    // ⑤ 화면을 옮기면 맨 위부터 보이고, 휴대폰의 「뒤로」가 앱을 나가지 않고 오늘 화면으로 간다.
    //    자정이 지나면 오늘 날짜로 바뀐다(기도하는 중에는 그대로 두고 나올 때 바꾼다)
    ['m=mt(rc(new Date)),[v,y]=et.useState(m),[b,g]=et.useState("today"),[z,A]=et.useState("morning"),',
     '[m,setDay]=et.useState(()=>mt(rc(new Date))),[v,y]=et.useState(()=>history.state?.date||m),[b,setView]=et.useState(()=>history.state?.view||"today"),[z,A]=et.useState(()=>history.state?.office||"morning"),[,tick]=et.useState(0),'
     + 'g=(Z,K)=>{if(Z===b){window.scrollTo(0,0);return}if(Z==="today"){setView(Z),history.state?.view&&history.back();return}const ct={view:Z,office:K,date:v===m?void 0:v};history.state?.view?history.replaceState(ct,""):history.pushState(ct,""),setView(Z)},'
     + 'popFx=et.useEffect(()=>{history.scrollRestoration="manual";const Z=K=>{K.state?.office&&A(K.state.office),K.state?.view&&y(K.state.date||mt(rc(new Date))),setView(K.state?.view||"today")};return window.addEventListener("popstate",Z),()=>window.removeEventListener("popstate",Z)},[]),'
     + 'topFx=et.useLayoutEffect(()=>{window.scrollTo(0,0)},[b,z]),'
     + 'dayFx=et.useEffect(()=>{if(b==="office")return;const Z=()=>{if(document.visibilityState==="hidden")return;tick(ct=>ct+1);const K=mt(rc(new Date));K!==m&&(setDay(K),y(ct=>ct===m?K:ct))};Z();const K=window.setInterval(Z,3e4);return document.addEventListener("visibilitychange",Z),()=>{window.clearInterval(K),document.removeEventListener("visibilitychange",Z)}},[m,b]),'],
    ['onOpen:Z=>{A(Z),g("office")},onShiftDay:at,', 'onOpen:Z=>{A(Z),g("office",Z)},onShiftDay:at,onToday:()=>y(m),'],
    // ⑥ 다른 날을 보다가 오늘로 돌아올 길이 없던 것
    ['onClick:()=>g(Z.id),"aria-current"', 'onClick:()=>{Z.id==="today"&&y(m),g(Z.id)},"aria-current"'],
    ['onGuide:v,isToday:y}', 'onGuide:v,isToday:y,onToday:goToday}'],
    ['className:"-ml-1"}),"어제"]', 'className:"-ml-1"}),y?"어제":"전날"]'],
    ['children:["내일",', 'children:[y?"내일":"다음 날",'],
    ['onClick:y,children:[f.jsx(Ue,{name:"left",size:"1.15em",className:"-ml-1"}),"오늘"]', 'onClick:y,children:[f.jsx(Ue,{name:"left",size:"1.15em",className:"-ml-1"}),"뒤로"]'],
    ['onClick:c,children:[f.jsx(Ue,{name:"left",size:"1.15em",className:"-ml-1"}),"오늘"]', 'onClick:c,children:[f.jsx(Ue,{name:"left",size:"1.15em",className:"-ml-1"}),"뒤로"]'],
    ['children:["고른 날: ",c,', 'children:["고른 날: ",Ah(c),'],
    // ⑦ 교회 홈페이지로 돌아가는 길, 이모티콘 빼기
    ['f.jsxs("button",{className:"no-print btn mt-4",onClick:v,children:["성무일과 지침",f.jsx(Ue,{name:"right",size:"1.1em",className:"-mr-1"})]})',
     'f.jsxs("div",{className:"no-print mt-4 flex flex-wrap gap-2",children:[f.jsxs("button",{className:"btn",onClick:v,children:["성무일과 지침",f.jsx(Ue,{name:"right",size:"1.1em",className:"-mr-1"})]}),f.jsxs("a",{className:"btn",href:"../",children:["교회 홈페이지",f.jsx(Ue,{name:"right",size:"1.1em",className:"-mr-1"})]})]})'],
    ['children:["🔥 ",r,"일째', 'children:[r,"일째'],
    // ⑧ 낭독: 「다음·이전」을 누르면 건너뛰거나 멈추던 것, 오늘의 시편·독서·본기도를 빼고 읽던 것, 지시문까지 읽던 것
    ['const i=new SpeechSynthesisUtterance(', 'const i=this.utt=new SpeechSynthesisUtterance('],
    ['i.onend=()=>{this.cursor++,this.speakCurrent()},i.onerror=()=>this.onChange?.("idle",-1)', 'i.onend=()=>{this.utt===i&&(this.cursor++,this.speakCurrent())},i.onerror=()=>this.utt===i&&this.onChange?.("idle",-1)'],
    ['stop(){this.supported&&(window.speechSynthesis.cancel(),', 'stop(){this.supported&&(this.utt=null,window.speechSynthesis.cancel(),window.speechSynthesis.resume(),'],
    ['if(c.lectionaryLinked&&b){if((v.block.title??"").includes("독서 후 송가")){if(m=!0,o){const z=hf(o.table,i,c.office,o.isFeast);for(const A of[0,1]){',
     'if(c.lectionaryLinked&&b){const sec=v.block.title??"",say=(id,t)=>{const x=ic(t??"");x&&h.push({id,text:x})};'
     + 'if(o&&sec.includes("오늘의 시편")){say(`blk-${y}`,sec);for(const q of o.psalms){const P=o.psalter.get(q.number);if(!P)continue;say(pid(q)+"-h",`시편 ${q.number}편`);let on="out";for(const x of P.verses)x.part||(x.n!=="¶"&&(on=H0(x.n,q.verses)),on!=="out"&&say(`${pid(q)}-${P.verses.indexOf(x)}`,x.text));say(pid(q)+"-g",P.gloria)}m=!0;return}'
     + 'if(o&&sec.includes("성서독서")){say(`blk-${y}`,sec);m=!0;return}'
     + 'if(o&&sec.includes("오늘의 본기도")){say(`blk-${y}`,sec),say("collect-lead","기도합시다."),say("collect-text",o.collect);m=!0;return}'
     + 'if(sec.includes("독서 후 송가")){if(m=!0,o){const z=hf(o.table,i,c.office,o.isFeast);for(const A of o.readings.keys()){const rd=o.readings[A];rd&&rd.verses.length&&(say(`rd-${rd.ref}-h`,`${A+1}독서는 ${rd.bookName}의 말씀입니다.`),rd.verses.forEach((x,n)=>say(`rd-${rd.ref}-${n}`,x.text)),say("rd","주님의 말씀입니다."),say("rd","하느님께 감사합니다."));'],
    ['const g=(z,A)=>{if(z.type==="title")return;', 'const g=(z,A)=>{if(z.type==="title"||z.type==="rubric")return;'],
    ['{day:z,lectionary:A}=i,[w,H]=et.useState(null),', '{day:z,lectionary:A}=i,[w,H]=et.useState(null),[readTxt,setReadTxt]=et.useState({}),follow=useFollow(w),'],
    ['Z=G.readings??Rh(D.length),K=hf(r.canticleTable,z,c.office,at),',
     'readFx=et.useEffect(()=>{if(!c.lectionaryLinked||!o)return;let on=!0;const ld=()=>Promise.all(D.map(j=>tp(j.reference).catch(()=>({verses:[]})).then(x=>[j.reference,{...x,ref:j.reference}]))).then(x=>on&&setReadTxt(Object.fromEntries(x)));return ld(),window.addEventListener("online",ld),()=>{on=!1,window.removeEventListener("online",ld)}},[D,o,c]),Z=G.readings??Rh(D.length),K=hf(r.canticleTable,z,c.office,at),'],
    ['{list:r.canticles,table:r.canticleTable,isFeast:at}),[c,z,G,r.canticles,r.canticleTable,at])',
     '{list:r.canticles,table:r.canticleTable,isFeast:at,psalter:r.psalter,psalms:(c.office==="evening"?A?.eveningPsalms:A?.morningPsalms)??[],readings:D.filter((j,Y)=>Z&1<<Y).map(j=>o?readTxt[j.reference]:void 0),collect:ft[Math.min(G.collect??0,ft.length-1)]?.text}),[c,z,G,r.canticles,r.canticleTable,at,readTxt,o])'],
    // 읽는 줄 강조가 다른 줄로 어긋나던 것, 낭독 중에 시편·송가를 바꾸면 옛 것을 계속 읽던 것, 본문이 오기 전에 누르면 독서를 빼던 것
    ['r(b==="idle"||g<0?null:c[g]?.id??null)', 'r(b==="idle"||g<0?null:m.current.chunks[g]?.id??null)'],
    ['et.useEffect(()=>()=>m.current?.stop(),[])', 'et.useEffect(()=>{const s=()=>m.current?.stop();return window.addEventListener("stop-reading",s),()=>{window.removeEventListener("stop-reading",s),s()}},[])'],
    ['kt=(j,Y)=>R(L=>({...L,[j]:Y}))', 'kt=(j,Y)=>{window.dispatchEvent(new Event("stop-reading")),R(L=>({...L,[j]:Y}))}'],
    ['function xp({chunks:c,rate:i,onSpeaking:r})', 'function xp({chunks:c,rate:i,onSpeaking:r,ready:rdy})'],
    ['y=({label:b,onClick:g,primary:z=!1})=>f.jsx("button",{onClick:g,"aria-label":b,className:"tap inline-flex', 'y=({label:b,onClick:g,primary:z=!1,off:dis})=>f.jsx("button",{onClick:g,disabled:dis,className:"tap disabled:opacity-35 inline-flex'],
    ['{label:"▶ 낭독",primary:!0,', '{label:"▶ 낭독",primary:!0,off:!rdy,'],
    ['f.jsx(xp,{chunks:O,', 'f.jsx(xp,{ready:!c.lectionaryLinked||!o||D.every(j=>readTxt[j.reference]),chunks:O,'],
    // ⑨ 열자마자 화면을 가리던 설치 안내를 설정 안으로 옮김
    ['try{if(localStorage.getItem($m))return}catch{}const v=b=>', 'const v=b=>'],
    ['const y=window.setTimeout(()=>i(!0),1800);return()=>{window.removeEventListener("beforeinstallprompt",v),window.clearTimeout(y)}',
     'const y=()=>i(!0);return window.addEventListener("show-install",y),()=>{window.removeEventListener("beforeinstallprompt",v),window.removeEventListener("show-install",y)}'],
    ['children:"홈 화면에 담아 두세요"', 'children:"홈 화면에 추가하기"'],
    ['f.jsx("b",{children:"공유 버튼"}),"을 누르세요."', 'f.jsx("b",{children:"공유 버튼"}),"을 누릅니다."'],
    ['["2. 목록을 내려 ",f.jsx("b",{children:"「홈 화면에 추가」"}),"를 고르세요."]', '["2. 목록을 내려 ",f.jsx("b",{children:"「홈 화면에 추가」"}),"를 고릅니다."]'],
    ['f.jsx("b",{children:"⋮"})," 를 누르세요."', 'f.jsx("b",{children:"⋮"}),"를 누릅니다."'],
    ['" 또는 ",f.jsx("b",{children:"「홈 화면에 추가」"}),"를 고르세요."', '" 또는 ",f.jsx("b",{children:"「홈 화면에 추가」"}),"를 고릅니다."'],
    ['children:"그냥 둘러보기"', 'children:"닫기"'],
    // ⑩ 상태 막대 색을 앱 밝기에 맞춤(기기는 어둡고 앱은 밝을 때 위쪽만 검게 보이던 것)
    ['{document.documentElement.dataset.theme=K0(c,i)}', '{const o=document.documentElement.dataset.theme=K0(c,i);document.querySelector("meta[name=theme-color]").content=document.documentElement.dataset.skin==="church"?(o==="dark"?"#141414":"#f5f5f5"):o==="dark"?"#16181a":"#faf8f4"}'],
    // ── 에이전트 검수에서 나온 것(2026-12-31) ──
    // ⑪ 예식문 묶음: 낮기도 끝 응답이 9번 기도를 고를 때만 나오던 것, 밤기도 9~11번과 12~13번이 한 상자로 합쳐져 뒤 기도가 빠지던 것
    ['else if(y.type==="rubric"&&v(b,r[r.length-1].n)){h=y;return}else if(y.type==="rubric")m();', 'else if(y.type==="rubric"&&!/^이어서/.test(y.text)&&v(b,r[r.length-1].n)){h=y;return}else if(y.type==="rubric"||y.type==="versicle")m();'],
    // ⑫ 새 판이 올라오면 기도 중에도 새로고침되던 것. 기도 화면이면 나갈 때까지 기다렸다가 새로고침한다
    ['()=>{!c||i||(i=!0,window.location.reload())}', '()=>{if(!c||i)return;i=!0;const go=()=>{history.state?.view==="office"?window.setTimeout(go,1e3):window.location.reload()};go()}'],
    // 여는 경로에 따라 브라우저가 새 판 확인을 건너뛰기도 해서, 앱이 열릴 때마다 직접 확인한다
    ['window.setInterval(o,Jp)', 'o(),window.setInterval(o,Jp)'],
    // ⑬ 본문이 통째로 「단추」여서 화면 낭독기가 글을 못 읽던 것. 누르는 동작은 그대로 두고, 낭독기·키보드용 단추를 따로 둔다
    ['{role:"button",tabIndex:0,"aria-label":`${c} — 눌러서 즐겨찾기·공유`,onClick:()=>y(A=>!A),onKeyDown:A=>{(A.key==="Enter"||A.key===" ")&&(A.preventDefault(),y(w=>!w))},', '{onClick:()=>y(A=>!A),'],
    ['children:h}),v&&f.jsxs("div",{className:"no-print mt-1 flex', 'children:h}),f.jsx("button",{className:"no-print sr-only","aria-expanded":v,onClick:()=>y(A=>!A),children:`${c} 즐겨찾기·공유`}),v&&f.jsxs("div",{className:"no-print act-bar mt-1 flex'],
    // ⑭ 카드 공유: 취소하면 오류가 남던 것, 파일 이름이 「시편 119장」으로 적히던 것
    ['return await navigator.share({files:[o],text:c.reference}),"shared"', 'try{return await navigator.share({files:[o],text:c.reference}),"shared"}catch(e){if(e.name==="AbortError")return"canceled";throw e}'],
    ['z(A==="shared"?"공유했습니다":"이미지를 내려받았습니다")', 'A!=="canceled"&&z(A==="shared"?"공유했습니다":"이미지를 내려받았습니다")'],
    ['i=i.replace(/^시편\\s*(\\d+):([\\d\\-\\u2013,\\s]+)편$/,"시편 $1편 $2절"),', 'i=i.replace(/^시편\\s*(\\d+):([\\d\\-\\u2013,\\s()]+)편?$/,"시편 $1편 $2절").replace(/(\\d+):(\\d+)\\s*[-\\u2013]\\s*(\\d+):(\\d+)/g,"$1장 $2절-$3장 $4절"),'],
    // ⑮ 같은 구절을 담을 때마다 즐겨찾기가 늘던 것
    ['id:crypto.randomUUID(),savedAt', 'id:`${c.type}|${c.reference}`,savedAt'],
    // ⑯ 켜 둔 채 날이 지나면 끊긴 연속 일수가 남던 것
    ['v=et.useMemo(()=>f1(r,mt(rc(new Date)),i),[r,i])', 'v=f1(r,mt(rc(new Date)),i)'],
    // ⑰ 알림: 시각을 먼저 정하고 허용하면 안 오던 것, 안드로이드에서 new Notification이 막혀 있는 것
    ['if(!h||!("Notification"in window)||Notification.permission!=="granted")return;', 'if(!h||!("Notification"in window))return;'],
    ['K=window.setInterval(()=>{const ct=new Date,lt=', 'K=window.setInterval(()=>{if(Notification.permission!=="granted")return;const ct=new Date,lt='],
    ['new Notification("성무일과",{body:`${I} 시간입니다.`,tag:V})', 'navigator.serviceWorker?.ready.then(q=>q.showNotification("성무일과",{body:`${I} 시간입니다.`,tag:V}))'],
    // ⑱ 어두운 화면으로 달력을 열 때 전례색 점이 밝은 화면 색으로 남던 것
    ['d1().then(m=>{i(m),o(!0)})', 'd1().then(m=>{qs(m.theme),i(m),o(!0)})'],
    // ⑲ 「요엘 3:1-4:8」이 4:1부터 나오던 것. 정과표가 이미 공동번역 장절이라 3장을 4장으로 바꾸면 안 된다
    [',{fromChapter:3,toChapter:4,verseOffset:0,note:"개신교 요엘 3장은 공동번역 4장이다"}', ''],
    // ⑳ 재의 수요일이 설날과 겹치면(2032년뿐) 다음 날로 옮긴다. 설날 본기도에 재의 수요일 정과가 섞이던 것.
    //    기도서 지역고유축일 「설날명절」의 지시와 viamedia.anglican.kr을 따른다
    ['x0=c=>Ot(we(c),-46)', 'x0=c=>Ot(we(c),c===2032?-45:-46)'],
    // ㉑ 오늘 화면(2027-01-02): 날짜를 「어제·내일」 줄에 두고 여백을 줄여 네 기도가 한 화면에 보이게 한다.
    //    낮기도 설명은 한 줄로 맞추고, 전례독서를 지침·홈페이지 단추보다 먼저 보인다
    ['f.jsxs("nav",{className:"no-print mb-5 flex items-center justify-between text-sm",children:[f.jsxs("button",{className:"btn",onClick:()=>m(-1),children:[f.jsx(Ue,{name:"left",size:"1.15em",className:"-ml-1"}),y?"어제":"전날"]}),!y&&f.jsx("span",{style:{color:"var(--accent)"},children:"다른 날 보기"}),f.jsxs("button",{className:"btn",onClick:()=>m(1),',
     'f.jsxs("nav",{className:"mb-4 flex items-center justify-between gap-2 text-sm",children:[f.jsxs("button",{className:"btn no-print",onClick:()=>m(-1),children:[f.jsx(Ue,{name:"left",size:"1.15em",className:"-ml-1"}),y?"어제":"전날"]}),y?f.jsx("p",{className:"day-date",children:Ah(b.date)}):f.jsxs("button",{className:"day-date",onClick:goToday,children:[f.jsx("span",{children:Ah(b.date)}),f.jsx("span",{className:"no-print",children:"오늘로"})]}),f.jsxs("button",{className:"btn no-print",onClick:()=>m(1),'],
    ['f.jsxs("header",{className:"mb-7",children:[f.jsxs("div",{className:"flex items-center gap-2.5",children:[f.jsx("span",{"aria-hidden":!0,className:"inline-block h-2.5 w-2.5 rounded-full",style:{background:"var(--accent)"}}),f.jsx("p",{className:"text-sm",style:{color:"var(--ink-muted)"},children:Ah(c.date)})]}),f.jsx("h1",{className:"mt-2.5 text-[2em] leading-tight font-bold",children:c.name}),f.jsxs("p",{className:"mt-1.5 text-sm",style:{color:"var(--ink-muted)"},children:[c.seasonName,',
     'f.jsxs("header",{className:"mb-5",children:[f.jsx("h1",{className:"text-[2em] leading-tight font-bold",children:c.name}),f.jsxs("p",{className:"mt-1.5 text-sm",style:{color:"var(--ink-muted)"},children:[f.jsx("span",{"aria-hidden":!0,className:"mr-2 inline-block h-2.5 w-2.5 rounded-full",style:{background:"var(--accent)"}}),c.seasonName,'],
    ['items-center gap-4 px-4 py-3.5 text-left transition-transform',
     'items-center gap-3 px-4 py-3 text-left transition-transform'],
    ['note:"시편과 성서소구를 고를 수 있습니다"',
     'note:"시편과 성서소구 선택"'],
    ['f.jsxs("div",{className:"no-print mt-4 flex flex-wrap gap-2",children:[f.jsxs("button",{className:"btn",onClick:v,children:["성무일과 지침",f.jsx(Ue,{name:"right",size:"1.1em",className:"-mr-1"})]}),f.jsxs("a",{className:"btn",href:"../",children:["교회 홈페이지",f.jsx(Ue,{name:"right",size:"1.1em",className:"-mr-1"})]})]}),z&&f.jsxs("section",{className:"card mt-7 p-5",',
     'z&&f.jsxs("section",{className:"card mt-5 p-5",'],
    ['`]})]})]})}const _1=',
     '`]})]}),f.jsxs("div",{className:"no-print mt-4 flex flex-wrap gap-2",children:[f.jsxs("button",{className:"btn",onClick:v,children:["성무일과 지침",f.jsx(Ue,{name:"right",size:"1.1em",className:"-mr-1"})]}),f.jsxs("a",{className:"btn",href:"../",children:["교회 홈페이지",f.jsx(Ue,{name:"right",size:"1.1em",className:"-mr-1"})]})]})]})}const _1='],
    // ㉒ 송가 듣기(2027-01-02 여정훈 사도요한 님 요청): 송가 제목 옆 「듣기」를 누르면 아래에 재생 줄이 열린다.
    //    음원은 audio/에 있고 이름은 SONGS의 이름-판(a·b·c)이다. 한 번에 한 곡만 나오고, 낭독과 겹치지 않으며, 화면을 옮기면 멈춘다.
    //    고른 판은 기억해 다음 송가도 그 판으로 시작한다. 단추는 제목 길이와 상관없이 오른쪽 끝에 둔다(index.html의 .song)
    ['function Ga({reference:c,text:i,type:r,color:o,children:h,className:m=""})', `${SONG_JS}function Ga({reference:c,text:i,type:r,color:o,children:h,className:m=""})`],
    ['children:O.ref})]}),O.rubric&&', 'children:O.ref}),f.jsx(Song,{title:O.name},O.name)]}),O.rubric&&'],
    ['children:[O.n,") ",O.title]}),O.blocks.some(', 'children:[O.n,") ",O.title,f.jsx(Song,{title:O.title},O.title)]}),O.blocks.some('],
    ['children:O.n}),O.title]},V);case"heading"', 'children:O.n}),O.title,O.title==="시므온송가"&&f.jsx(Song,{title:O.title})]},V);case"heading"'],
    ['${J?"speaking":""}`,children:O.text},V)}}}', '${J?"speaking":""}`,children:[O.text,/^은혜로운 빛이여\\(/.test(O.text??"")&&f.jsx(Song,{title:O.text})]},V)}}}'],
    // ㉓ 듣는 중에 단추가 화면 밖으로 나가면 하단 메뉴 바로 위에 조작 막대(.dock)를 띄운다. 낭독도 같다(2027-01-02)
    ['const[o,h]=et.useState("idle"),m=et.useRef(null);if(m.current||', 'const[o,h]=et.useState("idle"),m=et.useRef(null),box=et.useRef(null),away=useAway(box,o!=="idle");if(m.current||'],
    ['return f.jsxs("div",{className:"no-print flex flex-wrap items-center gap-2",children:[o==="idle"', 'return f.jsx("div",{ref:box,className:"no-print min-h-[48px]",children:f.jsxs("div",{className:`read-row ${away?"dock":""}`,children:[o==="idle"'],
    ['onClick:()=>{v.stop(),r(null)}})]})]})}', 'onClick:()=>{v.stop(),r(null)}})]})]})})}'],
    // 송가 장절이 「이사 / 12:2-6」처럼 두 줄로 갈라지던 것
    ['className:"ml-2 text-[0.85em]",style:{color:"var(--ink-faint)"},children:O.ref})', 'className:"ml-2 inline-block text-[0.85em]",style:{color:"var(--ink-faint)"},children:O.ref})'],
    ['start(i,r,o=0){this.supported&&(', 'start(i,r,o=0){this.supported&&(window.dispatchEvent(new Event("stop-song")),window.dispatchEvent(new Event("follow-line")),'],
    // 낭독 음원: 만들어 둔 줄은 음원으로 읽는다
    ['title:"음성 낭독 속도",hint:`현재 ${c.speechRate.toFixed(2)}배`', 'title:"음성 낭독 속도",hint:`현재 ${c.speechRate.toFixed(2)}배. AI로 만든 음성과 기기에 있는 음성으로 읽습니다.`'],
    ['class lp{chunks=[];', VOICE_JS + 'class lp{chunks=[];'],
    ['const i=this.utt=new SpeechSynthesisUtterance(', 'if(dv.speak(this,this.rate/.95))return;const i=this.utt=new SpeechSynthesisUtterance('],
    ['pause(){this.supported&&(window.speechSynthesis.pause(),', 'pause(){this.supported&&(dv.stop(),window.speechSynthesis.pause(),'],
    ['resume(){this.supported&&(window.speechSynthesis.resume(),this.onChange', 'resume(){this.supported&&(window.dispatchEvent(new Event("follow-line")),this.utt?.voice===dv&&dv.el.play().catch(()=>{}),window.speechSynthesis.resume(),this.onChange'],
    ['window.speechSynthesis.resume(),this.onChange?.("idle",-1)', 'window.speechSynthesis.resume(),dv.stop(),this.onChange?.("idle",-1)'],
    // 순서 바로 가기, 인쇄 단추는 본문 끝으로
    ['function wh({children:c}){', TOC_JS + FOLLOW_JS + 'function wh({children:c}){'],
    ['f.jsx("button",{className:"btn","aria-expanded":V,onClick:()=>{V||window.scrollTo(0,0),I(!V)},children:"인쇄 · PDF"})', 'f.jsx(Toc,{})'],
    ['children:m?"✓ 마친 기도입니다 (누르면 취소)":"기도를 마쳤습니다"})}),', 'children:m?"✓ 마친 기도입니다 (누르면 취소)":"기도를 마쳤습니다"})}),f.jsx("div",{className:"no-print mb-6 flex justify-center",children:f.jsx("button",{className:"btn",onClick:()=>{window.scrollTo(0,0),I(!0)},children:"인쇄 · PDF"})}),'],
    // 단추 그림(2027-01-02): ▶ ■ ★ 같은 글자 기호 대신 앱의 선 그림과 같은 굵기의 그림
    ['d:"M9.5 5.5L16 12l-6.5 6.5"}),', 'd:"M9.5 5.5L16 12l-6.5 6.5"}),pause:f.jsx("path",{d:"M9 6v12M15 6v12",strokeWidth:3}),prev:f.jsx("path",{d:"M18 6.5v11L9.5 12zM6.5 6.5v11",fill:"currentColor"}),next:f.jsx("path",{d:"M6 6.5v11l8.5-5.5zM17.5 6.5v11",fill:"currentColor"}),stop:f.jsx("rect",{x:"7",y:"7",width:"10",height:"10",rx:"1.5",fill:"currentColor"}),share:f.jsx("path",{d:"M12 14.5V3.8M8.3 7.3L12 3.6l3.7 3.7M7 11H5.5v9h13v-9H17"}),'],
    ['function Ue({name:c,', 'function lab(b){const t=b.replace(/[▶◀■❙]/g,"").trim();return f.jsxs(f.Fragment,{children:[f.jsx(Ue,{name:{낭독:"play",이어듣기:"play",일시정지:"pause",이전:"prev",다음:"next"}[t]??"stop",size:"1.15em"}),t]})}function Ue({name:c,'],
    ['children:b.startsWith("▶")?f.jsxs(f.Fragment,{children:[f.jsx(Ue,{name:"play",size:"1.1em"}),b.slice(1).trim()]}):b})', 'children:lab(b)})'],
    ['children:"★ 즐겨찾기"', 'children:[f.jsx(Ue,{name:"star",size:"1.2em"}),"즐겨찾기"]'],
    ['children:"⇪ 카드로 공유"}),f.jsx("button",{className:"tap rounded-full px-3 py-1.5",style:{color:"var(--ink-faint)"},onClick:()=>y(!1)', 'children:[f.jsx(Ue,{name:"share",size:"1.2em"}),"카드로 공유"]}),f.jsx("button",{className:"tap rounded-full px-3 py-1.5",style:{color:"var(--ink-faint)"},onClick:()=>y(!1)'],
    ['children:"⇪ 카드로 공유"}),f.jsx("button",{className:"tap rounded-full px-3 py-1.5",style:{color:"var(--ink-faint)"},onClick:async', 'children:[f.jsx(Ue,{name:"share",size:"1.2em"}),"카드로 공유"]}),f.jsx("button",{className:"tap rounded-full px-3 py-1.5",style:{color:"var(--ink-faint)"},onClick:async'],
    ['children:[P.slot,")",', 'children:[P.slot,'],
    ['children:[j.slot,")",', 'children:[j.slot,'],
    // 화면 디자인 고르기(2027-01-02 사용자 요청): 기본은 지금 디자인, 「교회 홈」은 홈페이지의 색과 글꼴
    ['reminders:{}};let Xs', 'reminders:{},skin:"office"};let Xs'],
    ['r&&(qs(c.theme),Sh(c.fontScale))},[c.theme,c.fontScale,r]', 'r&&(setSkin(c.skin),qs(c.theme),Sh(c.fontScale))},[c.skin,c.theme,c.fontScale,r]'],
    ['function Sh(c){', 'function setSkin(c){document.documentElement.dataset.skin=c;try{localStorage.setItem("office-skin",c)}catch{}}function Sh(c){'],
    ['f.jsx(Il,{title:"화면 밝기"', 'f.jsx(Il,{title:"화면 디자인",children:f.jsx("div",{className:"grid gap-2",children:[["office","기본","절기에 따라 색이 바뀝니다"],["church","교회 홈","교회 홈페이지와 같은 색과 글꼴로 보입니다"]].map(([k,t,n])=>f.jsxs("label",{className:"tap flex items-center gap-3 rounded-xl border px-4 py-3",children:[f.jsx("input",{type:"radio",name:"skin",checked:c.skin===k,onChange:()=>i({skin:k})}),f.jsxs("span",{children:[f.jsx("span",{className:"block",children:t}),f.jsx("span",{className:"block text-sm",style:{color:"var(--ink-muted)"},children:n})]})]},k))})}),f.jsx(Il,{title:"화면 밝기"'],
    // 기호 안내(2027-01-02): 기도서 지침의 글이 아니라 앱의 설명이므로 출처 줄 아래에 따로 둔다
    ['children:"「대한성공회 기도서」 「성무일과」"})]})}async function Xp', 'children:"「대한성공회 기도서」 「성무일과」"}),f.jsxs("section",{className:"card mt-8 p-5",children:[f.jsx("h2",{className:"mb-3 text-[1.05em] font-semibold",children:"기호 안내"}),f.jsx("ul",{className:"space-y-3",children:[["○","시편과 송가의 한 절을 앞뒤로 나누는 자리입니다. 여기서 잠시 쉬거나, 두 편으로 나누어 번갈아 읽으실 수 있습니다."],["◎","다 함께 바치는 부분입니다."]].map(([k,t])=>f.jsxs("li",{className:"prayer-text flex gap-3",children:[f.jsx("span",{className:"shrink-0",style:{color:"var(--accent)"},children:k}),f.jsx("span",{className:"min-w-0 flex-1",children:t})]},k))})]})]})}async function Xp'],
    // 낭독 따라가기: 시편·독서의 절과 송가 제목에 자리 이름을 붙인다
    ['m.push({...b,optional:', 'm.push({...b,k:i.verses.indexOf(b),optional:'],
    ['f.jsxs("h4",{className:"mb-2.5 font-semibold",style:{color:"var(--accent)"},children:[h,', 'f.jsxs("h4",{id:pid(c)+"-h",className:"mb-2.5 font-semibold",style:{color:"var(--accent)"},children:[h,'],
    ['f.jsxs("li",{className:"flex gap-1.5",', 'f.jsxs("li",{id:`${pid(c)}-${b.k}`,className:"flex gap-1.5",'],
    ['o&&i.gloria&&f.jsxs("p",{className:', 'o&&i.gloria&&f.jsxs("p",{id:pid(c)+"-g",className:'],
    ['f.jsxs("h4",{className:"mb-2 flex flex-wrap items-baseline gap-2"', 'f.jsxs("h4",{id:`rd-${c}-h`,className:"mb-2 flex flex-wrap items-baseline gap-2"'],
    ['f.jsxs("span",{style:H.optional?', 'f.jsxs("span",{id:`rd-${c}-${q}`,style:H.optional?'],
    ['f.jsxs("p",{className:"title mb-2 font-semibold",children:[O.name,', 'f.jsxs("p",{id:`${V}-h`,className:"title mb-2 font-semibold",children:[O.name,'],
    ['f.jsxs("h4",{className:"mb-2 font-semibold",', 'f.jsxs("h4",{id:`${V}-h`,className:"mb-2 font-semibold",'],
    // 별세자를 위한 기도는 「위의 기도 대신」이라 고를 때만 읽는다
    ['let m=!1;return gf(c.blocks)', 'let m=!1,skip=!1;return gf(c.blocks)'],
    ['const b=v.kind==="block"&&v.block.type==="section";', 'const b=v.kind==="block"&&v.block.type==="section";if(v.kind==="block"&&(b||v.block.type==="rubric"))skip=!r.departed&&(v.block.text??"").includes("별세자를 위한 기도를");else if(skip)return;'],
    ['case"rubric":return f.jsx("p",{id:I,className:"my-4 rubric",children:O.text},V);', 'case"rubric":return(O.text??"").includes("별세자를 위한 기도를")?f.jsxs("div",{id:I,className:"my-4",children:[f.jsx("p",{className:"rubric",children:O.text}),f.jsxs("label",{className:"no-print tap flex items-center gap-3 text-sm",children:[f.jsx("input",{type:"checkbox",checked:!!m.departed,onChange:x=>v("departed",x.target.checked?1:0)}),f.jsx("span",{children:"낭독할 때 이 기도도 읽기"})]})]},V):f.jsx("p",{id:I,className:"my-4 rubric",children:O.text},V);'],
    // 성서소구 본문 앞의 선택지 번호(「4)」)는 뺀다
    ['f.jsxs("p",{className:"prayer-text my-2",children:[f.jsxs("span",{className:"mr-2 text-sm tabular-nums",style:{color:"var(--ink-faint)"},children:[O.n,")"]}),O.title]})', 'f.jsx("p",{id:`${V}-h`,className:"prayer-text my-2",children:O.title})'],
];
// 정과표의 개신교 장절을 공동번역 장절로 바꾼다(같은 대목). 송가는 배정표가 비운 자리에 아침기도 예식문의 둘째 송가를 넣는다
const DATA_EDITS = {
    'lectionary.json': [
        ['"미가 4:1-5, 5:2-4"', '"미가 4:1-5, 5:1-3"'],
        ['"ot": "즈가 2:10-13"', '"ot": "즈가 2:14-17"'],
        ['"즈가 2:10-13",\n', '"즈가 2:14-17",\n'],
        ['"욥기 40:1, 41:1-11"', '"욥기 40:1, 40:25-41:3"'],
        ['"이사 9:8-17"', '"이사 9:7-16"'],
        ['"이사 9:18-10:4"', '"이사 9:17-10:4"'],
        ['"사무상 21:1-15"', '"사무상 21:1-16"'],
        ['"사무상 24:1-22"', '"사무상 24:1-23"'],
        ['"요나 1:1-17"', '"요나 1:1-2:1"'],
        ['"요나 2:1-10",\n     "epistle": "사도 27:9-26"', '"요나 2:2-11",\n     "epistle": "사도 27:9-26"'],
        ['"출애 7:25-8:19"', '"출애 7:25-8:15"'],
        ['"열왕상 5:1-6:1, 7"', '"열왕상 5:15-6:1, 7"'],
        // 공동번역은 요나 2:11을 2절 바로 뒤에 놓아, 10절까지만 읽으면 가운데 한 절이 빠진다
        ['"요나 2:1-10",\n     "epistle": "사도 2:14, 22-32"', '"요나 2:1-11",\n     "epistle": "사도 2:14, 22-32"'],
    ],
    'canticles.json': [
        ['    "모세송가"\n   ]', '    "모세송가",\n    "이사야 첫째 송가"\n   ]'],
    ],
};
const HTML_EDITS = [
    ['<meta name="theme-color" content="#faf8f4" media="(prefers-color-scheme: light)" />\n    <meta name="theme-color" content="#16181a" media="(prefers-color-scheme: dark)" />', '<meta name="theme-color" content="#faf8f4" />'],
    // 차례로: 아이폰은 16px보다 작은 선택 칸을 누르면 확대한다 / 본문을 누르면 나오는 단추가 화면 밖에 생기던 것 / 키보드로 옮겨 갔을 때만 보이는 단추
    // / 큰 글자에서 안내 창 제목이 잘리던 것 / 독서 목록 날짜와 글자 크기 단추의 누르는 높이 / 흐린 글자 대비 4.5:1
    ['<title>성무일과</title>', `<title>성무일과</title>
    <script>try{localStorage.getItem("office-skin")==="church"&&(document.documentElement.dataset.skin="church")}catch{}</script>
    <style>
      select, input[type=time] { font-size: max(16px, var(--text-sm)) !important; }
      .act-bar { position: sticky; bottom: calc(92px + env(safe-area-inset-bottom)); z-index: 5; padding: .4rem; border-radius: 1rem; background: var(--paper-raised); box-shadow: 0 2px 12px #0003; }
      .sr-only:focus-visible { position: static; width: auto; height: auto; margin: 0; clip-path: none; clip: auto; min-height: 44px; }
      [role=dialog] > div { max-height: 100dvh; overflow-y: auto; }
      .office-section > button.text-left { display: block; width: 100%; min-height: 44px; }
      [aria-label="글자 크기"] button { min-height: 44px; }
      button[aria-pressed] .ml-2 { opacity: 1 !important; }
      .reading-block, .season-wash header { --ink-faint: var(--ink-muted); }
      .day-date { flex: 1; min-width: 0; text-align: center; word-break: keep-all; color: var(--ink-muted); }
      button.day-date { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 44px; line-height: 1.3; }
      button.day-date .no-print { color: var(--accent); font-weight: 600; }
      .song { font-family: var(--font-sans, sans-serif); font-style: normal; font-weight: 500; letter-spacing: 0; color: var(--ink); }
      .song-btn { min-height: 44px; margin: -10px 0; padding: 0 .3em 0 .5em; vertical-align: middle; }
      .song-btn > span { display: inline-flex; align-items: center; gap: .35em; padding: .3em .8em; border: 1px solid var(--accent); border-radius: 99px; font-size: min(var(--text-sm), 19px); line-height: 1.3; white-space: nowrap; color: var(--accent); background: var(--paper-raised); }
      .song-btn svg { width: .75em; height: .75em; fill: currentColor; }
      .song-bar { display: flex; align-items: center; gap: .75rem; margin: .6rem 0 .8rem; padding: .15rem .9rem .15rem .3rem; border-radius: 1rem; font-size: min(var(--text-sm), 19px); background: var(--paper-raised); }
      .song-pick { display: flex; }
      .song-pick button { min-width: 40px; min-height: 44px; color: var(--ink-muted); }
      .song-pick button[aria-pressed=true] { color: var(--accent); font-weight: 700; text-decoration: underline; text-underline-offset: .3em; text-decoration-thickness: 2px; }
      .song-bar input { flex: 1; min-width: 0; height: 44px; accent-color: var(--accent); }
      .song-time { min-width: 2.6em; text-align: right; font-variant-numeric: tabular-nums; color: var(--ink-muted); }
      .song-msg { flex: 1; color: var(--ink-muted); }
      :is(p, h4):has(> .song) { position: relative; padding-right: calc(5.4 * min(var(--text-sm), 19px)); }
      :is(p, h4) > .song .song-btn { position: absolute; top: calc(.5lh - 22px); right: 0; margin: 0; padding: 0; }
      :is(p, h4) > .song .song-bar { margin-right: calc(-5.4 * min(var(--text-sm), 19px)); }
      p.prayer-text:has(> .song) { margin-top: 1.75rem; margin-bottom: .5rem; font-weight: 700; text-align: left; }
      .section-head .song-btn { margin-left: auto; padding: 0; }
      .section-head:has(.song) { flex-wrap: wrap; }
      .section-head .song { display: contents; }
      .section-head .song-bar { width: 100%; margin: 0; }
      .read-row { display: flex; flex-wrap: wrap; align-items: center; gap: clamp(.25rem, 1.5vw, .5rem); }
      .read-row > button { padding-inline: clamp(.3rem, 2.6vw, 1.25rem); gap: .25rem; font-size: min(var(--text-sm), 17px, 3.9vw); white-space: nowrap; }
      .dock { position: fixed; z-index: 6; left: 50%; bottom: calc(86px + env(safe-area-inset-bottom)); transform: translateX(-50%); display: flex; align-items: center; width: min(100vw - 24px, 40rem); padding: .3rem; border-radius: 1rem; font-size: min(var(--text-sm), 19px); font-weight: 500; line-height: 1.3; background: var(--paper-raised); box-shadow: 0 2px 12px #0003; }
      .title > .italic { margin-right: .5rem; }
      .title > .italic + .inline-block { margin-left: 0; }
      .dock.read-row { flex-wrap: nowrap; }
      .dock.read-row > button { flex: 1 1 auto; justify-content: center; }
      .dock-play, .dock-close { display: grid; place-items: center; flex: none; width: 48px; height: 48px; border-radius: 99px; }
      .dock-play { color: var(--paper); background: var(--accent); }
      .dock svg { width: 16px; height: 16px; fill: currentColor; }
      .dock-close { color: var(--ink-muted); }
      .dock-close svg { stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; }
      .dock-name { flex: 1; min-width: 0; padding: 0 .75rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      body:has(.dock) .act-bar { bottom: calc(152px + env(safe-area-inset-bottom)); }
      body:has(.dock) #root > div { padding-bottom: 11rem; }
      /* 단추와 조작부(2027-01-02 개편). 규칙은 셋이다
         1) 가장 중요한 단추만 절기색으로 채운다 2) 나머지는 테두리 없이 옅은 면 3) 서로 묶인 단추는 한 판에 담고 고른 것만 떠오른다 */
      html { --soft: color-mix(in srgb, var(--ink) 6%, transparent); --soft-on: color-mix(in srgb, var(--ink) 11%, transparent); --line: color-mix(in srgb, var(--ink) 11%, transparent); --tint: color-mix(in srgb, var(--accent) 5%, var(--accent-soft)); --knob: var(--paper-raised); --knob-shadow: 0 1px 3px #0000001f, 0 0 0 .5px #0000000a; --r: 12px; }
      html[data-theme=dark] { --soft: color-mix(in srgb, var(--ink) 9%, transparent); --soft-on: color-mix(in srgb, var(--ink) 15%, transparent); --knob: color-mix(in srgb, var(--ink) 20%, var(--paper-raised)); --tint: color-mix(in srgb, var(--accent) 8%, var(--accent-soft)); }
      button, .btn, select { -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
      html .card { border-color: transparent; box-shadow: 0 1px 2px #322a140a, 0 6px 20px -10px #322a1424; }
      html[data-theme=dark] .card { box-shadow: none; }
      .btn, button.rounded-full.tap, button.rounded-xl.tap { border: 0 !important; border-radius: var(--r); background: var(--soft); color: var(--ink) !important; font-weight: 600; }
      .btn:active, button.rounded-full.tap:active { background: var(--soft-on); }
      .btn[aria-expanded=true] { background: var(--soft-on); }
      button.rounded-xl.w-full.tap[style*="background: var(--accent)"] { background: var(--accent) !important; color: var(--paper) !important; }
      button.rounded-xl.w-full.tap { min-height: 50px; }
      button.rounded-xl.w-full.tap[style*="--paper-raised"] { background: var(--soft) !important; }
      /* 기도를 마친 뒤: 채운 단추와 옅은 단추를 같은 폭으로 쌓는다 */
      button.rounded-2xl.w-full { min-height: 54px; padding-block: .6rem; border: 0 !important; border-radius: 14px; font-weight: 600; }
      button.rounded-2xl.w-full[style*="accent-soft"] { background: var(--tint) !important; }
      .mt-12:has(> button.rounded-2xl) { margin-bottom: .6rem; }
      .mt-12:has(> button.rounded-2xl) + .flex > .btn { flex: 1; min-height: 50px; border-radius: 14px; }
      /* 맨 위·맨 아래 막대: 선 없이 면으로만 나눈다 */
      .top-bar { border: 0 !important; gap: .4rem; }
      .top-bar .toc { display: flex; }
      .top-bar > .btn:first-child { margin: 0 auto 0 -.35rem; padding-inline: .6em; background: none; }
      .top-bar .toc .btn { min-width: 56px; }
      [role=group][aria-label="글자 크기"] { border: 0; border-radius: var(--r); background: var(--soft) !important; }
      [role=group][aria-label="글자 크기"] button { min-height: 44px; font-size: 15px !important; font-weight: 600; }
      [role=group][aria-label="글자 크기"] button + span + button { font-size: 18px !important; }
      [role=group][aria-label="글자 크기"] button span { font-size: .9em; font-weight: 500; }
      [role=group][aria-label="글자 크기"] .w-px { height: 18px; background: var(--line) !important; }
      html .toc-list { border: 0; border-radius: 18px; box-shadow: 0 0 0 .5px var(--line), 0 12px 40px #0000002e; }
      .toc-list button:active { background: var(--soft); }
      nav.fixed { border: 0 !important; }
      nav.fixed [aria-current=page] .rounded-full.transition-colors { background: var(--tint) !important; color: var(--accent) !important; }
      /* 날짜 옮기기: 어제·날짜·내일을 한 판에 */
      nav:has(> .day-date) { padding: 4px; border-radius: 16px; background: var(--soft); gap: 0; }
      nav:has(> .day-date), nav:has(> .day-date) > .btn { font-size: min(var(--text-sm), 17px, 3.85vw); }
      nav:has(> .day-date) > .btn { background: none; padding-inline: .7em; }
      nav:has(> .day-date) > .btn:active { background: var(--soft-on); }
      .day-date { color: var(--ink); font-weight: 600; font-variant-numeric: tabular-nums; }
      div:has(> h1 + .btn[aria-label="다음 달"]) > .btn { width: 44px; padding: 0; border-radius: 50%; }
      /* 함께 묶인 선택: 한 판에 담고 고른 것만 떠오른다 */
      div:has(> .btn[aria-pressed]), div:has(> button.flex-1.tap), .song-pick { display: flex; gap: 2px; padding: 3px; border-radius: 14px; background: var(--soft); }
      .btn[aria-pressed], div:has(> button.flex-1.tap) > button, .song-pick button { min-height: 42px; border-radius: 11px; background: none !important; color: var(--ink-muted) !important; font-weight: 500; }
      .btn[aria-pressed=true], div:has(> button.flex-1.tap) > button[style*="--accent-soft"], .song-pick button[aria-pressed=true] { background: var(--knob) !important; color: var(--ink) !important; font-weight: 600; box-shadow: var(--knob-shadow); }
      div:has(> button.flex-1.tap) > button { padding-block: 0; min-height: 44px; }
      /* 성서독서 고르기: 길이가 다른 조각 대신 같은 폭의 목록 */
      div:has(> button.rounded-full.tap[aria-pressed]) { display: grid; gap: 0; overflow: hidden; border-radius: 16px; background: var(--paper-raised); box-shadow: 0 0 0 1px var(--line); }
      button.rounded-full.tap[aria-pressed] { display: flex; align-items: center; min-height: 50px; padding: .4rem 1rem; border-radius: 0; background: none !important; text-align: left; font-weight: 500; }
      button.rounded-full.tap[aria-pressed] + button { box-shadow: 0 -1px 0 var(--line); }
      button.rounded-full.tap[aria-pressed] .ml-2 { flex: 1; margin-left: 1em; font-size: 1em; }
      button.rounded-full.tap[aria-pressed=true] { background: var(--tint) !important; color: var(--accent) !important; font-weight: 600; }
      button.rounded-full.tap[aria-pressed]::after, label > input[type=radio]:checked { content: ""; flex: none; width: 20px; height: 20px; -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.7 4.7L19 7.5'/%3E%3C/svg%3E") center / contain no-repeat; mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.7 4.7L19 7.5'/%3E%3C/svg%3E") center / contain no-repeat; }
      button.rounded-full.tap[aria-pressed=true]::after { background: currentColor; }
      /* 고르는 칸·시각 칸 */
      select.tap, input.tap[type=time] { border-color: var(--line) !important; border-radius: var(--r); background-color: var(--paper-raised) !important; }
      .card :is(select.tap, input.tap[type=time]) { border-color: transparent !important; background-color: var(--soft) !important; }
      /* 설정: 상자 속 상자 대신 한 줄 목록과 체크, 켜고 끄는 것은 스위치 */
      .grid:has(> label > input[type=radio]) { gap: 0; }
      label:has(> input[type=radio]) { min-height: 52px; padding: .55rem 0; border: 0; border-radius: 0; line-height: 1.45; }
      label:has(> input[type=radio]) + label { border-top: 1px solid var(--line) !important; }
      label:has(> input[type=radio]:checked) { font-weight: 600; }
      label:has(> input[type=radio]:checked) .text-sm { font-weight: 400; }
      label > input[type=radio] { -webkit-appearance: none; appearance: none; flex: none; order: 2; width: 22px; height: 22px; margin-left: auto; border-radius: 50%; }
      label > input[type=radio]:checked { width: 22px; height: 22px; background: var(--accent); border-radius: 0; }
      label:has(> input[type=radio]:focus-visible), label:has(> input[type=checkbox]:focus-visible) { outline: 2px solid var(--accent); outline-offset: 3px; border-radius: 6px; }
      label:has(> input[type=checkbox]) { min-height: 44px; }
      label > input[type=checkbox] { -webkit-appearance: none; appearance: none; position: relative; flex: none; order: 2; width: 50px; height: 30px; margin-left: auto; border-radius: 15px; background: color-mix(in srgb, var(--ink) 24%, transparent); transition: background-color .2s; }
      label > input[type=checkbox]::before { content: ""; position: absolute; top: 2px; left: 2px; width: 26px; height: 26px; border-radius: 50%; background: #fff; box-shadow: 0 2px 5px #0003; transition: transform .2s; }
      label > input[type=checkbox]:checked { background: var(--accent); }
      label > input[type=checkbox]:checked::before { transform: translateX(20px); }
      .card button.self-start, section.card > .btn, section.card > div > .btn { width: 100%; min-height: 48px; }
      /* 홈 아래 두 바로 가기는 카드와 같은 폭으로 나눈다 */
      .flex:has(> a.btn[href="../"]) { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9em), 1fr)); gap: .6rem; }
      .flex:has(> a.btn[href="../"]) > .btn { min-height: 50px; border-radius: 14px; }
      /* 낭독: 쉬고 있을 때는 단추 하나, 읽는 동안은 재생 막대 */
      .read-row > button { min-height: 46px; }
      .read-row > button:only-child { font-size: min(var(--text-sm), 19px); padding-inline: 1.1rem 1.25rem; background: var(--tint) !important; color: var(--accent) !important; }
      .read-row:has(> button + button) { display: grid; grid-template-columns: 1.35fr 1fr 1fr 1fr; gap: 2px; padding: 4px; border-radius: 16px; background: var(--soft); }
      .read-row > button:not(:only-child) { justify-content: center; min-width: 0; padding-inline: 0; background: none !important; }
      .read-row > button:first-child:not(:only-child) { background: var(--knob) !important; color: var(--accent) !important; box-shadow: var(--knob-shadow); }
      .read-row.dock, .dock, .act-bar { border-radius: 18px; background: var(--paper-raised); box-shadow: 0 0 0 .5px var(--line), 0 10px 32px #00000029; }
      .read-row.dock > button:first-child { background: var(--tint) !important; box-shadow: none; }
      .act-bar { display: grid; grid-template-columns: 1fr 1.25fr .7fr; gap: 4px; padding: 5px; }
      .act-bar > button, .no-print.mt-3 > button { display: inline-flex; align-items: center; justify-content: center; gap: .35em; min-width: 0; padding-inline: .4rem; white-space: nowrap; font-size: min(var(--text-sm), 17px, 4vw); }
      .act-bar > button { background: none; }
      .act-bar > button:first-child { background: var(--tint); color: var(--accent) !important; }
      .act-bar > span { grid-column: 1 / -1; padding: .2rem 0 .35rem; text-align: center; }
      .no-print.mt-3 > button.rounded-full.tap { padding-inline: 1rem; }
      .no-print.mt-3 > button.px-3 { background: none; color: var(--ink-muted) !important; }
      /* 송가 듣기 */
      .song-btn > span { gap: .4em; min-height: 34px; padding: 0 .8em; border: 0; border-radius: 10px; font-weight: 600; background: var(--tint); }
      .song-bar { padding: 4px .9rem 4px 4px; border-radius: 16px; background: var(--paper-raised); box-shadow: 0 0 0 1px var(--line); }
      .song-bar:not(:has(.song-pick)) { padding-left: .9rem; }
      .song-pick { padding: 2px; border-radius: 13px; }
      .song-pick button { min-width: 44px; text-decoration: none !important; }
      span.inline-block.mr-2.rounded-full { background: var(--season) !important; }
      html[data-theme=dark] span.inline-block.mr-2.rounded-full { background: var(--season-dark) !important; }
      /* 화면 디자인 「교회 홈」: 홈페이지(style.css)의 회색·흰색·저녁 하늘 파랑과 고딕체 */
      html[data-skin=church] { --paper: #f5f5f5; --paper-raised: #fff; --ink: #1b1a1a; --ink-muted: #5d5c5b; --ink-faint: #6b6a69; --rule: #dfdfde; --bar: #f5f5f5; --control: #737271; --accent: #2b57c4; --accent-soft: #e6ecf9; --font-serif: var(--font-sans); }
      html[data-skin=church][data-theme=dark] { --paper: #141414; --paper-raised: #1e1e1e; --ink: #f3f2f2; --ink-muted: #abaaa9; --ink-faint: #9b9a99; --rule: #373636; --bar: #303030; --control: #8e8d8c; --accent: #7e9ffc; --accent-soft: #232a3d; }
      html[data-skin=church] .card { box-shadow: none; }
      html[data-skin=church] .season-wash { background: none; }
      html[data-skin=church] .prayer-text { letter-spacing: -.01em; line-height: 1.8; }
      html[data-skin=church] .reading-block { background: var(--paper-raised); }
      html[data-skin=church] .flex > a.btn[href="../"], html[data-skin=church] .flex:has(> a.btn[href="../"]) > .btn { border: 1px solid var(--accent) !important; border-radius: 99px; background: var(--paper-raised); color: var(--accent) !important; }
      html[data-skin=church] button.rounded-2xl.w-full, html[data-skin=church] .mt-12:has(> button.rounded-2xl) + .flex > .btn { border-radius: 99px; }
    </style>`],
];
const SW_EDITS = [
    [",e.registerRoute(({url:e})=>e.pathname.includes(\"/data/bible/\"),new e.StaleWhileRevalidate({cacheName:\"bible-chapters\",plugins:[new e.ExpirationPlugin({maxEntries:1400,maxAgeSeconds:31536e3}),new e.CacheableResponsePlugin({statuses:[0,200]})]}),\"GET\")",
     ',self.addEventListener("activate",t=>t.waitUntil(caches.delete("bible-chapters")))'],
    // self.skipWaiting()은 그대로 둔다. 새 판이 곧바로 넘겨받아야 전에 쓰던 분도 다음에 열 때 반드시 새 판을 본다.
    // 앱의 신호를 기다리게 했더니, 바로 기도로 들어가는 분은 계속 옛 판을 봤다(2027-01-02)
];
// swap은 대체 글꼴로 먼저 그렸다가 바꿔 글자가 튄다. block은 받는 동안(최대 3초) 글자를 비워 둔다
const CSS_EDITS = [
    ['font-weight:100 550;font-display:swap', 'font-weight:100 550;font-display:block'],
    ['font-weight:551 900;font-display:swap', 'font-weight:551 900;font-display:block'],
    // 고르는 칸: 사파리는 기본 모양이면 높이(48px)가 안 먹는다. 순서 목록
    ['select,select.text-sm{white-space:nowrap}', 'select,select.text-sm{white-space:nowrap}select{-webkit-appearance:none;appearance:none;padding-right:2.4rem!important;background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 12 8\'%3E%3Cpath d=\'M1 1.5l5 5 5-5\' fill=\'none\' stroke=\'%23888275\' stroke-width=\'1.6\'/%3E%3C/svg%3E")!important;background-repeat:no-repeat!important;background-position:right .9rem center!important;background-size:12px 8px!important}.toc-back{position:fixed;inset:0;cursor:default}.toc-list{position:absolute;right:.75rem;top:calc(100% + 4px);display:flex;flex-direction:column;min-width:14rem;max-height:70vh;overflow:auto;overscroll-behavior:contain;background:var(--paper-raised);border:1px solid var(--control);border-radius:16px;padding:6px;box-shadow:0 8px 24px #0003}.toc-list button{display:flex;align-items:center;gap:.7rem;min-height:44px;flex:none;padding:0 .7rem;border-radius:10px;text-align:left;font-size:var(--text-sm)}.section-head{scroll-margin-top:calc(env(safe-area-inset-top) + 72px)}'],
];
const md5 = text => crypto.createHash('md5').update(text).digest('hex');
const read = name => fs.readFileSync(path.join(APP, name), 'utf8');

function apply(text, edits, where) {
    for (const [from, to] of edits) {
        // 바꾼 뒤 문구가 다른 곳에 이미 있을 수 있으므로(「닫기」), 고칠 자리가 남았는지로 판단한다
        if (to.includes(from) ? text.includes(to) : !text.includes(from) && text.includes(to)) continue;
        if (text.split(from).length !== 2) throw new Error(`${where}에서 고칠 자리를 찾지 못했습니다: ${from.slice(0, 80)}`);
        text = text.replace(from, () => to);
    }
    return text;
}

let dataChanged = false;
for (const [file, edits] of Object.entries(DATA_EDITS)) {
    const text = read(`data/${file}`), fixed = apply(text, edits, file);
    if (fixed !== text) { fs.writeFileSync(path.join(APP, 'data', file), fixed); dataChanged = true; }
}
const html = read('index.html');
const sw = read('sw.js');
const oldName = html.match(/assets\/(index-[\w-]+\.js)/)[1];
const oldJs = read(`assets/${oldName}`);
if (!sw.includes(oldName) || !sw.includes(md5(html))) throw new Error('sw.js에서 파일 이름이나 index.html 지문을 찾지 못했습니다');

const js = apply(oldJs, EDITS, '앱');
const oldCssName = html.match(/assets\/(index-[\w-]+\.css)/)[1];
const oldCss = read(`assets/${oldCssName}`);
const css = apply(oldCss, CSS_EDITS, '스타일');
const newCssName = css === oldCss ? oldCssName : `index-${md5(css).slice(0, 8)}.css`;
// 글꼴은 첫 글자를 그릴 때에야 요청되므로 미리 받는다. 파일 이름은 CSS에서 읽어 새 판에도 맞는다
const preload = [...css.matchAll(/url\(\.\/([^)]+\.woff2)\)/g)]
    .map(([, font]) => `<link rel="preload" href="./assets/${font}" as="font" type="font/woff2" crossorigin>\n    `).join('');
const newName = js === oldJs ? oldName : `index-${md5(js).slice(0, 8)}.js`;
// 스타일을 고치고 다시 돌려도 되게, 전에 넣은 묶음은 걷어 내고 새로 넣는다
const bareHtml = html.replace(/(<title>성무일과<\/title>)(\s*<script>try\{localStorage[^\n]*<\/script>)?\s*<style>[\s\S]*?<\/style>/, '$1');
let newHtml = apply(bareHtml, HTML_EDITS, 'index.html').replaceAll(oldName, newName).replaceAll(oldCssName, newCssName);
if (!newHtml.includes(preload)) newHtml = newHtml.replace('<title>', () => `${preload}<title>`);
// 목록에 있는 파일의 지문을 모두 실제 파일로 다시 계산한다. 자료(data/)만 고쳐도 이미 쓰던 분에게 새 글이 간다
const newSw = apply(sw, SW_EDITS, 'sw.js').replaceAll(oldName, newName).replaceAll(oldCssName, newCssName).replace(/\{url:"([^"]+)",revision:"[0-9a-f]{32}"\}/g,
    (_, url) => `{url:"${url}",revision:"${md5(url === 'index.html' ? newHtml : fs.readFileSync(path.join(APP, url)))}"}`);
if (!dataChanged && js === oldJs && css === oldCss && newHtml === html && newSw === sw) {
    console.log('이미 맞춰져 있습니다.');
} else {
    if (newName !== oldName) fs.unlinkSync(path.join(APP, 'assets', oldName));
    fs.writeFileSync(path.join(APP, 'assets', newName), js);
    if (newCssName !== oldCssName) fs.unlinkSync(path.join(APP, 'assets', oldCssName));
    fs.writeFileSync(path.join(APP, 'assets', newCssName), css);
    fs.writeFileSync(path.join(APP, 'index.html'), newHtml);
    fs.writeFileSync(path.join(APP, 'sw.js'), newSw);
    console.log(`${oldName} → ${newName}`);
}
