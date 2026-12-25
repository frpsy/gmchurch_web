#!/usr/bin/env node
/* 순서지 악보 그림의 크기를 data/worship/score-sizes.json에 적는다(2026-12-25).
   크기를 미리 알아야 악보가 늦게 떠도 읽던 줄이 밀리지 않는다. 악보를 만들거나 자른 뒤 마지막에 돌린다.
   사용: node scripts/jubo-score-sizes.js [--check] */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SELF = fileURLToPath(import.meta.url);
const ROOT = path.join(path.dirname(SELF), '..');
export const OUT = path.join(ROOT, 'data/worship/score-sizes.json');

function size(file) {
  const b = fs.readFileSync(file);
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.readUInt16BE(0) === 0xffd8) {
    for (let i = 2; i < b.length;) {
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  throw new Error(`크기를 읽지 못했습니다: ${file}`);
}

export function build() {
  const found = new Set();
  const walk = v => {
    if (typeof v === 'string') { if (/^data\/.+\.(png|jpe?g)$/.test(v)) found.add(v); }
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  const { dates } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/jubo/index.json'), 'utf8'));
  dates.forEach(d => walk(JSON.parse(fs.readFileSync(path.join(ROOT, `data/worship/${d}.book.json`), 'utf8'))));
  return `{\n${[...found].sort().map(p => `  ${JSON.stringify(p)}: ${JSON.stringify(size(path.join(ROOT, p)))}`).join(',\n')}\n}\n`;
}

if (process.argv[1] === SELF) {
  const text = build(), same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text;
  if (process.argv.includes('--check')) { if (!same) { console.error('악보 크기 목록이 낡았습니다. node scripts/jubo-score-sizes.js 를 돌리세요.'); process.exit(1); } }
  else if (!same) fs.writeFileSync(OUT, text);
  console.log(`악보 ${Object.keys(JSON.parse(text)).length}장`);
}
