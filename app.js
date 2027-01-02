/**
 * app.js — 대한성공회 광명교회
 *
 * SOLID 적용:
 *  S — 각 render* 메서드가 단일 책임
 *  O — NavRenderer / PageRenderer 확장 가능, 기존 코드 미수정
 *  L — 모든 렌더러는 동일 인터페이스(render) 준수
 *  I — 페이지별 필요한 렌더러만 호출
 *  D — App이 구체 DOM에 직접 의존하지 않고 ID 기반 접근
 */

/* 교회 로고 — BI 문서(ziniz design)의 방패 심벌과 워드마크를 그대로 옮긴 벡터.
   주홍(#F14624)과 연두(#59C134, --logo-green) 모두 BI 원안 그대로다. 사이트의 다른 색을 로고에 맞춘다(2026-12-24 사용자 결정).
   글자는 currentColor라 어두운 바탕에서 흰색으로 바뀐다. */
const SHIELD_COLORS = { red: '#F14624', green: 'var(--logo-green)' };
/* 머리글 방패만 절기에 따라 색을 바꾼다(2026-12-25 사용자 지시 「최대한 원안을 쓰고, 안 되면 새 방패」).
   자색은 제작사 원안 03이고, 금색과 홍색은 새 방패(gold·red.svg)다. 원안 04·05는 문양이 흐려 사용자가 바꿨다(같은 날).
   red는 잔·하트 칸, green은 G·십자가 칸, onRed·onGreen은 그 위의 문양 색이다. 여기 없는 절기(연중)는 기본형이다. */
const SHIELD_PURPLE = { red: '#9E1F63', green: '#F15A29', onRed: '#FFFFFF', onGreen: '#FFFFFF' };
const SHIELD_GOLD   = { red: '#126347', green: '#FFCC40', onRed: '#FFFFFF', onGreen: '#126347' };
const SHIELD_RED    = { red: '#AA1630', green: '#FFCC40', onRed: '#FFFFFF', onGreen: '#AA1630' };
const SEASON_SHIELDS = {
    advent: SHIELD_PURPLE, lent: SHIELD_PURPLE,
    christmas: SHIELD_GOLD, easter: SHIELD_GOLD,
    holyweek: SHIELD_RED, pentecost: SHIELD_RED
};
const SHIELD_FIELDS = {
    green: 'M98.9 53.9C98.9 53.9 98.9 53.9 98.9 53.9L98.9 0L50.1 0L50.1 53.9ZM98.9 53.9M1.2 53.9C1.2 55.4 0 104.9 50.1 119.8L50.1 119.8L50.1 119.8L50.1 119.8C50.1 119.8 50.1 119.8 50.1 119.8L50.1 53.9ZM1.2 53.9',
    red: 'M50.1 0L1.2 0L1.2 53.9C1.2 53.9 1.2 53.9 1.2 53.9L50.1 53.9ZM50.1 0M50.1 53.9L50.1 119.8C100.1 104.9 98.9 55.4 98.9 53.9ZM50.1 53.9'
};
// BI 문서 5쪽 영문 로고타입(Gotham Medium)의 글자 도안. 폭 491은 머리글 한글 한 줄의 폭이다
const WORDMARK_EN_DENOMINATION = 'M5.9 18.9L9.2 18.9L9.2 3.3L15.1 3.3L15.1 0.3L0 0.3L0 3.3L5.9 3.3ZM18.5 18.9L21.8 18.9L21.8 11L30.6 11L30.6 18.9L33.9 18.9L33.9 0.3L30.6 0.3L30.6 8L21.8 8L21.8 0.3L18.5 0.3ZM38.7 18.9L52.6 18.9L52.6 16L41.9 16L41.9 11L51.2 11L51.2 8.1L41.9 8.1L41.9 3.2L52.4 3.2L52.4 0.3L38.7 0.3ZM62.8 18.9L66.1 18.9L68.1 14.4L76.8 14.4L78.7 18.9L82.2 18.9L74 0.2L71 0.2ZM69.2 11.5L72.4 4.1L75.6 11.5ZM85.3 18.9L88.6 18.9L88.6 5.7L98.8 18.9L101.5 18.9L101.5 0.3L98.3 0.3L98.3 13.2L88.4 0.3L85.3 0.3ZM115.1 19.2C118.4 19.2 121 17.9 122.8 16.3L122.8 8.5L114.9 8.5L114.9 11.3L119.7 11.3L119.7 14.8C118.5 15.7 116.9 16.2 115.2 16.2C111.4 16.2 108.9 13.4 108.9 9.6L108.9 9.5C108.9 6 111.5 3 114.9 3C117.3 3 118.7 3.8 120.1 5L122.2 2.5C120.3 0.9 118.3 0 115 0C109.4 0 105.5 4.4 105.5 9.6L105.5 9.7C105.5 15.1 109.3 19.2 115.1 19.2ZM127.1 18.9L140.1 18.9L140.1 15.9L130.4 15.9L130.4 0.3L127.1 0.3ZM143.7 18.9L146.9 18.9L146.9 0.3L143.7 0.3ZM160.5 19.2C164 19.2 166.1 17.9 168.1 15.9L166 13.8C164.4 15.3 162.9 16.2 160.6 16.2C157.1 16.2 154.5 13.2 154.5 9.6L154.5 9.5C154.5 5.9 157.1 3 160.6 3C162.8 3 164.3 3.9 165.8 5.3L167.9 2.9C166.2 1.2 164.1 0 160.7 0C155 0 151.1 4.3 151.1 9.6L151.1 9.7C151.1 15 155.1 19.2 160.5 19.2ZM169.9 18.9L173.2 18.9L175.1 14.4L183.9 14.4L185.8 18.9L189.3 18.9L181.1 0.2L178.1 0.2ZM176.3 11.5L179.5 4.1L182.7 11.5ZM192.4 18.9L195.6 18.9L195.6 5.7L205.9 18.9L208.6 18.9L208.6 0.3L205.4 0.3L205.4 13.2L195.5 0.3L192.4 0.3ZM230 19.2C233.4 19.2 235.6 17.9 237.5 15.9L235.4 13.8C233.8 15.3 232.3 16.2 230.1 16.2C226.5 16.2 223.9 13.2 223.9 9.6L223.9 9.5C223.9 5.9 226.5 3 230.1 3C232.2 3 233.8 3.9 235.3 5.3L237.4 2.9C235.6 1.2 233.5 0 230.1 0C224.5 0 220.5 4.3 220.5 9.6L220.5 9.7C220.5 15 224.6 19.2 230 19.2ZM240.9 18.9L244.2 18.9L244.2 11L253 11L253 18.9L256.3 18.9L256.3 0.3L253 0.3L253 8L244.2 8L244.2 0.3L240.9 0.3ZM268.7 19.2C273.5 19.2 276.7 16.4 276.7 10.8L276.7 0.3L273.4 0.3L273.4 11C273.4 14.4 271.6 16.1 268.7 16.1C265.8 16.1 264.1 14.3 264.1 10.9L264.1 0.3L260.8 0.3L260.8 11C260.8 16.4 263.9 19.2 268.7 19.2ZM281.2 18.9L284.4 18.9L284.4 12.4L288.5 12.4L293.1 18.9L296.9 18.9L291.9 11.8C294.5 11.1 296.3 9.3 296.3 6.2L296.3 6.2C296.3 4.5 295.8 3.2 294.8 2.2C293.6 1 291.8 0.3 289.4 0.3L281.2 0.3ZM284.4 9.5L284.4 3.3L289.2 3.3C291.6 3.3 293 4.4 293 6.4L293 6.4C293 8.3 291.5 9.5 289.2 9.5ZM309 19.2C312.4 19.2 314.5 17.9 316.5 15.9L314.4 13.8C312.8 15.3 311.3 16.2 309 16.2C305.5 16.2 302.9 13.2 302.9 9.6L302.9 9.5C302.9 5.9 305.5 3 309 3C311.2 3 312.8 3.9 314.2 5.3L316.3 2.9C314.6 1.2 312.5 0 309.1 0C303.5 0 299.5 4.3 299.5 9.6L299.5 9.7C299.5 15 303.5 19.2 309 19.2ZM319.9 18.9L323.2 18.9L323.2 11L332 11L332 18.9L335.3 18.9L335.3 0.3L332 0.3L332 8L323.2 8L323.2 0.3L319.9 0.3ZM356.9 19.2C362.6 19.2 366.6 14.8 366.6 9.6L366.6 9.5C366.6 4.3 362.6 0 356.9 0C351.2 0 347.2 4.4 347.2 9.6L347.2 9.7C347.2 14.9 351.2 19.2 356.9 19.2ZM356.9 16.2C353.2 16.2 350.6 13.2 350.6 9.6L350.6 9.5C350.6 5.9 353.2 3 356.9 3C360.6 3 363.2 6 363.2 9.6L363.2 9.7C363.2 13.3 360.6 16.2 356.9 16.2ZM370.6 18.9L373.8 18.9L373.8 11.3L383.2 11.3L383.2 8.4L373.8 8.4L373.8 3.3L384.4 3.3L384.4 0.3L370.6 0.3ZM395.9 18.9L399.2 18.9L399.2 13.5L402.1 10.5L408.4 18.9L412.4 18.9L404.3 8.3L412 0.3L408 0.3L399.2 9.7L399.2 0.3L395.9 0.3ZM422.6 19.2C428.3 19.2 432.3 14.8 432.3 9.6L432.3 9.5C432.3 4.3 428.3 0 422.7 0C416.9 0 412.9 4.4 412.9 9.6L412.9 9.7C412.9 14.9 416.9 19.2 422.6 19.2ZM422.7 16.2C419 16.2 416.3 13.2 416.3 9.6L416.3 9.5C416.3 5.9 418.9 3 422.6 3C426.3 3 428.9 6 428.9 9.6L428.9 9.7C428.9 13.3 426.3 16.2 422.7 16.2ZM436.3 18.9L439.5 18.9L439.5 12.4L443.6 12.4L448.2 18.9L452.1 18.9L447 11.8C449.6 11.1 451.4 9.3 451.4 6.2L451.4 6.2C451.4 4.5 450.9 3.2 449.9 2.2C448.7 1 446.9 0.3 444.6 0.3L436.3 0.3ZM439.5 9.5L439.5 3.3L444.3 3.3C446.7 3.3 448.1 4.4 448.1 6.4L448.1 6.4C448.1 8.3 446.6 9.5 444.3 9.5ZM455.5 18.9L469.4 18.9L469.4 16L458.7 16L458.7 11L468 11L468 8.1L458.7 8.1L458.7 3.2L469.2 3.2L469.2 0.3L455.5 0.3ZM471.6 18.9L475 18.9L476.9 14.4L485.7 14.4L487.5 18.9L491 18.9L482.8 0.2L479.8 0.2ZM478.1 11.5L481.3 4.1L484.5 11.5Z';
const WORDMARK_EN_NAME = 'M14 28C18.8 28 22.7 26.1 25.3 23.8L25.3 12.4L13.8 12.4L13.8 16.6L20.7 16.6L20.7 21.6C19.1 22.9 16.8 23.7 14.2 23.7C8.7 23.7 5 19.6 5 14L5 13.9C5 8.7 8.8 4.4 13.8 4.4C17.2 4.4 19.3 5.5 21.4 7.3L24.4 3.7C21.6 1.3 18.7 0 14 0C5.8 0 0 6.4 0 14L0 14.1C0 22 5.6 28 14 28ZM38.1 27.7L42.2 27.7L48.9 8.3L55.5 27.7L59.7 27.7L69.1 0.5L64.1 0.5L57.6 20.5L51 0.4L46.9 0.4L40.3 20.5L33.8 0.5L28.7 0.5ZM68.1 27.5L73 27.5L75.8 21L88.6 21L91.3 27.5L96.4 27.5L84.5 0.3L80 0.3ZM77.5 16.8L82.2 6L86.9 16.8ZM101 27.5L105.7 27.5L105.7 8.3L120.6 27.5L124.6 27.5L124.6 0.5L119.9 0.5L119.9 19.2L105.4 0.5L101 0.5ZM144.4 28C149.2 28 153 26.1 155.7 23.8L155.7 12.4L144.2 12.4L144.2 16.6L151.1 16.6L151.1 21.6C149.4 22.9 147.1 23.7 144.6 23.7C139 23.7 135.3 19.6 135.3 14L135.3 13.9C135.3 8.7 139.1 4.4 144.1 4.4C147.6 4.4 149.6 5.5 151.7 7.3L154.7 3.7C151.9 1.3 149 0 144.3 0C136.2 0 130.4 6.4 130.4 14L130.4 14.1C130.4 22 135.9 28 144.4 28ZM161.9 27.5L166.6 27.5L166.6 8.2L175 20.9L175.2 20.9L183.7 8.1L183.7 27.5L188.5 27.5L188.5 0.5L183.4 0.5L175.2 13.3L166.9 0.5L161.9 0.5ZM203.4 27.5L208.2 27.5L208.2 16.8L219 0.5L213.5 0.5L205.8 12.4L198.3 0.5L192.7 0.5L203.4 16.9ZM234.2 28C241.3 28 245.9 23.9 245.9 15.8L245.9 0.5L241.1 0.5L241.1 16C241.1 21 238.5 23.6 234.3 23.6C230.1 23.6 227.5 20.9 227.5 15.9L227.5 0.5L222.7 0.5L222.7 16C222.7 23.9 227.2 28 234.2 28ZM252.4 27.5L257.1 27.5L257.1 8.3L272 27.5L276 27.5L276 0.5L271.3 0.5L271.3 19.2L256.8 0.5L252.4 0.5ZM295.8 28C300.6 28 304.4 26.1 307.1 23.8L307.1 12.4L295.6 12.4L295.6 16.6L302.5 16.6L302.5 21.6C300.8 22.9 298.5 23.7 296 23.7C290.4 23.7 286.7 19.6 286.7 14L286.7 13.9C286.7 8.7 290.5 4.4 295.5 4.4C299 4.4 301 5.5 303.1 7.3L306.1 3.7C303.3 1.3 300.4 0 295.7 0C287.5 0 281.7 6.4 281.7 14L281.7 14.1C281.7 22 287.3 28 295.8 28ZM337.4 28C342.5 28 345.6 26.1 348.4 23.2L345.4 20.1C343 22.3 340.9 23.6 337.6 23.6C332.4 23.6 328.7 19.3 328.7 14L328.7 13.9C328.7 8.6 332.4 4.4 337.6 4.4C340.7 4.4 343 5.7 345.2 7.7L348.2 4.2C345.6 1.8 342.6 0 337.6 0C329.4 0 323.7 6.3 323.7 14L323.7 14.1C323.7 21.8 329.6 28 337.4 28ZM353.4 27.5L358.2 27.5L358.2 16.1L371.1 16.1L371.1 27.5L375.8 27.5L375.8 0.5L371.1 0.5L371.1 11.7L358.2 11.7L358.2 0.5L353.4 0.5ZM393.9 28C401 28 405.5 23.9 405.5 15.8L405.5 0.5L400.8 0.5L400.8 16C400.8 21 398.2 23.6 394 23.6C389.7 23.6 387.1 20.9 387.1 15.9L387.1 0.5L382.4 0.5L382.4 16C382.4 23.9 386.9 28 393.9 28ZM412.1 27.5L416.8 27.5L416.8 18.1L422.8 18.1L429.4 27.5L435.1 27.5L427.8 17.3C431.5 16.2 434.2 13.5 434.2 9.1L434.2 9C434.2 6.6 433.4 4.6 432 3.2C430.2 1.5 427.5 0.5 424.1 0.5L412.1 0.5ZM416.8 13.9L416.8 4.8L423.8 4.8C427.3 4.8 429.4 6.4 429.4 9.3L429.4 9.4C429.4 12.1 427.2 13.9 423.8 13.9ZM452.6 28C457.7 28 460.8 26.1 463.6 23.2L460.5 20.1C458.2 22.3 456.1 23.6 452.8 23.6C447.6 23.6 443.8 19.3 443.8 14L443.8 13.9C443.8 8.6 447.6 4.4 452.8 4.4C455.8 4.4 458.2 5.7 460.3 7.7L463.4 4.2C460.8 1.8 457.8 0 452.8 0C444.6 0 438.8 6.3 438.8 14L438.8 14.1C438.8 21.8 444.7 28 452.6 28ZM468.6 27.5L473.3 27.5L473.3 16.1L486.2 16.1L486.2 27.5L491 27.5L491 0.5L486.2 0.5L486.2 11.7L473.3 11.7L473.3 0.5L468.6 0.5Z';
const SHIELD_SYMBOLS = {
    cup: { color: 'red', box: '4 6.4 46 46', d: 'M39.7 14.4C39.7 14.4 39.7 14.4 39.7 14.3L14.4 14.3C14.4 14.4 14.4 14.4 14.4 14.4C14.4 22.6 17 29.4 25.2 30.5C25.2 33.1 25.1 37.2 23 42.9L20.1 42.9C19.8 42.9 19.5 43.2 19.5 43.5L19.5 43.8C19.5 44.1 19.8 44.4 20.1 44.4L34 44.4C34.3 44.4 34.5 44.1 34.5 43.8L34.5 43.5C34.5 43.2 34.3 42.9 34 42.9L31.1 42.9C29 37.2 28.9 33.1 28.9 30.5C37.1 29.4 39.7 22.6 39.7 14.4' },
    g: { color: 'green', box: '50.2 6.6 46 46', d: 'M58.8 29.7L58.8 29.6C58.8 21 65.4 13.7 74.6 13.7C80 13.7 83.2 15.2 86.4 17.9L83 21.9C80.6 19.9 78.3 18.7 74.4 18.7C68.7 18.7 64.4 23.6 64.4 29.5L64.4 29.6C64.4 35.9 68.6 40.5 74.9 40.5C77.8 40.5 80.4 39.6 82.3 38.2L82.3 32.5L74.4 32.5L74.4 27.8L87.5 27.8L87.5 40.7C84.5 43.3 80.1 45.5 74.7 45.5C65.1 45.5 58.8 38.6 58.8 29.7' },
    cross: { color: 'green', box: '5.8 55.2 46 46', d: 'M32 74.9C33.6 76.5 36.7 76.1 38.8 73.9C39.8 72.9 40.5 71.7 40.7 70.5C42.1 72.7 42.9 75.3 42.9 78.2C42.9 81 42.1 83.6 40.7 85.8C40.5 84.6 39.8 83.4 38.8 82.4C36.7 80.3 33.7 79.9 32.1 81.4C30.5 83 30.9 86.1 33 88.2C34.1 89.2 35.3 89.8 36.4 90.1C34.2 91.5 31.6 92.3 28.8 92.3C26 92.3 23.4 91.5 21.2 90.1C22.3 89.9 23.5 89.2 24.5 88.2C26.7 86.1 27.1 83.1 25.5 81.5C23.9 79.9 20.9 80.3 18.8 82.5C17.7 83.5 17.1 84.7 16.9 85.9C15.5 83.6 14.6 81 14.6 78.2C14.6 75.3 15.4 72.7 16.9 70.5C17.1 71.7 17.7 72.9 18.7 73.9C20.9 76.1 23.9 76.5 25.5 74.9C27.1 73.3 26.7 70.3 24.5 68.2C23.5 67.1 22.2 66.5 21.1 66.3C23.3 64.8 25.9 64 28.8 64C31.6 64 34.2 64.8 36.5 66.3C35.3 66.5 34.1 67.1 33 68.1C30.9 70.3 30.4 73.3 32 74.9' },
    heart: { color: 'red', box: '50.7 55.5 46 46', d: 'M79.7 64.7L59.9 64.7L59.9 84.4C59.9 88.8 63.4 92.3 67.8 92.3C72.1 92.3 75.6 88.8 75.6 84.4L75.6 80.4L79.7 80.4C84 80.4 87.5 76.9 87.5 72.6C87.5 68.2 84 64.7 79.7 64.7' }
};
const WORDMARK_NAME = 'M153.3 29.7L153.3 5.2L112.1 5.2L112.1 11.3L146.5 11.3L146.5 30.1C146.5 36.4 145.4 41.7 144.6 44.4L137.8 44.4L137.8 21.8L131 21.8L131 44.4L124.3 44.4L124.3 21.8L117.5 21.8L117.5 44.4L109.4 44.4L109.4 50.6L156.8 50.6L156.8 44.4L151.4 44.4C152.2 41.9 153.3 36.9 153.3 29.7M36.1 5.2L36.1 22.8C35 23.2 32.4 23.9 27.9 24.2C28.4 22.5 28.8 20.3 28.8 17.3L28.8 5L1.7 5L1.7 11.1L22.1 11.1L22.1 17.7C22.1 20.5 21.6 22.7 21.1 24.4L13.7 24.4L13.7 15.6L6.9 15.6L6.9 24.4L0 24.4L0 30.5L23.5 30.5C30.5 30.5 34.7 29.4 36.1 29L36.1 34.2L42.9 34.2L42.9 11.3L51.2 11.3L51.2 5.2ZM36.1 5.2M26 52.5C21.3 52.5 18 49.3 18 45.4C18 41.5 21.3 38.4 26 38.4C30.7 38.4 34 41.5 34 45.4C34 49.3 30.7 52.5 26 52.5M26 32.1C17 32.1 10.8 38.1 10.8 45.4C10.8 52.8 17 58.7 26 58.7C35 58.7 41.2 52.8 41.2 45.4C41.2 38.1 35 32.1 26 32.1M84.5 52.5C79.8 52.5 76.5 49.3 76.5 45.4C76.5 41.5 79.8 38.4 84.5 38.4C89.2 38.4 92.5 41.5 92.5 45.4C92.5 49.3 89.2 52.5 84.5 52.5M84.5 32.1C75.5 32.1 69.3 38.1 69.3 45.4C69.3 52.8 75.5 58.7 84.5 58.7C93.5 58.7 99.7 52.8 99.7 45.4C99.7 38.1 93.5 32.1 84.5 32.1M84.4 5.2L84.4 11.3L95 11.3L95 17.8L84.4 17.8L84.4 23.9L95 23.9L95 33.1L101.7 33.1L101.7 5.2ZM84.4 5.2M63.7 11.3L75.1 11.3L75.1 23.9L63.7 23.9ZM81.9 30.1L81.9 5.2L56.9 5.2L56.9 30.1ZM81.9 30.1M173.2 22C173.2 17.5 176.3 13.9 180.1 13.9C183.9 13.9 187 17.5 187 22C187 26.5 183.9 30.1 180.1 30.1C176.3 30.1 173.2 26.5 173.2 22M202.5 4.3L202.5 43.1C200.7 43.6 196.7 44.4 190.4 44.4L183.7 44.4L183.7 36.1C189.9 34.5 194 28.8 194 22C194 17.8 192.4 14 189.7 11.3L195.6 11.3L195.6 5.2L183.6 5.2L183.6-0L176.4-0L176.4 5.2L164.6 5.2L164.6 11.3L170.6 11.3C167.8 14 166.2 17.8 166.2 22C166.2 28.8 170.3 34.5 176.5 36.1L176.5 44.4L164.6 44.4L164.6 50.6L190.6 50.6C196.7 50.6 200.7 49.7 202.5 49.2L202.5 56.6L209.3 56.6L209.3 4.3ZM202.5 4.3';
const WORDMARK_DENOMINATION = 'M121.1 11.1L121.1 3.1L97.1 3.1L97.1 6.7L117.1 6.7L117.1 11.3C117.1 12.8 116.8 14 116.5 14.8L108.1 14.8L108.1 9.9L104 9.9L104 14.8L95.1 14.8L95.1 18.5L123.1 18.5L123.1 14.8L120.5 14.8C120.8 13.9 121.1 12.6 121.1 11.1M80.5 31.2C77.9 31.2 76.2 29.3 76.2 27C76.2 24.7 77.9 22.8 80.5 22.8C83 22.8 84.8 24.7 84.8 27C84.8 29.3 83 31.2 80.5 31.2M80.5 19.1C75.4 19.1 71.9 22.6 71.9 27C71.9 31.3 75.4 34.9 80.5 34.9C85.6 34.9 89.1 31.3 89.1 27C89.1 22.6 85.6 19.1 80.5 19.1M109.1 31.2C106.6 31.2 104.8 29.3 104.8 27C104.8 24.7 106.6 22.8 109.1 22.8C111.7 22.8 113.4 24.7 113.4 27C113.4 29.3 111.7 31.2 109.1 31.2M109.1 19.1C104 19.1 100.5 22.6 100.5 27C100.5 31.3 104 34.9 109.1 34.9C114.2 34.9 117.8 31.3 117.8 27C117.8 22.6 114.2 19.1 109.1 19.1M79.7 3.1L79.7 6.7L86.8 6.7L86.8 19.3L90.8 19.3L90.8 3.1ZM79.7 3.1M14.9 3.1L14.9 23.1C14 23.5 12.2 23.9 8.5 23.9L4 23.9L4 6.7L11.1 6.7L11.1 3.1L0 3.1L0 27.5L8.6 27.5C12.2 27.5 14 27.1 14.9 26.8L14.9 33.6L18.9 33.6L18.9 6.7L22 6.7L22 33.6L26 33.6L26 3.1ZM14.9 3.1M79.1 18.2L80.7 14.9C73.3 11.7 73.2 6 73.2 4.4L73.2 2.5L69 2.5L69 4.4C69 6.1 69 11.5 61.4 14.9L63 18.2C67.4 16.3 69.9 13.7 71.1 11.7C72.3 13.7 74.7 16.3 79.1 18.2M51.9 3.1L51.9 24.6L55.9 24.6L55.9 6.7L61.2 6.7L61.2 3.1ZM51.9 3.1M37.5 22.7L33.5 22.7L33.5 33.5L56.4 33.5L56.4 29.8L37.5 29.8ZM37.5 22.7M39.4 16.7C37.3 16.7 35.5 14.8 35.5 12.5C35.5 10.1 37.3 8.2 39.4 8.2C41.6 8.2 43.3 10.1 43.3 12.5C43.3 14.8 41.6 16.7 39.4 16.7M31.4 12.5C31.4 16.7 34.7 20.1 39.4 20.1C44.1 20.1 47.4 16.7 47.4 12.5C47.4 10.2 46.5 8.1 44.8 6.7L48.4 6.7L48.4 3.1L41.5 3.1L41.5 0L37.3 0L37.3 3.1L30.5 3.1L30.5 6.7L34 6.7C32.4 8.1 31.4 10.2 31.4 12.5M133.2 12.8C133.2 10.6 134.8 8.8 136.9 8.8C138.9 8.8 140.6 10.6 140.6 12.8C140.6 15 138.9 16.8 136.9 16.8C134.8 16.8 133.2 15 133.2 12.8M150.2 2.6L150.2 23.1C149.1 23.4 146.7 23.9 143 23.9L139 23.9L139 20.1C142.4 19.2 144.7 16.3 144.7 12.8C144.7 10.3 143.5 8.1 141.7 6.7L146.1 6.7L146.1 3.1L138.9 3.1L138.9 0L134.7 0L134.7 3.1L127.6 3.1L127.6 6.7L132.1 6.7C130.2 8.1 129.1 10.3 129.1 12.8C129.1 16.3 131.3 19.2 134.8 20.1L134.8 23.9L127.7 23.9L127.7 27.5L143.1 27.5C146.7 27.5 149.1 27.1 150.2 26.8L150.2 33.6L154.2 33.6L154.2 2.6ZM150.2 2.6';

function shieldSVG(colors = SHIELD_COLORS) {
    const marks = field => Object.values(SHIELD_SYMBOLS).filter(m => m.color === field).map(m => m.d).join('');
    return `<svg class="brand-shield" viewBox="0 0 100.1 119.8" aria-hidden="true" focusable="false">${
        Object.entries(SHIELD_FIELDS).map(([key, d]) => `<path style="fill:${colors[key]}" d="${d}"/>`).join('')
    }<path fill="${colors.onRed || '#fff'}" d="${marks('red')}"/><path fill="${colors.onGreen || '#fff'}" d="${marks('green')}"/></svg>`;
}

// 오늘 절기의 방패 색. 어느 나라에서 열어도 서울 날짜로 고르고, 계산하지 못하면 기본형을 쓴다
/* 한국 날짜의 연·월·일을 담은 Date. 해외에서 열어도 주일·절기·「오늘」이 서로 맞는다(2026-12-27) */
function seoulToday(now = new Date()) {
    const t = new Date(now.getTime() + 9 * 3600000);
    return new Date(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
}

function seasonShieldColors(now = new Date()) {
    try {
        const t = new Date(now.getTime() + 9 * 3600000);   // 한국 시간은 늘 UTC+9
        if (Number.isNaN(t.getTime())) return SHIELD_COLORS;
        const seoul = new Date(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
        const { key, dayColorName } = LiturgicalCalendar.compute(seoul);
        // 연중 시기라도 전례색이 백색인 주일(주의 세례·삼위일체·왕이신 그리스도)은 금색이다
        return dayColorName === '백색' ? SHIELD_GOLD : SEASON_SHIELDS[key] || SHIELD_COLORS;
    } catch {
        return SHIELD_COLORS;
    }
}

function shieldSymbolSVG(key) {
    const { color, box, d } = SHIELD_SYMBOLS[key];
    return `<svg class="logo-symbol" viewBox="${box}" style="--chip:${SHIELD_COLORS[color]}" aria-hidden="true" focusable="false"><path fill="#fff" d="${d}"/></svg>`;
}

function wordmarkSVG(part) {
    return part === 'name'
        ? `<svg class="brand-name" viewBox="0 0 209.3 58.7" aria-hidden="true" focusable="false"><path fill="currentColor" d="${WORDMARK_NAME}"/></svg>`
        : `<svg class="brand-denomination" viewBox="0 0 154.2 34.9" aria-hidden="true" focusable="false"><path fill="currentColor" d="${WORDMARK_DENOMINATION}"/></svg>`;
}

// 영어 화면인지. <head> 첫 스크립트가 localStorage gm-lang을 보고 정한다. 문장은 i18n-en.js가 바꾼다
const isEnglish = () => typeof document !== 'undefined' && document.documentElement?.lang === 'en';

// 머리글용 글자. BI 도안을 쓰되 배열은 홈페이지용이다(2026-12-31 사용자 지시, 교회 소개는 문서 배열).
// 한국어 화면: 「대한성공회」와 「광명교회」를 같은 크기로 한 줄에 놓고, 연한 영문을 같은 폭으로 위에 둔다
// viewBox 아래에는 여유를 둔다. 글자 끝에 딱 맞추면 크롬 110%처럼 크기가 소수로 떨어질 때 맨 아랫줄이 잘린다
// 영어 화면: BI 영문 로고타입 두 줄
function headerWordmarkSVG() {
    const [height, name] = isEnglish()
        ? [61, `<path d="${WORDMARK_EN_NAME}" transform="translate(0 30.5)"/>`]
        : [94, `<path d="${WORDMARK_DENOMINATION}" transform="translate(0 33) scale(1.682)"/><path d="${WORDMARK_NAME}" transform="translate(281.7 33)"/>`];
    return `<svg class="brand-wordmark" width="167" height="${Math.round(167 * height / 491)}" viewBox="0 0 491 ${height}" fill="currentColor" aria-hidden="true" focusable="false">${name}<path class="brand-wordmark-sub" d="${WORDMARK_EN_DENOMINATION}"/></svg>`;
}

function brandLockup() {
    return `
        <span class="nav-logo-mark" aria-hidden="true">${shieldSVG(seasonShieldColors())}</span>
        <span class="nav-logo-text" aria-hidden="true">${headerWordmarkSVG()}</span>
    `;
}

/* 아이콘 팩 — images/icons.svg 심볼. 스프라이트 캐시는 app.js와 같은 ?v=로 함께 갱신한다 */
let iconSprite = null;
function icon(name) {
    if (!/^[a-z][a-z-]*$/.test(name || '')) return name || '';
    if (iconSprite === null) {
        const s = typeof document !== 'undefined' && document.querySelector?.('script[src*="app.js"]');
        const v = s && s.getAttribute('src').match(/\?v=([\w-]+)/);
        iconSprite = 'images/icons.svg' + (v ? `?v=${v[1]}` : '');
    }
    return `<svg class="ico" aria-hidden="true" focusable="false"><use href="${iconSprite}#${name}"/></svg>`;
}

// 사용자가 모션 최소화를 요청했는지 — 프로그램적 부드러운 스크롤을 즉시 이동으로 대체 (WCAG 2.3.3)
function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function scrollBehavior() {
    // 설교 원고는 「목차」 창과 「맨 위로」도 미끄러지지 않는다
    return prefersReducedMotion() || document.querySelector('.sermon-reading') ? 'auto' : 'smooth';
}

/* ── MapHelper ───────────────────────────────────────────── */
const MapHelper = {
    // 네이버/카카오 iframe은 X-Frame-Options로 임베드 차단 → Google Maps output=embed 사용.
    // API 키 불필요, 다크/라이트·모바일/PC 모두 정상 동작.
    // q= 에 도로명 주소 문자열을 사용: Google 지오코딩이 한국 도로명 주소로 정확한 위치 핀 지정.
    // 길찾기는 info.mapQuery로 검색한다. 교회 이름이면 지도 회사에 등록된 자리로 가므로, 옮기는 날에는 주소로 바꾼다.
    get naverUrl() { return this.naverSearch(CHURCH_DATA.info.mapQuery); },
    get kakaoUrl() { return `https://map.kakao.com/link/search/${encodeURIComponent(CHURCH_DATA.info.mapQuery)}`; },
    naverSearch(query) { return `https://map.naver.com/p/search/${encodeURIComponent(query)}`; },

    _embedSrc() {
        const addr = encodeURIComponent(CHURCH_DATA.info.address);
        return `https://www.google.com/maps?q=${addr}&z=17&hl=ko&output=embed`;
    },

    async copyAddr(btn) {
        const addr = btn.dataset.copy;
        if (!addr || btn.disabled) return;
        const prev = btn.dataset.copyLabel || btn.textContent;
        btn.dataset.copyLabel = prev;
        btn.disabled = true;
        const ui = CHURCH_DATA.ui[btn.dataset.copyKind === 'account' ? 'copyAccount' : 'copyAddress'];
        const scope = btn.closest('.map-card, .bank-card');
        let status = scope.querySelector('[role="status"]');
        if (!status) {
            status = document.createElement('p');
            status.className = 'map-copy-status';
            status.setAttribute('role', 'status');
            btn.closest('.map-card-addr').append(status);
        }
        status.textContent = "";
        try {
            await navigator.clipboard.writeText(addr);
            btn.textContent = ui.success;
            status.textContent = ui.success;
        } catch (_) {
            // 복사 권한이 없는 브라우저에서도 주소를 직접 복사할 수 있게 한다.
            const text = btn.parentElement.querySelector('.map-addr-text, .account-number');
            const range = document.createRange();
            range.selectNodeContents(text);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            status.textContent = ui.failure;
        } finally {
            btn.disabled = false;
            setTimeout(() => { btn.textContent = prev; }, 1800);
        }
    },

    html() {
        const addr = CHURCH_DATA.info.address;
        const jibun = CHURCH_DATA.info.addressJibun;
        return `
            <div class="map-card">
                <div class="map-card-addr">
                    <div class="map-addr-row">
                        <span class="map-addr-tag">도로명</span>
                        <span class="map-addr-text">${addr}</span>
                    </div>
                    <div class="map-addr-row">
                        <span class="map-addr-tag">지번</span>
                        <span class="map-addr-text">${jibun}</span>
                    </div>
                </div>
                <div class="map-actions">
                    <a href="${this.naverUrl}" target="_blank" rel="noopener" class="map-btn map-btn--naver">
                        <span class="map-btn-mark map-btn-mark--naver">N</span>
                        <span class="map-btn-label">네이버 길찾기</span>
                    </a>
                    <a href="${this.kakaoUrl}" target="_blank" rel="noopener" class="map-btn map-btn--kakao">
                        <span class="map-btn-mark map-btn-mark--kakao">K</span>
                        <span class="map-btn-label">카카오 길찾기</span>
                    </a>
                </div>
                <div class="map-preview">
                    <iframe class="map-embed" src="${this._embedSrc()}" title="대한성공회 광명교회 위치 — Google 지도" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
                </div>
            </div>
        `;
    }
};

/* ── NavRenderer ─────────────────────────────────────────── */
const NavRenderer = {
    _currentPage() {
        const path = window.location.pathname.split('/').pop();
        if (/^sermon-\d{4}-\d{2}-\d{2}\.html$/.test(path)) return 'sermons.html';
        return path === '' ? 'index.html' : path;
    },

    render() {
        const nav = document.getElementById('main-nav');
        if (!nav) return;

        const currentPage = this._currentPage();
        const currentHash = window.location.hash.replace('#', '');

        // active 우선순위: 페이지+해시 완전 일치 > 하위 메뉴 hash 일치 > 해시 없는 페이지 일치(fallback)
        const activeHref = this._resolveActiveHref(currentPage, currentHash);

        const items = CHURCH_DATA.navigation.map((item, index) => {
            const isActive = item.href === activeHref;
            // 하위 메뉴는 모두 드롭다운에 보인다. 하위 메뉴가 없으면 화살표도 두지 않는다.
            const subs = item.items || [];
            const link = `<a href="${item.href}" class="nav-link${isActive ? ' active' : ''}"${isActive ? ' aria-current="page"' : ''}>${item.label}</a>`;
            if (!subs.length) return `<li class="nav-item">${link}</li>`;
            return `
            <li class="nav-item has-dropdown">
                ${link}
                <button class="nav-chevron" aria-label="${item.label} 하위 메뉴" aria-expanded="false" aria-controls="nav-submenu-${index}">
                    <svg viewBox="0 0 10 6" width="10" height="6" aria-hidden="true"><path d="M1 1l4 4 4-4" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </button>
                <ul class="dropdown" id="nav-submenu-${index}">
                    ${subs.map(sub =>
                        `<li><a href="${sub.href}">${sub.label}${sub.badge ? ` <span class="nav-badge">${sub.badge}</span>` : ''}</a></li>`
                    ).join('')}
                </ul>
            </li>
        `;
        }).join('');

        // PC 전체 메뉴: 어느 상위 메뉴에 머물러도 여섯 묶음이 한 판에 펼쳐진다(2026-12-12 사용자 확정, 발도르프 시안).
        // 휴대폰은 기존 펼침 목록(.dropdown)을 그대로 쓴다.
        const mega = CHURCH_DATA.navigation.map(item => `
            <div class="nav-mega-col">
                <a href="${item.href}" class="nav-mega-head${item.href === activeHref ? ' active' : ''}">${item.label}</a>
                ${(item.items || []).length ? `<ul>${item.items.map(sub => `<li><a href="${sub.href}"${sub.href === currentPage ? ' class="is-current"' : ''}>${sub.label}</a></li>`).join('')}</ul>` : ''}
            </div>`).join('');

        nav.innerHTML = `
            <div class="container nav-inner">
                <a href="index.html" class="nav-logo" aria-label="${CHURCH_DATA.info.name}">
                    ${brandLockup()}
                    <span class="nav-page-title" aria-hidden="true"></span>
                </a>
                <ul class="nav-menu" id="nav-menu">${items}</ul>
                <div class="nav-actions">
                    <button class="nav-lang" data-lang-toggle type="button" translate="no" lang="${isEnglish() ? 'ko' : 'en'}"${isEnglish() ? '' : ' aria-label="English (EN)"'}>${isEnglish() ? '한국어' : 'EN'}</button>
                    <button class="nav-menu-trigger" id="nav-menu-trigger" aria-label="전체 메뉴 보기 및 검색" aria-haspopup="dialog">
                        <svg class="icon-search" viewBox="0 0 16 16" width="17" height="17" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="6.45" cy="6.45" r="5.85" stroke-width="1.2"/><path d="M10.9 10.9l4.25 4.25" stroke-width="1.7"/></g></svg>
                        <svg class="icon-menu" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M2 5h18M2 12h18M2 19h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
                    </button>
                    <button class="nav-toggle" id="nav-toggle" aria-label="메뉴 열기" aria-expanded="false" aria-controls="nav-menu">
                        <span></span><span></span><span></span>
                    </button>
                </div>
            </div>
            <div class="nav-mega" id="nav-mega"><div class="container nav-mega-inner">${mega}</div></div>
        `;

        this._bindEvents();
    },

    // 쪽 안 목차가 머리글과 한 덩어리가 될 때, 손으로 스크롤하면 서서히 바뀌고 뒤로 가기·쪽 바꾸기에서는 곧바로 제 색으로 선다
    syncBar() {
        const header = document.querySelector('.nav-header');
        if (!header) return;
        header.classList.toggle('bar-instant', !UserScroll.active);
    },

    // 휴대폰 맨 윗줄(시계 자리)은 상단바가 아니라 쪽 바탕(style.css --white)과 같은 색이다(2026-12-31 사용자 지시, 애플 참고)
    syncBarColor() {
        const color = document.documentElement.dataset.theme === 'dark' ? '#1e1e1e' : '#ffffff';
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta && meta.content !== color) meta.content = color;
    },

    // 화면 모드 단추는 머리글이 아니라 전체 메뉴 창 안에 있다(2026-12-24 사용자 지시). MenuOverlay가 창을 만든 뒤 부른다.
    // 화면 모드: 기본은 밝은 화면이고 시스템 설정을 따르지 않는다(2026-12-07 사용자 지시 「네이버 앱처럼」).
    // 단추로 고른 값만 저장하고, 각 페이지 <head> 첫 스크립트가 그려지기 전에 다시 붙인다.
    _bindTheme() {
        const btn = document.getElementById('nav-theme-toggle');
        if (!btn) return;
        const root = document.documentElement;
        const sync = () => {
            const dark = root.dataset.theme === 'dark';
            btn.querySelector('.nav-theme-label').textContent = dark ? '라이트 모드' : '다크 모드';
            this.syncBarColor();
        };
        sync();
        btn.addEventListener('click', () => {
            const dark = root.dataset.theme !== 'dark';
            // 바꾸는 순간에는 색 전환 효과를 끈다. 머리글 바탕이 0.3초 늦게 바뀌면 글자가 잠깐 안 보인다
            root.classList.add('theme-switching');
            requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
            if (dark) root.dataset.theme = 'dark';
            else delete root.dataset.theme;
            try { dark ? localStorage.setItem('gm-theme', 'dark') : localStorage.removeItem('gm-theme'); } catch (e) { /* 저장소 차단 시 이번 페이지만 */ }
            sync();
        });
    },

    // 영어·한국어 전환(2026-12-31 사용자 지시). 고른 값을 저장하고 쪽을 새로 읽는다
    _bindLang() {
        // 메뉴바(PC)·전체 메뉴·푸터의 단추가 모두 같은 일을 한다. 푸터는 쪽마다 다시 그리므로 문서에서 받는다
        document.addEventListener('click', e => {
            if (!e.target.closest?.('[data-lang-toggle]')) return;
            try { isEnglish() ? localStorage.removeItem('gm-lang') : localStorage.setItem('gm-lang', 'en'); } catch (e) { return; /* 저장소 차단 */ }
            // 주소에 ?lang=이 남아 있으면 새로 읽을 때 되돌아가므로 뺀다
            const url = new URL(location.href);
            if (!url.searchParams.has('lang')) return location.reload();
            url.searchParams.delete('lang');
            location.replace(url.href);
        });
    },

    _bindEvents() {
        const header = document.querySelector('.nav-header');
        const toggle = document.getElementById('nav-toggle');
        const menu   = document.getElementById('nav-menu');
        if (!toggle || !menu) return;
        const firstLink = menu.querySelector('.nav-link');

        const closeMenu = () => {
            menu.classList.remove('open');
            toggle.setAttribute('aria-expanded', false);
            toggle.setAttribute('aria-label', '메뉴 열기');
            menu.querySelectorAll('.nav-item.mobile-open').forEach(item => {
                item.classList.remove('mobile-open');
                const btn = item.querySelector('.nav-chevron');
                if (btn) btn.setAttribute('aria-expanded', false);
            });
        };

        if (header) {
            window.addEventListener('scroll', () => {
                this.syncBar();
            }, { passive: true });
        }

        // 모바일에서 열었던 메뉴가 데스크톱 전환 후 다시 나타나는 것을 막는다.
        window.matchMedia('(max-width: 768px)').addEventListener('change', closeMenu);

        toggle.addEventListener('click', (e) => {
            e.stopPropagation();
            if (menu.classList.contains('open')) {
                closeMenu();
            } else {
                menu.classList.add('open');
                toggle.setAttribute('aria-expanded', true);
                toggle.setAttribute('aria-label', '메뉴 닫기');
                firstLink?.focus();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (!menu.classList.contains('open')) return;
            const backFromFirstLink = e.key === 'Tab' && e.shiftKey && e.target === firstLink;
            if (e.key !== 'Escape' && !backFromFirstLink) return;
            if (backFromFirstLink) e.preventDefault();
            closeMenu();
            toggle.focus();
        });

        menu.addEventListener('focusout', (e) => {
            if (e.relatedTarget && e.relatedTarget !== toggle && !menu.contains(e.relatedTarget)) closeMenu();
        });

        menu.querySelectorAll('.nav-chevron').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const item = btn.closest('.nav-item');
                const isOpen = item.classList.toggle('mobile-open');
                btn.setAttribute('aria-expanded', isOpen);
                menu.querySelectorAll('.nav-item').forEach(other => {
                    if (other !== item) {
                        other.classList.remove('mobile-open');
                        const otherBtn = other.querySelector('.nav-chevron');
                        if (otherBtn) otherBtn.setAttribute('aria-expanded', false);
                    }
                });
            });
        });

        const handleAnchorClick = (e, a) => {
            const href = a.getAttribute('href') || '';
            closeMenu();
            if (!href.includes('#')) return;
            const [page, hash] = href.split('#');
            const currentPage = window.location.pathname.split('/').pop() || 'index.html';
            const samePage = (page === '' || page === currentPage);
            if (samePage && hash) {
                e.preventDefault();
                if (window.location.hash !== '#' + hash) {
                    history.pushState(null, '', '#' + hash);
                }
                NavRenderer._updateActive();
                App._scrollToHash('#' + hash, { focus: true });
            }
        };

        menu.querySelectorAll('.nav-link').forEach(a => {
            a.addEventListener('click', (e) => handleAnchorClick(e, a));
        });

        menu.querySelectorAll('.dropdown a').forEach(a => {
            a.addEventListener('click', (e) => handleAnchorClick(e, a));
        });

        // PC 전체 메뉴: 0.15초 머물 때만 열고(스치기만 해도 첫 화면을 가리지 않게), 머리글을 벗어나면 0.2초 뒤 닫는다.
        const mega = document.getElementById('nav-mega');
        if (header && mega) {
            const pc = window.matchMedia('(min-width: 769px)');
            let timer;
            const setMega = (open, delay = 0) => {
                clearTimeout(timer);
                timer = setTimeout(() => header.classList.toggle('mega-open', open && pc.matches), delay);
            };
            menu.addEventListener('mouseenter', () => setMega(true, 150));
            header.addEventListener('mouseleave', () => setMega(false, 200));
            mega.addEventListener('mouseenter', () => clearTimeout(timer));
            // 스치듯 바로 누르면 본문만 바뀐 뒤에 예약된 메뉴가 열려 새 본문을 덮었다(2026-12-31)
            [menu, mega].forEach(el => el.addEventListener('click', () => setMega(false)));
            [menu, mega].forEach(el => {
                el.addEventListener('focusin', () => setMega(true));
                el.addEventListener('focusout', (e) => {
                    if (!menu.contains(e.relatedTarget) && !mega.contains(e.relatedTarget)) setMega(false);
                });
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && header.classList.contains('mega-open')) setMega(false);
            });
            pc.addEventListener('change', () => setMega(false));
            mega.querySelectorAll('a').forEach(a => a.addEventListener('click', (e) => {
                setMega(false);
                handleAnchorClick(e, a);
            }));
        }

        document.addEventListener('click', (e) => {
            if (!menu.contains(e.target) && !toggle.contains(e.target)) {
                closeMenu();
            }
        });

        // hashchange(브라우저 뒤로/앞으로)에서도 active 갱신
        window.addEventListener('hashchange', () => NavRenderer._updateActive());
    },

    // active href 결정: top-level 완전 일치 > 하위 메뉴 hash 일치 > page-only fallback > 하위 페이지 일치
    _resolveActiveHref(currentPage, currentHash) {
        let fallback = null;
        let subPageFallback = null;
        for (const item of CHURCH_DATA.navigation) {
            const [itemPage, itemHash] = item.href.split('#');
            if (itemPage === currentPage) {
                if (itemHash && itemHash === currentHash) return item.href;
                if (currentHash && item.items) {
                    const subMatch = item.items.some(sub => sub.href.split('#')[1] === currentHash);
                    if (subMatch) return item.href;
                }
                if (!itemHash && !fallback) fallback = item.href;
            } else if (!subPageFallback && item.items) {
                // 하위 메뉴에 현재 페이지가 있으면 상위 메뉴를 active로
                const subPageMatch = item.items.some(sub => sub.href.split('#')[0] === currentPage);
                if (subPageMatch) subPageFallback = item.href;
            }
        }
        return fallback || subPageFallback;
    },

    // nav 전체 재렌더 없이 active 클래스만 갱신
    _updateActive() {
        const currentPage = this._currentPage();
        const currentHash = window.location.hash.replace('#', '');
        const activeHref = this._resolveActiveHref(currentPage, currentHash);
        document.querySelectorAll('#nav-menu .nav-link').forEach(a => {
            const isActive = a.getAttribute('href') === activeHref;
            a.classList.toggle('active', isActive);
            if (isActive) a.setAttribute('aria-current', 'page');
            else a.removeAttribute('aria-current');
        });
        document.querySelectorAll('#nav-mega .nav-mega-head').forEach(a =>
            a.classList.toggle('active', a.getAttribute('href') === activeHref));
        // 펼친 메뉴에서도 지금 보는 하위 쪽을 굵은 글자로 알린다(2026-12-29)
        document.querySelectorAll('#nav-mega li a').forEach(a =>
            a.classList.toggle('is-current', a.getAttribute('href') === currentPage));
    }
};

/* ── FooterRenderer ──────────────────────────────────────── */
// 정적 HTML의 연락처는 data.js(info)에서 채운다 — 번호·주소를 한 곳에서만 고치기 위함
const ContactBinder = {
    render() {
        const info = CHURCH_DATA.info;
        document.querySelectorAll('[data-contact]').forEach(el => {
            const kind = el.dataset.contact;
            if (kind === 'email') el.setAttribute('href', `mailto:${info.email}`);
            if (kind === 'phone') el.setAttribute('href', `tel:${info.phone}`);
            const target = el.querySelector('[data-contact-text]') || el;
            if (kind === 'both') {   // 전화·이메일을 함께 적는 자리도 각각 눌러 걸고 보낼 수 있게(2026-12-08)
                target.innerHTML = `<a href="tel:${info.phone}" class="link-plain">${info.phone}</a> / <a href="mailto:${info.email}" class="link-plain">${info.email}</a>`;
                return;
            }
            target.textContent = kind === 'email' ? info.email : info.phone;
        });
    }
};

const FooterRenderer = {
    render() {
        const footer = document.getElementById('main-footer');
        if (!footer) return;
        const { info, sns, worship } = CHURCH_DATA;
        const resources = worship.resources || [];
        const newWindow = '<span class="sr-only">(새 창)</span>';
        footer.innerHTML = `
            <div class="container">
                <div class="footer-inner">
                    <div class="footer-col">
                        <h2>${info.name}</h2>
                        <p class="footer-brand-slogan">${info.slogan}</p>
                    </div>
                    <div class="footer-col">
                        <h2>위치와 문의</h2>
                        <div class="footer-info-row">
                            <span class="footer-info-label">주소</span>
                            <a href="${MapHelper.naverUrl}" target="_blank" rel="noopener" class="footer-info-link footer-addr-link">${info.addressShort}${newWindow}</a>
                        </div>
                        <div class="footer-info-row">
                            <span class="footer-info-label">전화</span>
                            <a href="tel:${info.phone}" class="footer-info-link footer-addr-link">${info.phone}</a>
                        </div>
                    </div>
                    <div class="footer-col">
                        <h2>예배 자료</h2>
                        <div class="footer-links">
                            ${resources.map(r => `<a href="${r.url}" target="_blank" rel="noopener" class="footer-ext-link">${r.title}${newWindow}</a>`).join('')}
                        </div>
                    </div>
                    <div class="footer-col">
                        <h2>채널</h2>
                        <div class="footer-links">
                            <a href="${sns.youtube}" target="_blank" rel="noopener" class="footer-ext-link">유튜브${newWindow}</a>
                            <a href="${sns.instagram}" target="_blank" rel="noopener" class="footer-ext-link">인스타그램${newWindow}</a>
                            <a href="${sns['naver blog']}" target="_blank" rel="noopener" class="footer-ext-link">네이버 블로그${newWindow}</a>
                        </div>
                    </div>
                </div>
                <div class="footer-bottom">
                    <span>© ${new Date().getFullYear()} ${info.name}<span class="footer-visitors" id="footer-visitors" hidden></span></span>
                    <nav class="footer-bottom-links" aria-label="하단 안내">
                        <a href="giving.html" class="footer-privacy-link">헌금 안내</a>
                        <a href="privacy.html" class="footer-privacy-link">개인정보 처리방침</a>
                        <button class="footer-privacy-link footer-lang" data-lang-toggle type="button" translate="no" lang="${isEnglish() ? 'ko' : 'en'}">${isEnglish() ? '한국어' : 'English'}</button>
                    </nav>
                </div>
            </div>
        `;
    }
};

/* ── Analytics ───────────────────────────────────────────── */
// Cloudflare Web Analytics 비콘을 주소별 토큰으로 넣는다(쿠키 없음, 개인 식별 없음). 실패해도 화면에 영향 없음.
const Analytics = {
    init() {
        const cfg = CHURCH_DATA.analytics;
        if (!cfg || document.querySelector('script[data-cf-beacon]')) return;
        const token = (cfg.tokens || {})[location.hostname];
        if (!token) return;
        const s = document.createElement('script');
        s.defer = true;
        s.src = cfg.beaconSrc;
        s.setAttribute('data-cf-beacon', JSON.stringify({ token }));
        document.head.appendChild(s);
    }
};

/* ── VisitorCounter ──────────────────────────────────────── */
// 브라우저당 하루 1회만 집계(localStorage). 실패하면 표시를 숨겨 푸터가 깨지지 않게 한다.
const VisitorCounter = {
    _kstDate() {
        const kst = new Date(Date.now() + 9 * 3600 * 1000);
        return kst.toISOString().slice(0, 10).replace(/-/g, '');
    },
    async _call(cfg, action, key) {
        const res = await fetch(`${cfg.endpoint}/${action}/${cfg.namespace}/${key}`);
        if (res.status === 404) return 0;   // 아직 한 번도 집계되지 않은 날
        if (!res.ok) throw new Error(res.status);
        return (await res.json()).value || 0;
    },
    async render() {
        const el = document.getElementById('footer-visitors');
        const base = CHURCH_DATA.visitorCounter;
        if (!el || !base) return;
        // 공식 주소만 공식 네임스페이스에 집계하고, 개발·미리보기 방문은 별도 네임스페이스로 분리한다.
        const isOfficial = (base.officialHosts || []).includes(location.hostname);
        const cfg = { ...base, namespace: isOfficial ? base.namespace : (base.devNamespace || `${base.namespace}-dev`) };
        const today = this._kstDate();
        let counted = false;
        try { counted = localStorage.getItem('gm-visit-day') === today; } catch (e) { /* 저장소 차단 시 매번 집계 */ }
        const action = counted ? 'get' : 'hit';
        try {
            const [total, day] = await Promise.all([
                this._call(cfg, action, 'total'),
                this._call(cfg, action, `day-${today}`)
            ]);
            if (!counted) { try { localStorage.setItem('gm-visit-day', today); } catch (e) { /* 무시 */ } }
            const n = v => v.toLocaleString('ko-KR');
            el.textContent = `오늘 방문 ${n(day)}회 · 누적 방문 ${n(total + (cfg.baseline || 0))}회`;
            // 사람 수가 아닌 브라우저별 하루 1회 접속 횟수의 추정치임을 명확히 안내한다.
            el.title = '브라우저 기준 방문 횟수입니다. 같은 사람이 다른 기기·브라우저로 접속하면 중복 집계될 수 있습니다.';
            el.setAttribute('aria-label', `${el.textContent}. ${el.title}`);
            el.hidden = false;
        } catch (e) {
            el.hidden = true;
        }
    }
};

/* ── IndexRenderer ───────────────────────────────────────── */
const IndexRenderer = {
    render() {
        if (!document.getElementById('hero-title')) return;
        this._hero();
        this._about();
        this._worship();
        this._sermon();
        this._header('home-explore-header', CHURCH_DATA.home.explore);
        const links = document.getElementById('home-end-links');
        if (links) links.innerHTML = CHURCH_DATA.home.endLinks.map(link => `
            <li class="home-end-tile"><a href="${link.href}">
                <span class="home-end-icon">${icon(link.icon)}</span>
                <span class="home-end-label">${link.label}</span>
            </a></li>
        `).join('');
    },

    // 강연(kind)을 뺀 최근 주일 설교 n편(날짜 늦은 순). data.js의 순서에 기대지 않는다
    _latestSermons(items, n) {
        return items.filter(item => !item.kind).sort((a, b) => b.date.localeCompare(a.date)).slice(0, n);
    },
    _latestSermon(items) {
        return this._latestSermons(items, 1)[0];
    },

    // 두 편을 그리고, 좁은 화면은 CSS로 첫 편만 보인다. 넓은 화면(960px~)은 두 편을 나란히(2026-12-08 사용자 지시)
    _sermon() {
        const el = document.getElementById('recent-sermon-content');
        if (!el) return;
        const text = CHURCH_DATA.home.sermon;
        const items = this._latestSermons(CHURCH_DATA.sermons.items, 2);
        el.closest('section').hidden = !items.length;
        if (!items.length) return;
        this._header('recent-sermon-header', text, 'sermons.html');
        el.innerHTML = `
            <ul class="home-worship-list home-sermon-list">
                ${items.map(item => `
                <li><a href="sermon-${item.pageId}.html">
                    <span class="home-worship-row"><strong>${item.title}</strong></span>
                    <span class="home-worship-summary">${SermonsRenderer._dateLabel(item.date)} · ${item.preacher}</span>
                </a></li>`).join('')}
            </ul>
        `;
    },

    // 제목 왼쪽, 그 구역의 자세한 쪽으로 가는 글자 링크 오른쪽(2026-12-25)
    _header(id, { title, sub, more }, href) {
        const el = document.getElementById(id);
        if (!el) return;
        el.innerHTML = `
            <h2 class="section-title" id="${id}-title">${title}</h2>
            ${href ? `<a class="home-more-link" href="${href}">${more}</a>` : ''}
            ${sub ? `<p class="section-sub">${sub}</p>` : ''}
        `;
    },

    _hero() {
        const { slogan, vision } = CHURCH_DATA.info;

        const title = document.getElementById('hero-title');
        const sub   = document.getElementById('hero-sub');

        // 제목은 두 줄로 나눠 앞줄은 가늘게, 뒷줄은 굵게 쓴다(2026-12-12 사용자 확정)
        if (title) {
            const words = slogan.split(' ');
            const mid = Math.ceil(words.length / 2);
            title.innerHTML = `<span class="hero-title-lead">${words.slice(0, mid).join(' ')}</span> <span class="hero-title-key">${words.slice(mid).join(' ')}</span>`;
        }
        if (sub)   sub.textContent   = vision;
        this._visit();
        this._heroNotice();
        this._imageNote();
    },

    // 성탄처럼 주일이 아닌 날의 예배는 첫 화면 버튼 바로 아래 한 줄로도 알린다. 날짜에 따라 바뀌므로 정적 HTML에는 넣지 않는다(2026-12-22)
    _heroNotice() {
        const el = document.getElementById('hero-notice');
        if (!el) return;
        const { noticeTitle, notices } = CHURCH_DATA.home.worship;
        const active = this._heroNotices(notices);
        el.innerHTML = active.length ? `
            <a class="home-hero-notice" href="${active[0].href}">
                <strong>${active[0].hero || noticeTitle}</strong>
                <span>${active.map(n => `<span class="nowrap">${n.when}</span>`).join(' · ')}</span>
            </a>` : '';
    },

    // 그림은 새 성당인데 옮기기 전까지는 지금 성당에서 예배하므로, 그림 바로 아래에 언제부터인지 밝힌다(2026-12-24).
    // 버튼 아래 한 줄이 이미 이전 날짜를 알리는 동안에는 날짜를 되풀이하지 않는다.
    _imageNote() {
        const el = document.getElementById('hero-image-note');
        if (!el) return;
        const { move } = CHURCH_DATA.visit;
        const href = 'visit.html#new-church';
        const told = this._activeNotices(CHURCH_DATA.home.worship.notices)[0]?.href === href;
        el.innerHTML = move ? `<a class="home-hero-image-note" href="${href}">${move.imageNote}${told ? '' : ` · <span class="nowrap">${move.linkWhen}</span>`}</a>` : '';
    },

    // 처음 온 사람이 먼저 찾는 예배 시각과 두 갈래 길을 첫 화면에 둔다. 주소는 「오시는 길」과 푸터에 있다(2026-12-05)
    _visit() {
        const el = document.getElementById('hero-visit');
        if (!el) return;
        const home = CHURCH_DATA.home;
        const main = CHURCH_DATA.worship.main[0];
        const latest = CHURCH_DATA.bulletins.items[0];
        // 예배 시각을 누르면 예배 안내로, 두 버튼은 공개 주보(파란 테두리)와 오시는 길(파란 면)이다. 파란 면의 주 버튼은 오른쪽이라는 사이트 규칙을 따른다.
        // 주보 버튼은 등록된 가장 최근 주보를 가리킨다. 날짜는 주보 쪽에서 보인다(버튼에 날짜는 어색하다는 사용자 지적, 2026-12-09)
        el.innerHTML = `
            <p class="home-hero-when">
                <a class="home-hero-when-link" href="worship.html#guide">${icon('calendar')}${home.heroWhen} ${main.time.replace(/^일요일\s*/, '')}</a>
            </p>
            <div class="home-actions">
                <a class="btn-next btn-next--tonal" id="hero-bulletin" href="bulletin.html#bulletin-${latest.date}">${home.bulletinLabel}</a>
                <a class="btn-next btn-next--primary" href="visit.html">${home.worship.visitLabel}</a>
            </div>
        `;
    },

    _about() {
        const el = document.getElementById('about-brief-content');
        if (!el) return;
        const { established } = CHURCH_DATA.info;
        const { about } = CHURCH_DATA.home;
        this._header('about-brief-header', about, 'about.html');
        const { photo } = about;
        el.innerHTML = `
            ${photo ? `<img class="home-about-photo" src="${photo.src}-660.webp" srcset="${photo.src}-660.webp 660w, ${photo.src}-900.webp 900w" sizes="(max-width: 799px) calc(100vw - 4rem), (max-width: 1040px) 45vw, 27rem" width="900" height="600" alt="${photo.alt}" loading="lazy" decoding="async">` : ''}
            ${about.facts ? `<dl class="home-facts">${about.facts.map(f => `<div><dt>${f.label}</dt><dd>${f.value}</dd></div>`).join('')}</dl>`
                : `<p class="home-worship-time">${icon('calendar')}<span>설립 ${established}</span></p>`}
            <ul class="home-worship-list">
                ${about.items.map(item => `
                        <li><a href="${item.href}">
                            <span class="home-worship-row"><strong>${item.title}</strong></span>
                            <span class="home-worship-summary">${item.summary}</span>
                        </a></li>
                    `).join('')}
            </ul>
        `;
    },

    // 첫 화면 버튼 아래 한 줄에 보이는 안내. 성격이 다른 안내(성탄 예배, 새 성당 이전)는 한 줄에 섞지 않고 앞선 것부터 보인다
    _heroNotices(notices, now = new Date()) {
        const all = this._activeNotices(notices, now);
        return all.filter(n => n.hero === all[0].hero);
    },

    // until 날짜가 지나지 않은 안내만 고른다. 해외에서 열어도 한국 날짜로 본다.
    _activeNotices(notices = [], now = new Date()) {
        const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(now);
        return notices.filter(n => n.until >= today);
    },

    _worship() {
        const el = document.getElementById('worship-grid');
        if (!el) return;
        const { main, guide: guideText } = CHURCH_DATA.worship;
        const home = CHURCH_DATA.home.worship;
        this._header('worship-header', home, 'worship.html');
        // 예배 시각이 모두 같으면 제목 아래 한 번만 보이고, 다르면 줄마다 오른쪽에 보인다.
        const times = [...new Set(main.map(w => w.time).filter(Boolean))];
        const sharedTime = times.length === 1 ? times[0] : '';
        // 성탄처럼 주일이 아닌 날의 예배는 그날까지만 맨 위에 보인다.
        // 첫 화면 버튼 아래 한 줄이 이미 알리는 안내는 되풀이하지 않는다(새 성당 이전이 한 화면에 세 번 보였다, 2026-12-29)
        const shown = this._heroNotices(home.notices);
        const notices = this._activeNotices(home.notices).filter(n => !shown.includes(n));
        el.innerHTML = `
            ${notices.length ? `<ul class="home-worship-list home-worship-notices">
                ${notices.map(n => `
                        <li><a href="${n.href}">
                            <span class="home-worship-row"><strong>${n.title}</strong></span>
                            <span class="home-worship-summary">${n.summary}</span>
                        </a></li>
                    `).join('')}
            </ul>` : ''}
            ${sharedTime ? `<p class="home-worship-time">${icon('calendar')}<span>${sharedTime}</span></p>` : ''}
            <ul class="home-worship-list">
                ${[...main.map(w => ({ ...w, href: /^[\w-]+\.html/.test(w.href || '') ? w.href : 'worship.html#main' })), ...(home.firstTime ? [home.firstTime] : [])].map(w => `
                        <li><a href="${w.href}">
                            <span class="home-worship-row">
                                <strong>${w.title}</strong>
                                ${sharedTime || !w.time ? '' : `<span class="home-worship-meta">${w.time}</span>`}
                            </span>
                            ${w.summary ? `<span class="home-worship-summary">${w.summary}</span>` : ''}
                        </a></li>
                    `).join('')}
            </ul>
        `;
        const guide = document.getElementById('worship-guide');
        if (guide) {
            guide.hidden = !guideText;
            if (guideText) guide.innerHTML = `<p>${guideText}</p>`;
        }
    }
};

/* ── BcpRenderer ─────────────────────────────────────────── */
const BcpRenderer = {
    render() {
        const el = document.getElementById('worship-bcp');
        if (!el) return;
        const bcp = CHURCH_DATA.worship && CHURCH_DATA.worship.prayer && CHURCH_DATA.worship.prayer.bcp;
        if (!bcp) return;
        el.innerHTML = `
            <div class="section-header">
                ${bcp.eyebrow ? `<p class="section-eyebrow">${bcp.eyebrow}</p>` : ''}
                <h2 class="section-title">${bcp.title}</h2>
            </div>
            <div class="anglican-body">
                ${bcp.sections.map(sec => `
                    <h3 class="bcp-section-title">${sec.title}</h3>
                    ${sec.body.map(p => `<p class="anglican-para">${p}</p>`).join('')}
                `).join('')}
            </div>
            ${WorshipRenderer._resources(CHURCH_DATA.worship)}`;
    }
};

/* 같은 상위 메뉴의 형제 페이지 탭 — 이름과 순서는 상단 메뉴(data.js navigation)를 따른다 */
function siblingTabs(parentHref, currentHref, label) {
    const items = (CHURCH_DATA.navigation.find(n => n.href === parentHref)?.items || []).filter(it => !it.href.includes('#'));
    return `<nav class="gc-page-nav" aria-label="${label}" data-swipe-tabs><div class="container">${items.map(it =>
        `<a href="${it.href}" class="gc-nav-link${it.href === currentHref ? ' is-active' : ''}"${it.href === currentHref ? ' aria-current="page"' : ''}>${it.short || it.label}</a>`).join('')}</div></nav>`;
}

/* ── WorshipRenderer ─────────────────────────────────────── */
const ChildrenRenderer = {
    render() {
        const el = document.getElementById('children-full');
        if (!el) return;
        const d = CHURCH_DATA.childrenWorship;
        const service = CHURCH_DATA.worship.main.find(w => w.id === 'children');
        const parents = (CHURCH_DATA.community.smallgroups?.groups || []).find(g => g.id === 'parents');
        const picture = (name, alt, portrait = false, sizes = '(max-width: 1040px) 50vw, 40vw') => portrait
            ? `<img src="images/children/${name}.webp" srcset="images/children/${name}-sm.webp 480w, images/children/${name}.webp 640w" sizes="(max-width: 768px) 50vw, 400px" alt="${alt}" width="640" height="914" loading="lazy" decoding="async">`
            : `<img src="images/children/${name}.webp" srcset="images/children/${name}-sm.webp 720w, images/children/${name}.webp 1440w" sizes="${sizes}" alt="${alt}" width="1440" height="1080" loading="lazy" decoding="async">`;
        el.innerHTML = `
            <div class="page-hero">
                <div class="container">
                    <div>
                        ${d.heroEyebrow ? `<p class="section-eyebrow">${d.heroEyebrow}</p>` : ''}
                        <h1>${service.title}</h1>
                        <p>${d.heroLead}</p>
                    </div>
                </div>
            </div>
            <section class="section children-intro">
                <div class="container">
                    <dl class="children-service-summary">
                        <div><dt>${d.timeLabel}</dt><dd>${service.time}</dd></div>
                        <div><dt>${d.placeLabel}</dt><dd>${d.place}</dd></div>
                    </dl>
                    <p class="children-family-note">${d.familyNote}</p>
                </div>
            </section>
            <section class="section children-rhythm"><div class="container">
                <h2 class="section-title">${d.rhythmTitle}</h2>
                <div class="children-rhythm-grid">${d.rhythm.map((r,i) => `<article><div><span class="section-eyebrow" aria-hidden="true">0${i+1}</span><h3>${r.title}</h3></div><p>${r.desc}</p></article>`).join('')}</div>
            </div></section>
            <section class="section gc-section-alt children-story"><div class="container">
                <div class="children-story-heading">${d.storyEyebrow ? `<p class="section-eyebrow">${d.storyEyebrow}</p>` : ''}<h2 class="section-title">${d.adventTitle}</h2></div>
                <div class="children-photo-grid children-photo-grid--portrait">${d.adventPhotos.map(p => `<figure>${picture(p.src, p.alt, true)}<figcaption>${p.caption}</figcaption></figure>`).join('')}</div>
                <div class="children-story-heading children-card-heading"><h2 class="section-title">${d.storyTitle}</h2><p class="children-lead">${d.storyIntro}</p></div>
                <div class="children-photo-grid">${d.photos.map(p => `<figure>${picture(p.src, p.alt)}</figure>`).join('')}</div>
                <div class="children-story-heading children-card-heading"><h2 class="section-title">${d.cardTitle}</h2><p class="children-lead">${d.cardIntro}</p></div>
                <div class="children-photo-grid children-photo-grid--portrait">${d.cardPhotos.map(p => `<figure>${picture(p.src, p.alt, true)}</figure>`).join('')}</div>
            </div></section>
            <!-- 시간·장소는 첫 화면 바로 아래 요약에 있으니 참여 안내에서는 되풀이하지 않는다 -->
            <section class="section" id="join"><div class="container children-join">
                <div>${d.eyebrow ? `<p class="section-eyebrow">${d.eyebrow}</p>` : ''}<h2 class="section-title">${d.joinTitle}</h2><p class="children-lead">${d.joinIntro}</p></div>
                ${service.detail ? `<div class="children-service"><p>${service.detail}</p></div>` : ''}
                <div class="next-step-cta-actions">
                    <a class="btn-next" href="visit.html">${icon('map')} ${d.visitLabel}</a>
                    <a class="btn-next btn-next--primary" href="tel:${CHURCH_DATA.info.phone}">${icon('phone')} ${d.contactLabel}</a>
                </div>
            </div></section>
            ${parents ? `<section class="section gc-section-alt children-parents"><div class="container children-join">
                <div><h2 class="section-title">${parents.title}</h2><p class="children-lead">${d.parentsIntro}</p></div>
                <figure class="children-parents-photo">${picture(d.parentsPhoto.src, d.parentsPhoto.alt, false, '(max-width: 600px) 92vw, 560px')}<figcaption>${d.parentsPhoto.caption}</figcaption></figure>
                <div class="children-service"><dl>
                    <div><dt>${d.parentsScheduleLabel}</dt><dd>${parents.schedule}</dd></div>
                    <div><dt>${d.parentsPlaceLabel}</dt><dd>${d.parentsPlace}</dd></div>
                    <div><dt>${d.parentsAudienceLabel}</dt><dd>${d.parentsAudience}</dd></div>
                </dl></div>
                <div class="next-step-cta-actions">
                    <a class="btn-next btn-next--go" href="smallgroup.html#${parents.id}">${d.parentsLinkLabel}</a>
                </div>
            </div></section>` : ''}`;
    }
};

const HopeCenterRenderer = {
    render() {
        const el = document.getElementById('hopecenter-full');
        if (!el) return;
        const d = CHURCH_DATA.hopeCenter;
        const officer = (CHURCH_DATA.officers || []).find(o => o.role === d.officerRole);
        // 원본보다 큰 1440w 후보를 내지 않도록 실제 너비를 쓴다
        const picture = (img, sizes, w = 1440, h = 960, eager = false) => `<img src="images/hopecenter/${img.src}.webp?v=${d.imageVersion}" srcset="images/hopecenter/${img.src}-sm.webp?v=${d.imageVersion} 720w, images/hopecenter/${img.src}.webp?v=${d.imageVersion} ${w}w" sizes="${sizes}" alt="${img.alt}" width="${w}" height="${h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
        const stepSize = { prayer: [960, 640], dishes: [1440, 960], handoff: [1055, 703] };
        el.innerHTML = `
            <div class="page-hero">
                <div class="container">
                    <div>
                        ${d.heroEyebrow ? `<p class="section-eyebrow">${d.heroEyebrow}</p>` : ''}
                        <h1>${d.title}</h1>
                        <p>${d.summary}</p>
                    </div>
                </div>
            </div>
            ${siblingTabs('community.html', 'hopecenter.html', '공동체 페이지 이동')}
            <section class="section hope-intro"><div class="container">
                <div class="hope-intro-card">
                    <figure class="hope-intro-photo">${picture(d.kitchenImage, '(max-width: 1040px) calc(100vw - 2rem), 1000px', d.kitchenImage.width, d.kitchenImage.height, true)}</figure>
                    <div class="hope-intro-body">
                        <p class="hope-intro-lead">${d.intro}</p>
                        <dl class="hope-facts">
                            ${d.facts.map(f => `<div><dt>${f.label}</dt><dd>${f.value}</dd></div>`).join('')}
                        </dl>
                    </div>
                </div>
            </div></section>
            <section class="section gc-section-alt hope-weekly" id="weekly"><div class="container">
                <div class="children-story-heading">${d.weeklyEyebrow ? `<p class="section-eyebrow">${d.weeklyEyebrow}</p>` : ''}<h2 class="section-title">${d.weeklyTitle}</h2><p class="section-sub">${d.weeklyIntro}</p></div>
                <ol class="hope-steps">${d.steps.map((st, i) => {
                    const [w, h] = stepSize[st.image.src] || [1440, 960];
                    return `<li class="hope-step"><figure class="hope-step-photo--${st.image.src}">${picture(st.image, '(max-width: 600px) 9rem, (max-width: 1040px) calc(100vw - 2rem), 33vw', w, h)}</figure><div class="hope-step-body"><span class="hope-step-num" aria-hidden="true">0${i + 1}</span><h3>${st.title}</h3><p>${st.desc}</p></div></li>`;
                }).join('')}</ol>
                <h3 class="hope-prayers-title" id="prayers">${d.prayersTitle}</h3>
                <div class="hope-prayers">${d.prayers.map(p => `<article class="hope-prayer"><h4>${p.title}</h4><p>${p.text}</p><p>${p.closing}</p></article>`).join('')}</div>
            </div></section>
            <section class="section hope-history" id="history"><div class="container hope-history-inner">
                <figure class="hope-history-photo">${picture(d.historyImage, '(max-width: 768px) calc(100vw - 2rem), 50vw', 1280, 853)}<figcaption>${d.historyImage.caption}</figcaption></figure>
                <div class="hope-history-body">
                    ${d.historyEyebrow ? `<p class="section-eyebrow">${d.historyEyebrow}</p>` : ''}
                    <h2 class="section-title">${d.historyTitle}</h2>
                    <p class="hope-history-text">${d.historyIntro}</p>
                    <ul class="hope-programs">${d.programs.map(pr => `<li><span class="hope-program-icon" aria-hidden="true">${icon(pr.icon)}</span>${pr.title}</li>`).join('')}</ul>
                </div>
            </div></section>
            <section class="section gc-section-alt hope-vision"><div class="container">
                <blockquote class="hope-vision-quote"><p>${d.vision}</p></blockquote>
            </div></section>
            <section class="section hope-join" id="join"><div class="container children-join">
                <div>${d.joinEyebrow ? `<p class="section-eyebrow">${d.joinEyebrow}</p>` : ''}<h2 class="section-title">${d.joinTitle}</h2><p class="section-sub">${d.joinIntro}</p></div>
                <div class="children-service"><dl>${officer ? `<div><dt>${officer.role}</dt><dd>${officer.members.join(', ')}</dd></div>` : ''}<div><dt>${CHURCH_DATA.visit.labels.phone}</dt><dd><a href="tel:${CHURCH_DATA.info.phone}" class="link-plain">${CHURCH_DATA.info.phone}</a></dd></div></dl></div>
                <div class="next-step-cta-actions">
                    <a class="btn-next" href="giving.html">${icon('hands-heart')} ${d.givingLabel}</a>
                    <a class="btn-next btn-next--primary" href="tel:${CHURCH_DATA.info.phone}">${icon('phone')} ${d.contactLabel}</a>
                </div>
            </div></section>`;
    }
};

/* 예배 장소 한 줄. 검색으로 예배 쪽에 바로 온 분이 옛 성당으로 가지 않게, 옮기는 날 전에는 새 주소도 함께 적는다(2026-12-29).
   옮기는 날이 되면 applyChurchMove가 info를 새 주소로 바꾸고 move를 비워 한 줄만 남는다. */
function servicePlace() {
    const { info, visit } = CHURCH_DATA;
    const link = (href, text) => `<a href="${href}" class="link-plain">${text}</a>`;
    const next = visit.move && `<span class="worship-place-next">${visit.move.linkWhen} ${link('visit.html#new-church', visit.move.info.address)}</span>`;
    return link('visit.html', info.address) + (next || '');
}

/* 주일 예배 카드 — 예배 안내의 시간·장소·소요 시간·어린이 예배 */
function sundayServiceCard(main) {
    const f = CHURCH_DATA.worship.firstVisit;
    const sunday = main.find(service => service.id === 'main');
    const children = main.find(service => service.id === 'children');
    const row = (label, value) => `<div class="info-row"><strong>${label}</strong><span>${value}</span></div>`;
    return `
        <div class="info-card" id="${sunday.id}">
            <h3>${sunday.title}</h3>
            ${row(f.timeLabel, `<span class="worship-time">${sunday.time}</span>`)}
            <div class="info-row worship-place"><strong>${f.placeLabel}</strong><span>${servicePlace()}</span></div>
            ${row(f.durationLabel, f.duration)}
            ${children ? row(f.childLabel, `${children.time === sunday.time ? f.sameTimeLabel : children.time} · ${children.place}`) : ''}
            ${children ? `<a class="btn-next btn-next--go" href="${children.href}">${children.linkLabel}</a>` : ''}
        </div>`;
}

const WorshipRenderer = {
    render() {
        const servicesEl  = document.getElementById('worship-services');
        const eucharistEl = document.getElementById('worship-eucharist');
        const prayerEl    = document.getElementById('worship-prayer');
        if (!servicesEl && !eucharistEl && !prayerEl) return;
        const w = CHURCH_DATA.worship;
        if (servicesEl)  servicesEl.innerHTML  = this._services(w);
        if (eucharistEl) eucharistEl.innerHTML = this._eucharist(w);
        if (prayerEl)    prayerEl.innerHTML    = this._prayer(w);
    },

    // 성탄처럼 주일이 아닌 날의 예배. 홈과 같은 자료를 쓰고 날짜가 지나면 빠진다. hero가 있는 항목은 예배가 아닌 안내라 뺀다(2026-12-22)
    _notices() {
        const items = IndexRenderer._activeNotices(CHURCH_DATA.home.worship.notices).filter(n => !n.hero);
        return items.length ? `<ul class="home-worship-list home-worship-notices">${items.map(n => `
            <li><a href="${n.href}">
                <span class="home-worship-row"><strong>${n.title}</strong></span>
                <span class="home-worship-summary">${n.summary}</span>
            </a></li>`).join('')}</ul>` : '';
    },

    // 예배 안내: 시간, 처음 참여할 때, 전례 공간을 한 흐름으로 둔다(참여 안내를 합침, 2026-12-09).
    // 영성체 안내는 감사성찬례 순서 바로 뒤(_eucharist)에 둔다. 처음 온 사람이 순서를 읽고 이어서 성찬 받는 법을 보게 한다(2026-12-10)
    _services({ main, guide, liturgicalSeason: s, firstVisit: f, spaceGuide }) {
        const tile = (iconName, name, desc) => `
            <div class="space-item">
                <span class="space-icon" aria-hidden="true">${icon(iconName)}</span>
                <div class="space-text">
                    <h3 class="space-name">${name}</h3>
                    <p class="space-desc">${desc}</p>
                </div>
            </div>`;
        return `
            <section class="section" id="guide" aria-labelledby="guide-title">
                <div class="container">
                    <h2 class="sr-only" id="guide-title">예배 안내</h2>
                    <div class="grid newcomer-visit">
                        ${sundayServiceCard(main)}
                    </div>
                    <div class="worship-notices">${this._notices()}</div>
                    ${guide ? `<div class="guide-banner"><p>${guide}</p></div>` : ''}
                    <div class="worship-season">
                        <div class="liturgy-season-badge${s.dayColorName === '백색' ? ' is-white' : ''}">
                            <span class="season-dot"></span>
                            ${icon(s.symbol)}&nbsp;${s.name}&nbsp;·<span class="season-name">전례색 ${s.dayColorName === '백색' ? '백색(황금색)' : s.dayColorName}</span>
                            <span class="season-note">${s.note}</span>
                        </div>
                    </div>
                </div>
            </section>

            <section class="section gc-section-alt" id="firsttime">
                <div class="container">
                    <div class="section-header">
                        <h2 class="section-title">${f.joinTitle}</h2>
                    </div>
                    <div class="space-grid newcomer-tips">
                        ${f.tips.map(t => tile(t.icon, t.title, t.text)).join('')}
                    </div>
                    <div class="newcomer-actions"><a class="btn-next btn-next--go" href="#eucharist-order">${f.orderLink}</a></div>
                </div>
            </section>

            <section class="section" id="worship-space">
                <div class="container">
                    <div class="section-header">
                        <h2 class="section-title">${spaceGuide.title}</h2>
                    </div>
                    <figure class="space-illust">
                        <img src="images/worship/space-v2.webp" srcset="images/worship/space-v2-sm.webp 720w, images/worship/space-v2.webp 1440w" sizes="(max-width: 900px) 92vw, 860px" alt="왼쪽부터 성수대, 독서대, 제대, 성막, 부활초를 그린 종이 공예 그림" width="1440" height="480" loading="lazy" decoding="async">
                    </figure>
                    <div class="space-grid">
                        ${spaceGuide.items.map(item => tile(item.icon, item.name, item.desc)).join('')}
                    </div>
                </div>
            </section>
        `;
    },

    _eucharist({ eucharistIntro, eucharistIntroQuote, eucharistIntroAfter, eucharistOrder, communion, liturgy }) {
        return `
            <div class="liturgy-guide liturgy-guide--brand">
                <div class="liturgy-section" id="liturgy">
                    <h2 class="section-title">${liturgy.title}</h2>
                    ${liturgy.paragraphs.map(p => `<p class="liturgy-body">${p}</p>`).join('')}
                </div>
                <div class="liturgy-section">
                    <h2 class="section-title">감사성찬례란?</h2>
                    ${eucharistIntro.map(p => `<p class="liturgy-body">${p}</p>`).join('')}
                    <blockquote class="liturgy-inner-quote">${eucharistIntroQuote}</blockquote>
                    <p class="liturgy-body">${eucharistIntroAfter}</p>
                </div>
                <div class="liturgy-section" id="eucharist-order">
                    <h2 class="section-title">감사성찬례 순서</h2>
                    <p class="liturgy-body liturgy-body--lead">감사성찬례는 성공회 기도서에 따라 <strong>네&nbsp;부분</strong>으로 이루어집니다.</p>
                    <div class="liturgy-steps">
                        ${eucharistOrder.map((step, i) => `
                            <div class="liturgy-step">
                                <div class="step-num">${i + 1}</div>
                                <div class="step-body">
                                    <h3 class="step-title">${step.title}</h3>
                                    <ul class="step-list">
                                        ${step.items.map(item => `<li>${item}</li>`).join('')}
                                    </ul>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <div class="liturgy-section" id="communion">
                    <h2 class="section-title">${communion.title}</h2>
                    ${communion.intro.map(p => `<p class="liturgy-body">${p}</p>`).join('')}
                    <blockquote class="liturgy-inner-quote">${communion.introQuote}</blockquote>
                    <div class="grid newcomer-communion">
                        ${communion.groups.map(g => `
                            <div class="info-card">
                                <h3>${g.title}</h3>
                                <p class="liturgy-body">${g.lead}</p>
                                <ul class="liturgy-list">${g.items.map(item => `<li>${item}</li>`).join('')}</ul>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    },

    // 예배 자료(기도서·성가집·성서 바로가기)는 「공동기도서와 성가」 구역 안에 둔다
    _resources({ resources }) {
        if (!resources || !resources.length) return '';
        return `
            <div class="worship-resources liturgy-guide--brand" id="resources">
                <h3 class="bcp-section-title">예배 자료</h3>
                <div class="resource-grid">
                    ${resources.map(r => `
                        <a class="resource-card" href="${r.url}" target="_blank" rel="noopener noreferrer">
                            <span class="resource-icon" aria-hidden="true">${icon(r.icon)}</span>
                            <h4 class="resource-title">${r.title}</h4>
                            <p class="resource-desc">${r.desc}</p>
                            <span class="resource-link">바로가기</span>
                        </a>
                    `).join('')}
                </div>
            </div>
        `;
    },

    // 최신 주보 한 주의 대도. 마지막 날(주일)이 지나면 칸을 뺀다. 오늘은 한국 날짜로 본다(2026-12-30)
    _weeklyPrayer(weekly, now = new Date()) {
        const all = weekly?.days || [];
        const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(now);
        // 새 주보는 토요일에 미리 들어온다. 주일까지는 이번 주를, 월요일부터 다음 주를 보인다
        const end = all.findIndex((d, i) => i % 7 === 6 && d.date >= today);
        if (end < 0) return '';
        const days = all.slice(end - 6, end + 1);
        const label = date => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일`;
        const weekday = date => ['주일', '월', '화', '수', '목', '금', '토'][new Date(date + 'T00:00:00Z').getUTCDay()];
        return `<div class="weekly-prayer">
            <h3 class="weekly-prayer-title">${label(days[0].date)} ~ ${label(days[days.length - 1].date)}</h3>
            <p class="weekly-prayer-note">${weekly.note}</p>
            <dl>${days.map(d => `
                <div${d.date === today ? ' class="is-today" aria-current="date"' : ''}>
                    <dt><span class="weekly-prayer-date">${label(d.date)}(${weekday(d.date)})${d.date === today ? ' <em>오늘</em>' : ''}</span>${d.feasts.map(f => ` <span class="weekly-prayer-feast">${f}</span>`).join('')}</dt>
                    <dd><span class="sr-only">${weekly.worldLabel} </span><strong>${d.world}</strong></dd>
                    <dd><span class="sr-only">${weekly.seoulLabel} </span>${d.seoul}</dd>
                </div>`).join('')}
            </dl>
            <p class="weekly-prayer-note weekly-prayer-source">출처: <a href="${weekly.sourceUrl}" target="_blank" rel="noopener noreferrer">${weekly.sourceLabel}</a></p>
        </div><!-- /weekly-prayer -->`;
    },

    _prayer({ prayer }) {
        if (!prayer) return '';
        return `
            <div class="liturgy-guide liturgy-guide--brand">
                <div class="liturgy-section">
                    <h2 class="section-title">성무일과(매일기도)</h2>
                    <div class="office-intro">
                        ${(prayer.dailyOfficeIntro || []).map(p => `<p class="liturgy-body">${p}</p>`).join('')}
                    </div>
                    <div class="resource-grid office-open">
                        <a class="resource-card" href="${prayer.dailyOfficeApp.href}">
                            <span class="resource-icon" aria-hidden="true">${icon(prayer.dailyOfficeApp.icon)}</span>
                            <h3 class="resource-title">${prayer.dailyOfficeApp.title}</h3>
                            <p class="resource-desc">${prayer.dailyOfficeApp.desc}</p>
                            <span class="resource-link">${prayer.dailyOfficeApp.action}</span>
                        </a>
                        <p class="office-credit">${prayer.dailyOfficeApp.credit}</p>
                    </div>
                    <div class="resource-grid resource-grid--pair">
                        ${prayer.dailyOffice.map(o => `
                            <div class="resource-card">
                                <span class="resource-icon" aria-hidden="true">${icon(o.icon)}</span>
                                <h3 class="resource-title">${o.title}</h3>
                                <p class="resource-desc">${o.desc}</p>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <div class="liturgy-section" id="intercession">
                    <h2 class="section-title">${prayer.weekly.title}</h2>
                    <p class="liturgy-body liturgy-body--lead">세계성공회(Anglican Communion)는 기도 달력을 펴냅니다. 달력에는 날마다 기도할 교구와 지역 교회가 정해져 있습니다. 이 기도로 165개 이상의 나라에 있는 성공회 공동체와 하나로 이어집니다. 서울교구의 교회와 기관도 날마다 함께 기억합니다.</p>
                    ${this._weeklyPrayer(prayer.weekly)}
                </div>
            </div>
        `;
    }
};

/* ── 허브 카드 (공동체·미디어 공용) ──────────────────────── */
// 두 페이지가 같은 모양을 쓴다. href가 있으면 카드 전체가 링크이고, 없으면 안내만 하는 상자다.
const hubCards = cards => `
    <div class="resource-grid resource-grid--hub">
        ${cards.map(c => {
            const tag = c.href ? 'a' : 'div';
            return `
            <${tag} class="resource-card"${c.id ? ` id="${c.id}"` : ''}${c.href ? ` href="${c.href}"` : ''}>
                <span class="resource-icon" aria-hidden="true">${icon(c.icon)}</span>
                <div class="resource-body">
                    <h3 class="resource-title">${c.title}</h3>
                    <p class="resource-desc">${c.desc}</p>
                    ${c.note ? `<p class="resource-desc">${c.note}</p>` : ''}
                    ${c.footnote ? `<p class="resource-footnote">${c.footnote}</p>` : ''}
                    ${c.href ? `<span class="resource-link">${c.action}</span>` : ''}
                </div>
            </${tag}>`;
        }).join('')}
    </div>
`;

/* ── CommunityRenderer ───────────────────────────────────── */
const CommunityRenderer = {
    render() {
        const el = document.getElementById('community-full');
        if (!el) return;
        const cards = CHURCH_DATA.community.groups.map(g => ({ ...g, href: g.detailUrl, action: '자세히 보기' }));
        el.innerHTML = `<h2 class="sr-only">모임 안내</h2>${hubCards(cards)}`;
    }
};

/* ── SmallGroupRenderer ──────────────────────────────────── */
const SmallGroupRenderer = {
    render() {
        const el = document.getElementById('smallgroup-full');
        if (!el) return;
        const { smallgroups } = CHURCH_DATA.community;
        if (!smallgroups) return;
        el.innerHTML = `
            <p class="section-sub">${smallgroups.intro.replace(/([^.]+\.)\s*/g, '<span>$1</span> ').trim()}</p>
            ${smallgroups.groups.map(g => `
            <article class="group-card" id="${g.id}">
                <header class="group-card-head">
                    <span class="group-card-icon" aria-hidden="true">${icon(g.icon)}</span>
                    <h2>${g.title}</h2>
                </header>
                <p class="group-card-desc">${g.desc}</p>
                <dl class="group-facts">
                    ${[{ label: '일정', value: g.schedule }, ...g.facts].map(f => `<div><dt>${f.label}</dt><dd>${f.value}</dd></div>`).join('')}
                </dl>
                ${g.note ? `<p class="group-card-desc">${g.note}</p>` : ''}
            </article>`).join('')}
        `;
    }
};

/* ── GivingRenderer ──────────────────────────────────────── */
const GivingRenderer = {
    render() {
        const el = document.getElementById('giving-full');
        if (!el) return;
        const { bankName, bank, holder, report, receiptInfo } = CHURCH_DATA.giving;

        el.innerHTML = `
            <h2 class="sr-only">헌금 안내</h2>
            <div class="info-card" id="offering" style="max-width:640px; margin:0 auto;">
                <h3>헌금 계좌</h3>
                <div class="bank-card">
                    <p style="font-size:var(--fs-md); color:var(--green-mid); margin-bottom:0.3rem;">${bankName}</p>
                    <p class="account"><span class="account-number">${bank}</span><button class="map-copy-btn" type="button" data-copy="${bankName} ${bank}" data-copy-kind="account" aria-label="헌금 계좌번호 복사">복사</button></p>
                    <p class="map-copy-status" role="status"></p>
                    <p class="sub">예금주 ${holder}</p>
                </div>
                <p style="font-size:var(--fs-desc); color:var(--text-muted); line-height:1.8;" id="report">${report}</p>
                ${receiptInfo ? `<p style="margin-top:0.8rem; font-size:var(--fs-desc); color:var(--text-muted); line-height:1.8;">${this._receipt(receiptInfo)}</p>` : ''}
            </div>
        `;
    },

    // 기부금 영수증은 사무실에 물어야 하므로 「교회 사무실」 옆에 누르면 바로 걸리는 번호를 둔다(2026-12-29)
    _receipt(text) {
        const { phone } = CHURCH_DATA.info;
        return text.replace(/\. (?=\S)/g, '.<br>')
            .replace('교회 사무실', `교회 사무실(<a href="tel:${phone}" class="link-plain">${phone}</a>)`);
    }
};

/* ── VisitRenderer ───────────────────────────────────────── */
const VisitRenderer = {
    // 버스·주차 두 줄. trips가 있으면 출발지별 추천 경로, 없으면 지나는 노선 번호만 보인다
    _busParking({ bus, parking, parkingMap }, L) {
        const chip = r => `<span class="bus-chip bus-${r.type}">${r.no}</span>`;
        return `
                ${bus ? `<div class="info-row">
                    <strong>${L.bus}</strong>
                    <span>
                        ${bus.stopLabel}: <strong>${bus.stop}</strong>
                        ${bus.trips
        ? `<span class="bus-trips">${bus.trips.map(t => `<span class="bus-trip"><span>${t.from}</span>${chip(t)}<span>${t.time}</span></span>`).join('')}</span>`
        : `<span class="bus-list">${bus.routes.map(chip).join('')}</span>`}
                        <span class="bus-note">${bus.note}</span>
                    </span>
                </div>` : ''}
                <div class="info-row">
                    <strong>${L.parking}</strong>
                    <span>${parking}${parkingMap ? `<a class="visit-parking-link" href="${MapHelper.naverSearch(parkingMap.query)}" target="_blank" rel="noopener noreferrer">${parkingMap.label}</a>` : ''}</span>
                </div>`;
    },

    render() {
        const el = document.getElementById('visit-full');
        if (!el) return;
        const { postalCode, phone, fax } = CHURCH_DATA.info;
        const v = CHURCH_DATA.visit;
        const L = v.labels;
        const tel = `<a href="tel:${phone}" class="link-plain">${phone}</a>`;

        const contactEl = document.getElementById('visit-contact');
        if (contactEl) {
            const primary = CHURCH_DATA.clergy[0] || {};
            const f = CHURCH_DATA.worship.firstVisit;
            contactEl.innerHTML = `
                <div class="section-header"><h2 class="section-title">${f.contactTitle}</h2></div>
                <div class="next-step-cta-actions">
                    ${primary.contact ? `<a href="mailto:${primary.contact}" class="btn-next" aria-label="${primary.name} ${f.mailLabel}">${icon('mail')} ${f.mailLabel}</a>` : ''}
                    <a href="tel:${phone}" class="btn-next" aria-label="교회 사무실 ${phone}에 전화">${icon('phone')} ${phone}</a>
                </div>`;
        }

        const move = v.move;
        el.innerHTML = `
            <h2 class="sr-only">주소와 교통</h2>
            ${move ? `<a class="home-hero-notice visit-move-link" href="#new-church"><strong>${move.linkTitle}</strong><span>${move.linkWhen}</span><span class="visit-move-more">${move.linkMore}</span></a>` : ''}
            <div class="info-card info-card--wide" id="location">
                <h3>${move ? move.locationTitle : v.locationTitle}</h3>
                ${MapHelper.html()}
                <div class="visit-contact">
                    <div class="info-row"><strong>${L.postal}</strong><span>${postalCode}</span></div>
                    <div class="info-row"><strong>${L.phone}</strong><span>${tel}</span></div>
                    <div class="info-row"><strong>${L.fax}</strong><span>${fax}</span></div>
                </div>
                ${v.floors ? `<div class="info-row visit-floors"><strong>${L.floors}</strong><span>${v.floors.join('<br>')}</span></div>` : ''}
            </div>
            <div class="info-card info-card--wide" id="parking">
                <h3>${move ? move.transportTitle : v.transportTitle}</h3>
                <div class="info-row">
                    <strong>${L.car}</strong>
                    <span>${v.car}</span>
                </div>
                ${this._busParking(v, L)}
                ${v.note ? `<p class="visit-note">${v.note}</p>` : ''}
            </div>
            ${move ? `
            <div class="info-card info-card--wide" id="new-church">
                <h3>${move.title}</h3>
                <p>${move.now}</p>
                <div class="visit-contact">
                    ${move.schedule.map(([k, t]) => `<div class="info-row"><strong>${k}</strong><span>${t}</span></div>`).join('')}
                    <div class="info-row"><strong>${move.addressLabel}</strong><span>${move.info.address}</span></div>
                    <div class="info-row"><strong>${move.jibunLabel}</strong><span>${move.info.addressJibun}</span></div>
                    <div class="info-row"><strong>${L.postal}</strong><span>${move.info.postalCode}</span></div>
                    <div class="info-row"><strong>${move.floorsLabel}</strong><span>${move.floors.join('<br>')}</span></div>
                </div>
                <div class="newcomer-actions"><a class="btn-next btn-next--go" href="${MapHelper.naverSearch(move.info.address)}" target="_blank" rel="noopener noreferrer">${move.mapLabel}</a></div>
            </div>
            <div class="info-card info-card--wide" id="new-church-transport">
                <h3>${move.newTransportTitle}</h3>
                <div class="info-row">
                    <strong>${L.car}</strong>
                    <span>${move.after.car}</span>
                </div>
                ${this._busParking(move.after, L)}
            </div>` : ''}
            ${v.dedication ? `
            <div class="info-card info-card--wide visit-dedication" id="new-church">
                <h3>${v.dedication.title}</h3>
                <p>${v.dedication.now}</p>
                <p>${v.dedication.lead}</p>
                ${v.dedication.schedule ? `<div class="visit-contact">${v.dedication.schedule.map(([k, t]) => `<div class="info-row"><strong>${k}</strong><span>${t}</span></div>`).join('')}</div>` : ''}
            </div>` : ''}
        `;
    }
};

/* ── LinksRenderer ───────────────────────────────────────── */
const LinksRenderer = {
    render() {
        const el = document.getElementById('links-full');
        if (!el) return;
        el.innerHTML = CHURCH_DATA.links.groups.map(group => `
            <div class="links-group">
                <h2 class="links-group-title">${group.title}</h2>
                <div class="links-grid">
                    ${group.items.map(item => `
                        <a href="${item.url}"${/^https?:/.test(item.url) ? ' target="_blank" rel="noopener noreferrer"' : ''} class="links-card">
                            <span class="links-card-name">${item.name}${/^https?:/.test(item.url) ? '<span class="sr-only">(새 창)</span>' : ''}</span>
                            <span class="links-card-desc">${item.desc}</span>
                        </a>
                    `).join('')}
                </div>
            </div>
        `).join('');
    }
};

/* ── AnglicanRenderer ────────────────────────────────────── */
const AnglicanRenderer = {
    render() {
        this._welcome();
        this._what();
        this._korea();
        const identity = document.getElementById('church-identity-meta');
        if (identity) {
            const { subName, diocese } = CHURCH_DATA.info;
            identity.textContent = `${subName} · ${diocese}`;
        }
    },

    _welcome() {
        const el = document.getElementById('anglican-welcome-banner');
        if (!el || !CHURCH_DATA.anglican || !CHURCH_DATA.anglican.welcome) return;
        el.innerHTML = `
            <div class="anglican-welcome">
                <div class="container">
                    <p class="anglican-welcome-lead">${CHURCH_DATA.anglican.welcome}</p>
                    <p class="anglican-welcome-sub">${CHURCH_DATA.anglican.welcomeSub}</p>
                </div>
            </div>
        `;
    },

    _what() {
        const el = document.getElementById('anglican-what');
        if (!el || !CHURCH_DATA.anglican) return;
        const { what } = CHURCH_DATA.anglican;
        const m = what.mission;
        el.innerHTML = `
            <div class="section-header">
                ${what.eyebrow ? `<p class="section-eyebrow">${what.eyebrow}</p>` : ''}
                <h2 class="section-title">${what.title}</h2>
            </div>
            <div class="anglican-body">
                ${what.paras.map(p => `<p class="anglican-para">${p}</p>`).join('')}
            </div>
            <div class="anglican-pillars">
                ${what.pillars.map(p => `
                    <div class="anglican-pillar">
                        <div class="anglican-pillar-icon">${icon(p.icon)}</div>
                        <h3 class="anglican-pillar-title">${p.title}</h3>
                        <p class="anglican-pillar-desc">${p.desc}</p>
                    </div>
                `).join('')}
            </div>
            <p class="anglican-pillar-note">${what.pillarNote}</p>

            ${m ? `
            <div style="max-width:var(--content-read); margin:4rem auto 0;">
                <div class="section-header" style="margin-bottom:1.5rem;">
                    ${m.eyebrow ? `<p class="section-eyebrow">${m.eyebrow}</p>` : ''}
                    <h2 class="section-title section-title--sub">${m.title}</h2>
                    <p class="section-sub section-sub--read" style="color:var(--text-muted);">${m.intro}</p>
                </div>
                <div class="mission-marks">
                    ${m.marks.map(mk => `
                        <div class="mission-mark">
                            <span class="mission-mark__num">${mk.num}</span>
                            <div class="mission-mark__body">
                                <h3 class="mission-mark__title">${mk.ko}</h3>
                            </div>
                        </div>
                    `).join('')}
                </div>
                <p class="anglican-pillar-note" style="margin-top:1.5rem;">${m.note}</p>
            </div>
            ` : ''}
        `;
    },

    _korea() {
        const el = document.getElementById('anglican-korea');
        if (!el || !CHURCH_DATA.anglican) return;
        const { korea } = CHURCH_DATA.anglican;
        const iona = korea.ionaLink;
        el.innerHTML = `
            <div class="anglican-korea-inner">
                <div class="anglican-korea-text">
                    <div class="section-header" style="margin-bottom:2rem;">
                        ${korea.eyebrow ? `<p class="section-eyebrow">${korea.eyebrow}</p>` : ''}
                        <h2 class="section-title">${korea.title}</h2>
                    </div>
                    ${korea.paras.map(p => `<p class="anglican-para">${p}</p>`).join('')}
                    ${iona ? `
                    <a href="${iona.url}" target="_blank" rel="noopener noreferrer"
                       class="iona-link-card">
                        <span class="iona-link-card__icon" aria-hidden="true">${icon('boat')}</span>
                        <span class="iona-link-card__text">
                            <span class="iona-link-card__label">${iona.label}</span>
                            <span class="iona-link-card__desc">${iona.desc}</span>
                        </span>
                    </a>
                    ` : ''}
                    ${korea.incheonLink ? `
                    <a href="${korea.incheonLink.url}" target="_blank" rel="noopener noreferrer"
                       class="iona-link-card">
                        <span class="iona-link-card__icon" aria-hidden="true">${icon('church')}</span>
                        <span class="iona-link-card__text">
                            <span class="iona-link-card__label">${korea.incheonLink.label}</span>
                            <span class="iona-link-card__desc">${korea.incheonLink.desc}</span>
                        </span>
                    </a>
                    ` : ''}
                    ${korea.cathedralLink ? `
                    <a href="${korea.cathedralLink.url}" target="_blank" rel="noopener noreferrer"
                       class="iona-link-card">
                        <span class="iona-link-card__icon" aria-hidden="true">${icon('dove')}</span>
                        <span class="iona-link-card__text">
                            <span class="iona-link-card__label">${korea.cathedralLink.label}</span>
                            <span class="iona-link-card__desc">${korea.cathedralLink.desc}</span>
                        </span>
                    </a>
                    ` : ''}
                </div>
                <div class="anglican-korea-side">
                    <div class="founded-badge">
                        <span class="founded-year">${korea.founded}</span>
                        <span class="founded-label">창립</span>
                    </div>
                    <ul class="korea-highlights">
                        ${korea.highlights.map(h => `
                            <li class="korea-highlight-item">
                                <span class="korea-hl-icon">${icon(h.icon)}</span>
                                <span>${h.text}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>
            </div>
        `;
    }
};

/* ── ClergyRenderer ──────────────────────────────────────── */
const ClergyRenderer = {
    render() {
        this._clergy();
        this._philosophy();
        this._logo();
    },

    _logo() {
        const el = document.getElementById('logo-content');
        if (!el || !CHURCH_DATA.logo) return;
        const { eyebrow, title, church, seasons } = CHURCH_DATA.logo;
        const { info } = CHURCH_DATA;

        const variant = v => `
                <li class="logo-variant">
                    <div class="logo-variant-stage logo-variant-stage--${v.type}">
                        <span class="logo-lockup logo-lockup--${v.type}">
                            ${wordmarkSVG('denomination')}${shieldSVG()}${wordmarkSVG('name')}
                        </span>
                    </div>
                    <p class="logo-variant-name"><strong>${v.label}</strong></p>
                </li>`;

        const churchHtml = church ? `
            <div class="logo-intro-grid">
                <div class="logo-display">
                    <div class="logo-stage" role="img" aria-label="${info.name} 로고. 성찬의 잔, G, 십자가, 하트를 네 칸에 담은 방패">${shieldSVG()}</div>
                    <ul class="logo-swatches" aria-label="로고 색">
                        ${church.colors.map(c => `
                        <li class="logo-swatch">
                            <span class="logo-swatch-chip" style="--chip:${c.hex}" aria-hidden="true"></span>
                            <span><strong>${c.name}</strong> ${c.desc}</span>
                        </li>`).join('')}
                    </ul>
                </div>
                <div class="logo-meaning">
                    <h3 class="logo-lead">${church.lead}</h3>
                    ${church.desc.map(d => `<p class="logo-desc">${d}</p>`).join('')}
                    ${this._logoElements(church.elements)}
                </div>
            </div>
            <ul class="logo-variants" aria-label="로고 조합">${church.variants.map(variant).join('')}</ul>` : '';

        const today = seasonShieldColors();
        const seasonsHtml = seasons ? `
            <div class="logo-seasons">
                <h3 class="logo-lead">${seasons.title}</h3>
                <p>${seasons.desc}</p>
                <ul class="logo-season-list">
                    ${seasons.items.map(({ key, names }) => {
                        const colors = SEASON_SHIELDS[key] || SHIELD_COLORS;
                        return `
                    <li>
                        ${shieldSVG(colors)}
                        ${names.map(n => `<strong>${n}</strong>`).join('')}
                        ${colors === today ? '<span class="logo-season-now">지금</span>' : ''}
                    </li>`;
                    }).join('')}
                </ul>
            </div>` : '';

        el.innerHTML = `
            <div class="section-header logo-head">
                ${eyebrow ? `<p class="section-eyebrow">${eyebrow}</p>` : ''}
                <h2 class="section-title">${title}</h2>
            </div>
            ${churchHtml}${seasonsHtml}
        `;
    },

    _logoElements(list) {
        // 「은혜(Grace),」처럼 뜻과 원어가 줄 사이에서 갈라지지 않게 묶는다
        const keepPairs = s => s.replace(/[가-힣]+\([A-Za-z]+\)(?:,|[가-힣]+)?/g, '<span class="nowrap-pair">$&</span><wbr>');
        return list && list.length ? `
            <div class="logo-elements">
                ${list.map(e => `
                    <div class="logo-element-item${e.mark ? ' logo-element-item--symbol' : ''}">
                        ${e.mark ? shieldSymbolSVG(e.mark) : ''}
                        <p class="logo-element-label">${e.label}</p>
                        <p class="logo-element-desc">${e.mark ? keepPairs(e.desc) : e.desc}</p>
                    </div>`).join('')}
            </div>` : '';
    },

    _clergy() {
        const el = document.getElementById('clergy-full');
        if (!el) return;
        const bishop = CHURCH_DATA.bishop;
        const bishopHtml = bishop ? `
            <div class="minister-category">
            <h3 class="minister-cat-title">${bishop.sectionTitle}</h3>
            <div class="bishop-card">
                <div class="bishop-card-inner">
                    ${bishop.photo
                        ? `<div class="bishop-portrait-wrap"><img src="${bishop.photoThumb || bishop.photo}" data-full="${bishop.photo}" alt="${bishop.name} 주교 초상" class="bishop-portrait" tabindex="0" role="button" aria-label="${bishop.name} 주교 초상 확대 보기" width="450" height="450" loading="lazy" decoding="async"></div>`
                        : `<div class="bishop-portrait-wrap bishop-portrait-fallback" aria-hidden="true">${icon('mitre')}</div>`}
                    <div class="bishop-card-body">
                        <p class="bishop-name">${bishop.name} 주교</p>
                        <p class="bishop-title">${bishop.title}</p>
                        ${bishop.ordained ? `<p class="bishop-ordained">${bishop.ordained}</p>` : ''}
                        ${bishop.quote ? `<div class="quote-block"><p>"${bishop.quote}"</p></div>` : ''}
                        <p class="bishop-desc">${bishop.desc}</p>
                        ${bishop.bio ? `<div class="bishop-more">
                            ${(bishop.direction || []).map(p => `<p class="bishop-desc">${p}</p>`).join('')}
                            ${this._bioSection(bishop.bio)}
                            ${bishop.sources ? `<p class="bishop-sources">자료: ${bishop.sources.map(r =>
                                `<a href="${r.url}" target="_blank" rel="noopener">${r.label}</a>`).join(' · ')}</p>` : ''}
                        </div>` : ''}
                        ${bishop.note ? `<p class="bishop-note">${bishop.note}</p>` : ''}
                    </div>
                </div>
            </div>
            </div>
        ` : '';
        const cats = CHURCH_DATA.ministerSection.categories;
        let firstPriestRendered = false;
        // 우리 교회 사제 → 사역자 → 교회위원 → 서울교구장 순서(2026-12-28 사용자 선택)
        el.innerHTML = cats.map(cat => {
            const members = CHURCH_DATA.clergy.filter(c => c.category === cat.id);
            const membersHtml = members.length > 0
                ? members.map(c => {
                    const isFirstPriest = !firstPriestRendered && cat.id === '성직자';
                    if (isFirstPriest) firstPriestRendered = true;
                    return `
                    <div class="clergy-card" ${isFirstPriest ? 'id="priest"' : ''}>
                        ${c.photo
                            ? `<div class="clergy-avatar"><img src="${c.photoThumb || c.photo}" data-full="${c.photo}" alt="${c.name} 사제 초상" class="clergy-avatar-img" tabindex="0" role="button" aria-label="${c.name} 사제 초상 확대 보기" width="450" height="450" loading="lazy" decoding="async"></div>`
                            : `<div class="clergy-avatar clergy-avatar--fallback" aria-hidden="true">${icon('cross')}</div>`}
                        <div>
                            <div class="clergy-name">${c.name} 사제</div>
                            <div class="clergy-title">${c.title}</div>
                            ${c.ordained ? `<div style="font-size:var(--fs-label); color:var(--text-muted); margin-top:0.2rem;">${c.ordained}</div>` : ''}
                            ${c.quote ? `<div class="quote-block"><p>"${c.quote}"</p></div>` : ''}
                            <p class="clergy-desc">${c.desc}</p>
                            ${c.bio ? this._bioSection(c.bio) : ''}
                            ${c.contact || c.kyoboUrl || c.blogUrl ? `<div class="clergy-links">
                                ${c.contact ? (c.contact.includes('@')
                                    ? `<p>${icon('mail')} <a class="clergy-link" href="mailto:${c.contact}">${c.contact}</a></p>`
                                    : `<p>${icon('phone')} <a class="clergy-link" href="tel:${c.contact}">${c.contact}</a></p>`) : ''}
                                ${c.kyoboUrl ? `<p>${icon('books')} <a class="clergy-link" href="${c.kyoboUrl}" target="_blank" rel="noopener">저서 보기 (알라딘)</a></p>` : ''}
                                ${c.blogUrl ? `<p>${icon('pen')} <a class="clergy-link" href="${c.blogUrl}" target="_blank" rel="noopener">블로그 (네이버)</a></p>` : ''}
                            </div>` : ''}
                        </div>
                    </div>`;
                }).join('')
                : '';
            const officers = (CHURCH_DATA.officers || []).filter(o => o.category === cat.id);
            // 임기가 같은 직분끼리 카드 하나로 묶고 임기는 카드 위에 한 번만 적는다
            const officerGroups = [];
            officers.forEach(o => {
                const last = officerGroups[officerGroups.length - 1];
                if (last && last.term === o.term) last.items.push(o);
                else officerGroups.push({ term: o.term, items: [o] });
            });
            const officersHtml = officerGroups.map(g => `
                <div class="officer-card">
                    ${g.term ? `<p class="officer-term">임기 ${g.term}</p>` : ''}
                    <ul class="officer-list">
                        ${g.items.map(o => `
                        <li class="officer-row">
                            <span class="officer-role">${o.role}</span>
                            <span class="officer-names">${o.members.map(m => `<span>${m}</span>`).join(' ')}</span>
                        </li>`).join('')}
                    </ul>
                </div>`).join('');
            const bodyHtml = (membersHtml + officersHtml) || `<div class="minister-empty">준비 중입니다.</div>`;
            return `
            <div class="minister-category">
                <h3 class="minister-cat-title">${cat.title}</h3>
                ${cat.note ? `<p class="minister-cat-note">${cat.note}</p>` : ''}
                ${bodyHtml}
            </div>`;
        }).join('') + bishopHtml;
    },

    _bioSection(bio) {
        const milestones = bio.milestones.map(m => `
            <li class="bio-milestone">
                <span class="bio-year">${m.year}</span>
                <span class="bio-dot"></span>
                <span class="bio-text">${m.text.replace(/ — /g, '\u00a0— ')}${m.first ? ' <span class="bio-first">최초</span>' : ''}</span>
            </li>
        `).join('');

        const roles = bio.roles.map(r =>
            `<span class="bio-role-tag">${r}</span>`
        ).join('');

        const externalRolesHtml = bio.externalRoles && bio.externalRoles.length > 0
            ? `<p class="bio-label" style="margin-top:1.5rem;">교회 밖 활동</p>
               <div class="bio-roles">${bio.externalRoles.map(r => `<span class="bio-role-tag">${r}</span>`).join('')}</div>`
            : '';

        return `
            <div class="bio-section">
                <p class="bio-label">주요 사목 이력</p>
                <ul class="bio-timeline">${milestones}</ul>
                <p class="bio-label" style="margin-top:1.5rem;">교단 내 소임</p>
                <div class="bio-roles">${roles}</div>
                ${externalRolesHtml}
                ${bio.ministryNote ? `<div class="bio-ministry-note">
                    <span class="bio-ministry-icon">${icon('dove')}</span>
                    <p>${bio.ministryNote}</p>
                </div>` : ''}
                ${bio.source ? `
                <p class="bio-source">출처: ${bio.source.author} 지음, ${bio.source.title}, ${bio.source.publisher} (${bio.source.year})</p>
                ` : ''}
            </div>
        `;
    },

    _philosophy() {
        const el = document.getElementById('philosophy-full');
        if (!el) return;
        const { intro, closing } = CHURCH_DATA.philosophy;
        const { vision, motto } = CHURCH_DATA.info;
        const dm = CHURCH_DATA.dioceseMotto || {};
        const mottoEl = document.getElementById('philosophy-motto');
        if (mottoEl) mottoEl.textContent = motto;
        el.innerHTML = `
            <div class="philosophy-intro">
                ${intro.map(p => `<p>${p}</p>`).join('')}
            </div>
            <dl class="church-mottoes">
                <div><dt>교구 표어</dt><dd>${vision}</dd>${dm.theme ? `
                    <dd class="church-motto-theme">${dm.theme}</dd>` : ''}${dm.verse ? `
                    <dd class="church-motto-verse">“${dm.verse.text}” <cite>${dm.verse.ref}</cite></dd>` : ''}</div>
            </dl>`;
        const end = document.getElementById('philosophy-closing');
        if (end && closing) end.innerHTML = `<div class="philosophy-closing"><p>${closing}</p></div>`;
    }
};

/* ── AboutNavRenderer — 교회 소개 섹션 둘러보기 ───────────────── */
const AboutNavRenderer = {
    render(signal) {
        const host = document.getElementById('about-section-nav');
        if (!host) return;
        const about = (CHURCH_DATA.navigation || []).find(n => n.href === 'about.html');
        if (!about || !about.items) return;
        const cfg = CHURCH_DATA.aboutJourney || {};
        const items = about.items.filter(it => it.href.startsWith('about.html#'));
        const anchorOf = it => it.href.split('#')[1];

        host.innerHTML = `
            <nav class="gc-page-nav" aria-label="${cfg.navLabel || '교회 소개 목차'}">
                <div class="container">
                    ${items.map(it => `<a href="#${anchorOf(it)}" class="gc-nav-link" data-about-section="${anchorOf(it)}">${it.short || it.label}</a>`).join('')}
                </div>
            </nav>`;

        const track = host.querySelector('.container');
        this.bindSpy(track.querySelectorAll('[data-about-section]'), 'aboutSection', signal, active => {
            track.querySelector('[aria-current]')?.removeAttribute('aria-current');
            if (!active) return;
            active.setAttribute('aria-current', 'location');
            if (track.scrollWidth <= track.clientWidth) return;
            const { left, right } = active.getBoundingClientRect();
            const bounds = track.getBoundingClientRect();
            if (left < bounds.left) track.scrollLeft += left - bounds.left;
            else if (right > bounds.right) track.scrollLeft += right - bounds.right;
        });
    },

    // 현재 보고 있는 섹션을 내비에서 강조 (greenchurch 섹션 내비와 동일 방식)
    // onChange(활성 링크 또는 null): 강조할 섹션이 바뀔 때만 부른다(설교 목차가 그 항목을 목록 안에 보이게 할 때 쓴다)
    // start: 첫 구역에 닿기 전에도 첫 칸을 켠다. 창이 낮은 PC에서는 맨 위에서 켜진 칸이 없었다(2026-12-29). 설교 목차는 머리말을 읽는 동안 비워 둔다
    bindSpy(links, section, signal, onChange, start = true) {
        if (!links.length) return;
        const ids = Array.from(links, link => link.dataset[section]);
        const els = ids.map(id => document.getElementById(id));
        let pads = null;
        let lastId;
        const update = () => {
            pads ||= els.map(el => el ? parseFloat(getComputedStyle(el).paddingTop) || 0 : 0);
            const threshold = window.innerHeight * 0.40;
            let activeId = start && els[0] ? ids[0] : null;
            els.forEach((el, i) => {
                if (el && el.getBoundingClientRect().top + pads[i] <= threshold) activeId = ids[i];
            });
            links.forEach(l => l.classList.toggle('is-active', l.dataset[section] === activeId));
            if (onChange && activeId !== lastId) {
                lastId = activeId;
                onChange(Array.from(links).find(l => l.dataset[section] === activeId) || null);
            }
        };
        // 스크롤 이벤트마다 바로 레이아웃을 읽으면 빠른 스크롤에서 진행 막대가 끊긴다.
        // 한 프레임에 한 번만 계산하도록 묶는다.
        let spyRaf = null;
        const onScroll = () => {
            if (!spyRaf) spyRaf = requestAnimationFrame(() => {
                spyRaf = null;
                if (signal?.aborted) return;
                // 옮겨 온 쪽을 나눠 그리는 동안에는 구역이 겹쳐 있어 엉뚱한 칸이 켜진다. 다 그린 뒤에 잰다(2026-12-28)
                if (document.querySelector('main.is-building')) onScroll();
                else update();
            });
        };
        window.addEventListener('scroll', onScroll, { passive: true, signal });
        // 첫 계산도 다음 프레임에 한다. 본문을 막 바꿔 끼운 직후 위치를 읽으면 레이아웃을 억지로
        // 먼저 계산해 스와이프 전환 시작이 늦어진다. 강조가 한 프레임 늦는 것은 보이지 않는다.
        onScroll();
    }
};

/* ── MediaRenderer ───────────────────────────────────────── */
const MediaRenderer = {
    render() {
        const el = document.getElementById('media-full');
        if (!el || !CHURCH_DATA.media) return;
        const { channelUrl, videos, shorts } = CHURCH_DATA.media;

        el.innerHTML = `
            <h2 class="sr-only">영상 목록</h2>
            <div class="video-grid">
                ${videos.map((v, i) => `
                    <a class="video-card" href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener noreferrer">
                        <div class="video-thumb">
                            <img src="https://img.youtube.com/vi/${v.id}/hqdefault.jpg" alt="" ${i < 3 ? 'fetchpriority="high"' : 'loading="lazy"'} width="480" height="360">
                            <span class="video-play-btn" aria-hidden="true"></span>
                        </div>
                        <div class="video-info">
                            <span class="video-category">${v.category}</span>
                            <h3 class="video-title">${v.title}</h3>
                            <p class="video-desc">${v.desc}</p>
                        </div>
                    </a>
                `).join('')}
            </div>
            ${this._shorts(shorts)}
            <div class="video-channel-cta">
                <a href="${channelUrl}" target="_blank" rel="noopener noreferrer" class="video-channel-link">
                    유튜브 채널 전체 보기
                </a>
            </div>
        `;
        this._bindShorts(el);
    },

    /* 쇼츠: 대표작 가로 목록 + 더보기(전체 제목·링크) — 페이지 길이를 늘리지 않으려는 구성 */
    _shorts(shorts) {
        if (!shorts || !shorts.featured || !shorts.featured.length) return '';
        const url = id => `https://www.youtube.com/shorts/${id}`;
        /* all은 최신순 — 맨 앞이 항상 '최신' 카드가 되고, 새 쇼츠를 앞에 넣으면 이전 최신은 목록으로 내려간다 */
        // 위 큰 카드로 이미 보인 영상은 쇼츠에서 되풀이하지 않는다(2026-12-22)
        const above = new Set((CHURCH_DATA.media.videos || []).map(v => v.id));
        const all = shorts.all.filter(v => !above.has(v.id));
        const latest = all[0];
        const cards = [{ ...latest, isLatest: latest.id === shorts.all[0].id, ...(shorts.featured.find(f => f.id === latest.id) || {}) },
            ...shorts.featured.filter(f => f.id !== latest.id)];
        const shown = new Set(cards.map(c => c.id));
        const rest = all.filter(v => !shown.has(v.id));
        return `
            <section class="shorts" aria-labelledby="shorts-title">
                <div class="shorts-head">
                    <h3 id="shorts-title" class="shorts-title">쇼츠</h3>
                    <div class="shorts-nav">
                        <button type="button" class="shorts-arrow" data-shorts-dir="-1" aria-label="이전 쇼츠">‹</button>
                        <button type="button" class="shorts-arrow" data-shorts-dir="1" aria-label="다음 쇼츠">›</button>
                    </div>
                </div>
                <div class="shorts-track" tabindex="0" aria-label="쇼츠 목록">
                    ${cards.map(v => `
                    <a class="shorts-card" href="${url(v.id)}" target="_blank" rel="noopener noreferrer">
                        <span class="shorts-thumb">
                            <img src="https://img.youtube.com/vi/${v.id}/hqdefault.jpg" alt="" loading="lazy" width="480" height="360">
                            <span class="video-play-btn" aria-hidden="true"></span>
                        </span>
                        <span class="video-category">${v.isLatest ? '최신' : v.category}</span>
                        <span class="shorts-card-title">${v.title}</span>
                        ${v.desc ? `<span class="shorts-card-desc">${v.desc}</span>` : ''}
                    </a>`).join('')}
                </div>
                <div class="shorts-more">
                    <button type="button" class="shorts-more-btn" aria-expanded="false" aria-controls="shorts-all">
                        나머지 쇼츠 ${rest.length}개 보기
                    </button>
                    <ol class="shorts-all" id="shorts-all" hidden>
                        ${rest.map(v => `<li><a href="${url(v.id)}" target="_blank" rel="noopener noreferrer">${v.title}</a></li>`).join('')}
                    </ol>
                </div>
            </section>
        `;
    },

    _bindShorts(root) {
        const track = root.querySelector('.shorts-track');
        if (!track) return;
        root.querySelectorAll('.shorts-arrow').forEach(b => {
            b.addEventListener('click', () => {
                track.scrollBy({ left: Number(b.dataset.shortsDir) * track.clientWidth * 0.8 });
            });
        });
        const btn = root.querySelector('.shorts-more-btn');
        const list = root.querySelector('.shorts-all');
        const total = list.children.length;
        btn.addEventListener('click', () => {
            const open = list.hidden;
            list.hidden = !open;
            btn.setAttribute('aria-expanded', String(open));
            btn.textContent = open ? '전체 목록 접기' : `나머지 쇼츠 ${total}개 보기`;
        });
    }
};

/* ── MediaHubRenderer ────────────────────────────────────── */
/* 미디어 허브(media.html)의 섹션 카드 — data.media.hub.cards 기준, 모양은 hubCards */
const MediaHubRenderer = {
    render() {
        const el = document.getElementById('media-hub');
        if (!el || !CHURCH_DATA.media || !CHURCH_DATA.media.hub) return;
        el.innerHTML = hubCards(CHURCH_DATA.media.hub.cards);
    }
};

/* ── PhotoGalleryRenderer ────────────────────────────────── */
const PhotoGalleryRenderer = {
    _pace: { duration: 240, easing: 'cubic-bezier(0.2, 0, 0, 1)' },

    // 보이는 사진의 지금 자리. 움직이던 중이면 그 자리에서 이어 가도록 재고 나서 멈춘다
    _places(grid) {
        const items = [...grid.querySelectorAll('.photo-item')];
        const places = new Map(items.filter(item => item.style.display !== 'none')
            .map(item => [item, item.getBoundingClientRect()]));
        items.forEach(item => item.getAnimations().forEach(motion => motion.cancel()));
        return places;
    },

    // 선택 바탕이 지금 보이는 자리와 너비. 미끄러지던 중이면 그 순간의 값이라 다음 분류로 끊기지 않고 이어진다
    _pill(label) {
        const box = label.getBoundingClientRect();
        const { width, transform } = getComputedStyle(label, '::after');
        const now = new DOMMatrix(transform === 'none' ? '' : transform);
        return { center: box.left + box.width / 2 + now.e, width: parseFloat(width) * now.a };
    },

    // 선택 바탕은 앞 분류에서 새 분류로 미끄러진다. 화면 안에서 자리만 바뀐 사진은 옮겨 가고,
    // 나머지는 떠오른다(먼 데서 날아오면 어지럽다). 자리를 모두 잰 뒤에 움직여야 배치를 한 번만 계산한다
    _move(grid, before, label, from) {
        const seen = box => box && box.bottom > 0 && box.top < window.innerHeight;
        label.getAnimations({ subtree: true }).forEach(motion => motion.cancel());
        const to = this._pill(label);
        const photos = [...grid.querySelectorAll('.photo-item')].filter(item => item.style.display !== 'none')
            .map(item => [item, item.getBoundingClientRect(), before.get(item)]).filter(([, now]) => seen(now));

        label.animate([{ transform: `translateX(${from.center - to.center}px) scaleX(${from.width / to.width})` },
            { transform: 'none' }], { ...this._pace, pseudoElement: '::after' });
        photos.forEach(([item, now, was]) => {
            const x = was ? was.left - now.left : 0, y = was ? was.top - now.top : 0;
            if (was && !x && !y) return;
            item.animate(seen(was)
                ? [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }]
                : [{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }], this._pace);
        });
    },

    // 분류를 바꾸자마자 보일 맨 위 두 장씩은 쪽을 다 연 뒤 미리 받는다. 빈 칸이 먼저 뜨지 않게 한다
    _warm(grid, categories, signal) {
        if (navigator.connection?.saveData) return;
        const warm = () => categories.forEach(c =>
            [...grid.querySelectorAll(`[data-category="${c}"] img`)].slice(0, 2).forEach(img => { img.loading = 'eager'; }));
        if (document.readyState === 'complete') warm();
        else window.addEventListener('load', warm, { once: true, signal });
    },

    render(signal) {
        const el = document.getElementById('gallery-full');
        if (!el || !CHURCH_DATA.photoGallery) return;
        const { badge, note, categories, photos } = CHURCH_DATA.photoGallery;

        el.innerHTML = `
            ${badge ? `
            <div class="draft-banner">
                <span class="draft-badge">${badge}</span>${note}
            </div>` : ''}
            <div class="photo-filters" role="group" aria-label="사진 분류 필터">
                ${categories.map((c, i) => `
                    <button class="photo-filter-btn${i === 0 ? ' is-active' : ''}"
                            data-filter="${c}" aria-pressed="${i === 0}" type="button"><span>${c}</span></button>
                `).join('')}
            </div>
            <div class="photo-grid" id="photo-grid-items">
                ${photos.map((p, i) => {
                    const isPending = p.thumb.includes('picsum');
                    return `
                    <button class="photo-item${isPending ? ' photo-item--pending' : ''}"
                            data-category="${p.category}"
                            data-src="${p.src}"
                            data-pending="${isPending}"
                            type="button"
                            aria-label="${isPending ? p.title + ' (사진 준비 중)' : p.alt + ' 크게 보기'}">
                        ${isPending
                            ? `<div class="photo-placeholder" aria-hidden="true">
                                <span class="photo-placeholder-label">${p.title}</span>
                                <span class="photo-placeholder-badge">준비중</span>
                               </div>`
                            : `<img src="${p.thumb}" alt="${p.alt}" ${i === 0 ? 'fetchpriority="high"' : i === 1 ? '' : 'loading="lazy"'} decoding="sync" width="480" height="320">`
                        }
                    </button>`;
                }).join('')}
            </div>
        `;

        const grid    = el.querySelector('#photo-grid-items');

        // 카테고리 필터
        el.querySelectorAll('.photo-filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.classList.contains('is-active')) return;
                const still = prefersReducedMotion() || !grid.animate;
                const from = still ? null : this._pill(el.querySelector('.photo-filter-btn.is-active span'));
                const before = still ? null : this._places(grid);
                el.querySelectorAll('.photo-filter-btn')
                  .forEach(b => { b.classList.remove('is-active'); b.setAttribute('aria-pressed', 'false'); });
                btn.classList.add('is-active');
                btn.setAttribute('aria-pressed', 'true');
                const filter = btn.dataset.filter;
                grid.querySelectorAll('.photo-item').forEach(item => {
                    const match = filter === '전체' || item.dataset.category === filter;
                    item.style.display = match ? '' : 'none';
                });
                if (still) return;
                this._move(grid, before, btn.querySelector('span'), from);
            });
        });
        this._warm(grid, categories, signal);

        // 라이트박스
        const lb      = document.getElementById('gallery-lightbox');
        if (!lb) return;
        const lbImg   = lb.querySelector('.gallery-lb-img');
        const lbClose = lb.querySelector('.gallery-lb-close');
        const lbCount = lb.querySelector('.gallery-lb-count');
        const visible = () => [...grid.querySelectorAll('.photo-item')]
            .filter(item => item.dataset.pending !== 'true' && item.style.display !== 'none');

        // 닫은 뒤 키보드 사용자가 보던 사진으로 돌아오도록 연 항목을 기억한다.
        let opener = null;
        const show = item => {
            opener = item;
            lbImg.src      = item.dataset.src;
            lbImg.alt      = item.querySelector('img').alt;
            const items = visible();
            const at = items.indexOf(item);
            lbCount.textContent = `${at + 1} / ${items.length}`;
            // 넘길 때 기다리지 않게 앞뒤 사진을 미리 받는다
            [1, -1].forEach(d => { new Image().src = items[(at + d + items.length) % items.length].dataset.src; });
        };
        // 고른 분류 안에서 앞뒤 사진으로 옮긴다. 끝에서는 처음으로 돌아간다.
        const step = dir => {
            const items = visible();
            show(items[(items.indexOf(opener) + dir + items.length) % items.length]);
        };
        const openLb = item => {
            show(item);
            lb.classList.add('is-open');
            document.body.style.overflow = 'hidden';
            lbClose.focus();
            BackClose.opened(closeLb);
        };
        const closeLb = () => {
            if (!lb.classList.contains('is-open')) return;
            lb.classList.remove('is-open');
            document.body.style.overflow = '';
            if (opener) { opener.focus(); opener = null; }
            BackClose.closed();
        };

        grid.addEventListener('click', e => {
            const item = e.target.closest('.photo-item');
            if (item && item.dataset.pending !== 'true') openLb(item);
        });
        lbClose.addEventListener('click', closeLb);
        // 사진·설명 글자·닫기 버튼이 아닌 곳(빈 배경, 안쪽 여백)을 누르면 닫는다
        lb.addEventListener('click', e => {
            const stepBtn = e.target.closest('.gallery-lb-step');
            if (stepBtn) { step(Number(stepBtn.dataset.step)); return; }
            if (!e.target.closest('.gallery-lb-img, .gallery-lb-close, .gallery-lb-nav')) closeLb();
        });
        // 옆으로 밀어 넘긴다. 두 손가락 확대와 위아래 움직임은 건드리지 않는다.
        let touch = null;
        lb.addEventListener('touchstart', e => {
            touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
        }, { passive: true });
        lb.addEventListener('touchend', e => {
            if (!touch || (window.visualViewport?.scale || 1) > 1.01) return;
            const dx = e.changedTouches[0].clientX - touch.x;
            const dy = e.changedTouches[0].clientY - touch.y;
            touch = null;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
        }, { passive: true });
        document.addEventListener('keydown', e => {
            if (!lb.classList.contains('is-open')) return;
            if (e.key === 'Escape') closeLb();
            if (e.key === 'ArrowLeft') step(-1);
            if (e.key === 'ArrowRight') step(1);
            // Tab은 창 안의 단추 사이에서만 돈다
            if (e.key === 'Tab') {
                e.preventDefault();
                const buttons = [...lb.querySelectorAll('button')];
                const at = buttons.indexOf(document.activeElement);
                buttons[(at + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
            }
        }, { signal });
        signal?.addEventListener('abort', () => {
            if (lb.classList.contains('is-open')) document.body.style.overflow = '';
        }, { once: true });
    }
};

// 제목 끝의 ↗만 다음 줄로 떨어지지 않게 마지막 낱말과 묶는다
const withMark = title => title.replace(/\S+$/, last => `<span class="nowrap">${last}<span class="ext-mark"></span></span>`);

/* ── PressRenderer ───────────────────────────────────────── */
// 교회 연혁 (about.html#history) — 섬기는 이들 약력과 같은 타임라인 마크업 재사용
const HistoryRenderer = {
    render(signal) {
        const el = document.getElementById('history-full');
        const h = CHURCH_DATA.history;
        if (!el || !h) return;
        // 같은 해 둘째 항목부터 연도를 비우므로, 핵심/전체 목록을 각각 따로 그린다
        // 「3-5」 같은 지번이 붙임표에서 두 줄로 갈라지지 않게 묶는다(2026-12-29)
        const lot = text => text.replace(/\d+-\d+,?/g, '<span class="nowrap">$&</span>');
        const list = (items) => items.map((m, i) => `
            <li class="bio-milestone">
                <span class="bio-year">${i === 0 || items[i - 1].year !== m.year ? m.year : ''}</span>
                <span class="bio-dot"></span>
                <span class="bio-text"><span class="history-date">${m.date}</span>${lot(m.text)}${m.first ? ' <span class="bio-first">최초</span>' : ''}</span>
            </li>`).join('');
        const keyItems = h.items.filter(m => m.key);
        el.innerHTML = `
            <div class="section-header">
                ${h.eyebrow ? `<p class="section-eyebrow">${h.eyebrow}</p>` : ''}
                <h2 class="section-title">${h.title}</h2>
                <p class="section-sub">${h.sub}</p>
            </div>
            <ul class="bio-timeline history-timeline" id="history-key">${list(keyItems)}</ul>
            <ul class="bio-timeline history-timeline" id="history-all" hidden="until-found">${list(h.items)}</ul>
            <button type="button" class="more-toggle history-toggle" aria-controls="history-all"></button>`;

        const keyList = el.querySelector('#history-key');
        const allList = el.querySelector('#history-all');
        const btn = el.querySelector('.history-toggle');
        const set = (expand) => {
            keyList.hidden = expand;
            if (expand) allList.removeAttribute('hidden');
            else allList.setAttribute('hidden', 'until-found');
            btn.setAttribute('aria-expanded', String(expand));
            btn.innerHTML = `<span>${expand ? h.lessLabel : `${h.moreLabel} (${h.items.length})`}</span>`
                + '<svg class="more-toggle-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">'
                + '<path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        };
        btn.addEventListener('click', () => {
            const expand = btn.getAttribute('aria-expanded') !== 'true';
            set(expand);
            // 접을 때 목록이 짧아져 버튼이 화면 밖으로 밀리지 않게 단락 머리로 돌아감
            if (!expand && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' });
        });
        // Ctrl+F로 접힌 항목을 찾으면 전체 연혁을 펼침
        allList.addEventListener('beforematch', () => set(true));
        window.addEventListener('beforeprint', () => set(true), { signal });
        set(false);
    }
};

const PressRenderer = {
    render() {
        const el = document.getElementById('press-table');
        if (!el || !CHURCH_DATA.press) return;

        const articles = [...CHURCH_DATA.press].sort((a, b) => b.date.localeCompare(a.date));
        const years = new Map();
        articles.forEach(article => {
            const year = article.date.slice(0, 4);
            if (!years.has(year)) years.set(year, []);
            years.get(year).push(article);
        });

        const itemHtml = ({ id, category, media, title, summary, date, url }) => {
            const month = date.slice(5, 7);
            return `
                <li class="press-item"${id ? ` id="${id}"` : ''}>
                    <p class="press-meta">
                        <span class="press-category">${category}</span>
                        <span class="press-source">${media} <time datetime="${date.slice(0, 4)}-${month}">${Number(month)}월</time></span>
                    </p>
                    <a href="${url}" target="_blank" rel="noopener" class="press-link">${id ? withMark(title) : title}<span class="sr-only">(새 창)</span></a>
                    ${summary ? `<p class="press-summary">${summary}</p>` : ''}
                    ${id ? `<p class="press-share">
                        <button type="button" class="share-btn" data-share="${id}">${icon('link')}<span class="sr-only">공유: ${title}</span></button>
                        <span class="share-status" role="status"></span>
                    </p>` : `<span class="press-mark">${icon('external')}</span>`}
                </li>`;
        };

        el.innerHTML = [...years].map(([year, list]) => `
            <section class="press-group" aria-labelledby="press-${year}">
                <h2 class="press-year" id="press-${year}">${year}</h2>
                <ul class="press-list">${list.map(itemHtml).join('')}</ul>
            </section>`).join('');

        // 공유 주소는 이 기사 칸으로 바로 가는 press.html#id다
        el.onclick = async event => {
            const button = event.target.closest('.share-btn');
            if (!button) return;
            const article = articles.find(a => a.id === button.dataset.share);
            const url = `${location.origin}${location.pathname}#${article.id}`;
            const result = await SermonShare.send({ title: article.title, url }, navigator);
            const status = button.nextElementSibling;
            status.textContent = { copied: '주소를 복사했습니다.', failed: '주소창의 주소를 복사하시면 됩니다.' }[result] || '';
            setTimeout(() => { status.textContent = ''; }, 2500);
        };
    }
};

/* ── FaqRenderer ─────────────────────────────────────────── */
const FaqRenderer = {
    render() {
        const el = document.getElementById('faq-full');
        if (!el || !CHURCH_DATA.faq) return;
        const faq = CHURCH_DATA.faq;

        const refsHtml = (refs) => (refs && refs.length)
            ? `<p class="faq-refs"><span class="faq-refs-label">출처</span>${refs.map(r =>
                  `<a href="${r.url}" target="_blank" rel="noopener noreferrer" class="faq-ref">${r.label}</a>`
              ).join('')}</p>`
            : '';

        const catsHtml = faq.categories.map(cat => `
            <section class="faq-cat" aria-labelledby="faqcat-${cat.id}">
                <h2 class="faq-cat-title" id="faqcat-${cat.id}">
                    <span class="faq-cat-icon" aria-hidden="true">${icon(cat.icon)}</span>${cat.title}
                </h2>
                <div class="faq-list">
                    ${cat.items.map((item, i) => `
                        <details class="faq-item" id="faq-${cat.id}-${i + 1}">
                            <summary class="faq-q">
                                <span class="faq-q-text">${item.q}</span>
                                <span class="faq-q-mark" aria-hidden="true"></span>
                            </summary>
                            <div class="faq-a">
                                ${(item.a || '').split('\n\n').map((para, i) =>
                                    `<p class="${i === 0 ? 'faq-a-lead' : 'faq-a-text'}">${para}</p>`
                                ).join('')}
                                ${refsHtml(item.refs)}
                            </div>
                        </details>
                    `).join('')}
                </div>
            </section>
        `).join('');

        el.innerHTML = `
            ${catsHtml}
            ${faq.note ? `<div class="guide-banner"><p>${faq.note}</p></div>` : ''}
        `;
    }
};

/* ── ScrollReveal ────────────────────────────────────────── */
/* ── 접기·펼치기 (긴 페이지 요약 보기) ─────────────────────────
   핵심 정보는 그대로 두고 보조 설명만 접어 스크롤 길이를 줄인다.
   본문 설명은 펼쳐 두고, 길고 보조적인 자료(이력·부가 설명·긴 목록)만 한 구역에 버튼 하나로 접는다
   — 짧은 항목까지 접으면 여러 번 눌러야 읽을 수 있어 오히려 불편하다.
   버튼은 항상 '보이는 부분 바로 아래 · 숨긴 부분 바로 위'에 두어, 눌러도 제자리에서 아래로 펼쳐진다.
   text  : 앞의 keep개 자식만 보이고 나머지를 블록 안 .more-body로 묶음
   items : 목록·그리드의 앞 items개만 보이고 나머지는 같은 클래스의 형제 컨테이너(.more-body)로 옮김
   .more-body는 hidden="until-found" → Ctrl+F로 찾으면 브라우저가 자동으로 펼침 */
const MoreToggle = {
    _TARGETS: [
        { sel: '.clergy-card .bio-section', keep: 0, label: '주요 이력 보기' },
        // 예배와 기도 쪽은 아무것도 접지 않고 쭉 보여 준다(사용자 지시 2026-12-11, 2027-01-01)
        { sel: '#sundays-special .grid', items: 6, label: '특별 주일 더 보기' },
        // narrow: 휴대폰 폭에서만 접는다(넓은 화면은 한눈에 읽힌다)
        { sel: '#climate .story-value-body, #vegan .story-value-body, #animals .story-value-body', keep: 3, label: '더 읽기', narrow: true },
        { sel: '#logo-intro .logo-meaning', keep: 2, label: '로고에 담긴 뜻 보기', narrow: true },
        { sel: '.refs-wrap', keep: 0, label: '참고 자료 보기', narrow: true },
        { sel: '.bishop-card .bishop-more', keep: 0, label: '주교 약력 더 보기' },
    ],
    // 숨길 부분이 이보다 짧으면 버튼이 오히려 번거로우므로 접지 않음
    _MIN_HIDDEN_PX: 120,
    _seq: 0,

    init() {
        // 인쇄 시에는 모두 펼쳐서 출력
        window.addEventListener('beforeprint', () => {
            document.querySelectorAll('.more-toggle[aria-expanded="false"]').forEach(b => this._set(b, true));
        });
    },

    render() {
        // 높이를 모두 먼저 잰 뒤 한꺼번에 접는다. 하나 접고 다음 것을 재면 그때마다
        // 페이지 전체 레이아웃을 다시 계산해, 스와이프 전환이 시작되기 전 화면이 멈춘다.
        const plans = [];
        this._TARGETS.forEach(t => {
            document.querySelectorAll(t.sel).forEach(el => {
                if (el.dataset.moreReady) return;
                const rest = this._foldable(el, t);
                if (rest) plans.push([el, t, rest]);
            });
        });
        plans.forEach(([el, t, rest]) => this._setup(el, t, rest));
    },

    _foldable(el, t) {
        if (t.narrow && !window.matchMedia?.('(max-width: 599px)').matches) return null;
        const rest = Array.from(el.children).slice(t.items || t.keep);
        if (!rest.length) return null;
        if (rest.reduce((sum, n) => sum + n.getBoundingClientRect().height, 0) < this._MIN_HIDDEN_PX) return null;
        return rest;
    },

    _setup(el, t, rest = this._foldable(el, t)) {
        if (!rest) return;

        const body = document.createElement('div');
        body.id = `more-${++this._seq}`;
        const label = t.items ? `${t.label} (${rest.length})` : t.label;
        const btn = this._button(body.id, label);
        rest.forEach(n => body.appendChild(n));
        // 같은 이름의 버튼이 여럿일 때 화면 낭독기가 대상을 알 수 있게 소제목을 설명으로 잇는다
        const heading = el.querySelector(':scope > h3');
        if (heading) {
            if (!heading.id) heading.id = `${body.id}-title`;
            btn.setAttribute('aria-describedby', heading.id);
        }
        if (t.items) {
            // 그리드 배치를 그대로 쓰도록 원래 컨테이너의 클래스를 이어받는다
            body.className = `${el.className} more-body`;
            el.after(btn, body);
        } else {
            body.className = 'more-body';
            el.append(btn, body);
        }
        el.dataset.moreReady = '1';
        body.addEventListener('beforematch', () => this._set(btn, true));
        this._set(btn, false);
    },

    _button(controls, openLabel) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'more-toggle';
        btn.setAttribute('aria-controls', controls);
        btn.dataset.openLabel = openLabel;
        btn.addEventListener('click', () => {
            // 버튼 위쪽 내용은 변하지 않지만, 브라우저 스크롤 보정으로 버튼이 밀리지 않게 제자리 고정
            const before = btn.getBoundingClientRect().top;
            this._set(btn, btn.getAttribute('aria-expanded') !== 'true');
            const shift = btn.getBoundingClientRect().top - before;
            if (shift) window.scrollBy({ top: shift, behavior: 'instant' });
        });
        return btn;
    },

    _set(btn, expand) {
        const body = document.getElementById(btn.getAttribute('aria-controls'));
        if (!body) return;
        if (expand) body.removeAttribute('hidden');
        else body.setAttribute('hidden', 'onbeforematch' in document.body ? 'until-found' : '');
        btn.setAttribute('aria-expanded', String(expand));
        btn.innerHTML = `<span>${expand ? '접기' : btn.dataset.openLabel}</span>`
            + '<svg class="more-toggle-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">'
            + '<path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    },

    // 앵커 이동 대상이 접힌 영역 안에 있으면 먼저 펼침
    reveal(target) {
        document.querySelectorAll('.more-toggle[aria-expanded="false"]').forEach(btn => {
            const body = document.getElementById(btn.getAttribute('aria-controls'));
            if (body && body.contains(target)) this._set(btn, true);
        });
    }
};

/* 스크롤해 내려가면 아래쪽 블록이 스르륵 떠오른다(설교 원고를 뺀 페이지, 2026-11-29 전면 개편).
   - 처음 열었을 때 화면에 이미 보이는 요소는 손대지 않는다. 보이던 것을 숨겼다가 다시 띄우면 번쩍인다.
   - 같은 순간 들어온 블록끼리만 70ms씩 차례로 띄운다. 고정 지연을 두면 늦게 스크롤해도 굼뜨다.
   - 다 떠오르면 등장용 클래스를 떼어 요소 본래의 transition·hover로 돌려 놓는다. */
const ScrollReveal = {
    _observer: null,
    // 여러 개가 나란한 묶음은 자식 하나하나를 차례로 띄운다
    _groups: '.grid, .story-values, .anglican-pillars, .mission-marks, .liturgy-steps, .resource-grid',
    // 고정·sticky 요소와 탭은 움직이지 않는다(조상에 transform이 걸리면 위치 기준이 바뀐다)
    // 사진과 영상 목록은 훑어 내려가며 보는 것이라 투명하게 숨겼다 띄우지 않는다(2026-12-27)
    _skip: '.photo-grid, .video-grid, .shorts-track, dialog, .page-switch, nav[data-swipe-tabs], .gc-page-nav, .side-nav-host, .sermon-toc, .reading-contents-head',
    // 안으로 들어가 자식을 대상으로 삼는 감싸개
    _wrappers: 'section, article, .container, .sermon-reading-layout, .sermon-reading-text',

    _targets(main) {
        const found = [];
        const tall = window.innerHeight;   // 화면보다 긴 블록은 안으로 들어가 아래쪽 자식만 띄운다
        // card: 묶음 속 카드 한 장. 카드 안 내용을 따로 띄우면 빈 카드가 먼저 보이므로 통째로 움직인다.
        const visit = (el, depth, card = false) => {
            if (el.matches(this._skip) || el.matches('script, style, template, link, [hidden], .sr-only')) return;
            const kids = Array.from(el.children);
            // 접힌 「더 보기」·닫힌 details 안은 펼칠 때 바로 보여야 하므로 건드리지 않는다
            if (el.matches('.more-body[hidden]') || (el.matches('details') && !el.open)) return;
            const hasSkip = Boolean(el.querySelector(this._skip));
            const descend = kids.length > 0 && (hasSkip || !card && (
                el.matches(this._wrappers) || el.matches(this._groups) ||
                el.getBoundingClientRect().height > tall && kids.length > 1));
            if (descend) {
                if (depth >= 6) return;   // 더 못 들어가면 sticky를 품은 조상을 통째로 움직이지 않는다
                const group = el.matches(this._groups);
                kids.forEach(kid => visit(kid, depth + 1, group));
                return;
            }
            if (getComputedStyle(el).display.startsWith('inline') && el.parentElement !== main) return;
            found.push(el);
        };
        if (document.body.classList.contains('home')) {
            // 홈은 구역 카드 하나가 한 덩어리로 떠오른다. 카드 속 요소를 따로 움직이면 빈 카드가 먼저 보인다.
            main.querySelectorAll(':scope > .section > .container').forEach(el => {
                if (!el.querySelector(this._skip)) found.push(el);
            });
        } else {
            Array.from(main.children).forEach(el => { if (!el.matches('.page-hero, .hero')) visit(el, 0); });
        }
        return found;
    },

    init(signal) {
        this._observer?.disconnect();
        this._observer = null;
        // 다시 고를 때 이전에 숨겨 둔 요소가 투명하게 남지 않게 먼저 푼다
        document.querySelectorAll('.reveal').forEach(el => {
            el.classList.remove('reveal', 'visible');
            if (el.dataset.revealDelay !== undefined) { el.style.transitionDelay = el.dataset.revealDelay; delete el.dataset.revealDelay; }
        });
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        // 설교·강연 원고는 읽는 글이라 움직이지 않는다(2026-12-03 사용자 지적: 어지럽다)
        if (document.querySelector('.sermon-reading')) return;
        if (!window.IntersectionObserver) return;
        const main = document.querySelector('main');
        if (!main) return;

        const done = el => {
            el.classList.remove('reveal', 'visible');
            el.style.transitionDelay = el.dataset.revealDelay || '';   // 본래 지연 값을 되돌린다
            delete el.dataset.revealDelay;
        };
        const observer = new IntersectionObserver(entries => {
            const shown = entries.filter(entry => entry.isIntersecting)
                .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
            shown.forEach((entry, i) => {
                const el = entry.target;
                observer.unobserve(el);
                el.dataset.revealDelay = el.style.transitionDelay;
                el.style.transitionDelay = `${Math.min(i, 5) * 70}ms`;
                el.classList.add('visible');
                const finish = event => {
                    if (event && (event.target !== el || event.propertyName !== 'opacity')) return;
                    el.removeEventListener('transitionend', finish);
                    clearTimeout(timer);
                    done(el);
                };
                const timer = setTimeout(finish, 1400);
                el.addEventListener('transitionend', finish);
                signal?.addEventListener('abort', () => clearTimeout(timer), { once: true });
            });
        }, { threshold: 0 });   // 바닥 여백을 깎으면 맨 아래 요소가 끝내 안 들어올 수 있다
        this._observer = observer;
        signal?.addEventListener('abort', () => observer.disconnect(), { once: true });

        // 다음 프레임에 위치를 한꺼번에 읽고 한꺼번에 숨긴다. 숨길 것은 모두 첫 화면 아래라 한 프레임 늦어도
        // 보이지 않고, 본문을 막 바꿔 끼운 직후 레이아웃을 억지로 다시 계산하지 않아도 된다.
        requestAnimationFrame(() => {
            if (signal?.aborted || this._observer !== observer || !main.isConnected) return;
            const fold = window.innerHeight;
            const below = this._targets(main).filter(el => {
                const r = el.getBoundingClientRect();
                return r.height > 0 && r.top >= fold;
            });
            below.forEach(el => el.classList.add('reveal'));
            below.forEach(el => observer.observe(el));
        });
    }
};

/* ── ScrollProgress ──────────────────────────────────── */
const ScrollProgress = {
    init() {
        const bar = document.createElement('div');
        bar.id = 'scroll-progress-bar';
        bar.setAttribute('aria-hidden', 'true');
        document.body.prepend(bar);

        // 전체 높이는 레이아웃이 바뀔 때만 다시 잰다. 스크롤마다 scrollHeight를 읽으면
        // 브라우저가 레이아웃을 강제로 다시 계산해 막대가 끊긴다.
        let docHeight = 0;
        const measure = () => {
            docHeight = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        };

        // 스크롤 이벤트는 모바일 관성 스크롤에서 간격이 들쭉날쭉하다. 값을 바로 옮기면
        // 막대가 툭툭 끊겨 보이므로, 프레임 시간 기준 지수 보간으로 목표값을 따라가게 한다.
        const TAU = 90;          // 시정수(ms): 작을수록 빨리 따라붙는다
        const EPSILON = 0.0005;  // 이만큼 가까워지면 목표값에 맞추고 애니메이션을 멈춘다
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let rafId = null;
        let current = 0;
        let last = 0;

        // iOS 고무줄 스크롤(범위 밖 scrollY)은 0~1로 자른다
        const target = () => (docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0);
        const paint = () => { bar.style.transform = `scaleX(${current})`; };
        const frame = (now) => {
            const goal = target();
            const dt = Math.min(now - last, 100); // 탭 복귀 직후의 큰 시간 간격은 잘라낸다
            last = now;
            // 손으로 스크롤할 때만 따라 미끄러진다. 쪽을 바꾸거나 읽던 자리로 돌아온 움직임은 곧바로 맞춘다
            current = reduceMotion.matches || !UserScroll.active ? goal : current + (goal - current) * (1 - Math.exp(-dt / TAU));
            if (Math.abs(goal - current) < EPSILON) {
                current = goal;
                rafId = null;
            } else {
                rafId = requestAnimationFrame(frame);
            }
            paint();
        };
        const kick = () => {
            if (rafId) return;
            last = performance.now();
            rafId = requestAnimationFrame(frame);
        };

        measure();
        window.addEventListener('scroll', kick, { passive: true });
        window.addEventListener('resize', () => { measure(); kick(); }, { passive: true });
        // 등장 애니메이션·이미지 로딩으로 페이지 높이가 바뀌면 다시 잰다
        if (window.ResizeObserver) {
            new ResizeObserver(() => { measure(); kick(); }).observe(document.body);
        }
        // 쪽을 바꾼 바로 그 장면부터 맞는다. 스크롤 알림을 기다리면 앞 쪽의 막대가 한 장면 남았다
        this.sync = () => { measure(); current = target(); paint(); };
        this.sync();
    },
    sync() {},   // init 전에는 할 일이 없다
};

/* ── SwipePageTransition ────────────────────────────────── */
const SwipePageTransition = {
    _key: 'menu-swipe-transition',
    _type: 'menu-swipe',

    _read() {
        try {
            const state = JSON.parse(sessionStorage.getItem(this._key));
            if (state?.expires > Date.now()) return state;
        } catch { /* 저장소를 사용할 수 없으면 일반 이동 */ }
        return null;
    },

    // 손을 뗀 속도를 그대로 이어받는 시간. 곡선(style.css menu-swipe)의 첫 기울기가 3이라
    // 남은 거리 × 3 ÷ 손가락 속도면 화면이 손가락과 같은 빠르기로 출발한다.
    // 천천히 놓아도 너무 늘어지지 않게, 세게 튕겨도 너무 끊기지 않게 범위를 둔다.
    duration(travel, velocity = 0) {
        const speed = Math.max(Math.abs(velocity), 1.2);
        return Math.round(Math.min(300, Math.max(200, 3 * Math.abs(travel) / speed)));
    },

    prepare(link, travel, velocity) {
        if (!window.PageSwapEvent || !window.PageRevealEvent) return false;
        const url = new URL(link.href);
        if (url.origin !== window.location.origin || url.href === window.location.href) return false;
        try {
            sessionStorage.setItem(this._key, JSON.stringify({
                from: window.location.href, to: url.href, travel, duration: this.duration(travel, velocity),
                expires: Date.now() + 4000,
            }));
            return true;
        } catch {
            return false;
        }
    },

    // 스와이프로 막 도착한 페이지인지. pagereveal 전에는 저장된 상태로, 뒤에는 기록한 값으로 판단한다.
    arrived() {
        if (this._arrived) return true;
        if (!window.PageRevealEvent) return false;
        return this._read()?.to === window.location.href;
    },

    _activate(transition, travel, duration = this.duration(travel)) {
        const style = document.documentElement.style;
        style.setProperty('--menu-swipe-travel', travel + 'px');
        style.setProperty('--menu-swipe-duration', duration + 'ms');
        transition.finished.finally(() => {
            if (style.getPropertyValue('--menu-swipe-travel') === travel + 'px') {
                style.removeProperty('--menu-swipe-travel');
                style.removeProperty('--menu-swipe-duration');
            }
        }).catch(() => {});
    },

    init() {
        window.addEventListener('pageswap', event => {
            const transition = event.viewTransition;
            if (!transition) return;
            transition.ready.catch(() => {});
            const state = this._read();
            if (state?.from === window.location.href && (!event.activation?.entry?.url || state.to === event.activation.entry.url)) {
                transition.types.add(this._type);
            } else {
                transition.skipTransition();
            }
        });
        window.addEventListener('pagereveal', event => {
            const transition = event.viewTransition;
            transition?.ready.catch(() => {});
            const state = this._read();
            try { sessionStorage.removeItem(this._key); } catch {}
            if (transition && state?.to === window.location.href) {
                this._arrived = true;
                transition.types.add(this._type);
                this._activate(transition, state.travel, state.duration);
            } else {
                transition?.skipTransition();
            }
        });
    },

    update(travel, callback, signal, velocity) {
        const transition = document.startViewTransition({ update: callback, types: [this._type] });
        const abort = () => transition.skipTransition();
        signal.addEventListener('abort', abort, { once: true });
        transition.ready.catch(() => {});
        this._activate(transition, travel, this.duration(travel, velocity));
        return transition.finished.finally(() => signal.removeEventListener('abort', abort));
    },
};

SwipePageTransition.init();

/* ── ChurchSky — 홈 첫 화면 건물 그림을 새벽·낮·밤으로 바꾼다(2026-12-24, 새벽은 2026-12-31 사용자 지시) ── */
// 새 성당 자리에서 본 해의 높이를 계산하므로 계절마다 다른 일출·일몰을 따르고, 보는 사람의 시간대와 상관없다.
// index.html 머리의 짧은 스크립트가 같은 계산으로 첫 그림을 고른다. 계산을 바꾸면 양쪽을 함께 고친다(tests/churchSky.test.js).
const ChurchSky = {
    // 새벽(dawn)은 오전에 해 높이가 -6°~6°인 동안이다. 해 뜨기 30분쯤 전부터 뜬 뒤 40분쯤까지다.
    phase(time) {
        const r = Math.PI / 180, d = time / 864e5 - 10957.5, g = (357.529 + .98560028 * d) * r;
        const l = (280.459 + .98564736 * d + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * r, e = 23.439 * r;
        const dec = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
        const h = (280.4606 + 360.9856473 * d + 126.82) * r - ra, lat = 37.46 * r;
        const up = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h);
        return Math.sin(h) < 0 && Math.abs(up) < .10453 ? 'dawn' : up < -.01454 ? 'night' : 'day';
    },

    // 아직 화면에 없는 문서(PageSwitch가 받은 쪽)는 바로 바꾼다.
    apply(root, time = Date.now()) {
        const img = root.querySelector?.('.home-hero-image');
        if (!img) return;
        const sky = this.phase(time);
        for (const name of ['srcset', 'src']) {
            const now = img.getAttribute(name);
            if (now) img.setAttribute(name, now.replace(/church-(?:dawn|day|night)-/g, `church-${sky}-`));
        }
        img.removeAttribute('loading');
    },

    // 보이는 그림은 새 그림을 다 받은 뒤에 바꾼다. 연결이 끊겨 못 받으면 지금 그림을 두고 다음 차례에 다시 해 본다.
    _loading: null,
    async refresh(time = Date.now()) {
        const img = document.querySelector('.home-hero-image');
        const sky = this.phase(time);
        if (!img || this._loading || img.getAttribute('srcset').includes(`church-${sky}-`)) return;
        const next = this._loading = new Image();
        next.sizes = img.getAttribute('sizes');
        next.srcset = img.getAttribute('srcset').replace(/church-(?:dawn|day|night)-/g, `church-${sky}-`);
        try {
            await next.decode();
            for (const { name, value } of img.attributes) if (!['src', 'srcset', 'sizes'].includes(name)) next.setAttribute(name, value);
            img.replaceWith(next);
        } catch { /* 다음 차례에 다시 */ }
        finally { this._loading = null; }
    },

    // 열어 둔 화면도 해가 뜨고 지면 바뀐다. 다른 앱에 다녀오거나 뒤로 가기로 돌아왔을 때는 바로 맞춘다.
    init() {
        const update = () => { if (!document.hidden) this.refresh(); };
        setInterval(update, 60000);
        document.addEventListener('visibilitychange', update);
        window.addEventListener('pageshow', update);
    },
};

/* ── HeroLine — 하위 쪽 제목 아래 한 줄(2026-12-26 사용자 확정) ─────────
   이번 주 소식이 있는 쪽만 설명 대신 소식을 보인다. 자료에 없으면 HTML에 적힌 설명이 그대로 남는다.
   화면이 뜬 뒤 글이 바뀌지 않도록 data.js만 쓴다(전례독서 JSON을 받지 않는다). */
const HeroLine = {
    render(now = new Date()) {
        const el = document.querySelector('[data-hero-line]');
        if (!el) return;
        const line = this[`_${el.dataset.heroLine}`]?.(now);
        if (!line) return;
        el.textContent = line.text;
        if (!line.link) return;
        const a = document.createElement('a');
        a.href = line.link.href;
        a.textContent = line.link.label;
        el.append(' ', a);
    },

    // 다가오는 주일(오늘이 주일이면 오늘). 해외에서 열어도 한국 날짜로 본다. 주보를 올릴 때 이번 주와 다음 주가 data.js에 함께 들어온다
    _sunday(now) {
        const seoul = new Date(now.getTime() + 9 * 36e5);
        const wait = (7 - seoul.getUTCDay()) % 7;
        seoul.setUTCDate(seoul.getUTCDate() + wait);
        const month = seoul.getUTCMonth() + 1, day = seoul.getUTCDate();
        const { currentReadings, nextReadings } = CHURCH_DATA.worship;
        const found = [currentReadings, nextReadings].find(r => r?.date === `${seoul.getUTCFullYear()}년 ${month}월 ${day}일`);
        return found?.week ? { month, day, week: found.week, today: !wait } : null;
    },

    // 주일 낮 12시, 예배가 끝날 때부터는 다음 주일을 안내한다
    _worship(now) {
        const sunday = this._sunday(new Date(now.getTime() + 12 * 36e5));
        const time = CHURCH_DATA.worship.main.find(w => w.id === 'main')?.time?.replace(/^일요일\s*/, '').replace(/ /g, '\u00A0');   // 좁은 화면에서 「오전 / 11:00」으로 갈라지지 않게
        return sunday && time ? { text: `${sunday.month}월 ${sunday.day}일(주일) ${time} · ${sunday.week}` } : null;
    },

    _sundays(now) {
        const sunday = this._sunday(now);
        return sunday && { text: `${sunday.today ? '오늘은' : '이번 주일은'} ${sunday.week}입니다.` };
    },

    // 두 주가 지난 원고는 「새」라고 하지 않고 설명을 그대로 둔다
    _media(now) {
        const item = CHURCH_DATA.sermons.items[0];
        if (!item || now - new Date(`${item.date}T00:00:00+09:00`) > 14 * 864e5) return null;
        return { text: `새 ${item.kind || '설교'}`, link: { href: `sermon-${item.pageId}.html`, label: item.title } };
    },
};

/* ── UserScroll — 방문자가 이 쪽에서 화면을 직접 건드렸는지 ─────────
   쪽을 그릴 때마다 처음으로 돌린다. 건드리기 전의 스크롤은 읽던 자리로 돌아가는 등 코드가 옮긴 것이므로
   머리글 글자와 진행 막대가 미끄러지지 않고 곧바로 최종 모습으로 선다(2026-12-29 사용자 지적 「뒤로 가면 튄다」). */
const UserScroll = {
    active: false,
    _bound: false,
    reset() {
        this.active = false;
        if (this._bound || typeof window === 'undefined') return;
        this._bound = true;
        const on = () => { this.active = true; };
        ['touchstart', 'pointerdown', 'wheel', 'keydown'].forEach(type =>
            window.addEventListener(type, on, { capture: true, passive: true }));
    }
};

/* ── PageTitle — 제목이 머리글 뒤로 올라가면 머리글에 그 쪽 제목을 보인다 ─────────
   모양은 style.css .nav-page-title(휴대폰 폭만). 넓은 화면은 메뉴에 지금 쪽이 표시된다.
   손으로 스크롤할 때만 글자가 미끄러져 바뀐다. 뒤로 가기·새로고침으로 읽던 자리에 돌아오면 첫 장면부터 제목이 서 있다. */
const PageTitle = {
    watch(signal) {
        const nav = document.getElementById('main-nav');
        const slot = nav?.querySelector('.nav-page-title');
        if (!slot) return;
        const heading = document.querySelector('.page-hero h1');
        const apply = hidden => {
            nav.classList.toggle('page-title-instant', !UserScroll.active);
            if (hidden) slot.textContent = heading.textContent.trim();
            nav.classList.toggle('has-page-title', hidden);
        };
        if (!heading || typeof IntersectionObserver !== 'function') { apply(false); return; }
        const covered = () => {
            const top = nav.offsetHeight;
            return heading.getBoundingClientRect().bottom <= top;
        };
        // 그리기 직전(스크롤 자리를 정한 뒤)에 한 번 재서 맞춘다. 관찰자의 첫 알림은 한 장면 늦다
        apply(covered());
        if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => { if (!signal.aborted) apply(covered()); });
        }
        const seen = new IntersectionObserver(entries => {
            const { isIntersecting, boundingClientRect, rootBounds } = entries.at(-1);
            apply(!isIntersecting && boundingClientRect.top < (rootBounds?.top ?? nav.offsetHeight));
        }, { rootMargin: `-${nav.offsetHeight}px 0px 0px 0px` });
        seen.observe(heading);
        signal.addEventListener('abort', () => seen.disconnect(), { once: true });
    },
};

/* ── HeroArrows — 제목 양옆의 옅은 화살표(2026-12-26 사용자 확정) ─────────
   상위 메뉴 여섯 쪽에서 옆 메뉴로 간다. 순서는 밀기와 같다(SwipeNavigation._destination). 모양은 style.css .hero-arrow(휴대폰 폭만). */
const HeroArrows = {
    render(signal) {
        const hero = document.querySelector('main > .page-hero');
        const nav = document.getElementById('nav-menu');
        if (!hero || !nav || hero.querySelector('.hero-arrow') || !SwipeNavigation._onMenuPage(nav)) return;
        for (const [side, dx, word, path] of [['prev', 1, '이전', 'm15 5-7 7 7 7'], ['next', -1, '다음', 'm9 5 7 7-7 7']]) {
            const link = SwipeNavigation._destination({ nav }, dx);
            if (!link) continue;
            const name = link.matches('.nav-logo') ? '홈' : link.textContent.trim();
            const a = document.createElement('a');
            a.className = `hero-arrow hero-arrow--${side}`;
            a.href = link.getAttribute('href');
            a.setAttribute('aria-label', `${word} 메뉴, ${name}`);
            a.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${path}"/></svg><span aria-hidden="true">${name}</span>`;
            a.addEventListener('click', event => this._go(event, a, dx));
            hero.append(a);
        }
        this._rest(hero, signal);
    },

    // 쪽이 열릴 때 잠깐 보이고 사라진다. 제목을 누르거나, 밀거나, 맨 위로 돌아오면 다시 보인다
    _rest(hero, signal) {
        let timer;
        this._wake = () => {
            clearTimeout(timer);
            hero.classList.remove('is-quiet');
            timer = setTimeout(() => hero.classList.add('is-quiet'), 1000);
        };
        this._wake();
        // touchstart에서 보이게 하면 그 손가락이 막 나타난 화살표를 눌러 버리므로 click에서 한다
        hero.addEventListener('click', this._wake, { signal });
        window.addEventListener('pageshow', event => { if (event.persisted) this._wake(); }, { signal });
        const seen = window.IntersectionObserver && new IntersectionObserver(([entry]) => { if (entry.isIntersecting) this._wake(); }, { rootMargin: '-60px 0px 0px' });
        seen?.observe(hero.querySelector('h1'));
        signal?.addEventListener('abort', () => { clearTimeout(timer); seen?.disconnect(); }, { once: true });
    },

    // 밀었을 때와 같은 움직임으로 넘어간다
    _go(event, a, dx) {
        const target = PageSwitch.targetFor(a);
        if (!target || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const slides = window.PageRevealEvent && document.startViewTransition && !prefersReducedMotion();
        PageSwitch.go(target, true, slides ? -dx * window.innerWidth : 0);
    },

    // 손가락이 dx만큼 움직였을 때의 모습. 넘어가는 거리(limit)에 닿으면 이름이 다 진해진다
    pull(main, dx, limit) {
        const hero = main.querySelector?.('.page-hero');
        const arrows = hero?.querySelectorAll('.hero-arrow');
        if (!arrows?.length) return;
        const shown = Math.min(1, Math.max(0, (Math.abs(dx) - 8) / (limit - 8)));
        hero.classList.add('is-pulling');
        hero.querySelector('h1').style.opacity = 1 - shown;
        arrows.forEach(a => {
            const ahead = a.matches(dx < 0 ? '.hero-arrow--next' : '.hero-arrow--prev');
            a.classList.toggle('is-ready', ahead && shown === 1);
            a.querySelector('span').style.opacity = ahead ? shown : 0;
        });
    },

    release(main) {
        this._wake?.();   // 아주 빨리 밀어 이름이 뜨기 전에 손을 뗐을 때도 화살표는 다시 보인다
        const hero = main.querySelector?.('.page-hero.is-pulling');
        if (!hero) return;
        hero.classList.remove('is-pulling');
        hero.querySelector('h1').style.opacity = '';
        hero.querySelectorAll('.hero-arrow').forEach(a => {
            a.classList.remove('is-ready');
            a.querySelector('span').style.opacity = '';
        });
    },
};

/* ── HeroPictures — 갈 쪽의 첫 화면 그림을 미리 받는다(2026-12-26) ─────────
   새 쪽이 뜬 뒤에 받으면 글이 먼저 나오고 그림 자리가 0.1~0.4초 비었다. 누르는 순간에 받기 시작해도 늦다.
   그래서 홈으로 가는 링크가 화면에 보이거나 메뉴를 열면 홈 그림을 받는다. 하위 쪽은 그림이 없다(2026-12-26).
   그림을 바꾸면 여기도 바꾼다(tests/heroPictures.test.js가 HTML과 맞춰 본다). */
const HeroPictures = {
    _kept: new Map(),   // 받은 그림을 놓지 않아야 새 쪽이 뜰 때까지 버려지지 않는다

    _source(file) {
        if (file === 'index.html') return {
            sizes: '(max-width: 480px) calc(100vw - 2rem), (max-width: 799px) 90vw, 800px',
            srcset: [720, 960, 1120, 1344].map(w => `images/hero/church-${ChurchSky.phase(Date.now())}-sign6-${w}.webp ${w}w`).join(', '),
        };
        return null;
    },

    warm(file) {
        if (this._kept.has(file) || file === NavRenderer._currentPage() || navigator.connection?.saveData) return;
        const source = this._source(file);
        if (!source) return;
        const img = new Image();
        img.fetchPriority = 'low';   // 지금 보는 쪽이 쓰는 파일보다 먼저 받지 않는다
        img.onerror = () => this._kept.delete(file);   // 못 받았으면 다음에 다시
        img.sizes = source.sizes;
        img.srcset = source.srcset;
        this._kept.set(file, img);
    },

    warmAll() { this.warm('index.html'); },

    // 지금 쪽을 다 받은 뒤에 시작한다
    watch(signal) {
        if (typeof IntersectionObserver !== 'function') return;
        const start = () => {
            if (signal.aborted) return;
            const seen = new IntersectionObserver(entries => entries.forEach(({ isIntersecting, target }) => {
                if (!isIntersecting) return;
                seen.unobserve(target);
                this.warm(target.pathname.split('/').pop() || 'index.html');
            }));
            document.querySelectorAll('#main-nav a[href], main a[href], footer a[href]').forEach(a => {
                if (a.origin === location.origin && !a.closest('.menu-overlay')) seen.observe(a);
            });
            signal.addEventListener('abort', () => seen.disconnect(), { once: true });
        };
        if (document.readyState === 'complete') start();
        else window.addEventListener('load', start, { once: true, signal });
    },
};

/* ── PageSwitch (전체 새로고침 없이 본문만 전환) ─────────────── */
// 화면을 밀어 메뉴를 오가거나 전체 메뉴에서 쪽을 고를 때 쓴다. 링크의 새 페이지를 받아
// <main>만 바꿔 끼우고, 그 페이지의 렌더러를 다시 돌린다. 주소와 뒤로 가기도 따라간다.
const PageSwitch = {
    _request: null,
    _currentFile: null,
    _preloaded: new Map(),
    _sources: new Map(),   // 이번에 들른 쪽의 원문. 뒤로 갈 때 기다리지 않고 바로 다시 그린다
    _routes: new Set([
        'index.html', 'about.html', 'worship.html', 'bulletin.html',
        'sundays.html', 'community.html', 'media.html', 'visit.html',
        'gallery.html', 'links.html', 'videos.html', 'press.html', 'sermons.html',
        'children.html', 'emmaus.html', 'faq.html', 'greenchurch.html', 'hopecenter.html', 'smallgroup.html',
        'gfs.html', 'giving.html', 'privacy.html',
    ]),
    // 설교 읽기 쪽은 해마다 늘어나므로 이름 모양으로 가린다. <main> 밖은 다른 쪽과 같아야 한다(tests/pageLinks.test.js)
    _has(file) {
        return this._routes.has(file) || /^sermon-\d{4}-\d{2}-\d{2}\.html$/.test(file);
    },

    _file(href) {
        return href.split('/').pop() || 'index.html';
    },

    targetFor(link) {
        const url = new URL(link.href);
        const base = new URL('.', window.location.href);
        const file = this._file(url.pathname);
        if (url.origin !== base.origin || new URL('.', url).pathname !== base.pathname || url.search) return null;
        return this._has(file) ? file + url.hash : null;
    },

    // 목록에 없는 쪽에서는 쓰지 않는다. 그 쪽만의 스타일과 스크립트가 남는다
    canSwitch() {
        return this._has(this._currentFile);
    },

    preload(link) {
        const file = this.targetFor(link)?.split('#')[0];
        if (!file || file === this._currentFile) return;
        const kept = this._preloaded.get(file);
        if (kept) {   // 다시 찾은 쪽은 맨 뒤로 옮긴다. 그러지 않으면 밀어서 갈 이웃 쪽이 먼저 지워진다
            this._preloaded.delete(file);
            this._preloaded.set(file, kept);
            return;
        }
        while (this._preloaded.size >= 12) this._preloaded.delete(this._preloaded.keys().next().value);
        const entry = { doc: null };
        this._preloaded.set(file, entry);
        entry.ready = this._load(file).then(doc => {
            entry.doc = doc;
            entry.hero = this._preloadHero(doc);
            this._preloadFont(doc);
            return doc;
        }).catch(() => {
            if (this._preloaded.get(file) === entry) this._preloaded.delete(file);
            return null;
        });
    },

    // 글꼴은 글자 묶음별로 나뉜 조각을 쓸 때 받는다. 첫 화면 글자의 조각을 미리 받지 않으면 넘어간 뒤 글자 모양이 바뀐다
    _preloadFont(doc) {
        const text = doc.querySelector('main')?.textContent.replace(/\s+/g, '').slice(0, 300);
        if (text) document.fonts?.load?.('16px "Pretendard Variable"', text).catch(() => {});
    },

    // 본문만 미리 받으면 전환 뒤에야 머리 그림을 받기 시작해 빈 자리가 잠시 보인다.
    // 새 페이지의 머리 그림을 같은 후보(picture source·srcset)로 미리 받아 해독해 둔다.
    _preloadHero(doc) {
        const hero = doc.querySelector('main .hero-illustration');
        if (!hero || typeof Image !== 'function') return null;
        const source = Array.from(hero.parentElement?.matches?.('picture') ? hero.parentElement.querySelectorAll('source') : [])
            .find(el => !el.getAttribute('media') || window.matchMedia(el.getAttribute('media')).matches);
        const img = new Image();
        const sizes = source?.getAttribute('sizes') || hero.getAttribute('sizes');
        const srcset = source?.getAttribute('srcset') || hero.getAttribute('srcset');
        if (sizes) img.sizes = sizes;
        if (srcset) img.srcset = srcset;
        img.src = hero.getAttribute('src') || '';
        const decoded = img.decode ? img.decode() : Promise.resolve();
        return decoded.then(() => img, () => null);
    },

    async _load(file, signal) {
        if (file === 'sundays.html') SundaysRenderer._loadSundays();   // 넘어가자마자 달력까지 한 번에 그리게
        const res = await fetch(file, { signal });
        if (!res.ok) throw new Error(String(res.status));
        const html = await res.text();
        this._keep(file, html);
        return this._parse(html);
    },

    _parse(html) {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        ChurchSky.apply(doc);
        return doc;
    },

    _keep(file, html) {
        this._sources.delete(file);
        this._sources.set(file, html);
        if (this._sources.size > 40) this._sources.delete(this._sources.keys().next().value);
    },

    // 처음 연 쪽은 브라우저가 읽었으므로 원문이 없다. 받아 둔 사본(캐시)에서 꺼내 둔다
    _keepFirst() {
        const file = this._currentFile;
        if (!this._has(file) || navigator.connection?.saveData) return;
        fetch(location.pathname + location.search, { cache: 'force-cache' })
            .then(res => (res.ok ? res.text() : null))
            .then(html => { if (html && !this._sources.has(file)) this._keep(file, html); })
            .catch(() => {});   // 없으면 뒤로 갈 때 새로 받는다
    },

    // 들른 쪽이면 기다리지 않고 곧바로 바꿀 수 있게 준비한다
    _readyBack(file) {
        if (this.isReady(file)) return true;
        const html = this._sources.get(file);
        if (!html) return false;
        this._preloaded.set(file, { doc: this._parse(html) });
        return true;
    },

    isReady(target) {
        return Boolean(this._preloaded.get(target.split('#')[0])?.doc);
    },

    // 미리 받는 중이면 잠깐 기다린다. 늦으면 false로 끝내 화면이 멈춰 있지 않게 한다.
    whenReady(target, ms) {
        const entry = this._preloaded.get(target.split('#')[0]);
        if (!entry) return null;
        if (entry.doc) return Promise.resolve(true);
        return Promise.race([
            entry.ready.then(Boolean),
            new Promise(resolve => setTimeout(() => resolve(false), ms)),
        ]);
    },

    cancel() {
        this._request?.controller.abort();
        this._request = null;
    },

    init() {
        this._currentFile = this._file(location.pathname);
        window.navigation?.addEventListener?.('navigate', event => this._onSwipeBack(event));
        window.addEventListener('popstate', event => {
            if (this._swiping) return;   // _onSwipeBack이 맡았다
            if (BackClose.pop()) {
                this._holdPlace(event.state);
                return;
            }
            this._closeWindows();
            const file = this._file(location.pathname);
            if (file === this._currentFile) {
                this.cancel();
                this._holdPlace(event.state);
                return;
            }
            if (this._has(file)) {
                if (!this._readyBack(file)) this._holdOld(file);
                this.go(file + location.hash, false, 0, event.state);
                this._limit(() => location.reload());
            }
            else location.reload();
        });
        if (document.readyState === 'complete') this._keepFirst();
        else window.addEventListener('load', () => this._keepFirst(), { once: true });
        // 스크롤이 멈출 때마다 적어 둔다. 떠날 때만 적으면 「뒤로」로 떠난 쪽의 자리가 남지 않아 「앞으로」 갔을 때 엉뚱한 곳에 선다
        let timer;
        this._lastScroll = window.scrollY;
        window.addEventListener('scroll', () => {
            // 뒤로 가기에서 브라우저가 옮기기 전의 자리. 스크롤 알림은 그 이동보다 늦게 오므로 이 값은 떠나는 쪽의 자리다
            if (!this._request) this._lastScroll = window.scrollY;
            clearTimeout(timer);
            timer = setTimeout(() => {
                if (!this._request && this._file(location.pathname) === this._currentFile) this.markPlace();
            }, 150);
        }, { passive: true });
    },

    // 뒤로 가면 열려 있던 확대창과 메뉴를 먼저 닫는다
    _closeWindows() {
        document.getElementById('bulletin-lb')?.close();
        PortraitLightbox.close?.();
        MenuOverlay.close?.();
    },

    // 화면 끝을 밀어 돌아오면 사파리는 저장해 둔 화면을 보여 주다가 걷어 낸다. 그런데 본문을 바꾼 뒤 0.2~0.35초는 새로 그리지 않는다.
    // 그 사이에 스크롤이 움직이면 머리글과 ☰까지 텅 빈 장면이 끼어 번쩍였다(2026-12-31 사용자 지적, 시뮬레이터 녹화로 확인).
    // Navigation API로 이동을 맡으면 끝낼 때까지 저장해 둔 화면이 덮고 있다. 그 아래에서 새 본문이 그려지기를 기다려
    // 자리·사진·「맨 위로」 단추까지 다 맞춘 다음 끝낸다. 하나라도 먼저 끝내면 그것만 한두 장면 늦게 떠서 튄다.
    // 단추로 돌아올 때는 덮는 화면이 없으므로 popstate에서 한 번에 바꾼다. 이 API가 없는 브라우저도 popstate를 쓴다
    _swiping: null,
    _unsettled: null,   // 스크롤이 아직 떠나온 쪽의 자리다. 이때 적으면 돌아온 쪽의 읽던 자리가 지워진다(홈 맨 위가 맨 아래로 바뀌었다)
    _onSwipeBack(event) {
        if (event.navigationType !== 'traverse' || !event.hasUAVisualTransition || !event.canIntercept || !event.destination.sameDocument) return;
        const url = new URL(event.destination.url);
        const file = this._file(url.pathname);
        if (file === this._currentFile || !this._has(file)) return;   // 창 닫기와 같은 쪽 안의 이동은 popstate가 맡는다
        const mine = this._swiping = this._unsettled = {};
        const done = () => { if (this._swiping === mine) this._swiping = null; };   // 남으면 다음 뒤로 가기가 먹지 않는다
        const root = document.documentElement;
        const settle = () => {
            if (this._unsettled !== mine) return;
            this._unsettled = null;
            root.classList.remove('is-returning');
            if (!event.signal.aborted) this.markPlace();   // 그사이 손으로 옮긴 자리는 적히지 않았다
        };
        event.signal.addEventListener('abort', () => { done(); settle(); }, { once: true });
        event.intercept({
            focusReset: 'manual',
            handler: async () => {
                try {
                    root.classList.add('is-returning');
                    BackClose.release();
                    this._closeWindows();
                    this._readyBack(file);
                    const going = this.go(file + url.hash, false, 0, 'later');
                    this._limit(() => location.reload());
                    await going;
                    await this._painted(3, 700);   // 시간만 정해 기다리면(100ms) 빈 장면이 다시 끼었다. 그 전에 옮긴 스크롤은 되돌려진다
                    if (event.signal.aborted || this._currentFile !== file) return;
                    if (Number.isFinite(history.state?.swipeScroll)) this._returnTo(history.state);
                    ScrollProgress.sync();   // 자리가 앞 쪽과 같으면 스크롤 알림이 오지 않는다
                    BackToTop.sync();
                    ScrollReveal.init(App._page?.signal);   // 스크롤 위치를 맞춘 뒤 고른다
                    await this._showImages();
                    await this._painted(3, 200);
                } finally {
                    done();
                    setTimeout(settle, 400);   // 사파리는 끝낸 뒤 0.2초쯤에 한 번 더 자리를 맞춘다
                }
            },
        });
    },

    // 지금 보이는 사진을 다 풀어 둔다. 새로 넣은 사진은 한두 장면 늦게 떠서 빈칸이 비친다
    _showImages() {
        const seen = [...document.querySelectorAll('main img')].filter(img => {
            const { top, bottom, width } = img.getBoundingClientRect();
            return width > 0 && bottom > 0 && top < window.innerHeight;
        });
        seen.forEach(img => { img.loading = 'eager'; img.decoding = 'sync'; });
        return Promise.race([
            Promise.all(seen.map(img => img.decode().catch(() => {}))),
            new Promise(resolve => setTimeout(resolve, 400)),   // 못 받는 사진 때문에 붙들리지 않게 한다
        ]);
    },

    // 응답이 너무 늦으면 보통 이동으로 돌린다. 그사이 다른 쪽을 골랐거나 이미 바뀌었으면 아무것도 하지 않는다
    _limit(fallback) {
        const request = this._request;
        if (request) setTimeout(() => {
            if (this._request !== request) return;
            this.cancel();
            fallback();
        }, 4000);
    },

    _landmarks() {
        return Array.from(document.querySelectorAll('main :is(h1, h2, h3, p, li, summary, img)'));
    },

    _markText(el) {
        return el.textContent?.trim().slice(0, 24) || '';
    },

    // 지금 기록 칸에 읽던 자리를 적는다. 돌아왔을 때 글꼴·그림 때문에 높이가 달라져도 맞출 수 있게 화면 위쪽의 글도 함께 적는다
    markPlace() {
        if (this._unsettled || this._file(location.pathname) !== this._currentFile) return;   // 뒤로 가는 중이라 주소만 먼저 바뀌었다. 남의 칸에 적지 않는다
        const marks = this._landmarks();
        const at = marks.findIndex(el => {
            const { top, height } = el.getBoundingClientRect();
            return height > 0 && top >= 64 && !el.closest('[hidden]');
        });
        const swipeAt = at < 0 ? null : [at, Math.round(marks[at].getBoundingClientRect().top - App._lift(marks[at]))];
        const swipeText = at < 0 ? null : this._markText(marks[at]);
        // 사파리는 짧은 시간에 기록을 너무 자주 고치면 오류를 낸다. 자리를 못 적어도 쪽 이동은 막지 않는다
        try { history.replaceState({ ...history.state, swipeScroll: window.scrollY, swipeAt, swipeText }, ''); } catch { /* 다음에 적는다 */ }
    },

    // 다른 쪽으로 뒤로·앞으로 갈 때 브라우저는 새 쪽의 읽던 자리로 먼저 스크롤한다. 본문은 아직 떠나는 쪽이라
    // 그 쪽이 엉뚱한 자리로 튀었다가 바뀌었다(2026-12-29). 새 본문이 들어올 때까지 떠나는 쪽을 제자리에 둔다
    _holdOld(file) {
        const from = this._currentFile;
        const top = this._lastScroll;
        if (!Number.isFinite(top) || typeof requestAnimationFrame !== 'function') return;
        const until = performance.now() + 1500;
        const hold = () => {
            if (this._currentFile !== from || this._file(location.pathname) !== file || performance.now() > until) return;
            if (Math.abs(window.scrollY - top) >= 1) window.scrollTo({ top, behavior: 'instant' });
            requestAnimationFrame(hold);
        };
        hold();
        requestAnimationFrame(hold);
    },

    // 같은 쪽 안에서 뒤로 갈 때(창 닫기·구역 되돌아가기). 주소에 #이 있으면 사파리가 그 구역으로 미끄러져 간다.
    // 배치는 그대로이므로 몇 장면 동안 읽던 자리에 붙들어 둔다. 방문자가 화면을 건드리면 그만둔다
    _holdPlace(state) {
        const top = state?.swipeScroll;
        if (!Number.isFinite(top)) return;
        const root = document.documentElement;
        root.style.scrollBehavior = 'auto';
        const done = new AbortController();
        const stop = () => { done.abort(); root.style.scrollBehavior = ''; };
        ['touchstart', 'pointerdown', 'wheel', 'keydown'].forEach(type =>
            window.addEventListener(type, stop, { passive: true, signal: done.signal }));
        const until = performance.now() + 200;
        const hold = () => {
            if (done.signal.aborted) return;
            window.scrollTo({ top, behavior: 'instant' });
            if (performance.now() < until) requestAnimationFrame(hold);
            else stop();
        };
        hold();
    },

    // 새로고침하면 첫 장면을 그리기 전에 자리를 정한다. 사파리에 맡기면 맨 위를 먼저 그린 뒤 읽던 자리로 튄다(2026-12-28).
    // 첫 화면의 제목이 다 넘어가지 않은 자리였으면 맨 위에서 시작한다. 첫 구역(#guide 등)에서 새로고침하면 제목이 말려 올라갔다
    reopen() {
        const state = history.state;
        const came = performance.getEntriesByType?.('navigation')[0]?.type;
        if (!['reload', 'back_forward'].includes(came) || !Number.isFinite(state?.swipeScroll)) return;
        const hero = document.querySelector('.page-hero');
        const top = state.swipeScroll <= 0 || (hero && state.swipeScroll < hero.offsetHeight);   // 0이어도 사파리는 그 전 자리를 꺼내 온다
        // 뒤로 가서 쪽을 새로 읽을 때도 같다. 느린 통신에서는 내용이 채워지기 전의 짧은 화면에 맞춰 엉뚱한 곳에 섰다
        if (came === 'back_forward' || state.overlay || !top) {
            App._openHash(location.hash);
            this._returnTo(state);
            return;
        }
        history.scrollRestoration = 'manual';   // 브라우저가 옛 자리나 주소의 구역으로 다시 옮기지 않게 한다
        const giveBack = () => { history.scrollRestoration = 'auto'; };
        window.addEventListener('load', () => setTimeout(giveBack, 500), { once: true });
        window.addEventListener('pagehide', giveBack, { once: true });   // 다 뜨기 전에 떠나도 다음에는 브라우저가 자리를 기억한다
        try { history.replaceState({ ...state, swipeScroll: 0, swipeAt: null }, '', location.pathname + location.search); } catch { /* 자리만 옮긴다 */ }
        window.scrollTo({ top: 0, behavior: 'instant' });
    },

    // 적어 둔 자리로 돌아간다. 배치가 자리 잡는 동안 몇 번 다시 맞추고, 방문자가 화면을 건드리면 그만둔다
    // 전례독서처럼 늦게 채워지는 칸 때문에 높이가 바뀌면 그 장면을 그리기 전에 맞춘다. 정해 둔 때에만 맞추면
    // 그사이 어긋난 자리가 보였다가 튄다(2026-12-29, 교회력 74px·엠마우스 55px)
    _returnTo({ swipeScroll, swipeAt, swipeText }) {
        const signal = App._page?.signal;
        let touched = false;
        ['touchstart', 'pointerdown', 'wheel', 'keydown'].forEach(type =>
            window.addEventListener(type, () => { touched = true; }, { once: true, passive: true, signal }));
        const place = () => {
            if (touched || signal?.aborted) return;
            let top = swipeScroll;
            let el = swipeAt && this._landmarks()[swipeAt[0]];
            if (el && swipeText && this._markText(el) !== swipeText) el = null;   // 아직 「불러오는 중」이거나 다른 글이다
            if (el && !el.closest('[hidden]')) {
                const found = window.scrollY + el.getBoundingClientRect().top - App._lift(el) - swipeAt[1];
                const moved = Math.abs(found - swipeScroll);
                // 크게 다르면 쪽 내용이 바뀐 것이고, 2px 안쪽은 반올림 차이다(새로고침할 때마다 1px씩 밀렸다)
                if (moved >= 2 && moved < 600) top = found;
            }
            if (Math.abs(top - window.scrollY) >= 1) window.scrollTo({ top, behavior: 'instant' });
        };
        place();
        if (!(swipeScroll > 0)) return;
        [300, 800, 1800].forEach(ms => setTimeout(place, ms));
        const main = document.querySelector?.('main');
        if (!main || typeof ResizeObserver !== 'function') return;
        const sized = new ResizeObserver(place);
        sized.observe(main);
        setTimeout(() => sized.disconnect(), 2000);
    },

    // saved: 뒤로·앞으로 갈 때 그 칸에 적어 둔 읽던 자리(markPlace). 'later'면 자리를 여기서 맞추지 않는다(_onSwipeBack)
    // push: true면 뒤로 가기 칸을 더하고, 'replace'면 지금 칸(메뉴가 쌓아 둔 칸)을 새 주소로 바꾼다. 본문을 바꿨으면 true를 돌려준다
    async go(target, push, travel = 0, saved, velocity = 0) {
        const hashIndex = target.indexOf('#');
        const file = hashIndex < 0 ? target : target.slice(0, hashIndex);
        const hash = hashIndex < 0 ? '' : target.slice(hashIndex);
        // 연속 입력이나 뒤로 가기 뒤에 늦게 도착한 응답이 화면을 덮지 않게 한다.
        this.cancel();
        if (!this._has(file)) { location.href = target; return; }
        const controller = new AbortController();
        const request = { file, controller };
        this._request = request;
        try {
            if (DayWatch.changed()) throw new Error('day changed');   // 아래 catch가 새로 읽는다
            const entry = this._preloaded.get(file);
            const doc = entry?.doc || await entry?.ready || await this._load(file, controller.signal);
            this._preloaded.delete(file);
            if (controller.signal.aborted) return;
            if (push === true && !travel && TapFeedback.clear()) {
                await this._painted();
                // 그렸어도 화면에 오르기까지 한두 장면이 더 걸린다. 바로 넘어가면 지우기 전 색이 찍힐 때가 있다(세 번에 두 번)
                await new Promise(resolve => setTimeout(resolve, 35));
            }
            if (controller.signal.aborted) return;
            const newMain = doc.querySelector('main');
            const oldMain = document.querySelector('main');
            if (!newMain || !oldMain) throw new Error('Missing main content');
            const update = () => {
                if (!controller.signal.aborted) this._replaceMain(doc, newMain, oldMain, file, hash, push, saved);
            };
            if (travel) await SwipePageTransition.update(travel, update, controller.signal, velocity);
            else update();
            return !controller.signal.aborted;
        } catch {
            if (!controller.signal.aborted) {
                if (location.pathname.endsWith('/' + file)) location.reload();
                else if (push === 'replace') location.replace(target);
                else location.href = target;
            }
        } finally {
            if (this._request === request) this._request = null;
        }
    },

    // 지금 모습이 화면에 올라갈 때까지 기다린다. limit(ms)은 화면이 가려져 그리지 않을 때를 위한 것이다
    _painted(frames = 2, limit = 100) {
        return new Promise(resolve => {
            const next = left => requestAnimationFrame(() => (left > 1 ? next(left - 1) : resolve()));
            next(frames);
            setTimeout(resolve, limit);
        });
    },

    _replaceMain(doc, newMain, oldMain, file, hash, push, saved) {
        if (!oldMain.isConnected) return;
        const tabWasFocused = oldMain.querySelector('.page-switch')?.contains(document.activeElement);
        if (push === 'replace') history.replaceState({}, '', file + hash);
        else if (push) {
            this.markPlace();
            history.pushState({}, '', file + hash);
        }
        this._currentFile = file;
        this._swappedAt = performance.now();
        document.body.classList.toggle('home', doc.body.classList.contains('home'));
        document.querySelector('.nav-header')?.classList.remove('mega-open');   // PC에서 펼친 메뉴가 새 본문을 덮지 않게
        oldMain.replaceWith(document.adoptNode(newMain));   // 받은 문서는 한 번만 쓰므로 복제하지 않고 옮긴다
        document.title = doc.title;
        const canon = document.querySelector('link[rel="canonical"]');
        const newCanon = doc.querySelector('link[rel="canonical"]');
        if (canon && newCanon) canon.href = newCanon.href;
        const description = document.querySelector('meta[name="description"]');
        const newDescription = doc.querySelector('meta[name="description"]');
        if (description && newDescription) description.content = newDescription.content;
        NavRenderer._updateActive();
        const placeLater = saved === 'later';
        const back = Number.isFinite(saved?.swipeScroll);
        const fromTop = !placeLater && !hash && !(back && saved.swipeScroll > 0) && window.matchMedia('(max-width: 599px)').matches;
        newMain.classList.toggle('is-building', fromTop);
        App.renderMain();
        if (tabWasFocused) document.querySelector('.page-switch [aria-current="page"]')?.focus({ preventScroll: true });
        else if (!hash) this._focusHeading();
        if (placeLater) {
            setTimeout(() => SwipeNavigation.warm(), 400);
            return;
        }
        if (back) this._returnTo(saved);
        else if (hash) {
            App._scrollToHash(hash, { focus: !tabWasFocused, instant: true });
            App._keepAtHash(hash);   // 그림이 늦게 떠 밀려도 제자리로 돌아온다
        }
        else window.scrollTo({ top: 0, behavior: 'instant' });
        ScrollProgress.sync();
        BackToTop.sync();
        const later = fromTop ? this._showFirst(newMain) : [];
        this._showRest(later, newMain, () => {
            ScrollReveal.init(App._page?.signal);   // 스크롤 위치를 맞춘 뒤 고른다
        });
        setTimeout(() => SwipeNavigation.warm(), 400);   // 이웃 쪽 미리 받기는 화면이 다 바뀐 뒤에
    },

    // 긴 쪽 전체의 배치를 한꺼번에 계산하면 넘어가는 순간 멈춘다(2026-12-26). 맨 위에서 시작할 때는 구역 속 덩어리를
    // 감춰 두고(style.css main.is-building) 화면을 채울 만큼만 먼저, 나머지는 장면마다 조금씩 꺼낸다.
    // 구역(#)이나 읽던 자리로 갈 때는 위치를 재야 하므로 나누지 않는다. 넓은 화면은 덩어리가 나란히 놓여 옆 단이
    // 늦게 뜰 수 있어 휴대폰 폭에서만 한다
    _showFirst(main) {
        // id가 -full로 끝나는 상자는 쪽 본문을 통째로 담으므로(오시는 길·섬기는 이들) 그 안의 카드로 나눈다
        const later = Array.from(main.querySelectorAll('.section > :not(.container), .section > .container > *'))
            .flatMap(el => el.matches('[id$="-full"]') ? Array.from(el.children) : el);
        while (later.length) {
            const el = later.shift();
            el.classList.add('is-ready');
            if (el.getBoundingClientRect().bottom >= window.innerHeight) break;
        }
        MoreToggle.render();
        return later;
    },

    _showRest(later, main, done) {
        if (!main.isConnected) return;   // 그사이 다른 쪽으로 넘어갔다
        if (!later.length) {
            main.classList.remove('is-building');
            main.querySelectorAll('.is-ready').forEach(el => el.classList.remove('is-ready'));
            done();
            return;
        }
        requestAnimationFrame(() => {
            const start = performance.now();
            do {
                const el = later.shift();
                el.classList.add('is-ready');
                el.getBoundingClientRect();   // 여기서 배치를 계산시켜야 쓴 시간을 알 수 있다
            } while (later.length && performance.now() - start < 6);
            MoreToggle.render();
            this._showRest(later, main, done);
        });
    },

    // 본문만 바뀌면 화면 낭독기가 새 페이지를 알 수 없으므로 새 제목으로 포커스를 옮긴다.
    _focusHeading() {
        const heading = document.querySelector('main h1') || document.querySelector('main');
        if (!heading) return;
        if (!heading.hasAttribute('tabindex')) {
            heading.setAttribute('tabindex', '-1');
            heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), { once: true });
        }
        heading.focus({ preventScroll: true });
    }
};

/* ── PageLinks — 본문·머리글·푸터의 링크도 메뉴처럼 본문만 바꿔 넘어간다(2026-12-31 사용자 지적 「버튼 누르면 너무 느리게 이동한다」) ── */
// 카드와 단추는 누를 때마다 쪽 전체를 새로 읽어, 서버 응답이 늦으면 화면이 멈춘 채 기다렸다.
// 화면에 보이는 링크의 쪽을 미리 받아 두고, 누르면 PageSwitch로 바꿔 끼운다.
const PageLinks = {
    WARM_MAX: 8,   // 한 쪽에서 미리 받는 수. PageSwitch가 들고 있는 12개를 넘기지 않아 이웃 쪽 자리를 남긴다

    // 본문만 바꿔 갈 수 있는 링크면 갈 곳을, 아니면 null을 준다. 같은 쪽의 구역(#)·새 창·내려받기는 하던 대로 둔다
    _target(a) {
        if (!a || !PageSwitch.canSwitch() || a.closest('.menu-overlay') || a.hasAttribute('download') || (a.target && a.target !== '_self')) return null;
        const target = PageSwitch.targetFor(a);
        return target && target.split('#')[0] !== PageSwitch._currentFile ? target : null;
    },

    _isHere(a) {
        if (!a || a.closest('.menu-overlay') || a.hash || a.getAttribute('href').includes('#') || a.hasAttribute('download') || (a.target && a.target !== '_self')) return false;
        return PageSwitch.canSwitch() && PageSwitch.targetFor(a) === PageSwitch._currentFile;
    },

    init() {
        const link = target => target.closest?.('a[href]');
        // 누르려는 쪽부터 받는다. 손가락은 목록을 훑을 때도 닿으므로 잠깐 머문 것만 받는다
        let touch;
        document.addEventListener('pointerdown', e => {
            clearTimeout(touch);
            const a = link(e.target);
            if (!this._target(a) || navigator.connection?.saveData) return;
            if (e.pointerType === 'mouse') PageSwitch.preload(a);
            else touch = setTimeout(() => PageSwitch.preload(a), 80);
        }, { passive: true });
        document.addEventListener('pointercancel', () => clearTimeout(touch), { passive: true });
        // 빠르게 두 번 누르면 둘째 손짓이 막 바뀐 본문의 다른 링크를 눌렀다. 바뀐 직후의 손짓은 버린다(키보드는 detail이 0)
        document.addEventListener('click', e => {
            clearTimeout(touch);
            if (!e.detail || !(performance.now() - PageSwitch._swappedAt < 400) || !e.target.closest?.('main')) return;
            e.preventDefault();
            e.stopPropagation();
        }, { capture: true });
        // 따로 다루는 링크(preventDefault)는 건드리지 않는다
        document.addEventListener('click', e => {
            if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            const a = link(e.target);
            const target = this._target(a);
            if (target) { e.preventDefault(); this._go(target); return; }
            // 홈에서 로고를 누를 때처럼 지금 쪽을 가리키면 새로 받지 않고 맨 위로 간다
            if (!this._isHere(a)) return;
            e.preventDefault();
            PageSwitch.cancel();
            if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
            window.scrollTo({ top: 0, behavior: scrollBehavior() });
        });
    },

    _go(target) {
        PageSwitch.go(target, true);
        PageSwitch._limit(() => location.assign(target));
    },

    // 지금 쪽을 다 받은 뒤, 화면에 들어온 링크의 쪽을 하나씩 미리 받는다
    watch(signal) {
        if (typeof IntersectionObserver !== 'function' || navigator.connection?.saveData) return;
        const start = () => {
            // 처음 그릴 때는 PageSwitch.init보다 먼저 불리므로 갈 수 있는 쪽인지는 여기서 본다
            if (signal.aborted || !PageSwitch.canSwitch()) return;
            const files = new Set();
            const seen = new IntersectionObserver(entries => entries.forEach(({ isIntersecting, target }) => {
                if (!isIntersecting) return;
                seen.unobserve(target);
                const file = this._target(target)?.split('#')[0];
                if (!file || files.has(file) || files.size >= this.WARM_MAX) return;
                files.add(file);
                setTimeout(() => { if (!signal.aborted) PageSwitch.preload(target); }, 300 + files.size * 60);
            }));
            document.querySelectorAll('main a[href]').forEach(a => seen.observe(a));
            signal.addEventListener('abort', () => seen.disconnect(), { once: true });
        };
        if (document.readyState === 'complete') start();
        else window.addEventListener('load', start, { once: true, signal });
    },
};

/* ── SwipeNavigation — 화면이 맨 위에 있을 때 밀어 상위 메뉴 사이를 이동 ── */
const SwipeNavigation = {
    _controls: 'button, summary, input, select, textarea, label, iframe, video, audio, [contenteditable], [role="button"], [role="dialog"], .shorts-track',

    _fileOf(href) {
        return (href || '').split('#')[0].split('/').pop() || 'index.html';
    },

    // 홈이거나, 지금 페이지가 상위 메뉴 페이지 자체일 때만 민다. 하위 페이지는 밀리지 않는다.
    _onMenuPage(nav) {
        const current = nav.querySelector(':scope > .nav-item > .nav-link[aria-current="page"]');
        return Boolean(current) && this._fileOf(current.getAttribute('href')) === this._fileOf(window.location.pathname);
    },

    // 맨 위에서는 본문 어디서나, 내려온 뒤에는 첫 화면(히어로)에서만 민다. 글을 읽다가 옆 메뉴로 넘어가지 않게 한다.
    _atTop: () => window.scrollY <= 8,

    // 옆으로 넘겨 보는 목록 안에서는 그 목록이 움직인다
    _inScroller(target, main) {
        for (let el = target; el && el !== main; el = el.parentElement) {
            if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
        }
        return false;
    },

    _context(target) {
        const main = target.closest('main');
        if (!main || !(this._atTop() || target.closest('.page-hero, .hero'))) return null;
        const nav = document.getElementById('nav-menu');
        if (!nav || target.closest(this._controls) || this._inScroller(target, main)) return null;
        const onHome = document.body.classList.contains('home');
        if (!onHome && !this._onMenuPage(nav)) return null;
        return { main, nav, onHome };
    },

    _destination({ nav, onHome }, dx) {
        if (!nav.isConnected || dx === 0) return null;
        const links = Array.from(nav.querySelectorAll(':scope > .nav-item > .nav-link'));
        // 홈과 메뉴는 고리로 이어진다: 홈 ← 왼쪽으로 밀면 첫 메뉴, 오른쪽으로 밀면 마지막 메뉴.
        if (onHome) return dx < 0 ? links[0] : links[links.length - 1] || null;
        const current = links.findIndex(link => link.getAttribute('aria-current') === 'page');
        if (current < 0 || this._fileOf(links[current].getAttribute('href')) !== this._fileOf(window.location.pathname)) return null;
        // 첫 메뉴에서 오른쪽으로, 마지막 메뉴에서 왼쪽으로 밀면 홈으로 돌아가 고리가 닫힌다.
        return links[current + (dx < 0 ? 1 : -1)] || document.querySelector('a.nav-logo[href]');
    },

    warm() {
        if (!window.matchMedia('(max-width: 768px)').matches) return;
        const nav = document.getElementById('nav-menu');
        if (!nav) return;
        const home = document.body.classList.contains('home');
        if (!home && !this._onMenuPage(nav)) return;
        for (const direction of [-1, 1]) {
            const link = this._destination({ nav, onHome: home }, direction);
            if (link) PageSwitch.preload(link);
        }
    },

    init() {
        const edgeInset = 12;
        const directionThreshold = 8;
        const navigationThreshold = 42;
        // 가로로 폭의 60% 넘게 밀었으면 천천히 밀었든, 손을 살짝 되돌렸든, 브라우저가 몸짓을 거둬 갔든 넘긴다(2026-12-29 사용자 지시).
        const commitRatio = 0.6;
        const committed = gesture => gesture.horizontal && Number.isFinite(gesture.dx) &&
            Math.abs(gesture.dx) >= gesture.width * commitRatio;
        const loadWait = 300;
        // 손을 떼기 직전 속도(px/ms)로 빠른 튕김과 되돌리기를 가린다.
        const velocityWindow = 100;
        const flickVelocity = 0.45;
        const flickDistance = 20;
        const retreatVelocity = 0.3;
        const releaseVelocity = (gesture, x, time) => {
            const sample = gesture.samples.find(point => time - point.t <= velocityWindow);
            if (!sample || !Number.isFinite(time) || time - sample.t < 16) return 0;
            return (x - sample.x) / (time - sample.t);
        };
        const mobile = window.matchMedia('(max-width: 768px)');
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const viewport = window.visualViewport;
        const isZoomed = () => viewport?.scale > 1.02;
        let start = null;
        let settling = null;
        let frame = null;
        const cancelFrame = () => {
            if (frame === null) return;
            cancelAnimationFrame(frame);
            frame = null;
        };
        // 민 화면과 제목 옆 이름을 함께 제자리로 돌린다
        const restore = main => {
            main.style.translate = '';
            HeroArrows.release(main);
        };
        const reset = () => {
            cancelFrame();
            if (start?.horizontal) restore(start.main);
            start = null;
            if (!settling) return;
            clearTimeout(settling.timer);
            settling.animation?.cancel();
            if (settling.main) restore(settling.main);
            settling = null;
        };
        const syncZoom = () => {
            document.documentElement.classList.toggle('swipe-zoomed', isZoomed());
            if (isZoomed()) reset();
        };
        viewport?.addEventListener('resize', syncZoom, { passive: true });
        syncZoom();
        window.addEventListener('pagehide', reset);
        window.addEventListener('popstate', reset);
        window.addEventListener('load', () => {
            const warm = () => this.warm();
            if (window.requestIdleCallback) window.requestIdleCallback(warm, { timeout: 600 });
            else setTimeout(warm, 0);
        }, { once: true });

        const returnToStart = (main, offset) => {
            if (!offset || !main.animate || reducedMotion.matches) {
                restore(main);
                return;
            }
            const animation = main.animate(
                [{ translate: offset + 'px' }, { translate: '0px' }],
                { duration: 180, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)', fill: 'forwards' }
            );
            restore(main);
            settling = { animation };
            animation.onfinish = () => { if (settling?.animation === animation) reset(); };
        };

        const settle = (gesture, next, direction) => {
            cancelFrame();
            const { main, paintedOffset: offset } = gesture;
            const target = next && PageSwitch.targetFor(next);
            if (target) {
                const travel = -direction * gesture.width + offset;
                const animated = offset && Math.sign(offset) === direction && !reducedMotion.matches &&
                    window.PageRevealEvent && document.startViewTransition;
                const loading = animated && !PageSwitch.isReady(target) && PageSwitch.whenReady(target, loadWait);
                if (animated && (PageSwitch.isReady(target) || loading)) {
                    const pending = { main, navigating: true };
                    settling = pending;
                    const finish = () => { if (settling === pending) reset(); };
                    if (!loading) {
                        PageSwitch.go(target, true, travel, undefined, gesture.velocity).then(finish, finish);
                        return;
                    }
                    // 아직 받는 중이면 민 자리에 둔 채 잠깐 기다린다. 늦으면 제자리로 돌린 뒤 넘긴다.
                    loading.then(ready => {
                        if (settling !== pending) return;
                        if (ready) return PageSwitch.go(target, true, travel, undefined, gesture.velocity);
                        settling = null;
                        returnToStart(main, offset);
                        return PageSwitch.go(target, true);
                    }).then(finish, finish);
                } else {
                    returnToStart(main, offset);
                    PageSwitch.go(target, true);
                }
                return;
            }
            const navigate = () => {
                if (!main.isConnected || !next?.isConnected) return;
                PageSwitch.cancel();
                next.click();
            };
            if (!offset || reducedMotion.matches || !main.animate || (next && Math.sign(offset) !== direction)) {
                restore(main);
                navigate();
                return;
            }
            const travel = -direction * gesture.width + offset;
            if (next && SwipePageTransition.prepare(next, travel, gesture.velocity)) {
                settling = { main, navigating: true, timer: setTimeout(reset, 3500) };
                navigate();
                return;
            }
            if (next) {
                restore(main);
                navigate();
                return;
            }
            returnToStart(main, offset);
        };

        document.addEventListener('touchstart', event => {
            if (settling?.navigating && event.touches.length === 1) return;
            reset();
            if (!mobile.matches || event.touches.length !== 1 || isZoomed()) return;
            const context = this._context(event.target);
            if (!context) return;
            const { clientX, clientY, identifier } = event.touches[0];
            // 화면 양끝은 브라우저의 뒤로/앞으로 가기 조작 영역으로 남긴다.
            if (clientX < edgeInset || clientX > window.innerWidth - edgeInset) return;
            start = {
                ...context, clientX, clientY, identifier, width: window.innerWidth,
                horizontal: false, direction: 0, hasDestination: false, offset: 0, paintedOffset: 0, samples: [],
            };
        }, { passive: true });

        document.addEventListener('touchmove', event => {
            if (!start) return;
            // 두 번째 손가락이 닿으면 확대 동작이므로 스와이프를 그만둔다.
            if (event.touches.length > 1) {
                reset();
                return;
            }
            const point = event.touches[0];
            if (point?.identifier !== start.identifier) return;
            if (!start.main.isConnected) {
                reset();
                return;
            }
            const dx = point.clientX - start.clientX;
            const dy = Math.abs(point.clientY - start.clientY);
            if (!start.horizontal) {
                if (dy >= directionThreshold && dy > Math.abs(dx)) {
                    reset();
                    return;
                }
                if (Math.abs(dx) < directionThreshold || Math.abs(dx) < dy * 1.6) return;
                if (window.getSelection()?.isCollapsed === false) {
                    reset();
                    return;
                }
                start.horizontal = true;
            }
            // Safari가 가로 드래그를 브라우저 스크롤로 가져가지 않도록 방향 확정 후에만 막는다.
            if (event.cancelable) event.preventDefault();
            if (Number.isFinite(event.timeStamp)) {
                start.samples.push({ x: point.clientX, t: event.timeStamp });
                while (start.samples.length > 1 && event.timeStamp - start.samples[0].t > velocityWindow) {
                    start.samples.shift();
                }
            }
            start.dx = dx;
            if (reducedMotion.matches) return;
            const direction = Math.sign(dx);
            if (direction !== start.direction) {
                start.direction = direction;
                const link = this._destination(start, dx);
                start.hasDestination = Boolean(link);
                if (link) PageSwitch.preload(link);
            }
            const limit = start.width * (start.hasDestination ? 0.9 : 0.06);
            start.offset = direction * Math.min(Math.abs(dx) * (start.hasDestination ? 0.95 : 0.2), limit);
            if (frame !== null) return;
            frame = requestAnimationFrame(() => {
                frame = null;
                const { main, offset } = start;
                main.style.translate = offset ? offset + 'px' : '';
                start.paintedOffset = offset;
                HeroArrows.pull(main, start.dx, navigationThreshold);
            });
        }, { passive: false });
        document.addEventListener('touchcancel', () => {
            const gesture = start;
            start = null;
            if (!gesture) return;
            // iOS는 천천히 끄는 몸짓을 중간에 거둬 갈 때가 있다. 이미 60%를 넘겼으면 그대로 넘긴다.
            const next = committed(gesture) ? this._destination(gesture, gesture.dx) : null;
            settle(gesture, next, Math.sign(gesture.dx || 0));
        }, { passive: true });
        document.addEventListener('touchend', event => {
            const origin = start;
            if (!origin) return;
            const end = event.changedTouches[0];
            if (end?.identifier !== origin.identifier) return;
            start = null;
            const dx = end.clientX - origin.clientX;
            const dy = end.clientY - origin.clientY;
            const velocity = releaseVelocity(origin, end.clientX, event.timeStamp);
            const level = Math.abs(dx) >= Math.abs(dy) * 1.6;
            // 시작점 쪽으로 되돌리며 놓으면 마음을 바꾼 것으로 보고 넘기지 않는다.
            const retreating = Math.sign(velocity) === -Math.sign(dx) && Math.abs(velocity) >= retreatVelocity;
            // 짧아도 빠르게 튕기면 넘긴다.
            const flicked = Math.sign(velocity) === Math.sign(dx) && Math.abs(velocity) >= flickVelocity &&
                Math.abs(dx) >= flickDistance;
            origin.dx = dx;
            const far = committed(origin);
            const intentional = far || (level && !retreating && (Math.abs(dx) >= navigationThreshold || flicked));
            const next = intentional && (far || window.getSelection()?.isCollapsed !== false)
                ? this._destination(origin, dx)
                : null;

            // 톡 누른 것은 되돌릴 것이 없다. 여기서 마무리하면 옅어진 제목 화살표가 다시 켜지고, 아이폰은 손을 떼자마자
            // 화면이 바뀌면 마우스를 올린 것으로 보고 click을 주지 않아 버튼이 안 넘어갔다(2027-01-02).
            if (!origin.horizontal && !intentional) return;

            // 링크 위에서 시작해도 가로 드래그가 끝날 때 클릭이 따라오지 않게 한다.
            if ((origin.horizontal || intentional) && event.cancelable) event.preventDefault();
            origin.velocity = velocity;
            settle(origin, next, Math.sign(dx));
        }, { passive: false });
    }
};

/* ── BackClose ─────────────────────────────────────────────
   확대창·전체 메뉴가 열려 있을 때 「뒤로」는 쪽을 떠나지 않고 창만 닫는다(2026-12-22).
   열 때 기록을 한 칸 쌓고, 단추·Esc로 닫으면 그 칸을 도로 뺀다. */
const BackClose = {
    _close: null,
    opened(close) {
        // 이동을 기다리는 사이 창을 열면 그 이동은 그만둔다. 새 쪽이 창 뒤로 들어와 주소와 본문이 어긋났다(2026-12-31)
        if (PageSwitch._file(location.pathname) === PageSwitch._currentFile) PageSwitch.cancel();
        this._close = close;
        PageSwitch.markPlace();   // 메뉴에서 다른 쪽으로 갔다가 돌아오면 읽던 자리로
        history.pushState({ ...history.state, overlay: true }, '');
    },
    closed() {
        if (!this._close) return;
        this._close = null;
        if (history.state?.overlay) history.back();
    },
    // 메뉴 링크로 떠날 때는 쌓아 둔 칸을 새 주소가 대신 쓴다. 바꿔 쓸 칸이 있으면 true
    release() {
        const held = Boolean(this._close && history.state?.overlay);
        this._close = null;
        return held;
    },
    // 뒤로 가기를 창 닫기로 썼으면 true
    pop() {
        const close = this._close;
        this._close = null;
        close?.();
        return Boolean(close);
    }
};

/* ── Portrait Lightbox ─────────────────────────────────────
   성직자·주교 초상을 누르면 원본을 크게 보여 준다. 키보드(Enter·Space·Esc)로도 쓸 수 있다. */
const PortraitLightbox = {
    SELECTOR: '.clergy-avatar-img, .bishop-portrait',
    init() {
        // 쪽 전환으로 다시 그려도 동작하도록 위임 방식으로 듣는다(초상의 tabindex·role은 렌더러가 넣는다)
        const overlay = document.createElement('div');
        overlay.id = 'portrait-lightbox';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-label', '초상 확대 보기');
        overlay.setAttribute('aria-modal', 'true');
        overlay.tabIndex = -1;
        const img = document.createElement('img');
        img.id = 'portrait-lightbox-img';
        img.alt = '';
        overlay.appendChild(img);
        document.body.appendChild(overlay);


        let opener = null;
        const open = (el) => {
            opener = el;
            // 받아 둔 작은 그림을 바로 보이고, 원본은 다 받은 뒤 바꿔 끼운다(누를 때 빈 화면이 없게)
            img.src = el.src;
            img.alt = el.alt;
            const full = el.dataset.full;
            if (full) {
                const big = new Image();
                big.onload = () => { if (opener === el) img.src = full; };
                big.src = full;
            }
            overlay.classList.add('is-open');
            document.body.style.overflow = 'hidden';
            overlay.focus();
            BackClose.opened(close);
        };
        const close = () => {
            if (!overlay.classList.contains('is-open')) return;
            overlay.classList.remove('is-open');
            document.body.style.overflow = '';
            if (opener) { opener.focus(); opener = null; }
            BackClose.closed();
        };
        this.close = close;
        overlay.addEventListener('click', close);
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') { close(); return; }
            // 창 안에서 옮겨 갈 곳이 없으므로 Tab이 뒤쪽 화면으로 빠지지 않게 한다
            if (e.key === 'Tab' && overlay.classList.contains('is-open')) { e.preventDefault(); overlay.focus(); return; }
            if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.(this.SELECTOR)) {
                e.preventDefault();
                open(e.target);
            }
        });
        document.addEventListener('click', e => {
            const el = e.target.closest?.(this.SELECTOR);
            if (el) open(el);
        });

        // 목록 사진이 뜨면, 쪽을 다 연 뒤에 원본을 낮은 순위로 미리 받는다. 누를 때 흐린 순간이 없고 쪽 로딩은 늦지 않는다
        const warm = el => {
            const full = el.dataset.full;
            if (!full || navigator.connection?.saveData) return;
            const big = new Image();
            big.fetchPriority = 'low';
            big.src = full;
        };
        const later = el => document.readyState === 'complete'
            ? warm(el)
            : window.addEventListener('load', () => warm(el), { once: true });
        document.addEventListener('load', e => { if (e.target.matches?.(this.SELECTOR)) later(e.target); }, true);
        document.querySelectorAll(this.SELECTOR).forEach(el => { if (el.complete) later(el); });
    }
};

/* ── BulletinRenderer ────────────────────────────────────── */
const BulletinRenderer = {
    _PER_PAGE: 5,

    // 오늘부터 6일 안의 주보는 「이번 주」, 지난 7일 안의 주보는 「지난주」(2026-12-05 사용자 지시).
    // 해외 방문자에게도 교회 소재지(한국) 날짜를 기준으로 한다.
    _weekKey(date, now = new Date()) {
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
        }).formatToParts(now);
        const value = type => Number(parts.find(p => p.type === type).value);
        const today = Date.UTC(value('year'), value('month') - 1, value('day'));
        const days = Math.round((Date.parse(date + 'T00:00:00Z') - today) / 86400000);
        if (days >= 0 && days <= 6) return 'thisWeek';
        if (days < 0 && days >= -7) return 'lastWeek';
        return '';
    },

    _isThisWeek(date, now = new Date()) {
        return this._weekKey(date, now) === 'thisWeek';
    },

    _badge(date, isLatest) {
        const labels = CHURCH_DATA.bulletins.labels;
        return labels[this._weekKey(date)] || (isLatest ? labels.latest : '');
    },

    _rowHtml(item, isLatest, open = false) {
        const count = item.images ? item.images.length : 0;
        const badge = this._badge(item.date, isLatest);
        return `
            <button class="bulletin-row" id="bulletin-${item.date}" aria-expanded="${open}" aria-controls="bulletin-panel-${item.date}" type="button">
                <div class="bulletin-row-info">
                    <div class="bulletin-row-top">
                        <time class="bulletin-row-date" datetime="${item.date}">${item.label}</time>
                        ${badge ? `<span class="bulletin-badge-new">${badge}</span>` : ''}
                    </div>
                    <div class="bulletin-row-meta">
                        <span class="bulletin-row-season">${item.season}</span>
                        ${count > 0 ? `<span class="bulletin-row-count">${count}쪽</span>` : ''}
                    </div>
                </div>
                <svg class="bulletin-row-chevron" viewBox="0 0 10 6" width="12" height="12" aria-hidden="true">
                    <path d="M1 1l4 4 4-4" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            </button>`;
    },

    // 핵심구절은 data.js(sync가 data/bulletin-verses.json에서 합침)의 본문 그대로 보여 준다
    _verseHtml(item, heading) {
        if (!item.verse) return '';
        return `
            <figure class="bulletin-verse">
                ${heading ? `<p class="bulletin-verse-label">${heading}</p>` : ''}
                <blockquote class="bulletin-verse-text">${item.verse.text}</blockquote>
                <figcaption class="bulletin-verse-ref">${item.verse.ref}</figcaption>
            </figure>`;
    },

    _drawerHtml(item, showVerse = true) {
        const pdfSvg = `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="currentColor">
                       <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z"/>
                       <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z"/>
                   </svg>`;
        const pdfBtn = item.pdf
            ? `<a href="${item.pdf}" class="bulletin-pdf-btn" download>${pdfSvg} <span>PDF<span class="bulletin-pdf-word"> 내려받기</span></span></a>`
            : '';
        const verse = showVerse ? this._verseHtml(item) : '';
        const news = item.news && item.news.length ? NewsRenderer._gridHtml(item.news, item.date) : '';
        if (!item.images || item.images.length === 0) {
            return verse + news + (pdfBtn || `<p class="bulletin-empty-inner">주보가 준비 중입니다.</p>`);
        }
        // 주보 이미지를 펼쳐 두고 교회 소식은 버튼으로 연다(2026-12-09). 네 쪽을 다 내려가지 않게 버튼은 이미지 위에 둔다(2026-12-22)
        const imgs = item.images.map((src, i) =>
            `<img src="${src}" alt="${item.label} 주보 ${i + 1}쪽" loading="lazy" class="bulletin-page" tabindex="0" role="button">`
        ).join('');
        const newsId = `bulletin-news-${item.date}`;
        const toggle = news
            ? `<button type="button" class="bulletin-pdf-btn bulletin-news-toggle" aria-expanded="false" aria-controls="${newsId}">${icon('pen')} 교회 소식 보기</button>`
            : '';
        const share = `<span class="bulletin-share"><button type="button" class="share-btn" data-share="${item.date}">${icon('link')}<span class="sr-only">공유: ${item.label} 주보</span></button><span class="share-status" role="status"></span></span>`;
        const actions = `<div class="bulletin-actions">${toggle}${pdfBtn}${share}</div>`;
        const newsBox = news ? `<div class="bulletin-news" id="${newsId}" hidden>${news}</div>` : '';
        return `${verse}${actions}${newsBox}<div class="bulletin-pages" id="bulletin-pages-${item.date}">${imgs}</div>`;
    },

    _renderPage(el, items, page, selectedDate) {
        const perPage    = this._PER_PAGE;
        const totalPages = Math.ceil(items.length / perPage);
        const start      = page * perPage;
        const pageItems  = items.slice(start, start + perPage);

        // 첫 쪽에서는 최신 주보의 핵심구절을 목록 위에 따로 보여 주고, 그 주보의 펼침 영역에서는 뺀다
        // 주일 주보 화면에는 '이번 주 말씀' 카드를 두지 않는다(2026-11-22 사용자 지시)
        const featured = null;
        const featuredHtml = featured
            ? this._verseHtml(featured, this._isThisWeek(featured.date) ? '이번 주 말씀' : '최근 주보 말씀')
            : '';

        // 첫 쪽의 최신 주보는 열 때 펼쳐 둔다(사용자 요청 2026-11-22)
        const listHtml = pageItems.map((item, relIdx) => {
            // 기본은 모두 접어 둔다. 날짜 주소로 들어온 경우에만 그 주보를 펼친다.
            const open = Boolean(selectedDate) && item.date === selectedDate;
            return `
            <div class="bulletin-item">
                ${this._rowHtml(item, start + relIdx === 0, open)}
                <div class="bulletin-drawer" id="bulletin-panel-${item.date}"${open ? '' : ' hidden'}>
                    ${this._drawerHtml(item, false)}
                </div>
            </div>
        `;
        }).join('');

        const pagHtml = totalPages > 1 ? `
            <nav class="bulletin-pagination" aria-label="주보 목록 페이지">
                <button class="bulletin-pag-btn" type="button" data-dir="-1"${page === 0 ? ' disabled' : ''}>이전</button>
                <span class="bulletin-pag-info">${page + 1} / ${totalPages}</span>
                <button class="bulletin-pag-btn" type="button" data-dir="1"${page >= totalPages - 1 ? ' disabled' : ''}>다음</button>
            </nav>
        ` : '';

        const mobile = page === 0 ? CHURCH_DATA.bulletins.mobile : null;
        const mobileHtml = mobile
            ? `<p class="bulletin-mobile"><a href="${mobile.href}" class="bulletin-pdf-btn">${icon('book')} ${mobile.label}</a><span class="bulletin-mobile-desc">${mobile.desc}</span></p>`
            : '';
        el.innerHTML = `${mobileHtml}${featuredHtml}<div class="bulletin-list">${listHtml}</div>${pagHtml}`;

        el.querySelectorAll('.bulletin-row').forEach(btn => {
            btn.addEventListener('click', () => {
                const drawer = btn.nextElementSibling;
                const isOpen = btn.getAttribute('aria-expanded') === 'true';
                // 위쪽에 펼쳐 둔 주보가 닫히면 그 높이만큼 내용이 당겨 올라가
                // 누른 주보가 화면 밖으로 사라지므로, 누른 줄이 제자리에 남도록 보정한다
                const before = btn.getBoundingClientRect().top;
                el.querySelectorAll('.bulletin-row[aria-expanded="true"]').forEach(other => {
                    if (other !== btn) {
                        other.setAttribute('aria-expanded', 'false');
                        other.nextElementSibling.hidden = true;
                    }
                });
                btn.setAttribute('aria-expanded', String(!isOpen));
                drawer.hidden = isOpen;
                const shift = btn.getBoundingClientRect().top - before;
                if (shift) window.scrollBy({ top: shift, behavior: 'instant' });
                if (!isOpen) history.replaceState(history.state, '', `#${btn.id}`);
                else if (location.hash === `#${btn.id}`) history.replaceState(history.state, '', location.pathname + location.search);
            });
        });

        el.querySelectorAll('.bulletin-pag-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (location.hash.startsWith('#bulletin-')) history.replaceState(history.state, '', location.pathname + location.search);
                this._renderPage(el, items, page + parseInt(btn.dataset.dir, 10));
                const first = el.querySelector('.bulletin-row');
                if (first) App._scrollToHash('#' + first.id, { focus: true });
            });
        });
    },

    _createLightbox() {
        const dlg = document.createElement('dialog');
        dlg.id = 'bulletin-lb';
        dlg.setAttribute('aria-label', '주보 크게 보기');   // 낭독기가 창의 용도를 알린다(사진 확대창과 같은 이름 꼴)
        dlg.innerHTML = `
            <div class="bulletin-lb-wrap">
                <button class="bulletin-lb-close" aria-label="닫기">✕</button>
                <img class="bulletin-lb-img" src="" alt="">
            </div>`;
        document.body.appendChild(dlg);
        dlg.querySelector('.bulletin-lb-close').addEventListener('click', () => dlg.close());
        dlg.addEventListener('close', () => BackClose.closed());
        dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && dlg.open) dlg.close();
        }, { once: false });
        return dlg;
    },

    render(hash = location.hash) {
        const el = document.getElementById('bulletin-full');
        if (!el) return;
        const { items } = CHURCH_DATA.bulletins;
        if (!items || items.length === 0) {
            el.innerHTML = `<p class="bulletin-empty">아직 등록된 주보가 없습니다.</p>`;
            return;
        }
        const dlg = document.getElementById('bulletin-lb') || this._createLightbox();
        const open = img => {
            dlg.querySelector('.bulletin-lb-img').src = img.src;
            dlg.querySelector('.bulletin-lb-img').alt = img.alt;
            dlg.showModal();
            BackClose.opened(() => dlg.close());
        };
        el.addEventListener('click', e => {
            const toggle = e.target.closest('.bulletin-news-toggle');
            if (toggle) this._toggleNews(toggle, toggle.getAttribute('aria-expanded') !== 'true');
            const share = e.target.closest('.share-btn');
            if (share) this._share(share, items.find(item => item.date === share.dataset.share));
            const img = e.target.closest('.bulletin-page');
            if (img) open(img);
        });
        el.addEventListener('keydown', e => {
            if ((e.key !== 'Enter' && e.key !== ' ') || !e.target.matches('.bulletin-page')) return;
            e.preventDefault();
            open(e.target);
        });
        const selected = items.findIndex(item => [`#bulletin-${item.date}`, `#bulletin-news-${item.date}`].includes(hash));
        const page = selected < 0 ? 0 : Math.floor(selected / this._PER_PAGE);
        this._renderPage(el, items, page, items[selected]?.date);
        this.revealNews(hash);
    },

    // 받은 사람이 열면 그 주보가 펼쳐진다. 교회 소식을 펴 둔 채 누르면 소식까지 펼친 주소를 보낸다
    async _share(button, item) {
        const newsOpen = button.closest('.bulletin-actions').querySelector('.bulletin-news-toggle[aria-expanded="true"]');
        const url = `${location.origin}${location.pathname}#bulletin-${newsOpen ? 'news-' : ''}${item.date}`;
        const result = await SermonShare.send({ title: `광명교회 주보 ${item.label}`, url }, navigator);
        const status = button.nextElementSibling;
        status.textContent = { copied: '주소를 복사했습니다.', failed: '주소창의 주소를 복사하시면 됩니다.' }[result] || '';
        setTimeout(() => { status.textContent = ''; }, 2500);
    },

    _toggleNews(toggle, open) {
        const box = document.getElementById(toggle.getAttribute('aria-controls'));
        toggle.setAttribute('aria-expanded', String(open));
        toggle.lastChild.textContent = open ? ' 교회 소식 접기' : ' 교회 소식 보기';
        if (box) box.hidden = !open;
    },

    // #bulletin-news-날짜 주소(검색 결과·홈 안내)는 그 주보와 소식을 함께 펼친다
    revealNews(hash) {
        const date = /^#bulletin-news-(\d{4}-\d{2}-\d{2})$/.exec(hash || '')?.[1];
        const el = date && document.getElementById('bulletin-full');
        if (!el) return;
        const { items } = CHURCH_DATA.bulletins;
        const index = items.findIndex(item => item.date === date);
        if (index < 0) return;
        if (document.getElementById(`bulletin-panel-${date}`)?.hidden !== false) {
            this._renderPage(el, items, Math.floor(index / this._PER_PAGE), date);
        }
        const toggle = el.querySelector(`[aria-controls="bulletin-news-${date}"]`);
        if (toggle && toggle.getAttribute('aria-expanded') !== 'true') this._toggleNews(toggle, true);
    }
};

/* ── SermonsRenderer ─────────────────────────────────────── */
// 설교 원문 목록(sermons.html). 글 모양은 교회소식(news-post)과 같은 클래스를 쓴다.
const SermonsRenderer = {
    _dateLabel(date) {
        const weekday = NewsRenderer._weekdayOf(date);
        const [y, m, d] = date.split('-').map(Number);
        return `${y}년 ${m}월 ${d}일${weekday ? `(${weekday})` : ''}`;
    },

    // 설교 목록은 각 글의 독립 페이지로 연결한다.
    _itemHtml(item) {
        return `
            <div class="bulletin-item sermon-item" data-date="${item.date}">
                <h3 class="sermon-heading" id="sermon-${item.date}">
                    <a class="bulletin-row" href="sermon-${item.pageId}.html">
                        <span class="bulletin-row-info">
                            <span class="sermon-row-title">${item.title}</span>
                            <span class="sermon-byline">
                                ${item.kind ? `<span class="sermon-kind">${item.kind}</span>` : ''}
                                <time datetime="${item.date}">${this._dateLabel(item.date)}</time>
                                <span>${item.preacher}</span>
                            </span>
                        </span>
                        <span class="sermon-action">
                            <svg class="bulletin-row-chevron" viewBox="0 0 10 6" width="12" height="12" aria-hidden="true">
                                <path d="M1 1l4 4 4-4" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                        </span>
                    </a>
                </h3>
            </div>`;
    },

    // 매거진 카드에 넣을 인용: 편집자가 강조한 첫 문장(data.js quote). 본문 파일은 목록에서 받지 않는다
    _quote(item) {
        return item.quote || '';
    },

    // 최신 1편 카드. 목록 줄과 같은 개별 페이지로 간다
    _cardHtml(item, size) {
        const quote = this._quote(item);
        return `
            <article class="sermon-card sermon-card--${size}" data-date="${item.date}">
                <a class="sermon-card-link" href="sermon-${item.pageId}.html">
                    <span class="sermon-byline">
                        ${item.kind ? `<span class="sermon-kind">${item.kind}</span>` : ''}
                        <time datetime="${item.date}">${this._dateLabel(item.date)}</time>
                        <span>${item.preacher}</span>
                    </span>
                    <h3 class="sermon-card-title" id="sermon-${item.date}">${item.title}</h3>
                    ${quote ? `<span class="sermon-card-quote">${quote}</span>` : ''}
                    ${item.scripture ? `<span class="sermon-card-scripture">${this._refsHtml(item.scripture)}</span>` : ''}
                </a>
            </article>`;
    },

    // 봉독 구절은 「마르 / 13:24」처럼 가운데서 끊기지 않게 구절마다 묶는다. 빗금은 앞 구절에 붙인다
    _refsHtml(scripture) {
        const refs = scripture.split(' / ');
        return refs.map((ref, i) => `<span class="sermon-card-ref">${ref}${i < refs.length - 1 ? '&nbsp;/' : ''}</span>`).join(' ');
    },

    render(signal) {
        const el = document.getElementById('sermons-full');
        if (!el) return;
        // CHURCH_DATA는 data.js의 const 전역이라 window 속성이 아니다. typeof로 안전하게 확인한다.
        const data = (typeof CHURCH_DATA !== 'undefined' && CHURCH_DATA.sermons) || {};
        const items = data.items || [];
        if (!items.length) {
            el.innerHTML = `<p class="news-empty" role="status">${data.empty || '등록된 설교 말씀이 없습니다.'}</p>`;
            return;
        }
        const [latest, ...archive] = [...items].sort((a, b) => b.date.localeCompare(a.date));
        el.innerHTML = `
            <section class="sermon-feature" aria-labelledby="sermon-feature-title">
                <h2 id="sermon-feature-title">최신 ${latest.kind || '설교'}</h2>
                ${this._cardHtml(latest, 'feature')}
            </section>
            ${archive.length ? `
                <section aria-labelledby="sermon-archive-title">
                    <div class="sermon-archive-header">
                        <h2 id="sermon-archive-title">지난 설교${archive.some(item => item.kind) ? '와 강연' : ''}</h2>
                    </div>
                    <div class="bulletin-list sermon-list" id="sermon-list">${archive.map(item => this._itemHtml(item)).join('')}</div>
                </section>` : ''}
            ${data.editorNote ? `<p class="sermon-editor-note">${data.editorNote}</p>` : ''}`;

        // 예전에 공유한 설교·목차·각주 주소를 새 읽기 페이지로 연결한다.
        const openFromHash = () => {
            const match = location.hash.match(/^#(sermon|sermon-section|fn|fnref)-(\d{4}-\d{2}-\d{2})(-\d+)?$/);
            if (!match) return;
            const [, type, date, number] = match;
            if ((type === 'sermon') === Boolean(number)) return;
            const item = items.find(entry => entry.pageId === date) || items.find(entry => entry.date === date);
            if (!item) return;
            const section = number ? `#${type}-${item.pageId}${number}` : '';
            location.replace(`sermon-${item.pageId}.html${section}`);
        };
        openFromHash();
        window.addEventListener('hashchange', openFromHash, { signal });
    }
};

/* ── NextStepRenderer ────────────────────────────────────── */
// 페이지 끝 「다음 걸음」 영역. HTML에는 <section data-next-step="페이지키">만 두고 문구·버튼은 data.js nextStep에서 채운다.
const NextStepRenderer = {
    render() {
        const d = CHURCH_DATA.nextStep;
        if (!d) return;
        document.querySelectorAll('[data-next-step]').forEach(el => {
            const p = d.pages[el.dataset.nextStep];
            if (!p) return;
            // 핵심 버튼(파랑)은 data.js의 lead이고, 없으면 첫 버튼이다. 늘 오른쪽에 놓는다.
            const lead = p.lead === undefined ? p.actions[0] : p.lead;
            const keys = [...p.actions].sort((a, b) => (b === lead) - (a === lead));
            const actions = keys.map(key => {
                const l = d.links[key];
                return `<a href="${l.href}" class="btn-next${key === lead ? ' btn-next--primary' : ''}">${icon(l.icon)} ${l.label}</a>`;
            }).reverse().join('');
            el.innerHTML = `
                <div class="container">
                    <h2 class="next-step-cta-eyebrow" id="next-step-title">${d.eyebrow}</h2>
                    <div class="next-step-cta-actions">${actions}</div>
                </div>`;
        });
    }
};

/* ── NewsRenderer — 주보·소식 화면의 교회소식 모양 ─────────── */
const NewsRenderer = {
    // "일시 : …"처럼 라벨이 짧은 줄은 항목표로 보여 일정·장소를 한눈에 찾게 한다
    _META_LINE: /^([가-힣]{1,4}) : (.+)$/,

    // 교회 관례에 따라 일요일은 '주일'로 쓴다
    _WEEKDAYS: ['주일', '월', '화', '수', '목', '금', '토'],

    _weekday(year, month, day) {
        const d = new Date(Date.UTC(year, month - 1, day));
        // 31일 같은 없는 날짜는 다음 달로 넘어가므로 걸러낸다
        return d.getUTCMonth() === month - 1 && d.getUTCDate() === day ? this._WEEKDAYS[d.getUTCDay()] : null;
    },

    _weekdayOf(date) {
        const [y, m, d] = date.split('-').map(Number);
        return this._weekday(y, m, d);
    },

    // 소식 본문의 날짜에 요일이 없으면 보여 줄 때 붙인다. 월이 없는 `15일`은 주보 날짜의 달(이미 지났으면
    // 다음 달)로, 월이 있으면 주보 날짜에서 가장 가까운 앞날로 해석한다. 요일이 이미 있으면 그대로 둔다.
    _withWeekdays(text, bulletinDate) {
        if (!bulletinDate) return text;
        // 「(24일)」에 요일을 붙이면 괄호가 겹친다. 「어제(26일)」처럼 낱말에 붙은 괄호는 둔다
        text = text.replace(/(^|[^가-힣])\((\d{1,2}일)\)/g, '$1$2');
        const [by, bm, bd] = bulletinDate.split('-').map(Number);
        // lookbehind는 사파리 16.4부터라 쓰면 그 전 아이폰에서 app.js 전체가 읽히지 않는다(2026-12-27)
        return text.replace(/(?:(\d{1,2})월 )?(\d{1,2})일(?!\s*[()])/g, (all, month, day, at, str) => {
            if (/(?:[\d가-힣]|지난 )$/.test(str.slice(0, at))) return all;
            let m = month ? Number(month) : bm;
            let y = by;
            const d = Number(day);
            if (!month && d < bd) m += 1;
            if (m > 12) { m -= 12; y += 1; }
            if (month && m < bm - 6) y += 1;
            const weekday = this._weekday(y, m, d);
            return weekday ? `${all}(${weekday})` : all;
        });
    },

    // 소식 카드 폭: 짧은 글 두 개가 이어지면 나란히(half), 아니면 한 줄 전체(wide). 순서는 주보 인쇄 순서 그대로 둔다
    _isShort(post) {
        return post.body.length <= 140 && post.body.split('\n').length <= 3;
    },

    _gridHtml(posts, bulletinDate) {
        const widths = [];
        for (let i = 0; i < posts.length;) {
            if (this._isShort(posts[i]) && posts[i + 1] && this._isShort(posts[i + 1])) {
                widths.push('half', 'half');
                i += 2;
            } else {
                widths.push('wide');
                i += 1;
            }
        }
        return `<div class="news-grid">${posts.map((post, i) => this._postHtml(post, bulletinDate, widths[i])).join('')}</div>`;
    },

    _escape(s) {
        return String(s).replace(/[&<>"']/g, c => (
            { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
        ));
    },

    // 주보에서 자동으로 들어오는 본문이라 손으로 줄을 다듬을 수 없다. 그래서 그릴 때 줄바꿈을 정한다.
    // - 짧은 괄호 묶음은 붙은 낱말과 함께 한 덩어리로 둔다. 브라우저마다 `(`, `~`, `/` 옆에서
    //   제멋대로 끊어 `(`만 줄 끝에 남거나 `(월~` / `토/밴드 참조)`로 갈라졌다(2026-11-30).
    // - 주소는 글자 그대로 두면 아무 데서나 잘리므로 짧은 이름(주소+경로, 쿼리 제외)을 단 링크로 바꾼다.
    _URL: /https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/g,

    _linkLabel(url) {
        return url.replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, '');
    },

    _inlineHtml(text) {
        let html = '';
        let last = 0;
        // 이스케이프 전에 묶음을 찾아야 `&amp;` 같은 문자 참조를 가르지 않는다
        const plain = t => t.split(/(\S{0,8}\([^()\s][^()]{0,11}\)\S{0,4})/)
            .map((part, i) => (i % 2 ? `<span class="nowrap">${this._escape(part)}</span>` : this._escape(part))).join('');
        for (const m of text.matchAll(this._URL)) {
            html += plain(text.slice(last, m.index));
            html += `<a href="${this._escape(m[0])}" target="_blank" rel="noopener">${this._escape(this._linkLabel(m[0]))}</a>`;
            last = m.index + m[0].length;
        }
        return html + plain(text.slice(last));
    },

    _postHtml(post, bulletinDate, width) {
        const blocks = [];
        let meta = [];
        let items = [];
        const flush = () => {
            if (meta.length) blocks.push(`<dl class="news-post-meta">${meta.join('')}</dl>`);
            if (items.length) blocks.push(`<ul class="news-post-list">${items.join('')}</ul>`);
            meta = [];
            items = [];
        };
        this._withWeekdays(post.body, bulletinDate).split('\n').forEach(raw => {
            // "- 내용" 줄은 목록으로 그린다. 글머리표만 한 줄에 남지 않게 한다.
            const apply = /^신청하기 (https:\/\/[^\s<>"']+)$/.exec(raw);
            if (apply) {
                flush();
                blocks.push(`<a class="btn-next btn-next--primary" href="${this._escape(apply[1])}" target="_blank" rel="noopener noreferrer">신청하기</a>`);
                return;
            }
            const bullet = raw.match(/^\s*[-·•]\s+(.+)$/);
            const line = bullet ? bullet[1] : raw;
            const m = line.match(this._META_LINE);
            if (m) {
                if (items.length) flush();
                meta.push(`<div><dt>${this._escape(m[1])}</dt><dd>${this._inlineHtml(m[2])}</dd></div>`);
            } else if (bullet) {
                if (meta.length) flush();
                items.push(`<li>${this._inlineHtml(line)}</li>`);
            } else {
                flush();
                blocks.push(`<p>${this._inlineHtml(line)}</p>`);
            }
        });
        flush();
        return `<article class="news-post${width ? ` news-post--${width}` : ''}"><h2 class="news-post-title">${this._escape(post.title)}</h2>${blocks.join('')}</article>`;
    }
};

/* ── SundaysRenderer ─────────────────────────────────────── */
const SundaysRenderer = {
    render(signal) {
        const currentEl    = document.getElementById('sundays-current');
        const lectionaryEl = document.getElementById('sundays-lectionary');
        const seasonsEl    = document.getElementById('sundays-seasons');
        const monthlyEl    = document.getElementById('sundays-monthly');
        const specialEl    = document.getElementById('sundays-special');
        if (!currentEl && !lectionaryEl && !seasonsEl && !monthlyEl && !specialEl) return;
        const d = CHURCH_DATA.sundays;
        if (!d) return;

        const cs = CHURCH_DATA.worship && CHURCH_DATA.worship.liturgicalSeason;

        const now  = seoulToday();
        const year = now.getFullYear();
        const mon  = now.getMonth();
        /* 교회력 연도 시작 연도: 대림절 전이면 전년도 대림절에서 시작 */
        const adventThisYear = LiturgicalCalendar.adventStart(year);
        const advYear = now < adventThisYear ? year - 1 : year;
        const yearDates  = this._computeDates(advYear);
        const specialMap = this._specialDates(year);

        if (currentEl) {
            currentEl.innerHTML = this._currentSeason(cs, yearDates, advYear);
            this._bindRibbonPopover(currentEl.querySelector('.season-ribbon-wrap'), signal);
        }
        const readings = monthlyEl || lectionaryEl ? this._loadSundays() : null;
        if (lectionaryEl) this._lectionaryAsync(lectionaryEl, readings);
        if (seasonsEl)    seasonsEl.innerHTML  = this._seasons(d.seasons, cs, yearDates, advYear);
        if (monthlyEl) {
            this._calYear  = year;
            this._calMonth = mon;
            monthlyEl.innerHTML = this._monthlyFull(year, mon, specialMap);
            const sundayNames = new Map();
            const refresh = this._bindCalNav(monthlyEl, sundayNames);
            readings.then(sundays => {
                if (!monthlyEl.isConnected) return;
                sundays.forEach(sunday => sundayNames.set(sunday.date, sunday.standardName || sunday.koreanName));
                refresh();
            });
        }
        if (specialEl)  specialEl.innerHTML = this._special(d.specialSundays);
        if (readings) this._holdFor(readings, (monthlyEl || lectionaryEl).closest('main'));
        AboutNavRenderer.bindSpy(document.querySelectorAll('[data-sundays-section]'), 'sundaysSection', signal);
    },

    // 달력과 전례독서는 독서 자료가 와야 높이가 정해진다. 먼저 그려 두면 아래 글이 밀려 내려가므로 자료를 채운 뒤 보인다(2026-12-29).
    // sundays.html이 자료를 미리 받아 대개 곧바로 끝난다. 늦으면 1초 뒤 있는 그대로 보인다.
    // 달력·전례독서를 채우는 then을 모두 건 다음에 불러야 다 채운 화면이 보인다
    _holdFor(readings, main) {
        if (!main) return;
        const show = () => main.classList.remove('is-awaiting');
        main.classList.add('is-awaiting');
        readings.then(show, show);
        setTimeout(show, 1000);
    },

    _LECTIONARY_FILES: ['lectionary-year-a.json', 'lectionary-year-b.json'],

    /* 전례독서 — RCL 가해 JSON에서 오늘 날짜 기준 자동 표시.
       연중 시기는 연속(A)·짝(B) 두 트랙을 토글로 오가며, 본문은 공동번역 성서로 연결 */
    async _lectionaryAsync(el, readings = this._loadSundays()) {
        const header = `
            <div class="section-header">
                <h2 class="section-title">전례독서</h2>
                <p class="section-sub">교회력에 따라 정해진 주일 본문입니다. 제1독서·성시·제2독서·복음 순서입니다.</p>
            </div>`;
        el.innerHTML = header + '<p class="lectionary-loading">불러오는 중…</p>';

        const sundays = await readings;
        if (!sundays.length) {
            el.innerHTML = header + `<div class="lect-nav-wrap">${this._lectionaryFallback()}</div>`;
            el.querySelector('[data-lectionary-retry]').addEventListener('click', () => this._lectionaryAsync(el));
            return;
        }

        const requestedDate = new URLSearchParams(location.search).get('date');
        const requestedIdx = sundays.findIndex(s => s.date === requestedDate);
        const idx = requestedIdx >= 0 ? requestedIdx : this._lectionaryFindIdx(sundays);
        el.dataset.lectionaryIdx = idx;
        const track = sundays[idx].bulletinTrack || 'A';  // 주보 확인 트랙, 없으면 연속 독서 기본
        el.dataset.lectionaryTrack = track;
        el.innerHTML = header + `<div class="lect-nav-wrap">${this._lectionaryCardHtml(sundays, idx, track)}</div>`;
        this._bindLectionaryNav(el, sundays);
    },

    /* 주보에서 확인한 트랙·시편·특별 주일 독서를 표준 목록 위에 덮어쓴다.
       ⚠️ 병합 규칙은 scripts/lib/lectionary.js resolveReadings와 동일하게 유지할 것. */
    _applyOverrides(sundays, overrides) {
        sundays.forEach(s => {
            const o = overrides[s.date];
            if (!o) return;
            if (o.track) s.bulletinTrack = o.track;
            // 표준 시편은 트랙 B값이라 지우지 않고 따로 둔다(_psalmOf가 트랙에 맞춰 고른다)
            if (o.psalm && !o.readings) s.bulletinPsalm = o.psalm;
            if (o.readings) {
                s.bulletinReadings = true;
                if (o.koreanName) {                      // 특별 주일명을 쓰고 표준 주일명은 부제로 이동
                    if (!o.movedFeast) s.standardName = s.koreanName;   // 옮겨 지키는 축일은 달력에도 축일 이름을 쓴다
                    s.koreanName = o.koreanName;
                }
                s.readings = {
                    firstReadingA: o.readings.firstReading,
                    psalm: o.readings.psalm,
                    secondReading: o.readings.secondReading,
                    gospel: o.readings.gospel
                };
            }
        });
    },

    /* 보고 있는 트랙의 성시. 표준 시편은 짝 독서(B)의 것이라 연속 독서(A)는 주보 기록이 있을 때만 안다. 모르면 null */
    _psalmOf(s, track) {
        const hasB = !!s.readings.firstReadingB;
        if (!hasB || track === s.bulletinTrack) return s.bulletinPsalm || s.readings.psalm;
        return track === 'B' ? s.readings.psalm : null;
    },

    /* 한 번 받은 독서는 다시 쓴다. 못 받았으면 다음에 다시 받는다 */
    _loadSundays() {
        this._sundays ||= this._fetchSundays().then(sundays => {
            if (!sundays.length) this._sundays = null;
            return sundays;
        }).catch(() => { this._sundays = null; return []; });   // 자료가 깨졌으면 「다시 불러오기」를 보인다
        return this._sundays;
    },

    /* 표준 독서(연도별 파일 병합) + 주보 기록(overrides). 실패 시 빈 배열 */
    async _fetchSundays() {
        // 연도별 파일을 날짜순 단일 목록으로 병합 — 대림절에 해가 바뀌어도 이어서 표시.
        // ⚠️ scripts/lib/lectionary.js의 STANDARD_FILES·mergeStandards와 동일하게 유지할 것.
        const [overrides, ...results] = await Promise.all(['lectionary-overrides.json', ...this._LECTIONARY_FILES].map(f =>
            fetch('data/' + f).then(r => r.ok ? r.json() : null).catch(() => null)));
        const sundays = results.filter(Boolean)
            .flatMap(d => d.sundays.map(s => ({ ...s, year: d.year })))
            .sort((a, b) => a.date.localeCompare(b.date));
        if (!sundays.length) return sundays;

        // 주보 기준 실제 봉독 기록 병합 (파일이 없어도 표준 독서로 동작)
        this._applyOverrides(sundays, overrides?.sundays || {});
        return sundays;
    },

    _lectionaryFindIdx(sundays) {
        const today = seoulToday();
        const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        // 오늘이 주일이면 오늘, 아니면 다가오는 주일. 미리 읽고 오는 분에게 맞춘다(2026-12-25)
        const sunday = new Date(todayDate);
        sunday.setDate(sunday.getDate() + (7 - todayDate.getDay()) % 7);
        const ms = sunday.getTime();

        let best = 0, bestDiff = Infinity;
        sundays.forEach((s, i) => {
            const diff = Math.abs(new Date(s.date + 'T00:00:00').getTime() - ms);
            if (diff < bestDiff) { bestDiff = diff; best = i; }
        });
        return best;
    },

    /* 성서 본문 참조 → 공동번역(COG) 온라인 성서 URL. 첫 장·절로 이동 */
    _bibleBooks: {
        '창세':'gen','출애굽기':'exod','출애굽':'exod','탈출':'exod','레위':'lev','민수':'num','신명기':'deut','신명':'deut',
        '여호수아':'josh','판관기':'judg','판관':'judg','룻기':'ruth',
        '사무엘상':'1sam','사무엘하':'2sam','열왕기상':'1kgs','열왕기하':'2kgs',
        '역대상':'1chr','역대하':'2chr','에즈라':'ezra','느헤미야':'neh','에스델':'esth','에스더':'esth',
        '욥기':'job','시편':'ps','잠언':'prov','전도서':'eccl','아가':'song',
        '이사야':'isa','예레미야':'jer','애가':'lam','에제키엘':'ezek','에스겔':'ezek','다니엘':'dan',
        '호세아':'hos','요엘':'joel','아모스':'amos','오바댜':'obad','요나':'jonah','미가':'mic',
        '나훔':'nah','하박국':'hab','스바니야':'zeph','스바냐':'zeph','학개':'hag','즈가리야':'zech','스가랴':'zech','말라기':'mal',
        '마태':'matt','마가':'mark','마르코':'mark','마르':'mark','누가':'luke','루가':'luke','요한1서':'1john','요한2서':'2john','요한3서':'3john',
        '요한일서':'1john','요한이서':'2john','요한삼서':'3john','요한':'john','사도행전':'acts',
        '로마':'rom','고린토전서':'1cor','고린토전':'1cor','고린도전':'1cor','고린토후서':'2cor','고린토후':'2cor','고린도후':'2cor',
        '갈라디아':'gal','에페소':'eph','에베소':'eph',
        '필립비':'phil','빌립보':'phil','골로사이':'col','골로새':'col',
        '데살로니카전서':'1thess','데살로니카후서':'2thess','데살로니가전서':'1thess','데살로니가후서':'2thess','살전':'1thess','살후':'2thess',
        '디모테오전서':'1tim','디모테오후서':'2tim','디모데전서':'1tim','디모데후서':'2tim','디도':'titus','빌레몬':'phlm','필레몬':'phlm','히브리':'heb',
        '야고보':'jas','베드로전서':'1pet','베드로후서':'2pet','유다':'jude','묵시록':'rev','요한계시록':'rev',
        // 공동번역 약어(설교 봉독 표기)
        '열왕상':'1kgs','열왕하':'2kgs','이사':'isa','예레':'jer','에제':'ezek','다니':'dan',
        '사도':'acts','1고린':'1cor','2고린':'2cor','갈라':'gal','에페':'eph','필립':'phil','골로':'col',
        '1데살':'1thess','2데살':'2thess','1디모':'1tim','2디모':'2tim','히브':'heb','야고':'jas',
        '1베드':'1pet','2베드':'2pet','1요한':'1john','2요한':'2john','3요한':'3john','묵시':'rev'
    },
    _bibleUrl(ref) {
        if (!ref) return null;
        const r = ref.trim().replace(/(\d)[상하]/g, '$1'); // 「16:4하」의 반 절 표시는 주소에 넣지 않는다
        // 가장 긴 책 이름 접두사로 매칭 (요한1서 vs 요한, 신명기 vs 신명 등 구분)
        let name = null;
        for (const key in this._bibleBooks) {
            if (r.startsWith(key) && (!name || key.length > name.length)) name = key;
        }
        if (!name) return null;
        const m = r.slice(name.length).trim().match(/^(\d+)(?::([\d\s,\-–~]+))?(:)?/);
        if (!m) return null;
        let url = 'https://viamedia.anglican.kr/' + this._bibleBooks[name] + '/' + m[1];
        if (m[2]) {
            // 장을 넘는 범위(52:13-53:12)는 첫 절만 짚는다
            const verses = m[3] ? String(parseInt(m[2], 10))
                : m[2].replace(/\s/g, '').replace(/[–~]/g, '-').replace(/[,\-]+$/, '');
            url += '/' + verses;
        }
        return url;
    },
    _refLink(ref) {
        const url = this._bibleUrl(ref);
        if (!url) return `<span class="lectionary-ref">${ref}</span>`;
        const link = (href, text, cls) => `<a class="${cls}" href="${href}" target="_blank" rel="noopener noreferrer">${text}<span class="sr-only">(새 창)</span></a>`;
        const parts = ref.split('; ');
        if (parts.length === 1) return link(url, ref, 'lectionary-ref lectionary-ref-link');
        // 두 장에 걸친 구절(「창세 2:15-17; 3:1-7」)은 장마다 따로 잇는다
        const book = (ref.match(/^(.*?)\s+\d/) || [])[1];
        const links = parts.map((p, i) => link((i && !this._bibleUrl(p)) ? this._bibleUrl(`${book} ${p}`) : this._bibleUrl(p), p, 'lectionary-ref-link'));
        return `<span class="lectionary-ref">${links.join('; ')}</span>`;
    },

    _lectionaryCardHtml(sundays, idx, track) {
        const s = sundays[idx];
        const d = new Date(s.date + 'T00:00:00');
        const dateStr = d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';

        const hasB = !!s.readings.firstReadingB;
        const useB = hasB && track === 'B';
        const firstRef = useB ? s.readings.firstReadingB : s.readings.firstReadingA;

        const roles = ['제1독서', '성시', '제2독서', '복음'];
        const refs  = [firstRef, this._psalmOf(s, useB ? 'B' : 'A') || '주보에서 확인하실 수 있습니다', s.readings.secondReading, s.readings.gospel];
        const rows = roles.map((r, i) => `
            <div class="lectionary-row">
                <span class="lectionary-role">${r}</span>
                ${this._refLink(refs[i])}
            </div>`).join('');

        // 연중 시기 두 트랙 토글 (짝 독서가 있는 주일에만 노출)
        const hint = s.bulletinTrack
            ? `이 주일은 주보 기준으로 <strong>${s.bulletinTrack === 'A' ? '연속' : '짝'} 독서</strong>를 봉독합니다.`
            : '사제의 선택에 따라 두 트랙을 오가며 봉독합니다. 이번 주 본문은 주보에서 확인하실 수 있습니다.';
        const toggle = hasB ? `
            <div class="lect-track" role="group" aria-label="독서 트랙 선택">
                <button type="button" class="lect-track-btn ${useB ? '' : 'is-active'}" data-track="A"
                        aria-pressed="${useB ? 'false' : 'true'}"><span class="lect-track-tag">A</span>연속 독서</button>
                <button type="button" class="lect-track-btn ${useB ? 'is-active' : ''}" data-track="B"
                        aria-pressed="${useB ? 'true' : 'false'}"><span class="lect-track-tag">B</span>짝 독서</button>
            </div>
            <p class="lect-track-hint">${hint}</p>` : '';

        const hasPrev = idx > 0;
        const hasNext = idx < sundays.length - 1;

        return `
        <div class="lect-nav-row">
            <button class="lect-nav-btn" id="lect-prev"
                    ${hasPrev ? '' : 'disabled'} aria-label="이전 주일">이전</button>
            <span class="lect-nav-label">${s.koreanName}</span>
            <button class="lect-nav-btn" id="lect-next"
                    ${hasNext ? '' : 'disabled'} aria-label="다음 주일">다음</button>
        </div>
        <div class="lectionary-card lectionary-card--current" id="lect-card">
            <div class="lectionary-card-head">
                <p class="lectionary-card-label">${({A:'가해(A년)',B:'나해(B년)',C:'다해(C년)'})[s.year] || s.year} · ${dateStr}</p>
                <p class="lectionary-card-week">${s.koreanName}</p>
                ${s.standardName ? `<p class="lectionary-card-meta">${s.standardName}</p>` : ''}
            </div>
            ${toggle}
            <div class="lectionary-card-body">${rows}</div>
            <p class="lectionary-card-note">${s.bulletinReadings ? '주보 기준 독서입니다. ' : ''}본문을 누르면 공동번역 성서(대한성서공회)가 열립니다.</p>
        </div>`;
    },

    _bindLectionaryNav(el, sundays) {
        const container = el.querySelector('.lect-nav-wrap');
        if (!container) return;

        const rerender = () => {
            // 다시 그려도 키보드 사용자가 누른 버튼에 머물게 한다
            const active = container.contains(document.activeElement) ? document.activeElement : null;
            const again = active?.id ? `#${active.id}`
                : active?.dataset.track ? `.lect-track-btn[data-track="${active.dataset.track}"]` : null;
            container.innerHTML = this._lectionaryCardHtml(
                sundays, parseInt(el.dataset.lectionaryIdx), el.dataset.lectionaryTrack);
            this._bindLectionaryNav(el, sundays);
            if (again) {
                const button = container.querySelector(again);
                (button && !button.disabled ? button : container.querySelector('.lect-nav-btn:not([disabled])'))?.focus();
            }
        };
        const moveTo = i => {
            el.dataset.lectionaryIdx = i;
            // 이동한 주일의 주보 확인 트랙으로 초기화
            el.dataset.lectionaryTrack = sundays[i].bulletinTrack || 'A';
            rerender();
        };
        el.querySelector('#lect-prev')?.addEventListener('click', () => {
            const i = parseInt(el.dataset.lectionaryIdx);
            if (i > 0) moveTo(i - 1);
        });
        el.querySelector('#lect-next')?.addEventListener('click', () => {
            const i = parseInt(el.dataset.lectionaryIdx);
            if (i < sundays.length - 1) moveTo(i + 1);
        });
        container.querySelectorAll('.lect-track-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                el.dataset.lectionaryTrack = btn.dataset.track;
                rerender();
            });
        });
    },

    _lectionaryFallback() {
        const message = CHURCH_DATA.worship.lectionaryError;
        return `
        <div class="lectionary-card">
            <p class="lectionary-card-note" role="status">${message.description}</p>
            <button type="button" class="btn-next" data-lectionary-retry>${message.retry}</button>
        </div>`;
    },

    /* 이달의 교회력 — worship.html 용 헤더 포함 버전 */
    _monthlyFull(year, month, specialMap) {
        return `
            <div class="section-header">
                <h2 class="section-title">이달의 교회력</h2>
                <p class="section-sub">이달의 주일과 특별 절기입니다. 날짜 배경색은 그날의 전례색입니다.</p>
            </div>
            <div class="lit-cal-wrap">${this._monthlyGrid(year, month, specialMap)}</div>`;
    },

    /* 교회력 연도 시작 연도(advYear)를 기준으로 이동 절기 날짜 계산 */
    _computeDates(advYear) {
        const ny       = advYear + 1;           // 다음 달력 연도 (부활절·사순절 등이 속함)
        const easter   = LiturgicalCalendar.easterDate(ny);
        const add      = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
        const fmt      = d => `${d.getMonth() + 1}월 ${d.getDate()}일`;
        const ashWed    = add(easter, -46);
        const palmSun   = add(easter, -7);
        const pentecost = add(easter, 49);
        const advent     = LiturgicalCalendar.adventStart(advYear);
        const nextAdvent = LiturgicalCalendar.adventStart(ny);
        const baptism    = LiturgicalCalendar.baptismOfLord(ny);
        return {
            advent:    `${advYear}년 ${fmt(advent)} ~ 12월 24일`,
            christmas: `${advYear}년 12월 25일 ~ ${ny}년 ${fmt(add(baptism, -1))}`,
            epiphany:  `${ny}년 ${fmt(baptism)} ~ ${fmt(add(ashWed, -1))}`,
            lent:      `${fmt(ashWed)} ~ ${fmt(add(palmSun, -1))}`,
            holyweek:  `${fmt(palmSun)} ~ ${fmt(add(easter, -1))}`,
            easter:    `${fmt(easter)} ~ ${fmt(add(pentecost, -1))}`,
            pentecost: fmt(pentecost),
            ordinary:  `${fmt(add(pentecost, 1))} ~ ${fmt(add(nextAdvent, -1))}`
        };
    },

    /* 연도별 특별 주일·축일 날짜 → {YYYY-MM-DD: label} */
    _specialDates(year) {
        const easter    = LiturgicalCalendar.easterDate(year);
        const add       = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
        const pentecost = add(easter, 49);
        const advent    = LiturgicalCalendar.adventStart(year);
        const key       = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
        /* n번째 weekday: month=0-based, wd=0(일)~6(토), n=1~ */
        const nthWd     = (y, m, wd, n) => {
            const first = new Date(y, m, 1);
            const off   = (7 + wd - first.getDay()) % 7;
            return new Date(y, m, 1 + off + (n - 1) * 7);
        };
        /* 가장 가까운 일요일 */
        const nearSun   = d => { const wd = d.getDay(); return wd <= 3 ? add(d, -wd) : add(d, 7 - wd); };
        /* 기준일 당일 또는 그 이후 첫 일요일 */
        const sunOnAfter = d => add(d, (7 - d.getDay()) % 7);

        const map = {};
        const set = (d, label) => { map[key(d)] = label; };

        set(new Date(year, 0, 6),   '공현일');                             // 1/6
        set(nthWd(year, 2, 5, 1),   '세계기도일');                         // 3월 첫째 금요일
        set(add(easter, -46),        '재의 수요일');                        // 사순절 시작
        set(add(easter, -7),         '고난주일(성지주일)');                 // 성주간 시작
        set(add(easter, -3),         '성목요일');
        set(add(easter, -2),         '성금요일');
        set(easter,                  '부활주일');
        set(add(easter, 42),         '승천일(옮겨 지킴)');                  // easter+39=목요일, 기도서: 부활 7주일로 옮길 수 있음
        set(add(pentecost, 7),       '삼위일체 주일');                      // 성령강림 다음 주일
        set(nthWd(year, 5, 0, 1),   '환경주일');                           // 6월 첫째 주일
        /* 창조절: 9/1~10/4의 모든 주일 */
        let d = nthWd(year, 8, 0, 1);
        while (d <= new Date(year, 9, 4)) { set(d, '창조절'); d = add(d, 7); }
        set(sunOnAfter(new Date(year, 9, 30)), '모든 성인의 날');          // 10/30~11/5 사이 주일
        set(add(advent, -7),         '왕이신 그리스도 주일');               // 대림절 직전 주일
        set(nearSun(new Date(year, 11, 1)), '에이즈 추모 주일');            // 12/1 인근 주일
        set(new Date(year, 11, 25), '성탄일');                             // 12/25, 주일이면 주일명이 먼저 보임

        return map;
    },

    /* 현재 절기 강조: 전례력 색 리본 + 현재 절기 카드 */
    _currentSeason(cs, dates, advYear) {
        if (!cs) return '';
        const range = dates[cs.key] || '';
        return `
            <div class="container season-ribbon-wrap" style="padding-top:1.75rem;">
                ${this._ribbon(cs)}
            </div>
            <div class="container" style="padding-top:1.25rem; padding-bottom:0;">
                <div class="sundays-season-hero">
                    <p class="section-eyebrow" style="margin-bottom:0.4rem;">현재 절기 — ${cs.dateLabel}</p>
                    <p style="font-size:1.45rem; font-weight:700; color:var(--heading); margin:0 0 0.3rem;">${icon(cs.symbol)} ${cs.name}</p>
                    <p style="font-size:var(--fs-desc); color:var(--text-muted);">${cs.note}</p>
                    ${range ? `<p style="font-size:var(--fs-md); color:var(--text-muted); margin-top:0.75rem;">${advYear}-${advYear + 1} 교회력<br>${range}</p>` : ''}
                </div>
            </div>`;
    },

    /* 전례력 색 리본 — 8개 절기 색을 교회력 순서로 띠처럼 펼치고, 현재 절기를 도드라지게 */
    _ribbon(cs) {
        const seasons = (CHURCH_DATA.sundays && CHURCH_DATA.sundays.seasons) || [];
        if (!seasons.length) return '';
        const curKey = cs.key;
        const segs = seasons.map(s => {
            const on = s.key === curKey;
            return `<button class="season-ribbon-seg${on ? ' is-current' : ''}" style="--seg:${s.color};" data-season-key="${s.key}" aria-label="${s.name} 절기 정보" aria-expanded="false">${on ? `<span class="season-ribbon-mark" aria-hidden="true">${icon(s.symbol)}</span>` : ''}</button>`;
        }).join('');
        return `
            <div class="season-ribbon" aria-label="전례력 절기 색 띠 — 현재 절기 ${cs.name}">${segs}</div>
            <p class="season-ribbon-cap">교회력의 흐름 &middot; 지금은 <strong>${icon(cs.symbol)} ${cs.name}</strong></p>
            <div class="season-pop" role="tooltip" hidden></div>`;
    },

    _bindRibbonPopover(wrap, signal) {
        if (!wrap) return;
        const pop = wrap.querySelector('.season-pop');
        if (!pop) return;
        const seasons = (CHURCH_DATA.sundays && CHURCH_DATA.sundays.seasons) || [];
        const seasonMap = Object.fromEntries(seasons.map(s => [s.key, s]));
        let activeKey = null;

        const close = () => {
            pop.hidden = true;
            activeKey = null;
            wrap.querySelectorAll('.season-ribbon-seg').forEach(b => b.setAttribute('aria-expanded', 'false'));
        };

        wrap.addEventListener('click', e => {
            const btn = e.target.closest('.season-ribbon-seg');
            if (!btn) { close(); return; }
            const key = btn.dataset.seasonKey;
            if (key === activeKey) { close(); return; }
            const s = seasonMap[key];
            if (!s) { close(); return; }
            activeKey = key;
            wrap.querySelectorAll('.season-ribbon-seg').forEach(b => b.setAttribute('aria-expanded', 'false'));
            btn.setAttribute('aria-expanded', 'true');
            pop.innerHTML = `
                <div class="season-pop-bar" style="background:${s.color};"></div>
                <p class="season-pop-title">${icon(s.symbol)} ${s.name}</p>
                <p class="season-pop-meta">전례색 · ${s.colorName}</p>
                <p class="season-pop-period">${icon('calendar')} ${s.period}</p>
                <p class="season-pop-desc">${s.desc}</p>`;
            pop.hidden = false;
        });

        document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); }, { signal });
        document.addEventListener('click', e => { if (!wrap.contains(e.target)) close(); }, { capture: true, signal });
    },

    /* 월간 달력 — 정적 헤더 + 동적 그리드 래퍼 */
    _monthly(year, month, specialMap) {
        return `
            <div class="section-header">
                <h2 class="section-title">이달의 교회력</h2>
                <p class="section-sub">이달의 주일과 특별 절기입니다. 날짜의 배경 색은 그날의 전례색이며, 절기가 바뀌는 날부터 색이 달라집니다.</p>
            </div>
            <div class="lit-cal-wrap">${this._monthlyGrid(year, month, specialMap)}</div>`;
    },

    /* 달력 그리드 — 전/다음 달 이동 시 이 부분만 교체 */
    _monthlyGrid(year, month, specialMap, sundayNames = new Map()) {
        const today      = seoulToday();
        const todayDate  = (today.getFullYear() === year && today.getMonth() === month) ? today.getDate() : -1;
        const monthLabel = new Date(year, month).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long' });
        const daysInMon  = new Date(year, month + 1, 0).getDate();
        const firstWd    = new Date(year, month, 1).getDay();
        const key        = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
        // 이번 달은 오늘의 절기, 다른 달은 1일의 절기를 머리에 적는다
        const monthSeason = LiturgicalCalendar.compute(new Date(year, month, todayDate > 0 ? todayDate : 1));
        const seasonLabel = monthSeason ? `${icon(monthSeason.symbol)} ${monthSeason.name}` : '';

        const cells = [];
        for (let i = 0; i < firstWd; i++) {
            cells.push('<div class="lit-cal-cell lit-cal-cell--empty"></div>');
        }
        const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const adventStart = LiturgicalCalendar.adventStart(year).getTime();
        const commemorations = new Set(['세계기도일', '환경주일', '창조절', '에이즈 추모 주일']);
        const notes = new Map();
        for (let n = 1; n <= daysInMon; n++) {
            const date    = new Date(year, month, n);
            const isSun   = date.getDay() === 0;
            const isToday = n === todayDate;
            const isPast  = date < todayStart;
            const special = specialMap[key(date)];
            const sunday = sundayNames.get(key(date)) || (date.getTime() === adventStart ? '대림 1주일' : '');
            const primary = sunday || special;
            const secondary = sunday && commemorations.has(special) ? special : '';
            if (secondary) {
                if (!notes.has(secondary)) notes.set(secondary, []);
                notes.get(secondary).push(n + '일');
            }
            const season  = LiturgicalCalendar.compute(date);
            const alpha   = isSun ? '2e' : '12';
            let cls = 'lit-cal-cell';
            if (isSun)   cls += ' lit-cal-cell--sun';
            if (isToday) cls += ' lit-cal-cell--today';
            if (isPast)  cls += ' lit-cal-cell--past';
            const label = [primary, secondary].filter(Boolean).join(' · ');
            const aria = label
                ? ` aria-label="${n}일 ${label}" title="${label}"`
                : ` aria-label="${n}일"`;
            cells.push(`
                <div class="${cls}" style="background:${season.dayColor}${alpha};"${aria}>
                    <span class="lit-cal-num">${n}${secondary ? '<span class="lit-cal-commemoration-dot" aria-hidden="true"></span>' : ''}</span>
                    ${primary ? `<span class="lit-cal-label">${primary}</span>` : ''}
                </div>`);
        }

        return `
            <div class="lit-cal">
                <div class="lit-cal-hd${monthSeason?.colorName === '백색' ? ' is-white' : ''}"${monthSeason?.color ? ` style="--season:${monthSeason.color}"` : ''}>
                    <div class="lit-cal-hd-nav">
                        <button class="lit-cal-nav" data-cal-dir="-1" aria-label="이전 달"></button>
                        <span class="lit-cal-hd-month">${monthLabel}</span>
                        <button class="lit-cal-nav" data-cal-dir="1" aria-label="다음 달"></button>
                    </div>
                    <span class="lit-cal-hd-season">${seasonLabel}</span>
                </div>
                <div class="lit-cal-wds">
                    <span>일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span>
                </div>
                <div class="lit-cal-grid">${cells.join('')}</div>
            </div>
            <ul class="lit-cal-legend" aria-label="달력 보는 법">
                <li data-cal-today role="button" tabindex="0" title="이번 달로 이동"><span class="lit-cal-legend-dot lit-cal-legend-dot--today" aria-hidden="true"></span>오늘</li>
                <li><span class="lit-cal-legend-dot lit-cal-legend-dot--sun" aria-hidden="true"></span>주일 (전례색 강조)</li>
                <li><span class="lit-cal-legend-tag" aria-hidden="true">이름</span>전례 주일·기념일</li>
                ${Array.from(notes, ([name, dates]) => `<li><span class="lit-cal-commemoration-dot" aria-hidden="true"></span>${dates.join(', ')} ${name}</li>`).join('')}
            </ul>`;
    },

    /* 전/다음 달 이동 + 오늘 복귀 — 이벤트 위임으로 re-render 없이 그리드만 교체 */
    _bindCalNav(container, sundayNames) {
        const goToMonth = (y, m) => {
            this._calYear  = y;
            this._calMonth = m;
            const wrap = container.querySelector('.lit-cal-wrap');
            if (wrap) {
                const button = document.activeElement?.closest('[data-cal-dir], [data-cal-today]');
                const selector = button && wrap.contains(button)
                    ? (button.dataset.calDir ? `[data-cal-dir="${button.dataset.calDir}"]` : '[data-cal-today]')
                    : null;
                wrap.innerHTML = this._monthlyGrid(y, m, this._specialDates(y), sundayNames);
                if (selector) wrap.querySelector(selector)?.focus({ preventScroll: true });
            }
        };
        container.addEventListener('click', e => {
            if (e.target.closest('[data-cal-today]')) {
                const now = seoulToday();
                goToMonth(now.getFullYear(), now.getMonth());
                return;
            }
            const btn = e.target.closest('[data-cal-dir]');
            if (!btn) return;
            const dir = parseInt(btn.dataset.calDir, 10);
            let m = this._calMonth + dir;
            let y = this._calYear;
            if (m > 11) { m = 0; y++; }
            if (m < 0)  { m = 11; y--; }
            goToMonth(y, m);
        });
        container.addEventListener('keydown', e => {
            if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-cal-today]')) {
                e.preventDefault();
                const now = seoulToday();
                goToMonth(now.getFullYear(), now.getMonth());
            }
        });
        return () => goToMonth(this._calYear, this._calMonth);
    },

    /* 교회력 절기 카드 그리드 — 대림절을 시작으로 시간순 배열 */
    _seasons(seasons, cs, dates, advYear) {
        const cards = seasons.map((s, i) => {
            const isCurrent = cs && cs.key === s.key;
            const range = dates[s.key];
            return `
                <div class="resource-card" style="${isCurrent ? ' box-shadow:0 0 0 2px ' + s.color + ';' : ''}">
                    <span class="lit-seq" style="border-color:${s.color};" aria-hidden="true">${i + 1}</span>
                    <span class="resource-icon" aria-hidden="true">${icon(s.symbol)}</span>
                    <p class="resource-title">${s.name}</p>
                    <p class="resource-desc" style="margin-bottom:0.35rem;">전례색 · ${s.colorName}</p>
                    ${range ? `<p class="resource-desc" style="font-weight:600; color:var(--text); margin-bottom:0.4rem;">${icon('calendar')} ${range}</p>` : ''}
                    <p class="resource-desc">${s.desc}</p>
                    ${isCurrent ? `<p class="lit-current-tag">지금 이 절기입니다</p>` : ''}
                </div>`;
        }).join('');
        return `
            <div class="section-header">
                <h2 class="section-title">교회력 절기</h2>
                <p class="section-sub section-sub--read">성공회는 교회력에 따라 그리스도의 생애를 한 해 동안 함께 기억합니다. 교회력의 새해는 1월이 아니라 대림절에 시작합니다. 아래 ①~⑧의 순서로 이어집니다. 각 절기의 색은 기도서 전례색입니다.</p>
            </div>
            <div class="resource-grid season-cards">${cards}</div>`;
    },

    /* 특별 주일 카드 그리드 */
    _special(sundays) {
        const cards = sundays.map(s => `
            <div class="info-card">
                <p style="font-size:var(--fs-label); font-weight:700; letter-spacing:0.05em; color:var(--green-mid); text-transform:uppercase; margin-bottom:0.35rem;">${s.origin}</p>
                <h3 style="font-size:1rem; font-weight:700; margin-bottom:0.2rem;">${s.name}</h3>
                <p style="font-size:var(--fs-md); color:var(--text-muted); margin-bottom:0.75rem;">${s.date}</p>
                <p style="font-size:var(--fs-desc); color:var(--text); line-height:1.7;">${s.desc}</p>
            </div>`).join('');
        return `
            <div class="section-header">
                <h2 class="section-title">특별 주일</h2>
                <p class="section-sub">대한성공회와 세계교회가 함께 지키는 주요 주일과 절기입니다.</p>
            </div>
            <div class="grid">${cards}</div>`;
    }
};

/* ── App bootstrap ───────────────────────────────────────── */
// 누름 표시 — 아이폰은 손가락이 닿자마자 :active를 켜서, 스크롤하려고 손만 대도 줄이 회색으로 눌려 보였다(2026-12-28).
// 닿은 뒤 잠깐은 .no-press로 표시를 미루고, 그 사이 밀기 시작하면 손을 뗄 때까지 켜지 않는다.
// 톡 누르고 떼면 :active가 뜰 틈이 없어 .is-pressed로 바로 칠하고 곧 부드럽게 지운다. 이 표시를 보이려고 이동을 늦추지 않는다(애플 방식, 같은 날 사용자 선택).
const TapFeedback = {
    HOLD: 100,   // 이만큼 머무르면 누른 것으로 본다(ms)
    SLOP: 6,     // 이만큼 움직이면 미는 것으로 본다(px)
    KEEP: 120,   // 손을 뗀 뒤 눌린 색을 두는 시간(ms). 이동은 기다리지 않는다
    _quiet: false, _els: [], _timer: 0, _x: 0, _y: 0, _moved: false, _scrolledAt: -1e9, _clear: 0, _fading: { els: [], at: -1e9 },
    _mark(on) { this._els.forEach(el => el.classList.toggle('no-press', on)); },
    _press(on) { this._els.forEach(el => el.classList.toggle('is-pressed', on)); },
    _show() {
        clearTimeout(this._timer);
        this._mark(false);
        this._press(true);
    },
    _reset() {
        clearTimeout(this._timer);
        clearTimeout(this._clear);
        this._mark(false);
        this._press(false);
        this._els.forEach(el => el.classList.remove('press-off'));
        this._fading = { els: this._els, at: performance.now() };
        this._els = [];
    },
    // 사파리는 다른 쪽으로 넘어가는 순간의 화면을 찍어 두었다가 밀어서 돌아올 때 보여 준다. 눌린 색이 찍히면 돌아와서
    // 회색 자국이 남았다가 툭 사라진다(2026-12-31). 넘어가기 직전에 지운다. 지울 것이 있었으면 true.
    // 새 쪽을 받느라 늦으면 표시는 이미 뗐어도 색이 서서히 빠지는 중이다(style.css 0.28초). 그것도 지운다
    clear() {
        if (performance.now() - this._fading.at < 400) this._els = [...new Set([...this._els, ...this._fading.els])];
        const shown = !this._quiet && this._els.some(el => el.isConnected);
        clearTimeout(this._timer);
        clearTimeout(this._clear);
        this._els.forEach(el => el.classList.add('no-press', 'press-off'));
        this._press(false);
        return shown;
    },
    // 다른 쪽으로 가는 링크는 칠하지 않는다. 넘어가기 전에 지워야 해서(clear) 회색이 번쩍하고 사라졌다(2027-01-02).
    // 바뀌는 화면이 곧 누름 표시다. 새 창·내려받기·같은 쪽 구역은 화면이 남으므로 그대로 칠한다.
    _leaves(target) {
        const a = target.closest?.('a[href]');
        if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self') || !/^https?:$/.test(a.protocol)) return false;
        return a.pathname + a.search !== location.pathname + location.search;
    },
    _hide() { clearTimeout(this._timer); this._moved = true; this._mark(true); this._press(false); },
    init() {
        // 터치 화면에서는 CSS :active를 쓰지 않는다. 사파리가 아래 touchstart보다 먼저 칠해서, .no-press를 붙여도 회색이 한 장면 비쳤다(2027-01-02).
        document.documentElement.classList.toggle('is-touch', matchMedia('(hover: none)').matches);
        const on = (type, fn) => document.addEventListener(type, fn, { capture: true, passive: true });
        on('touchstart', event => {
            this._reset();
            const touch = event.touches[0];
            // 줄 전체가 바뀌는 상자는 안쪽 링크와 함께 미룬다
            this._els = ['a[href], button, summary, [role="button"]', '.press-item, .resource-card']
                .map(selector => event.target.closest?.(selector)).filter(Boolean);
            this._x = touch.clientX;
            this._y = touch.clientY;
            // 흐르던 화면을 세우려고 댄 손가락은 누른 것이 아니다
            this._moved = event.touches.length > 1 || performance.now() - this._scrolledAt < 150;
            this._quiet = this._leaves(event.target);
            this._mark(true);
            if (!this._moved && !this._quiet) this._timer = setTimeout(() => this._show(), this.HOLD);
        });
        on('touchmove', event => {
            if (this._moved) return;
            const touch = event.touches[0];
            if (Math.hypot(touch.clientX - this._x, touch.clientY - this._y) > this.SLOP) this._hide();
        });
        on('scroll', () => { this._scrolledAt = performance.now(); if (!this._moved) this._hide(); });
        on('touchcancel', () => this._hide());
        // 짧게 누르고 뗀 때는 곧바로 보여 준다
        on('touchend', () => {
            if (this._moved || this._quiet || !this._els.length) return;
            this._show();
            this._clear = setTimeout(() => this._reset(), this.KEEP);
        });
        // 뒤로 돌아왔을 때 눌린 채로 남지 않게 한다
        window.addEventListener('pageshow', () => this._reset());
        // 터치와 마우스를 함께 쓰는 기기에서 마우스로 누를 때 표시가 막혀 있지 않게 한다
        on('pointerdown', event => { if (event.pointerType === 'mouse') this._reset(); });
    }
};

/* 새 창으로 열리는 본문 링크에 화면 낭독기용 「(새 창)」을 붙인다(2026-12-29). 푸터처럼 이미 적은 링크는 두고, 화면 모습은 바꾸지 않는다. */
const NewWindowNote = {
    run(root = document.querySelector('main')) {
        if (!root) return;
        root.querySelectorAll('a[target="_blank"]').forEach(a => {
            const label = a.getAttribute('aria-label');
            if (/새 창|new window/.test(label ?? a.textContent)) return;
            if (label) a.setAttribute('aria-label', `${label}(새 창)`);
            else a.insertAdjacentHTML('beforeend', '<span class="sr-only">(새 창)</span>');
        });
    }
};

/* 「구약·서신서」의 가운뎃점이 다음 줄 맨 앞에 오지 않게 앞말에 붙인다(2026-12-22).
   브라우저는 가운뎃점 앞에서도 줄을 바꾸고 CSS로는 막을 수 없다. 데이터에는 줄맞춤 글자를 넣지 않고
   화면에 그린 뒤 낱말 이음 문자(U+2060, 보이지 않음)만 끼운다. 줄은 가운뎃점 뒤에서 바뀐다.
   크롬은 「결혼(이혼)을」의 닫는 괄호·따옴표 뒤에서도 줄을 바꿔 조사만 다음 줄에 남긴다. 같은 방법으로 붙인다(2026-12-29). */
const Middot = {
    PATTERN: /([가-힣)])·(?=[가-힣(])/g,
    CLOSER: /([)\]」』〉》”’])(?=[가-힣])/g,
    join: text => text.replace(Middot.PATTERN, '$1\u2060·').replace(Middot.CLOSER, '$1\u2060'),
    // 「<strong>…(축복 기도)</strong>을」처럼 굵은 글씨나 링크가 괄호로 끝나고 조사가 이어지는 자리
    _afterCloser(node) {
        const prev = node.previousSibling;
        return /^[가-힣]/.test(node.data) && !!prev && prev.nodeType === 1
            && /^(STRONG|B|EM|I|A|SPAN|MARK)$/.test(prev.tagName) && /[)\]」』〉》”’]$/.test(prev.textContent);
    },
    run(root = document.querySelector('main')) {
        if (!root) return;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            const node = walker.currentNode;
            const joined = (this._afterCloser(node) ? '\u2060' : '') + this.join(node.data);
            if (joined !== node.data) node.data = joined;
        }
    }
};

/* ── FocusRing — 손으로 누른 뒤에는 초점 테두리를 그리지 않는다(2026-12-26) ─────────
   메뉴나 확대창을 닫으면 초점을 연 단추로 돌려준다. 아이폰은 이때 자판으로 옮긴 것처럼 파란 테두리를 그렸다.
   초점은 그대로 옮기고, 자판을 누르면 테두리가 다시 보인다. */
const FocusRing = {
    init() {
        const root = document.documentElement;
        window.addEventListener('pointerdown', () => root.classList.add('is-pointing'), { capture: true, passive: true });
        window.addEventListener('keydown', () => root.classList.remove('is-pointing'), true);
    },
};

/* ── DayWatch — 켜 둔 채 날짜가 바뀌면 새로 읽는다(2026-12-27) ─────────
   주소·절기·예배 안내는 data.js를 읽을 때 한 번 정해지고 쪽 이동은 본문만 바꾼다. 날이 지나면 옛 주소가 남는다. */
const DayWatch = {
    _day: null,
    _today: () => seoulToday().toDateString(),
    changed() { return this._day !== null && this._day !== this._today(); },
    init() {
        this._day = this._today();
        const check = () => {
            if (document.visibilityState !== 'visible' || !this.changed()) return;
            // 인터넷이 없으면 보던 화면을 둔다
            fetch(location.href, { cache: 'no-store' }).then(res => { if (res.ok) location.reload(); }).catch(() => {});
        };
        document.addEventListener('visibilitychange', check);
        window.addEventListener('pageshow', event => { if (event.persisted) check(); });
    },
};

/* 휴대폰(특히 카톡 안 브라우저)이 며칠 전 화면을 다시 띄우면 옛 app.js가 새 style.css를 만나 화면이 깨진다(2027-01-02).
   공식 서버는 ?v=를 구분하지 않고 지금 파일을 주므로, 서버의 HTML과 판이 다르면 한 번 새로고침한다 */
const FreshPage = {
    _key: 'fresh-page-reload',
    _version: text => text.match(/app\.js\?v=([\w-]+)/)?.[1] || '',
    async check() {
        const mine = this._version(document.querySelector('script[src*="app.js?v="]')?.getAttribute('src') || '');
        if (!mine) return;
        try {
            const res = await fetch(location.pathname, { cache: 'no-cache' });
            if (!res.ok) return;
            const latest = this._version(await res.text());
            // 서버 파일이 바뀌는 중이어도 되풀이하지 않는다
            if (!latest || latest === mine || Date.now() - Number(sessionStorage.getItem(this._key)) < 600000) return;
            if (navigator.userActivation?.hasBeenActive) return;   // 느린 망에서 이미 누르고 있으면 화면을 뒤엎지 않는다
            sessionStorage.setItem(this._key, String(Date.now()));
            location.reload();
        } catch { /* 인터넷이나 저장소가 없으면 보던 화면을 둔다 */ }
    },
};

const App = {
    _page: null,

    init() {
        // 무슨 일이 있어도 렌더 전 숨김(html.render-pending)은 푼다
        try {
            this._init();
        } finally {
            document.documentElement.classList.remove('render-pending');
        }
    },

    _init() {
        /* 사이트 대표 테마(--theme)는 먹색 고정(:root 기본값 사용). 절기색(--season)만
           전례 요소(절기 페이지 리본·달력·전례 안내 배지 등)에 주입한다. */
        const cs = CHURCH_DATA.worship && CHURCH_DATA.worship.liturgicalSeason;
        if (cs) {
            const r = document.documentElement.style;
            r.setProperty('--season',       cs.color);
            r.setProperty('--season-light', cs.colorLight);
            // 금색 절기는 밝아서 글자색(ink)을 따로 둔다 — WCAG AA
            r.setProperty('--season-ink',   cs.ink || cs.color);
        }

        // 한 부분이 실패해도 나머지 화면과 기능은 살아 있도록 하나씩 따로 실행한다
        const run = this._run;
        run('DayWatch', () => DayWatch.init());
        run('FocusRing', () => FocusRing.init());
        run('Analytics', () => Analytics.init());
        run('NavRenderer', () => NavRenderer.render());
        run('FooterRenderer', () => FooterRenderer.render());
        run('VisitorCounter', () => VisitorCounter.render());
        this.renderMain();
        run('MoreToggle.init', () => MoreToggle.init());
        run('reopen', () => PageSwitch.reopen());
        run('hashScroll', () => this._handleHashScroll());
        // 등장 효과는 해시 이동으로 스크롤 위치가 정해진 뒤에 고른다(처음 보이는 요소는 건드리지 않는다)
        run('ScrollReveal', () => ScrollReveal.init(this._page?.signal));
        run('ScrollProgress', () => ScrollProgress.init());
        run('ChurchSky.init', () => ChurchSky.init());
        run('PageSwitch', () => PageSwitch.init());
        run('SwipeNavigation', () => SwipeNavigation.init());
        run('PageLinks', () => PageLinks.init());
        run('BackToTop', () => BackToTop.init());
        run('PortraitLightbox', () => PortraitLightbox.init());
        run('MenuOverlay', () => MenuOverlay.init());
        run('TapFeedback', () => TapFeedback.init());
        document.addEventListener('click', e => {
            if (e.target.matches('.map-copy-btn')) MapHelper.copyAddr(e.target);
        });
    },

    _run(name, fn) {
        const report = e => console.error(`[광명교회] ${name} 실행 중 오류`, e);
        try {
            const result = fn();
            // 비동기 렌더러(VisitorCounter)의 실패도 같은 방식으로 남긴다
            if (result && typeof result.catch === 'function') result.catch(report);
        } catch (e) {
            report(e);
        }
    },

    renderMain() {
        this._page?.abort();
        this._page = new AbortController();
        const { signal } = this._page;
        const run = this._run;
        UserScroll.reset();
        run('ContactBinder', () => ContactBinder.render());
        run('IndexRenderer', () => IndexRenderer.render());
        run('ChurchSky', () => ChurchSky.refresh());
        run('BcpRenderer', () => BcpRenderer.render());
        run('WorshipRenderer', () => WorshipRenderer.render());
        run('ChildrenRenderer', () => ChildrenRenderer.render());
        run('HopeCenterRenderer', () => HopeCenterRenderer.render());
        run('CommunityRenderer', () => CommunityRenderer.render());
        run('SmallGroupRenderer', () => SmallGroupRenderer.render());
        run('GivingRenderer', () => GivingRenderer.render());
        run('VisitRenderer', () => VisitRenderer.render());
        run('AnglicanRenderer', () => AnglicanRenderer.render());
        run('ClergyRenderer', () => ClergyRenderer.render());
        run('HistoryRenderer', () => HistoryRenderer.render(signal));
        run('AboutNavRenderer', () => AboutNavRenderer.render(signal));
        run('PressRenderer', () => PressRenderer.render());
        run('FaqRenderer', () => FaqRenderer.render());
        run('MediaRenderer', () => MediaRenderer.render());
        run('MediaHubRenderer', () => MediaHubRenderer.render());
        run('PhotoGalleryRenderer', () => PhotoGalleryRenderer.render(signal));
        run('LinksRenderer', () => LinksRenderer.render());
        run('BulletinRenderer', () => BulletinRenderer.render());
        run('SermonsRenderer', () => SermonsRenderer.render(signal));
        run('SundaysRenderer', () => SundaysRenderer.render(signal));
        run('VisitSectionNav', () => AboutNavRenderer.bindSpy(document.querySelectorAll('[data-visit-section]'), 'visitSection', signal));
        run('GreenChurchSectionNav', () => AboutNavRenderer.bindSpy(document.querySelectorAll('[data-gc-section]'), 'gcSection', signal));
        run('FaqSectionNav', () => AboutNavRenderer.bindSpy(document.querySelectorAll('[data-faq-section]'), 'faqSection', signal));
        run('WorshipSectionNav', () => AboutNavRenderer.bindSpy(document.querySelectorAll('[data-worship-section]'), 'worshipSection', signal));
        run('NextStepRenderer', () => NextStepRenderer.render());
        run('MoreToggle', () => MoreToggle.render());
        run('SermonReading', () => SermonReading.render(signal));
        run('SermonShare', () => SermonShare.render(signal));
        run('ReadingTools', () => ReadingTools.render(signal));
        run('HeroLine', () => HeroLine.render());
        run('PageTitle', () => PageTitle.watch(signal));
        run('NavBar', () => {
            NavRenderer.syncBar();
            requestAnimationFrame(() => NavRenderer.syncBar());   // 읽던 자리로 되돌린 뒤 한 번 더
        });
        run('HeroArrows', () => HeroArrows.render(signal));
        run('HeroPictures', () => HeroPictures.watch(signal));
        run('PageLinks', () => PageLinks.watch(signal));
        run('NewWindowNote', () => NewWindowNote.run());
        run('Middot', () => Middot.run());   // 모든 글이 그려진 뒤 맨 마지막
    },

    // 스크롤 등장(.reveal)으로 아직 아래로 밀려 있는 거리
    _lift(el) {
        let lift = 0;
        for (let node = el; node; node = node.parentElement) {
            const t = getComputedStyle(node).transform;
            if (t && t !== 'none') lift += new DOMMatrixReadOnly(t).m42;
        }
        return lift;
    },

    // 주소가 가리키는 접힌 것(교회 소식·질문 답·더 보기)을 펼치고 그 요소를 돌려준다. 화면은 옮기지 않는다
    _openHash(hash) {
        BulletinRenderer.revealNews(hash);
        // '#'만 있거나 선택자로 쓸 수 없는 해시(텍스트 조각 등)는 무시
        let el = null;
        try { el = hash && hash.length > 1 ? document.querySelector(hash) : null; } catch (e) { return; }
        if (!el) return;
        MoreToggle.reveal(el);
        if (el.matches('details.faq-item')) el.open = true;   // 검색에서 고른 질문은 답까지 펼친다
        return el;
    },

    _scrollToHash(hash, { focus = false, instant = false } = {}) {
        const el = this._openHash(hash);
        if (!el) return;
        if (focus) {
            if (!el.hasAttribute('tabindex') && el.tabIndex < 0) {
                el.setAttribute('tabindex', '-1');
                el.addEventListener('blur', () => el.removeAttribute('tabindex'), { once: true });
            }
            el.focus({ preventScroll: true });
        }
        const navH = parseInt(getComputedStyle(document.documentElement)
            .getPropertyValue('--nav-h')) || 64;
        // 쪽 안 목차(gc-page-nav)가 머리글 아래에 붙어 있으면 그 높이만큼 더 띄운다. 붙지 않는 목차는 더하지 않는다.
        const subNav = document.querySelector('.gc-page-nav');
        const stickyNav = subNav;
        const subH = stickyNav && getComputedStyle(stickyNav).position === 'sticky'
            ? stickyNav.getBoundingClientRect().height : 0;
        // 구역은 목차 바로 아래에 붙인다. 틈을 두면 앞 구역의 바탕색이 띠로 비치고, 첫 구역에서는 목차가 머리글에 붙지 않는다.
        // 위 안쪽 여백이 없는 단락은 CSS scroll-margin-top만큼 띄운다. 브라우저 기본 이동과 같은 자리에 선다.
        const gap = subH && el.matches('.section') ? 0 : parseFloat(getComputedStyle(el).scrollMarginTop) || 16;
        // 스크롤 등장(.reveal) 전의 상자는 아래로 밀려 있다. 그 값을 빼지 않으면 등장한 뒤 제목이 목차 밑으로 올라간다.
        const lift = this._lift(el);
        window.scrollTo({
            // 문서 맨 위와의 거리로 잰다. scrollY를 더하면 브라우저가 스크롤하는 중에 두 값이 어긋나 거리가 겹칠 수 있다.
            top: el.getBoundingClientRect().top - document.documentElement.getBoundingClientRect().top - lift - navH - subH - gap,
            behavior: instant ? 'instant' : scrollBehavior()
        });
    },

    /* 처음 여는 동안에는 부드러운 스크롤을 켜지 않는다(style.css의 scroll-ready). 브라우저의 #구역 이동이 미끄러지는
       중에 사이트가 다시 옮기면 아이폰에서 엉뚱한 곳에 선다. */
    _allowSmoothScroll(delay = 0) {
        const on = () => setTimeout(() => document.documentElement.classList.add('scroll-ready'), delay);
        if (document.readyState === 'complete') on();
        else window.addEventListener('load', on, { once: true });
    },

    _handleHashScroll() {
        const hash = window.location.hash;
        const state = history.state;
        const came = performance.getEntriesByType?.('navigation')[0]?.type;
        // 메뉴나 확대창을 연 채 새로고침하면 창은 닫히는데 창이 쌓은 칸만 남아 뒤로 가기가 한 번 헛돈다. 그 칸을 치운다
        if (state?.overlay && came !== 'navigate') {
            window.addEventListener('load', () => setTimeout(() => { if (history.state?.overlay && !BackClose._close) history.back(); }), { once: true });
        }
        // 뒤로 가기나 새로고침으로 다시 열렸으면 주소의 구역이 아니라 읽던 자리로 간다
        const saved = hash && came !== 'navigate' && Number.isFinite(state?.swipeScroll);
        if (!hash) { this._allowSmoothScroll(); return; }
        this._allowSmoothScroll(2200);   // 아래 재확인이 끝난 뒤
        // Wait for Pretendard (CDN font) to finish loading so layout is stable
        const ready = (document.fonts && document.fonts.ready)
            ? document.fonts.ready
            : Promise.resolve();
        if (saved) { ready.then(() => requestAnimationFrame(() => { this._openHash(hash); PageSwitch._returnTo(state); })); return; }
        // 본문을 보이기 전에 먼저 옮긴다. 글꼴을 기다렸다 옮기면 맨 위 글이 보였다가 튀고, 등장 효과도 맨 위를 기준으로 골랐다(2026-12-29)
        this._scrollToHash(hash, { instant: true });
        const settle = this._hashSettler(hash);
        ready.then(() => requestAnimationFrame(() => this._keepAtHash(hash, settle)));
        window.addEventListener('load', () => setTimeout(settle, 100), { once: true });
    },

    // 처음 열 때는 바로 옮기고, 잠시 뒤 몇 번 다시 맞춘다. 늦게 끝나는 브라우저 이동이나 레이아웃 변화로
    // 밀려도 제자리로 돌아온다. 방문자가 화면을 건드리면 곧바로 그만둔다.
    _hashSettler(hash) {
        let touched = false;
        const file = window.location.pathname;
        ['touchstart', 'pointerdown', 'wheel', 'keydown'].forEach(type =>
            window.addEventListener(type, () => { touched = true; }, { once: true, passive: true }));
        return () => {
            if (!touched && window.location.hash === hash && window.location.pathname === file) this._scrollToHash(hash, { instant: true });
        };
    },

    _keepAtHash(hash, settle = this._hashSettler(hash)) {
        settle();
        [250, 800, 1800].forEach(ms => setTimeout(settle, ms));
    }
};

/* 설교·강연 읽기 페이지의 공유 버튼. 휴대폰은 공유 창을 열고, 없으면 주소를 복사한다 */
const SermonShare = {
    async send(target, nav) {
        if (nav.share) {
            try {
                await nav.share(target);
                return 'shared';
            } catch (error) {
                if (error.name === 'AbortError') return 'cancelled';
            }
        }
        try {
            await nav.clipboard.writeText(target.url);
            return 'copied';
        } catch {
            return 'failed';
        }
    },

    render(signal) {
        const actions = document.querySelector('.sermon-actions');
        const title = document.getElementById('sermon-title');
        if (!actions || !title) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'sermon-share-btn';
        button.textContent = '이 글 공유하기';
        const status = document.createElement('span');
        status.className = 'sermon-share-status';
        status.setAttribute('role', 'status');
        actions.prepend(button);
        actions.append(status);
        const messages = { copied: '주소를 복사했습니다.', failed: '주소창의 주소를 복사하시면 됩니다.' };
        button.addEventListener('click', async () => {
            const url = location.origin + location.pathname;
            status.textContent = messages[await this.send({ title: title.textContent, url }, navigator)] || '';
        }, { signal });
        signal.addEventListener('abort', () => { button.remove(); status.remove(); }, { once: true });
    }
};

/* 설교·강연 읽기 페이지(sermon-*.html): 넓은 화면 목차 펼침·지금 읽는 절 강조, 봉독 구절을 공동번역 본문으로 연결 */
const SermonReading = {
    _WIDE: '(min-width: 70rem)',  // style.css 설교 읽기 2단 배치와 같은 기준

    render(signal) {
        const layout = document.querySelector('.sermon-reading-layout');
        if (!layout) return;
        document.querySelectorAll('.sermon-scripture-ref').forEach(span => {
            const ref = span.textContent.trim();
            const url = SundaysRenderer._bibleUrl(ref);
            if (!url) return;
            const link = document.createElement('a');
            link.className = 'sermon-scripture-ref sermon-scripture-link';
            link.href = url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = ref;
            link.setAttribute('aria-label', `${ref} 공동번역 본문 보기(새 창)`);
            span.replaceWith(link);
        });

        // 접어 둔 「말씀 배경」도 종이에는 나오게 인쇄하는 동안만 펼친다
        const context = layout.querySelector('.sermon-context');
        if (context) {
            let wasOpen = context.open;
            window.addEventListener('beforeprint', () => { wasOpen = context.open; context.open = true; }, { signal });
            window.addEventListener('afterprint', () => { context.open = wasOpen; }, { signal });
        }

        const toc = layout.querySelector('.sermon-toc');
        if (!toc) return;
        const wide = window.matchMedia(this._WIDE);
        const sync = () => { toc.open = wide.matches; };
        sync();
        wide.addEventListener('change', sync, { signal });
        const links = [...toc.querySelectorAll('a[href^="#"]')];
        links.forEach(link => { link.dataset.sermonSection = link.hash.slice(1); });
        // 목차가 길면(강연 등) 읽는 절이 목차 목록 아래로 사라져 목차가 멈춘 것처럼 보였다(2026-11-29).
        // 강조 항목이 바뀌면 목록 안에서만 스크롤해 그 항목을 보이게 한다. 페이지 스크롤은 건드리지 않는다.
        const list = toc.querySelector('ol');
        const reveal = link => {
            if (!list || !toc.open || list.scrollHeight <= list.clientHeight) return;
            const item = link?.closest('li');
            if (!item) { list.scrollTo({ top: 0, behavior: scrollBehavior() }); return; }
            const top = item.offsetTop - list.offsetTop;   // 목록 맨 위에서 항목까지 거리
            const view = list.clientHeight;
            if (top >= list.scrollTop && top + item.offsetHeight <= list.scrollTop + view) return;   // 이미 보이면 그대로
            list.scrollTo({ top: Math.max(0, top - view / 3), behavior: scrollBehavior() });
        };
        AboutNavRenderer.bindSpy(links, 'sermonSection', signal, reveal, false);
    }
};

/* 설교·강연 읽기 페이지(sermon-*.html)에서만 하단 바로 글의 목차·목록·맨 위를 연다(검색 버튼은 2026-12-13 사용자 지시로 뺐다).
   다른 페이지는 오른쪽 아래 「맨 위로」 버튼만 둔다(2026-11-27 사용자 지시). */
const ReadingTools = {
    render(signal) {
        const main = document.getElementById('main-content');
        if (!main || !main.querySelector('.sermon-reading-layout')) return;
        const bar = document.createElement('nav');
        bar.className = 'reading-tools';
        bar.setAttribute('aria-label', '읽기 도구');
        bar.hidden = true;
        bar.innerHTML = `
            <button type="button" data-reading-action="contents" aria-haspopup="dialog" aria-controls="reading-contents"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h12"/></svg><span>목차</span></button>
            <a href="sermons.html#sermons-full" aria-label="설교와 강연 목록"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/></svg><span>설교</span></a>
            <button type="button" data-reading-action="top"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V4M5 11l7-7 7 7"/></svg><span>맨 위</span></button>`;
        const dialog = document.createElement('dialog');
        dialog.className = 'reading-contents';
        dialog.id = 'reading-contents';
        dialog.setAttribute('aria-labelledby', 'reading-contents-title');
        dialog.innerHTML = `<div class="reading-contents-head">
            <div><h2 id="reading-contents-title">목차</h2><p class="reading-contents-source" hidden></p></div>
            <button type="button" class="reading-contents-close" aria-label="목차 닫기" autofocus>✕</button></div>
            <div class="reading-contents-list"></div>`;
        document.body.append(bar, dialog);
        const list = dialog.querySelector('.reading-contents-list');
        const source = dialog.querySelector('.reading-contents-source');
        let lastY = Math.max(0, scrollY);
        let scrollingUp = false;
        const refresh = () => {
            const currentY = Math.max(0, scrollY);
            if (Math.abs(currentY - lastY) >= 12) {
                scrollingUp = currentY < lastY;
                lastY = currentY;
            }
            const reading = document.documentElement.scrollHeight > innerHeight * 2 && currentY > innerHeight * 0.6;
            if (!reading) scrollingUp = false;
            bar.hidden = !(reading && scrollingUp);
            document.body.classList.toggle('reading-tools-active', reading);
        };
        const openContents = () => {
            const toc = main.querySelector('[data-article-toc]');
            const entries = toc
                ? [...toc.querySelectorAll('a')].flatMap(link => {
                    const target = document.getElementById(link.hash.slice(1));
                    return target ? [{ target, label: link.textContent.trim(), sub: link.parentElement.classList.contains('sermon-toc-sub') }] : [];
                })
                : [...main.querySelectorAll('h2, h3')]
                    .filter(el => el.getClientRects().length && el.textContent.trim())
                    .map(target => ({ target, label: target.textContent.trim(), sub: false }));
            source.textContent = toc ? main.querySelector('h1')?.textContent.trim() || '' : '';
            source.hidden = !source.textContent;
            list.replaceChildren();
            if (!entries.length) {
                list.textContent = '현재 화면에 표시할 목차가 없습니다.';
            } else {
                entries.forEach(({ target, label, sub }) => {
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.textContent = label;
                    button.classList.toggle('reading-contents-sub', sub);
                    button.addEventListener('click', () => {
                        // 창이 쌓은 칸은 옮겨 간 자리가 쓴다. 뒤로 가면 목차를 열기 전에 읽던 자리다
                        if (BackClose.release()) history.replaceState({ ...history.state, overlay: false }, '');
                        dialog.close();
                        target.setAttribute('tabindex', '-1');
                        target.focus({ preventScroll: true });
                        target.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
                    });
                    list.append(button);
                });
            }
            dialog.showModal();
            dialog.scrollTop = 0;
            BackClose.opened(() => dialog.close());   // 뒤로 가면 쪽을 떠나지 않고 창만 닫힌다
        };
        bar.addEventListener('click', event => {
            const action = event.target.closest('button')?.dataset.readingAction;
            if (action === 'contents') openContents();
            if (action === 'top') window.scrollTo({ top: 0, behavior: scrollBehavior() });
        }, { signal });
        dialog.querySelector('.reading-contents-close').addEventListener('click', () => dialog.close(), { signal });
        dialog.addEventListener('close', () => BackClose.closed(), { signal });
        let pressedBackdrop = false;
        const isBackdrop = event => {
            const rect = dialog.getBoundingClientRect();
            return event.target === dialog && (event.clientX < rect.left || event.clientX >= rect.right
                || event.clientY < rect.top || event.clientY >= rect.bottom);
        };
        dialog.addEventListener('pointerdown', event => { pressedBackdrop = isBackdrop(event); }, { signal });
        dialog.addEventListener('click', event => {
            if (pressedBackdrop && isBackdrop(event)) dialog.close();
            pressedBackdrop = false;
        }, { signal });
        window.addEventListener('scroll', refresh, { passive: true, signal });
        window.addEventListener('resize', refresh, { passive: true, signal });
        signal.addEventListener('abort', () => {
            dialog.close();
            dialog.remove();
            bar.remove();
            document.body.classList.remove('reading-tools-active');
        }, { once: true });
        refresh();
    }
};

window.addEventListener('DOMContentLoaded', () => {
    App.init();
    FreshPage.check();
    // Handle same-page hash navigation (dropdown clicks while already on the page)
    // 읽던 자리가 적힌 칸이면 뒤로·앞으로 온 것이다. 구역 처음으로 옮기지 않고 읽던 자리에 둔다
    window.addEventListener('hashchange', () => {
        if (Number.isFinite(history.state?.swipeScroll)) App._openHash(window.location.hash);
        else App._scrollToHash(window.location.hash);
    });
});

/* ── BackToTop ────────────────────────────────────────── */
const BackToTop = {
    init() {
        const btn = document.createElement('button');
        btn.id = 'back-to-top';
        btn.setAttribute('aria-label', '최상단으로 이동');
        btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z"/></svg>`;
        document.body.appendChild(btn);

        btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: scrollBehavior() }));

        let rafId = null;
        const check = () => {
            rafId = null;
            const docH = document.documentElement.scrollHeight;
            const vpH = document.documentElement.clientHeight;
            const scrollable = docH - vpH;
            // 첫 화면(히어로)을 지나 스크롤하면 노출 — 바닥 근처에서야 뜨던 0.7 기준 개선
            // 읽던 자리로 돌아온 때는 서서히 떠오르지 않고 바로 있다. 손으로 스크롤할 때만 움직인다
            btn.classList.toggle('is-instant', !UserScroll.active);
            btn.classList.toggle('visible', scrollable > 400 && window.scrollY > vpH * 0.9);
        };
        const onScroll = () => { if (!rafId) rafId = requestAnimationFrame(check); };

        window.addEventListener('scroll', onScroll, { passive: true });
        this.sync = check;   // 쪽을 바꾼 바로 그 장면부터 맞는다. 앞 쪽에서 떠 있던 단추가 한 장면 남았다
        check();
    },
    sync() {},   // init 전에는 할 일이 없다
};

/* ── MenuOverlay (전체 메뉴 보기 + 검색) ──────────────────────
 * nav 트리거 버튼으로 여는 오버레이. CHURCH_DATA.navigation으로 사이트맵을 펼치고,
 * 상단 입력창에서 메뉴 라벨 + 페이지 본문(내용)을 함께 검색한다.
 * 검색 인덱스 = nav 라벨 + CHURCH_DATA 본문 자동 추출 + 정적 HTML 페이지 런타임 파싱. */
const MenuOverlay = {
    _index: null,
    _overlay: null,
    _input: null,
    _sitemap: null,
    _results: null,
    _trigger: null,
    _staticLoaded: false,

    // 본문이 data.js가 아닌 HTML에 직접 있는 정적 페이지 (런타임 fetch로 인덱싱)
    // sections: 지정 시 해당 id 섹션만 인덱싱 (나머지는 nav 라벨로 이미 색인됨)
    _staticPages: [
        { url: 'about.html',      group: '교회 이야기', sections: ['identity'] },
        { url: 'emmaus.html',      group: '엠마우스 코스' },
        { url: 'greenchurch.html', group: '녹색교회' },
        { url: 'gfs.html',         group: '대한성공회 G.F.S.', sections: ['history', 'work', 'umulga'] }
    ],

    init() {
        this._trigger = document.getElementById('nav-menu-trigger');
        if (!this._trigger) return;
        this._buildOverlay();
        this._bindEvents();
    },

    // 검색 인덱스: nav 라벨 + CHURCH_DATA 본문. href+label 기준으로 병합(본문은 합침)
    _buildIndex() {
        const map = new Map();
        const addItem = (item) => {
            const key = item.href + '|' + item.label;
            const ex = map.get(key);
            if (ex) {
                if (item.text) ex.text = (ex.text + ' ' + item.text).trim();
                if (item.keys) ex.keys = (ex.keys + ' ' + item.keys).trim();
                if (!ex.badge && item.badge) ex.badge = item.badge;
            } else {
                map.set(key, {
                    label: item.label, href: item.href, group: item.group,
                    badge: item.badge || null, text: item.text || '', keys: item.keys || '', passages: item.passages
                });
            }
        };
        CHURCH_DATA.navigation.forEach(top => {
            addItem({ label: top.label, href: top.href, group: top.label });
            (top.items || []).forEach(sub =>
                addItem({ label: sub.label, href: sub.href, group: top.label, badge: sub.badge }));
        });
        this._extractContent().forEach(addItem);
        this._index = Array.from(map.values());
        // 영어 화면에서도 「로고」처럼 한글로 찾을 수 있게 한글 이름을 ko에 남기고 제목처럼 찾는다(2026-12-31)
        if (isEnglish()) this._index.forEach(item => {
            const label = GmEn.text(item.label);
            if (label !== item.label) item.ko = item.label;
            item.label = label;
            item.group = GmEn.text(item.group);
        });
    },

    // CHURCH_DATA 본문을 페이지#앵커에 매핑해 검색 항목으로 추출
    _extractContent() {
        const d = CHURCH_DATA;
        const out = [];
        const en = s => (isEnglish() ? GmEn.plainText(String(s)) : s);   // 영어 화면은 영어로 찾는다(2026-12-31)
        const join = (...parts) => parts.flat().filter(Boolean).map(en).join(' ');
        const add = (label, href, group, text, keys) => { if (label) out.push({ label, href, group, keys, text: en((text || '').replace(/<\/?[a-z][^>]*>/gi, '')) }); };

        // 교회 소개 (about.html)
        if (d.anglican) {
            const w = d.anglican.what;
            add('성공회란?', 'about.html#what-is-anglican', '교회 소개',
                join(w.paras, w.pillars.map(p => join(p.title, p.desc)), w.pillarNote,
                     w.mission ? w.mission.marks.map(m => join(m.ko, m.en)) : []));
            const k = d.anglican.korea;
            add('대한성공회', 'about.html#ack', '교회 소개',
                join(k.paras, k.highlights.map(h => h.text)));
        }
        (d.clergy || []).forEach(c => add(c.name, 'about.html#priest-section', '섬기는 이들',
            join(c.title, c.desc, c.quote, c.bio && c.bio.ministryNote, c.bio && c.bio.roles)));
        if (d.bishop) add(d.bishop.name, 'about.html#priest-section', '섬기는 이들',
            join(d.bishop.title, d.bishop.desc, d.bishop.quote, d.bishop.direction,
                 d.bishop.bio ? d.bishop.bio.milestones.map(m => m.text) : []));
        if (d.philosophy) add('교회 철학', 'about.html#philosophy', '교회 소개',
            join(d.philosophy.title, d.philosophy.intro,
                 d.philosophy.closing, d.philosophy.searchWords));
        if (d.history) add(d.history.title, 'about.html#history', '교회 소개',
            join(d.history.sub, d.history.items.map(m => join(m.year + '년', m.date, m.text))));
        if (d.logo) {
            const ch = d.logo.church || {};
            add('교회 로고', 'about.html#logo-intro', '교회 소개',
                join(d.logo.title, ch.name, ch.subtitle, ch.desc,
                     (ch.elements || []).map(e => join(e.label, e.desc)),
                     (ch.colors || []).map(c => join(c.name, c.desc))), 'logo');
        }
        (d.press || []).forEach(p => add(p.title, 'press.html', '언론보도', join(p.media, p.year)));

        // 예배와 기도 (worship.html)
        const wor = d.worship || {};
        (wor.main || []).forEach(m => add(m.title, m.href ? m.href.replace(/^#/, 'worship.html#') : 'worship.html#' + m.id, '예배와 기도',
            join(m.time, m.place, m.detail, m.verse)));
        (wor.resources || []).forEach(r => add(r.title, 'worship.html#resources', '예배 자료', r.desc, /성가/.test(r.title) && '찬송가 찬양'));
        if (wor.prayer) {
            (wor.prayer.dailyOffice || []).forEach(o => add(o.title, 'worship.html#daily-office', '성무일과',
                join(o.en, o.desc, '매일기도')));
            const ic = wor.prayer.weekly;
            if (ic) add(ic.title, 'worship.html#intercession', '예배와 기도', join('Anglican Cycle of Prayer', ic.note));
        }
        // 전례 공간 안내 (worship.html에서 렌더)
        if (wor.spaceGuide) (wor.spaceGuide.items || []).forEach(s =>
            add(s.name, 'worship.html#worship-space', '전례 공간 안내', join(s.en, s.desc)));

        // 공동체 (community.html / smallgroup.html)
        const com = d.community || {};
        (com.groups || []).forEach(g => add(g.title, 'community.html#' + g.id, '공동체', join(g.desc, g.note)));
        if (d.hopeCenter) {
            const h = d.hopeCenter;
            add(h.title, 'hopecenter.html', '광명 희망터',
                join(h.summary, h.intro, h.weeklyIntro, h.steps.map(st => join(st.title, st.desc)), h.prayers.map(p => join(p.title, p.text)), h.historyIntro, h.programs.map(p => p.title), h.vision, h.joinIntro));
        }
        if (com.smallgroups) (com.smallgroups.groups || []).forEach(g =>
            add(g.title, 'smallgroup.html#' + g.id, '소그룹 모임', join(g.en, g.schedule, g.desc, g.note, g.facts.map(f => f.value))));

        // 미디어 (videos.html)
        if (d.media) (d.media.videos || []).forEach(v => add(v.title, 'videos.html', '영상 갤러리',
            join(v.category, v.desc)));

        // 관련 기관 (links.html)
        if (d.links) (d.links.groups || []).forEach(gr => (gr.items || []).forEach(it =>
            add(it.name, /^https?:/.test(it.url) ? 'links.html' : it.url, '관련 기관', join(gr.title, it.desc))));

        // 자주 묻는 질문 (faq.html) — 답변 본문에서 태그 제거 후 색인
        if (d.faq) (d.faq.categories || []).forEach(cat => (cat.items || []).forEach((it, i) =>
            add(it.q, `faq.html#faq-${cat.id}-${i + 1}`, '자주 묻는 질문',
                join(cat.title, this._plainText(en(it.a || ''))),
                it.keys)));

        this._visitorItems(d, join).forEach(item => out.push(item));
        this._newsItems(d).forEach(item => out.push(item));

        // 설교 본문 문단은 여기서 넣지 않는다. 검색어가 처음 들어올 때 _loadSermonBodies가 채운다(passages).
        for (const sermon of d.sermons?.items || []) {
            out.push({
                label: sermon.title,
                href: `sermon-${sermon.pageId}.html`,
                group: sermon.kind || '설교 말씀',
                text: join(sermon.preacher, sermon.scripture, sermon.occasion)
            });
        }
        return out;
    },

    // 최근 주보 네 주의 교회 소식. 주마다 되풀이되는 소식은 가장 새 것만, 봉사자 이름뿐인 애찬 준비는 뺀다.
    _newsItems(d) {
        const seen = new Set();
        return (d.bulletins?.items || []).slice(0, 4).flatMap(week => (week.news || [])
            .filter(n => !n.title.includes('애찬 준비') && !seen.has(n.title) && seen.add(n.title))
            .map(n => ({
                label: n.title,
                href: `bulletin.html#bulletin-news-${week.date}`,
                group: `교회 소식 · ${week.label.replace(/^\d+년 /, '')}`,
                keys: [/성탄/.test(n.title) && '크리스마스', /복음 강의/.test(n.title) && '성경 공부 성서 공부'].filter(Boolean).join(' '),
                text: n.body.replace(/^- /gm, '').replace(/\s+/g, ' ').trim()
            })));
    },

    // 태그를 걷어 낸 글자. 문장 속 링크·굵은 글씨는 빈칸 없이 걷어야 「안내에서」가 「안내 에서」로 벌어지지 않는다.
    _plainText(html) {
        return html.replace(/<\/?(?:a|strong|b|em|i)(?:\s[^>]*)?>/g, '').replace(/<[^>]+>|&nbsp;/g, ' ');
    },

    // 방문자가 자주 찾는 안내(시간·오시는 길·헌금·처음 참여). data.js로 그리는 쪽이라 정적 색인에 없다.
    // keys는 검색에만 쓰는 다른 말이며 결과 발췌에는 보이지 않는다.
    _visitorItems(d, join) {
        const wor = d.worship || {}, f = wor.firstVisit || {}, c = wor.communion, v = d.visit || {}, g = d.giving, info = d.info || {};
        const sunday = (wor.main || []).find(m => m.id === 'main') || {};
        const plain = (...parts) => this._plainText(join(...parts)).replace(/\s+/g, ' ');
        const item = (label, href, group, keys, ...text) => ({ label, href, group, keys, text: plain(...text) });
        const out = [
            item('예배 안내', 'worship.html#guide', '예배와 기도', '예배 시간 주일 예배 일요일 11시 몇 시 언제',
                 sunday.title, sunday.time, sunday.place, f.duration),
            item(f.joinTitle, 'worship.html#firsttime', '예배와 기도', '처음 새신자 첫 방문',
                 (f.tips || []).map(t => join(t.title, t.text))),
        ];
        if (c) out.push(item(c.title, 'worship.html#communion', '예배와 기도', '성체 성찬 세례 강복',
            c.groups.map(gr => join(gr.title, gr.lead, gr.items))));
        if (g) out.push(item('헌금 안내', 'giving.html', '헌금', '헌금 계좌 은행 후원 기부금 영수증',
            g.bankName, g.bank, g.holder, g.receiptInfo));
        const busText = b => b ? [b.stopLabel, b.stop, ...(b.trips ? b.trips.map(t => `${t.from} ${t.no}번 ${t.time}`) : b.routes.map(r => r.no)), b.note] : [];
        out.push(item('주소·연락처', 'visit.html#location', '오시는 길', '교회 위치 지도 길찾기 약도 전화번호 팩스 이메일',
            info.address, info.addressJibun, '전화', info.phone, info.email));
        if (v.move) out.push(item(v.move.title, 'visit.html#new-church', '오시는 길', '새 성당 새성당 새 성전 이사 이전 주소 카페 식당 본당 축성식',
            v.move.now, v.move.schedule.flat(), v.move.info.address, v.move.info.addressJibun, v.move.floors, v.move.after.car, busText(v.move.after.bus), v.move.after.parking));
        if (v.dedication) out.push(item(v.dedication.title, 'visit.html#new-church', '오시는 길', '새 성당 새성당 새 성전 이사 이전 축성 견진',
            v.dedication.now, v.dedication.lead, (v.dedication.schedule || []).flat()));
        if (v.car) out.push(item('교통·주차', 'visit.html#parking', '오시는 길', '버스 지하철 전철 대중교통 주차장 승용차',
            v.car, busText(v.bus), v.parking));
        const seasons = d.sundays?.seasons || [];
        if (seasons.length) out.push(item('절기 안내', 'sundays.html#seasons', '교회력', '전례색 예전색 절기 색',
            seasons.map(s => join(s.name, s.colorName, s.desc))));
        out.push(item('주보·소식', 'bulletin.html', '예배와 기도', '순서지 예배 순서 광고'));
        out.push(item('섬기는 이들', 'about.html#priest-section', '교회 소개', '신부님 목사님 성직자 담임 관할사제'));
        const kids = (wor.main || []).find(m => m.id === 'children');
        if (kids) out.push(item(kids.title, kids.href, '예배와 기도', '영아 유아 아기 아이 자녀 주일학교', kids.time, kids.place));
        const film = (d.media?.hub?.cards || []).find(card => card.href === 'videos.html');
        if (film) out.push(item(film.title, film.href, '미디어', '유튜브 동영상 쇼츠', film.desc));
        out.push(item('개인정보 처리방침', 'privacy.html', '안내', '개인정보 보호'));
        return out.filter(i => i.label);
    },

    // 설교 본문(data/sermon-bodies.json)은 검색어를 처음 입력할 때만 받아 설교 항목에 문단을 붙인다.
    // 실패하면 다음 검색 때 다시 받는다. 받는 동안에는 제목·설교자 일치만 보인다.
    async _loadSermonBodies() {
        if (this._sermonBodiesLoaded || this._sermonBodiesLoading) return;
        this._sermonBodiesLoading = true;
        try {
            const res = await fetch('data/sermon-bodies.json');
            if (!res.ok) throw new Error(String(res.status));
            this._applySermonBodies(await res.json());
        } catch (_) {
            this._sermonBodiesLoading = false;
            return;
        }
        // 로드 완료 시점에 검색 중이면 결과 갱신
        if (this._overlay && this._overlay.classList.contains('is-open') && this._input.value.trim()) {
            this._search(this._input.value);
        }
    },

    // 받은 본문(pageId별 paragraphs)을 설교 색인 항목에 문단 위치와 함께 붙인다.
    _applySermonBodies(bodies) {
        const SERMON_HREF = /^sermon-(\d{4}-\d{2}-\d{2})\.html$/;
        (this._index || []).forEach(item => {
            const m = item.href.match(SERMON_HREF);
            const body = m && bodies[m[1]];
            if (!body) return;
            item.passages = body.paragraphs.map((paragraph, index) => ({
                text: paragraph.replace(/^#{2,3} |\*\*|\[\^\d+\]/g, '').replace(/\s+/g, ' ').trim(),
                anchor: `#sermon-section-${m[1]}-${index}`
            }));
        });
        this._sermonBodiesLoaded = true;
        this._sermonBodiesLoading = false;
    },

    // 정적 HTML 페이지를 fetch해 섹션 단위로 인덱싱 (첫 검색 시 1회). 실패 시 무시.
    async _loadStaticPages() {
        if (this._staticLoaded) return;
        this._staticLoaded = true;
        const STRUCT = new Set(['main-content', 'main-nav', 'main-footer']);
        await Promise.all(this._staticPages.map(async pg => {
            try {
                const res = await fetch(pg.url);
                if (!res.ok) return;
                const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
                const main = doc.getElementById('main-content');
                if (!main) return;
                const group = isEnglish() ? GmEn.text(pg.group) : pg.group;
                const korean = new Map([...main.querySelectorAll('h1, h2, h3')].map(h => [h, h.textContent.trim()]));
                if (isEnglish()) GmEn.translate(main);
                const koOf = h => (h && isEnglish() ? korean.get(h) || '' : '');   // 영어 화면에서도 한글 제목으로 찾는다
                let added = 0;
                main.querySelectorAll('[id]').forEach(sec => {
                    if (STRUCT.has(sec.id)) return;
                    if (pg.sections && !pg.sections.includes(sec.id)) return;
                    const heading = sec.querySelector('h1, h2, h3');
                    const label = heading ? heading.textContent.trim() : '';
                    if (!label) return;
                    this._index.push({
                        label, href: pg.url + '#' + sec.id, group, ko: koOf(heading),
                        badge: null, text: sec.textContent.replace(/\s+/g, ' ').trim()
                    });
                    added++;
                });
                if (!added) {
                    const h = main.querySelector('h1');
                    this._index.push({
                        label: (h ? h.textContent : group).trim(), href: pg.url, group, ko: koOf(h),
                        badge: null, text: main.textContent.replace(/\s+/g, ' ').trim()
                    });
                }
            } catch (_) { /* 네트워크 실패 시 정적 페이지만 건너뜀 */ }
        }));
        // 로드 완료 시점에 검색 중이면 결과 갱신
        if (this._overlay?.classList.contains('is-open') && this._input.value.trim()) {
            this._search(this._input.value);
        }
    },

    _badgeHtml(badge) {
        return badge ? ` <span class="nav-badge">${badge}</span>` : '';
    },

    _sitemapHtml() {
        // 휴대폰에서는 큰 글자 여섯 줄이 먼저 보이고 꺾쇠를 누르면 그 묶음만 펼쳐진다. PC는 늘 다 보인다(2026-12-24).
        return CHURCH_DATA.navigation.map((top, i) => `
            <div class="menu-sitemap-group">
                <a class="menu-sitemap-title" href="${top.href}">${top.label}</a>
                ${(top.items || []).length ? `<button class="menu-sitemap-toggle" type="button" aria-expanded="false" aria-controls="menu-group-${i}" aria-label="${top.label} 하위 메뉴"></button>` : ''}
                <ul class="menu-sitemap-list" id="menu-group-${i}">
                    ${(top.items || []).map(sub =>
                        `<li><a href="${sub.href}">${sub.label}${this._badgeHtml(sub.badge)}</a></li>`
                    ).join('')}
                </ul>
            </div>
        `).join('');
    },

    _buildOverlay() {
        const el = document.createElement('div');
        el.id = 'menu-overlay';
        el.className = 'menu-overlay';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-label', '전체 메뉴 및 검색');
        el.setAttribute('aria-hidden', 'true');
        el.innerHTML = `
            <div class="menu-overlay-backdrop" data-close></div>
            <div class="menu-overlay-panel" tabindex="-1">
                <div class="menu-overlay-bar">
                    <a href="index.html" class="menu-overlay-logo" aria-label="${CHURCH_DATA.info.name}">${brandLockup()}</a>
                    <div class="menu-search-box">
                        <svg class="menu-search-icon" viewBox="0 0 16 16" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="6.45" cy="6.45" r="5.85" stroke-width="1.2"/><path d="M10.9 10.9l4.25 4.25" stroke-width="1.7"/></g></svg>
                        <input id="menu-search-input" class="menu-search-input" type="search" inputmode="search"
                               placeholder="메뉴·내용 검색" autocomplete="off" aria-label="메뉴 검색">
                    </div>
                    <button class="menu-overlay-close" data-close aria-label="닫기">
                        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
                    </button>
                </div>
                <div class="menu-overlay-scroll">
                    <div class="menu-sitemap">${this._sitemapHtml()}</div>
                    <div class="menu-results" hidden></div>
                    <p class="sr-only menu-results-status" role="status"></p>
                    <div class="menu-overlay-rest" data-close aria-hidden="true"></div>
                </div>
                <div class="menu-overlay-foot">
                    <button class="nav-theme-toggle" id="nav-theme-toggle" type="button">
                        <svg class="icon-moon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20.4 14.6A8.5 8.5 0 0 1 9.4 3.6a8.5 8.5 0 1 0 11 11z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>
                        <svg class="icon-sun" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
                        <span class="nav-theme-label">다크 모드</span>
                    </button>
                    <button class="nav-theme-toggle" id="nav-lang-toggle" data-lang-toggle type="button" lang="${isEnglish() ? 'ko' : 'en'}">
                        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM3.8 12h16.4M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5s1.2-6.2 3.6-8.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>
                        <span translate="no">${isEnglish() ? '한국어' : 'English'}</span>
                    </button>
                    <div class="menu-overlay-rest" data-close aria-hidden="true"></div>
                </div>
            </div>
        `;
        document.body.appendChild(el);
        this._overlay = el;
        this._input   = el.querySelector('#menu-search-input');
        this._sitemap = el.querySelector('.menu-sitemap');
        this._results = el.querySelector('.menu-results');
        this._scroller = el.querySelector('.menu-overlay-scroll');
        this._status = el.querySelector('.menu-results-status');
        NavRenderer._bindTheme();
        NavRenderer._bindLang();
    },

    _bindEvents() {
        this._trigger.addEventListener('pointerdown', () => this._prepare());
        this._fastTap(this._trigger, () => this._trigger);
        this._trigger.addEventListener('click', () => this.open());

        this._fastTap(this._overlay, target => {
            const el = target.closest('button, a, .menu-overlay-rest');
            return el && (el.matches('button, .menu-overlay-rest') || this._leaves(el) || this._samePage(el.getAttribute('href') || '')) ? el : null;
        });
        // 손가락이 닿은 쪽부터 받는다. 떼기까지 걸리는 시간만큼 먼저 준비된다
        this._overlay.addEventListener('pointerdown', (e) => {
            const a = e.target.closest('a');
            if (a && this._leaves(a)) PageSwitch.preload(a);
        });
        this._overlay.addEventListener('click', (e) => {
            if (e.target.closest('[data-close]')) { this.close(); return; }
            const toggle = e.target.closest('.menu-sitemap-toggle');
            if (toggle) {
                this._toggleGroup(toggle);
                if (toggle.getAttribute('aria-expanded') === 'true') this._warmPages([...toggle.nextElementSibling.querySelectorAll('a')]);
                return;
            }
            const a = e.target.closest('a');
            if (a) this._handleLinkClick(e, a);
        });

        this._input.addEventListener('input', () => this._search(this._input.value));
        // 뒤로 돌아왔을 때 닫혀 있게 한다. 초점은 옮기지 않고, 메뉴가 쌓은 뒤로 가기 칸은 돌아온 뒤에 치운다
        window.addEventListener('pagehide', () => {
            if (!this._overlay.classList.contains('is-open')) return;
            this.close(true);
            window.addEventListener('pageshow', e => { if (e.persisted) BackClose.closed(); }, { once: true });
        });

        // Enter → 첫 결과로 이동
        this._input.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;   // 한글을 조합하는 중의 Enter는 글자를 맺는 키다
            const first = this._results.querySelector('a');
            if (!this._results.hidden && first) { e.preventDefault(); first.click(); }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this._overlay.classList.contains('is-open')) this.close();
        });

        // 모달 포커스 트랩 — aria-modal 다이얼로그에서 Tab이 배경으로 새지 않도록 (WCAG 2.4.3)
        this._overlay.addEventListener('keydown', (e) => {
            if (e.key !== 'Tab') return;
            const focusables = Array.from(this._overlay.querySelectorAll(
                'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])'
            )).filter(el => el.offsetParent !== null);  // 보이는 요소만 (숨긴 사이트맵/결과 제외)
            if (!focusables.length) return;
            // 사파리는 Tab이 링크와 단추를 건너뛰어 검색칸에서 바로 뒤 화면으로 빠진다. 다음 자리를 직접 고른다(2026-12-28)
            e.preventDefault();
            const at = focusables.indexOf(document.activeElement);   // 막 열었을 때는 초점이 창 자체에 있어 -1이다
            const next = e.shiftKey ? (at <= 0 ? focusables.length : at) - 1 : (at + 1) % focusables.length;
            focusables[next].focus();
        });
    },

    // 아이폰은 손을 뗀 뒤 click을 늦게 보낸다. 제자리에서 짧게 눌렀다 뗐으면 기다리지 않고 바로 누른 것으로 친다(2026-12-26).
    // preventDefault로 뒤따르는 click을 막는다. 두면 메뉴 단추를 눌렀을 때 같은 자리에 뜬 닫기 단추가 눌린다.
    // 목록을 밀거나, 미끄러지는 목록을 멈추려고 댄 손가락은 누른 것이 아니다
    _fastTap(root, pick) {
        let start = null, scrolled = -Infinity;
        root.addEventListener('scroll', () => { scrolled = performance.now(); }, { capture: true, passive: true });
        root.addEventListener('touchstart', (e) => {
            const at = performance.now();
            const el = e.touches.length === 1 && at - scrolled > 100 ? pick(e.target) : null;
            start = el && { el, at, x: e.touches[0].clientX, y: e.touches[0].clientY };
        }, { passive: true });
        root.addEventListener('touchend', (e) => {
            const from = start;
            start = null;
            if (!from || !e.cancelable || e.touches.length || scrolled > from.at || performance.now() - from.at > 600) return;
            const to = e.changedTouches[0];
            if (Math.hypot(to.clientX - from.x, to.clientY - from.y) > 10) return;
            e.preventDefault();
            from.el.click();
        });
    },

    // 메뉴가 가리키는 쪽을 미리 받는다. 움직임이 끝난 뒤 하나씩 받아 여닫는 화면을 방해하지 않는다
    _warmPages(links) {
        if (navigator.connection?.saveData) return;
        links.forEach((a, i) => setTimeout(() => {
            if (this._overlay.classList.contains('is-open')) PageSwitch.preload(a);
        }, 320 + i * 40));
    },

    // 한 번에 한 묶음만 펼친다. null이면 모두 접는다
    _toggleGroup(toggle) {
        const flip = () => this._sitemap.querySelectorAll('.menu-sitemap-toggle').forEach(btn =>
            btn.setAttribute('aria-expanded', String(btn === toggle && btn.getAttribute('aria-expanded') !== 'true')));
        if (!toggle || matchMedia('(prefers-reduced-motion: reduce)').matches) { flip(); this._revealGroup(toggle); return; }
        // 자리는 한 번에 바꾸고, 밀린 줄은 전 자리에서 새 자리로 미끄러지게 한다. 높이를 움직이면 매 순간 배치를 다시 해 버벅인다
        const rows = [...this._sitemap.querySelectorAll('.menu-sitemap-group')];
        const before = rows.map(row => row.getBoundingClientRect().top);
        this._slides?.forEach(slide => slide.cancel());
        this._overlay.classList.remove('is-entering');
        flip();
        this._revealGroup(toggle);
        const moved = rows.map((row, i) => before[i] - row.getBoundingClientRect().top);
        const pace = { duration: 240, easing: 'cubic-bezier(0.2, 0, 0, 1)' };   // 첫 장면에 절반을 건너뛰는 곡선은 버벅여 보였다
        this._slides = rows.flatMap((row, i) => Math.abs(moved[i]) < 1 ? [] : [row.animate(
            [{ transform: `translateY(${moved[i]}px)` }, { transform: 'none' }], pace)]);
        // 펼친 목록은 아래 줄이 비켜난 만큼만 드러낸다. 자르지 않으면 긴 목록의 끝이 맨 아래에 먼저 비친다
        if (toggle.getAttribute('aria-expanded') === 'true') this._slides.push(toggle.nextElementSibling.animate(
            [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], pace));
    },

    // 위 묶음이 접히면 누른 줄이 화면 위로 사라지고, 아래쪽 묶음은 펼친 목록이 화면 밖에 남았다. 누른 묶음이 보이게 맞춘다
    _revealGroup(toggle) {
        if (toggle?.getAttribute('aria-expanded') !== 'true') return;
        const view = this._scroller.getBoundingClientRect();
        const group = toggle.closest('.menu-sitemap-group').getBoundingClientRect();
        const above = group.top - view.top;
        const below = group.bottom - view.bottom;
        if (above < 0) this._scroller.scrollTop += above;
        else if (below > 0) this._scroller.scrollTop += Math.min(below, above);
    },

    // 지금 보는 쪽을 메뉴에 표시한다. 하위 쪽이면 묶음 제목과 그 항목을 함께 표시한다
    _markCurrent() {
        const page = NavRenderer._currentPage();
        const top = NavRenderer._resolveActiveHref(page, window.location.hash.replace('#', ''));
        this._sitemap.querySelectorAll('a').forEach(a => {
            const href = a.getAttribute('href');
            if (href === page) a.setAttribute('aria-current', 'page');
            else if (href === top && a.matches('.menu-sitemap-title')) a.setAttribute('aria-current', 'true');
            else a.removeAttribute('aria-current');
        });
    },

    _samePage(href) {
        const page = href.split('#')[0];
        return page === '' || page === (window.location.pathname.split('/').pop() || 'index.html');
    },

    // 다른 쪽으로 떠나는 링크인지. 지금 쪽·새 창·바깥 주소는 아니다
    _leaves(a) {
        const href = a.getAttribute('href') || '';
        return !this._samePage(href) && (!a.target || a.target === '_self') && !/^[a-z]+:/i.test(href);
    },

    // 새로고침 없이 본문만 바꿔 바로 넘어간다. 너무 늦으면 보통 이동으로 돌린다
    async _switch(target, held) {
        clearTimeout(this._late);
        const going = this._going = {};
        this._late = setTimeout(() => {
            this._going = null;
            PageSwitch.cancel();
            if (held) location.replace(target);
            else location.assign(target);
        }, 4000);
        const done = await PageSwitch.go(target, held ? 'replace' : true);
        if (this._going !== going) return;   // 기다리는 사이 다른 쪽을 골랐거나 메뉴를 닫았다
        this._going = null;
        clearTimeout(this._late);
        if (done) this.close(true);
    },

    // 오버레이 안에서 같은 페이지 앵커 클릭 시 스크롤 처리 (cross-page는 기본 이동)
    _handleLinkClick(e, a) {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // 새 탭으로 열 때는 메뉴를 그대로 둔다
        this._afterOpen = null;
        // 새 쪽을 기다리다 한 번 더 눌러도 같은 칸을 바꿔 쓴다. 그냥 두면 뒤로 가기가 한 칸 늘었다
        const held = BackClose.release() || Boolean(history.state?.overlay);
        const href = a.getAttribute('href') || '';
        const hash = href.split('#')[1];
        const samePage = this._samePage(href);
        // 다른 쪽으로 갈 때는 메뉴를 닫지 않는다. 먼저 닫으면 지금 쪽이 잠깐 다시 보인 뒤에 새 쪽이 떴다.
        // 메뉴에서 새 쪽으로 바로 넘어가고, 뒤로 돌아왔을 때 열려 있지 않도록 떠난 뒤에 닫는다(pagehide)
        const leaving = this._leaves(a);
        if (leaving) a.classList.add('is-going');
        else this.close();
        const target = leaving && PageSwitch.canSwitch() && PageSwitch.targetFor(a);
        if (target) {
            e.preventDefault();
            this._switch(target, held);
            return;
        }
        // 사파리는 이동을 시작하면 화면을 더 그리지 않는다. 눌린 표시를 그린 다음 떠난다
        const leave = () => {
            if (!held) return;
            e.preventDefault();
            const go = () => location.replace(href);
            if (leaving) requestAnimationFrame(() => requestAnimationFrame(go));
            else go();
        };
        if (samePage) {
            // 지금 보는 쪽을 누르면 새로 받지 않고 맨 위로 간다. 새로 받으면 같은 화면이 번쩍였다
            e.preventDefault();
            const now = window.location.hash;
            const url = hash ? '#' + hash : window.location.pathname + window.location.search;
            if (held) history.replaceState(null, '', url);
            else if (now !== (hash ? '#' + hash : '')) history.pushState(null, '', url);
            NavRenderer._updateActive();
            requestAnimationFrame(() => hash ? App._scrollToHash('#' + hash, { focus: true }) : window.scrollTo({ top: 0, behavior: scrollBehavior() }));
        } else leave();
    },

    _escape(s) {
        return s.replace(/[&<>"']/g, c => (
            { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
        ));
    },

    // 자음만 친 말(「ㄹㄱ」)이면 첫소리 줄로, 아니면 빈 글자로 돌려준다. 자판이 「ㄺ」처럼 합친 겹자음은 푼다(2026-12-31 사용자 지시)
    _chosung(query) {
        const pairs = { ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
        const q = query.replace(/\s+/g, '').replace(/[ㄱ-ㅎ]/g, c => pairs[c] || c);
        return /^[ㄱ-ㅎ]+$/.test(q) ? q : '';
    },

    // 첫소리 줄이 낱말 첫머리부터 이어지는 자리 [시작, 끝]. 띄어쓰기는 건너뛴다(「ㄱㅎㄹㄱ」→「교회 로고」)
    _chosungRange(text, cho) {
        const first = c => (c >= '가' && c <= '힣' ? 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0) - 0xac00) / 588)] : '');
        for (let i = 0; i < text.length; i++) {
            if (first(text[i]) !== cho[0] || i && /[\p{L}\p{N}]/u.test(text[i - 1])) continue;
            let at = i, n = 0;
            for (; at < text.length && n < cho.length; at++) {
                if (/[\s·]/.test(text[at])) continue;
                if (first(text[at]) !== cho[n]) break;
                n++;
            }
            if (n === cho.length) return [i, at];
        }
        return null;
    },

    // 검색어와 일치하는 부분을 <mark>로 강조 (텍스트·검색어 모두 이스케이프)
    _highlight(text, query) {
        const cho = this._chosung(query);
        const i = text.toLowerCase().indexOf(query.toLowerCase());
        const range = cho ? this._chosungRange(text, cho) : i < 0 ? null : [i, i + query.length];
        if (!range) return this._escape(text);
        return this._escape(text.slice(0, range[0]))
            + '<mark>' + this._escape(text.slice(...range)) + '</mark>'
            + this._escape(text.slice(range[1]));
    },

    // 본문 일치 위치 주변을 발췌해 강조 (라벨/그룹 일치 시에는 미표시)
    _excerpt(text, query) {
        const i = text.toLowerCase().indexOf(query.toLowerCase());
        if (i < 0) return '';
        let start = Math.max(0, i - 30);
        let end = Math.min(text.length, i + query.length + 60);
        // 낱말 가운데서 자르면 「광명시」가 「명시」로 보였다. 앞뒤를 띄어쓰기 자리에 맞춘다
        if (start > 0) {
            const gap = text.slice(start, i).search(/\s/);
            if (gap >= 0) start += gap + 1;
        }
        if (end < text.length) {
            const tail = text.slice(i + query.length, end);
            const gap = tail.search(/\s\S*$/);
            if (gap >= 0) end = i + query.length + gap;
        }
        const slice = text.slice(start, end);
        return (start > 0 ? '… ' : '') + this._highlight(slice, query) + (end < text.length ? ' …' : '');
    },

    _find(q) {
        const ql = q.toLowerCase();
        const cho = this._chosung(q);
        if (cho) {   // 자음만 치면 제목과 찾는 말에서만 찾는다. 본문까지 보면 엉뚱한 결과가 넘친다
            // 제목의 맨 앞에서 맞으면 먼저, 그다음 제목 속 낱말, 그다음 찾는 말
            const at = text => (text && this._chosungRange(text, cho) || [-1])[0];
            return this._index.map(item => {
                const label = at(item.ko || item.label);
                return { item, inLabel: label >= 0, inGroup: false, inKeys: at(item.keys) >= 0, atStart: label === 0 };
            }).filter(h => h.inLabel || h.inKeys)
                .sort((a, b) => (b.atStart - a.atStart) || (b.inLabel - a.inLabel));
        }
        // 「예배시간」처럼 붙여 쓰거나 「gfs」처럼 점을 빼고 써도 찾는다
        const squash = t => t.toLowerCase().replace(/[\s.·\u2060]+/g, '');
        const match = (item, word) => {
            const qs = squash(word) || word;
            return {
                inLabel: squash(item.label).includes(qs) || !!item.ko && squash(item.ko).includes(qs),
                inGroup: item.group.toLowerCase().includes(word),
                // 짧은 말은 띄어쓰기를 무시하면 엉뚱한 곳(「이 사람」의 「이사」)이 걸려 세 글자부터 붙여서도 찾는다
                inText: !!item.text && (item.text.toLowerCase().includes(word) || qs.length > 2 && squash(item.text).includes(qs)),
                inKeys: !!item.keys && squash(item.keys).includes(qs)
            };
        };
        // 낱말의 첫머리에서 맞는지. 「로」를 치면 「교회로」의 조사보다 「로고」가 먼저다(2026-12-31)
        const starts = text => {
            const t = (text || '').toLowerCase();
            for (let i = t.indexOf(ql); i >= 0; i = t.indexOf(ql, i + 1)) if (!i || !/[\p{L}\p{N}]/u.test(t[i - 1])) return true;
            return false;
        };
        const any = m => m.inLabel || m.inGroup || m.inKeys || m.inText;
        const hits = [];
        this._index.forEach(item => {
            const m = match(item, ql);
            const passage = item.passages?.find(entry => entry.text.toLowerCase().includes(ql));
            if (any(m) || passage) hits.push({ item, ...m, passage, head: starts(item.label) || starts(item.ko) ? 2 : starts(item.keys) ? 1 : 0 });
        });
        // 「교회 전화번호」처럼 이어진 말이 어디에도 없으면, 낱말이 모두 들어 있는 곳을 찾는다
        const words = ql.split(/\s+/);
        if (!hits.length && words.length > 1) this._index.forEach(item => {
            const ms = words.map(word => match(item, word));
            if (ms.every(any)) hits.push({ item, inLabel: ms.some(m => m.inLabel), inGroup: false, inKeys: ms.some(m => m.inKeys), head: 0 });
        });
        // 낱말 첫머리 일치(라벨, 찾는 말) 우선, 다음 라벨, 찾는 말(keys), 그룹, 그다음 본문 일치
        return hits.sort((a, b) => (b.head - a.head) || (b.inLabel - a.inLabel) || (b.inKeys - a.inKeys) || (b.inGroup - a.inGroup));
    },

    _search(raw) {
        const q = raw.trim();
        this._scroller.scrollTop = 0;   // 검색어가 바뀌면 첫 결과부터 보인다
        if (!q) {
            this._status.textContent = '';
            this._results.hidden = true;
            this._sitemap.hidden = false;
            this._results.innerHTML = '';
            return;
        }
        if (!this._index) this._buildIndex();   // 쪽을 열 때가 아니라 처음 검색할 때 만든다
        this._loadStaticPages();   // 여는 순간이 아니라 첫 검색 때 받는다. 여는 동작과 겹치면 버벅인다
        this._loadSermonBodies();
        this._overlay?.classList.remove('is-entering');   // 검색어를 지워 목록으로 돌아올 때는 다시 재생하지 않는다
        const hits = this._find(q);

        this._sitemap.hidden = true;
        this._results.hidden = false;
        this._status.textContent = hits.length ? `검색 결과 ${Math.min(hits.length, 40)}개` : '검색 결과 없음';

        if (!hits.length) {
            this._results.innerHTML = `<p class="menu-results-empty">'${this._escape(q)}'에 대한 결과가 없습니다.</p>`;
            return;
        }
        this._results.innerHTML = `
            <ul class="menu-results-list">
                ${hits.slice(0, 40).map(({ item, inLabel, inGroup, passage }) => {
                    const excerpt = passage ? this._excerpt(passage.text, q)
                        : (!inLabel && !inGroup) ? this._excerpt(item.text, q) : '';
                    // 제목이 맞으면 본문 중간이 아니라 글 첫머리로 간다
                    const href = item.href + (!inLabel && passage?.anchor || '');
                    return `
                    <li>
                        <a href="${this._escape(href)}">
                            <span class="menu-result-head">
                                <span class="menu-result-label">${this._highlight(item.label, q)}${this._badgeHtml(item.badge)}</span>
                                <span class="menu-result-group">${this._escape(item.group)}</span>
                            </span>
                            ${excerpt ? `<span class="menu-result-excerpt">${excerpt}</span>` : ''}
                        </a>
                    </li>`;
                }).join('')}
            </ul>
        `;
    },

    // 검색어·펼친 묶음·내린 자리를 처음으로 되돌린다. 여는 순간에 하면 화면 배치를 한 번 더 해 늦게 열려서, 닫힌 뒤에 해 둔다(2026-12-26)
    _reset() {
        this._used = false;
        this._input.value = '';
        this._search('');
        this._toggleGroup(null);
        this._overlay.querySelectorAll('.is-going').forEach(a => a.classList.remove('is-going'));
    },

    // 손가락이 닿으면 메뉴를 안 보이는 채로 미리 그려 둔다. 처음 그리는 일이 떼는 순간에 몰리면 늦게 열렸다(2026-12-26)
    _prepare() {
        if (this._overlay.classList.contains('is-open')) return;
        if (this._used) this._reset();   // 닫자마자 다시 연 때
        this._markCurrent();
        this._overlay.classList.remove('is-gone');
        this._overlay.classList.add('is-ready');
        clearTimeout(this._readyTimer);
        this._readyTimer = setTimeout(() => this._overlay.classList.remove('is-ready'), 1500);   // 누르다 만 때
    },

    open() {
        if (this._overlay.classList.contains('is-open')) return;
        if (!this._overlay.classList.contains('is-ready')) this._prepare();
        clearTimeout(this._readyTimer);
        this._used = true;
        // 사파리는 뒤로 가기 칸을 쌓는 순간의 화면을 찍어 두었다가 밀어서 돌아올 때 먼저 보여 준다.
        // 메뉴를 그린 뒤에 쌓으면 X가 있는 메뉴 화면이 비쳤다가 ☰로 튄다(2026-12-31 사용자 지적). 그리기 전에 쌓는다
        BackClose.opened(() => this.close());
        this._overlay.classList.remove('is-ready');
        this._overlay.classList.add('is-open', 'is-entering');   // is-entering: 여섯 줄이 차례로 나타난다
        this._overlay.setAttribute('aria-hidden', 'false');
        this._trigger.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
        // 트랜지션 시작 후 포커스 (모바일 키보드 자동 노출 방지 위해 약간 지연)
        // 휴대폰에서는 입력창에 바로 포커스를 주지 않는다. 자판이 올라와 메뉴를 가렸다(☰ 통합, 2026-12-12)
        if (!matchMedia('(max-width: 768px)').matches) setTimeout(() => this._input.focus(), 60);
        // 열리는 순간에는 메뉴가 아직 visibility:hidden이라 초점을 받지 못한다. 휴대폰에서도 잠깐 뒤에 옮긴다(2026-12-22)
        else setTimeout(() => this._overlay.querySelector('.menu-overlay-panel')?.focus({ preventScroll: true }), 60);
        // 그림 미리 받기는 메뉴가 한 번 그려진 다음에 한다. 그 전에 닫거나 떠나면 하지 않는다
        const run = this._afterOpen = () => {
            if (this._afterOpen !== run) return;
            this._afterOpen = null;
            HeroPictures.warmAll();
            if (PageSwitch.canSwitch()) this._warmPages([...this._sitemap.querySelectorAll('.menu-sitemap-title')]);
        };
        requestAnimationFrame(() => setTimeout(run));
    },

    // gone: 새 쪽으로 바뀐 뒤라 흐려지는 움직임 없이 바로 사라진다. 초점은 새 쪽 제목에 둔다
    close(gone = false) {
        if (!this._overlay.classList.contains('is-open')) return;
        this._afterOpen = null;
        clearTimeout(this._late);
        if (this._going) {   // 새 쪽을 기다리다 닫으면 그만둔다. 두면 나중에 갑자기 넘어간다
            this._going = null;
            PageSwitch.cancel();
            if (history.state?.overlay) history.back();
        }
        this._overlay.classList.toggle('is-gone', gone);
        setTimeout(() => { if (this._used && !this._overlay.classList.contains('is-open')) this._reset(); }, 300);   // 사라지는 동안에는 그대로 둔다
        this._overlay.classList.remove('is-open', 'is-entering');
        this._overlay.setAttribute('aria-hidden', 'true');
        this._trigger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
        this._input.blur();   // 검색 결과를 눌러 떠날 때 자판을 내린다
        if (gone) return;
        this._trigger.focus({ preventScroll: true });
        BackClose.closed();
    }
};
