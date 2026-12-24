#!/usr/bin/env node
/**
 * Locally generates BugTri's SVG mark and crisp PNG icons (16/32/48/128)
 * using only Node's built-in zlib — no image libraries, no external requests.
 *
 * Run: npm run icons  (also runs automatically before `npm run build`)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'public', 'icons');
const SIZES = [16, 32, 48, 128];

/* Design geometry in a 128×128 coordinate space. */
const BG = { x: 4, y: 4, w: 120, h: 120, r: 30 };
const GRADIENT_START = [15, 23, 42]; // #0f172a
const GRADIENT_END = [15, 118, 110]; // #0f766e
const CARD = { x: 24, y: 14, w: 80, h: 100, r: 16, color: [248, 250, 252] }; // #f8fafc
const BARS = [
  { x: 40, y: 36, w: 48, h: 10, r: 5, color: [13, 148, 136] }, // #0d9488
  { x: 40, y: 59, w: 34, h: 10, r: 5, color: [2, 132, 199] }, // #0284c7
  { x: 40, y: 82, w: 48, h: 10, r: 5, color: [245, 158, 11] }, // #f59e0b
];

function inRoundedRect(px, py, { x, y, w, h, r }) {
  const cx = Math.max(x + r, Math.min(px, x + w - r));
  const cy = Math.max(y + r, Math.min(py, y + h - r));
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= r * r;
}

function sample(x, y) {
  if (!inRoundedRect(x, y, BG)) return [0, 0, 0, 0];

  // Diagonal gradient #0f172a → #0f766e.
  const t = Math.max(0, Math.min(1, ((x - BG.x) + (y - BG.y)) / (BG.w + BG.h)));
  let rgb = [
    GRADIENT_START[0] + (GRADIENT_END[0] - GRADIENT_START[0]) * t,
    GRADIENT_START[1] + (GRADIENT_END[1] - GRADIENT_START[1]) * t,
    GRADIENT_START[2] + (GRADIENT_END[2] - GRADIENT_START[2]) * t,
  ];

  if (inRoundedRect(x, y, CARD)) rgb = CARD.color;
  for (const bar of BARS) {
    if (inRoundedRect(x, y, bar)) rgb = bar.color;
  }
  return [rgb[0], rgb[1], rgb[2], 255];
}

function rasterize(size) {
  const scale = 8; // 8×8 supersampling per output pixel for clean anti-aliasing
  const rgba = Buffer.alloc(size * size * 4);
  const step = 128 / size;

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < scale; sy += 1) {
        for (let sx = 0; sx < scale; sx += 1) {
          const x = (px + (sx + 0.5) / scale) * step;
          const y = (py + (sy + 0.5) / scale) * step;
          const [sr, sg, sb, sa] = sample(x, y);
          const alpha = sa / 255;
          r += sr * alpha;
          g += sg * alpha;
          b += sb * alpha;
          a += sa;
        }
      }
      const samples = scale * scale;
      const alphaSum = a / 255;
      const index = (py * size + px) * 4;
      rgba[index] = alphaSum > 0 ? Math.round(r / alphaSum) : 0;
      rgba[index + 1] = alphaSum > 0 ? Math.round(g / alphaSum) : 0;
      rgba[index + 2] = alphaSum > 0 ? Math.round(b / alphaSum) : 0;
      rgba[index + 3] = Math.round(a / samples);
    }
  }
  return rgba;
}

/* ----------------------------- Minimal PNG encoder ----------------------------- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(size, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0; // filter type: None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

/* --------------------------------- SVG source --------------------------------- */

function buildSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" role="img" aria-label="BugTri">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0f172a"/>
      <stop offset="1" stop-color="#0f766e"/>
    </linearGradient>
  </defs>
  <rect x="${BG.x}" y="${BG.y}" width="${BG.w}" height="${BG.h}" rx="${BG.r}" fill="url(#bg)"/>
  <rect x="${CARD.x}" y="${CARD.y}" width="${CARD.w}" height="${CARD.h}" rx="${CARD.r}" fill="#f8fafc"/>
  <rect x="${BARS[0].x}" y="${BARS[0].y}" width="${BARS[0].w}" height="${BARS[0].h}" rx="${BARS[0].r}" fill="#0d9488"/>
  <rect x="${BARS[1].x}" y="${BARS[1].y}" width="${BARS[1].w}" height="${BARS[1].h}" rx="${BARS[1].r}" fill="#0284c7"/>
  <rect x="${BARS[2].x}" y="${BARS[2].y}" width="${BARS[2].w}" height="${BARS[2].h}" rx="${BARS[2].r}" fill="#f59e0b"/>
</svg>
`;
}

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, 'icon.svg'), buildSvg(), 'utf8');
for (const size of SIZES) {
  const png = encodePng(size, rasterize(size));
  writeFileSync(join(OUT_DIR, `icon${size}.png`), png);
}
console.log(`[icons] wrote icon.svg + ${SIZES.map((size) => `icon${size}.png`).join(', ')} → public/icons/`);
