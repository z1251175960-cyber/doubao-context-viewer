import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.resolve(__dirname, '..', 'assets');

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  const crc = crc32(Buffer.concat([typeBuf, data]));
  crcBuf.writeUInt32BE(crc, 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function blendPixel(rgba, idx, r, g, b, a) {
  const srcA = clamp01(a);
  if (srcA <= 0) return;
  const dstA = rgba[idx + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  rgba[idx] = Math.round((r * srcA + rgba[idx] * dstA * (1 - srcA)) / outA);
  rgba[idx + 1] = Math.round((g * srcA + rgba[idx + 1] * dstA * (1 - srcA)) / outA);
  rgba[idx + 2] = Math.round((b * srcA + rgba[idx + 2] * dstA * (1 - srcA)) / outA);
  rgba[idx + 3] = Math.round(outA * 255);
}

function roundedRectDist(px, py, size, radius) {
  const half = size / 2;
  const inner = half - radius;
  const dx = Math.abs(px - half) - inner;
  const dy = Math.abs(py - half) - inner;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const wx = px - x1;
  const wy = py - y1;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 0 ? clamp01((wx * vx + wy * vy) / lenSq) : 0;
  return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
}

function renderIconRgba(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const pad = size * 0.06;
  const box = size - pad * 2;
  const radius = size * 0.24;
  const cx = size * 0.5;
  const cy = size * 0.54;
  const arcR = size * 0.3;
  const stroke = Math.max(1.4, size * 0.095);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const idx = (y * size + x) * 4;

      const d = roundedRectDist(px - pad, py - pad, box, radius);
      const bgAlpha = clamp01(0.5 - d);
      if (bgAlpha > 0) {
        const t = clamp01((px + py) / (2 * size));
        const r = Math.round(79 + (6 - 79) * t);
        const g = Math.round(70 + (182 - 70) * t);
        const b = Math.round(229 + (212 - 229) * t);
        blendPixel(rgba, idx, r, g, b, bgAlpha);
      }

      // Gauge arc (from 145 deg to 395 deg, bottom open)
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy);
      let angle = Math.atan2(dy, dx); // -PI..PI
      if (angle < Math.PI * 0.5) angle += Math.PI * 2;
      const startA = Math.PI * 0.8;
      const endA = Math.PI * 2.2;
      if (angle >= startA && angle <= endA) {
        const ringDist = Math.abs(dist - arcR) - stroke / 2;
        const arcAlpha = clamp01(0.6 - ringDist);
        if (arcAlpha > 0) {
          const progress = (angle - startA) / (endA - startA);
          const isHighlight = progress < 0.72;
          blendPixel(
            rgba,
            idx,
            isHighlight ? 255 : 190,
            isHighlight ? 255 : 242,
            isHighlight ? 255 : 254,
            arcAlpha * (isHighlight ? 0.96 : 0.45)
          );
        }
      }

      // Needle pointing up-right
      const nx2 = cx + Math.cos(-0.65) * (arcR * 0.85);
      const ny2 = cy + Math.sin(-0.65) * (arcR * 0.85);
      const nd = distToSegment(px, py, cx, cy, nx2, ny2) - Math.max(0.8, size * 0.042);
      const needleAlpha = clamp01(0.6 - nd);
      if (needleAlpha > 0) {
        blendPixel(rgba, idx, 255, 255, 255, needleAlpha);
      }

      // Center pivot dot
      const pd = Math.hypot(dx, dy) - Math.max(1.1, size * 0.068);
      const pivotAlpha = clamp01(0.6 - pd);
      if (pivotAlpha > 0) {
        blendPixel(rgba, idx, 255, 255, 255, pivotAlpha);
      }
    }
  }
  return rgba;
}

function encodePng(size) {
  const rgba = renderIconRgba(size);
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    const rowOff = y * (stride + 1);
    raw[rowOff] = 0; // filter None
    rgba.copy(raw, rowOff + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.mkdirSync(assetsDir, { recursive: true });
for (const size of [16, 48, 128]) {
  const out = path.join(assetsDir, `icon${size}.png`);
  fs.writeFileSync(out, encodePng(size));
  console.log(`Generated ${out} (${size}x${size})`);
}
