#!/usr/bin/env node
/* 첫 화면 그림(images/hero/wide)의 초록만 로고 연두(#59c134) 쪽 잎 초록으로 옮긴다(2026-12-24).
 * 지금은 쓰지 않는다: 명암이 줄고 얼룩이 생겨 처음 그림으로 되돌렸다(2026-12-24, docs/dev-guide.md).
 *
 *   PW_MODULE=<playwright 경로> node scripts/hero-green.mjs <입력.webp> <출력.webp>   (cwebp 필요)
 *
 * OKLCH에서 초록 화소(색상각 약 108~195, 채도 0.018 이상)만 고른다. 종이·나무·빵·벽돌 색은 건드리지 않는다.
 * 어두운 초록만 조금 밝히므로 종이 결과 그림자는 남는다. 두 번 걸지 말고 처음 그림에 한 번만 쓴다.
 * 1080과 -800은 각자의 원본에서 따로 만들고, 파일 이름을 바꾼다(공식 서버가 그림을 30일 캐시한다). */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const GREEN = { targetHue: 134, hueMix: 0.95, chroma: 1.17, lift: 0.145 };
const [src, dst] = process.argv.slice(2);
if (!src || !dst) { console.error("사용법: node scripts/hero-green.mjs <입력.webp> <출력.webp>"); process.exit(1); }
const { chromium } = createRequire(import.meta.url)(process.env.PW_MODULE || "playwright");

const run = async ([data, g]) => {
    const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const enc = v => { v = Math.min(1, Math.max(0, v)); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055); };
    const smooth = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
    const recolor = (d, { targetHue, hueMix, chroma, lift }) => {
        for (let i = 0; i < d.length; i += 4) {
            const r = lin(d[i]), g = lin(d[i + 1]), b = lin(d[i + 2]);
            const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
            const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
            const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
            const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
            const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
            const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
            const C = Math.hypot(A, B);
            const h = (Math.atan2(B, A) * 180 / Math.PI + 360) % 360;
            const w = smooth(0.018, 0.045, C) * smooth(108, 122, h) * (1 - smooth(178, 195, h));
            if (w <= 0) continue;
            const nh = (h + (targetHue - h) * hueMix * w) * Math.PI / 180;
            const nc = C * (1 + (chroma - 1) * w);
            const nl = L + lift * w * (1 - smooth(0.35, 0.75, L));
            const a2 = nc * Math.cos(nh), b2 = nc * Math.sin(nh);
            const l3 = (nl + 0.3963377774 * a2 + 0.2158037573 * b2) ** 3;
            const m3 = (nl - 0.1055613458 * a2 - 0.0638541728 * b2) ** 3;
            const s3 = (nl - 0.0894841775 * a2 - 1.291485548 * b2) ** 3;
            d[i] = enc(4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3);
            d[i + 1] = enc(-1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3);
            d[i + 2] = enc(-0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3);
        }
    };
    const img = new Image();
    img.src = data;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const x = c.getContext("2d");
    x.drawImage(img, 0, 0);
    const px = x.getImageData(0, 0, c.width, c.height);
    recolor(px.data, g);
    x.putImageData(px, 0, 0);
    return c.toDataURL("image/png").split(",")[1];
};

const browser = await chromium.launch();
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "hero-green-")), "o.png");
try {
    const page = await browser.newPage();
    const png = await page.evaluate(run, ["data:image/webp;base64," + fs.readFileSync(src).toString("base64"), GREEN]);
    fs.writeFileSync(tmp, Buffer.from(png, "base64"));
    execFileSync("cwebp", ["-quiet", "-q", "88", "-m", "6", "-sharp_yuv", tmp, "-o", dst]);
} finally {
    await browser.close();
    fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
}
