/**
 * Generates the PWA icon set with no image dependencies.
 *
 * The mark is four bars with the first one tall and accented: the 1 of a
 * four-bar phrase, which is the thing the whole app is trying to teach.
 *
 *   node scripts/generate-icons.mjs
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

const BG = [15, 15, 16, 255]; // --bg
const ACCENT = [93, 182, 160, 255]; // --accent
const MUTED = [70, 72, 78, 255];

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, crc]);
}

function encodePng(width, height, pixels) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // Each scanline is prefixed with filter byte 0 (None).
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** @param {number} size @param {boolean} maskable Extra padding for Android's safe zone. */
function drawIcon(size, maskable) {
  const pixels = Buffer.alloc(size * size * 4);
  const put = (x, y, [r, g, b, a]) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4;
    pixels[i] = r;
    pixels[i + 1] = g;
    pixels[i + 2] = b;
    pixels[i + 3] = a;
  };

  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) put(x, y, BG);

  // Four bars, centred. The first is full height and accented; the rest are
  // shorter and muted — the downbeat against the rest of the phrase.
  const inset = maskable ? 0.3 : 0.22;
  const usable = size * (1 - inset * 2);
  const left = size * inset;
  const barWidth = Math.max(1, Math.round(usable / 7));
  const gap = Math.round((usable - barWidth * 4) / 3);
  const baseline = Math.round(size * (1 - inset));

  const heights = [1, 0.55, 0.7, 0.55];
  for (let bar = 0; bar < 4; bar++) {
    const x0 = Math.round(left + bar * (barWidth + gap));
    const height = Math.round(usable * heights[bar]);
    const colour = bar === 0 ? ACCENT : MUTED;
    for (let y = baseline - height; y < baseline; y++) {
      for (let x = x0; x < x0 + barWidth; x++) put(x, y, colour);
    }
  }

  return encodePng(size, size, pixels);
}

mkdirSync(OUT_DIR, { recursive: true });

const targets = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true],
  ['apple-touch-icon.png', 180, false],
];

for (const [name, size, maskable] of targets) {
  writeFileSync(join(OUT_DIR, name), drawIcon(size, maskable));
  console.log(`wrote public/${name} (${size}x${size})`);
}
