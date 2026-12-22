// The Cat Clearly Did Not Knock Over That Mug
// Pure-Node raster illustration -> /output/entry.png (1024x1024, no text).
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const W = 1024, H = 1024;
const px = new Uint8Array(W * H * 3);

type RGB = [number, number, number];
const C = {
  wallTop: [250, 238, 214] as RGB, wallBot: [243, 219, 178] as RGB,
  tableTop: [176, 116, 66] as RGB, tableBot: [140, 84, 44] as RGB,
  tableLine: [120, 70, 36] as RGB,
  window: [196, 226, 238] as RGB, windowFrame: [255, 252, 244] as RGB,
  fur: [244, 158, 74] as RGB, furDark: [214, 116, 44] as RGB,
  cream: [255, 240, 219] as RGB, pink: [244, 150, 158] as RGB,
  ink: [52, 36, 28] as RGB, white: [255, 255, 255] as RGB,
  coffee: [92, 52, 28] as RGB, coffeeHi: [140, 90, 52] as RGB,
  mug: [64, 145, 160] as RGB, mugDark: [44, 108, 122] as RGB,
  halo: [246, 196, 64] as RGB, shadow: [90, 55, 30] as RGB,
};

function blend(x: number, y: number, c: RGB, a: number) {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
  const i = (y * W + x) * 3, t = Math.min(1, a);
  px[i] += (c[0] - px[i]) * t;
  px[i + 1] += (c[1] - px[i + 1]) * t;
  px[i + 2] += (c[2] - px[i + 2]) * t;
}

// Coverage from a signed distance (negative = inside), ~1px AA band.
const cov = (d: number) => Math.max(0, Math.min(1, 0.5 - d));

function shape(x0: number, y0: number, x1: number, y1: number,
               sdf: (x: number, y: number) => number, c: RGB, alpha = 1) {
  const xa = Math.max(0, Math.floor(x0)), xb = Math.min(W - 1, Math.ceil(x1));
  const ya = Math.max(0, Math.floor(y0)), yb = Math.min(H - 1, Math.ceil(y1));
  for (let y = ya; y <= yb; y++)
    for (let x = xa; x <= xb; x++) blend(x, y, c, cov(sdf(x + 0.5, y + 0.5)) * alpha);
}

const ellipse = (cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1) =>
  shape(cx - rx - 2, cy - ry - 2, cx + rx + 2, cy + ry + 2, (x, y) => {
    const dx = (x - cx) / rx, dy = (y - cy) / ry;
    return (Math.sqrt(dx * dx + dy * dy) - 1) * Math.min(rx, ry);
  }, c, a);

const circle = (cx: number, cy: number, r: number, c: RGB, a = 1) =>
  ellipse(cx, cy, r, r, c, a);

function seg(xa: number, ya: number, xb: number, yb: number, w: number, c: RGB, a = 1) {
  const dx = xb - xa, dy = yb - ya, len2 = dx * dx + dy * dy;
  shape(Math.min(xa, xb) - w, Math.min(ya, yb) - w,
        Math.max(xa, xb) + w, Math.max(ya, yb) + w, (x, y) => {
    let t = len2 ? ((x - xa) * dx + (y - ya) * dy) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(x - (xa + t * dx), y - (ya + t * dy)) - w / 2;
  }, c, a);
}

function tri(ax: number, ay: number, bx: number, by: number,
             cx: number, cy: number, c: RGB, a = 1) {
  const edge = (x: number, y: number, x1: number, y1: number, x2: number, y2: number) =>
    (x - x1) * (y2 - y1) - (y - y1) * (x2 - x1);
  const area = edge(ax, ay, bx, by, cx, cy);
  shape(Math.min(ax, bx, cx) - 2, Math.min(ay, by, cy) - 2,
        Math.max(ax, bx, cx) + 2, Math.max(ay, by, cy) + 2, (x, y) => {
    const d1 = edge(x, y, ax, ay, bx, by) / area;
    const d2 = edge(x, y, bx, by, cx, cy) / area;
    const d3 = edge(x, y, cx, cy, ax, ay) / area;
    const m = Math.min(d1, d2, d3);
    return m >= 0 ? -Math.min(8, m * 60) : -m * 60;
  }, c, a);
}

function rrect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB, a = 1) {
  shape(x0 - 2, y0 - 2, x1 + 2, y1 + 2, (x, y) => {
    const qx = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r;
    const qy = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  }, c, a);
}

// ---- background: warm wall, window, wooden table ----
for (let y = 0; y < H; y++) {
  const t = y / H;
  const wall: RGB = [0, 1, 2].map(i => C.wallTop[i] + (C.wallBot[i] - C.wallTop[i]) * t) as RGB;
  for (let x = 0; x < W; x++) blend(x, y, wall, 1);
}
rrect(716, 84, 946, 392, 18, C.windowFrame);
rrect(736, 104, 926, 372, 12, C.window);
seg(831, 104, 831, 372, 12, C.windowFrame);
seg(736, 238, 926, 238, 12, C.windowFrame);
circle(878, 158, 34, [252, 214, 110]);            // morning sun
ellipse(790, 330, 70, 20, C.white, 0.55);         // cloud
ellipse(846, 316, 52, 17, C.white, 0.55);

const tableY = 706;
for (let y = tableY; y < H; y++) {
  const t = (y - tableY) / (H - tableY);
  const c: RGB = [0, 1, 2].map(i => C.tableTop[i] + (C.tableBot[i] - C.tableTop[i]) * t) as RGB;
  for (let x = 0; x < W; x++) blend(x, y, c, 1);
}
seg(0, tableY, W, tableY, 5, C.tableLine, 0.8);
for (const yy of [792, 884, 968]) seg(0, yy, W, yy, 3, C.tableLine, 0.35);

// soft shadows on the table
ellipse(402, 838, 252, 40, C.shadow, 0.30);
ellipse(762, 828, 196, 34, C.shadow, 0.30);

// ---- coffee puddle (drawn before mug + cat paw) ----
ellipse(700, 812, 168, 34, C.coffee);
ellipse(806, 838, 128, 30, C.coffee);
ellipse(880, 812, 84, 24, C.coffee);
ellipse(612, 838, 72, 20, C.coffee);
ellipse(724, 800, 92, 15, C.coffeeHi, 0.45);     // glossy sheen
ellipse(838, 828, 54, 10, C.coffeeHi, 0.4);
circle(958, 846, 13, C.coffee);                    // stray drops
circle(560, 806, 10, C.coffee);
circle(916, 878, 9, C.coffee);
seg(884, 842, 884, 916, 13, C.coffee);             // drip off the front edge
circle(884, 928, 11, C.coffee);

// one incriminating paw print on the table, halfway to the spill
ellipse(588, 762, 17, 13, C.coffee, 0.9);
for (const [dx, dy] of [[-22, -16], [-8, -22], [8, -22], [22, -16]])
  ellipse(588 + dx, 762 + dy, 7, 9, C.coffee, 0.9);

// ---- tipped mug, mouth toward the cat, handle up ----
seg(742, 742, 838, 690, 118, C.mug);               // body (thick capsule)
seg(742, 742, 838, 690, 118, C.mugDark, 0);        // (kept for layering clarity)
ellipse(742, 742, 30, 58, C.mugDark);              // open mouth rim
ellipse(742, 742, 20, 46, C.coffee);               // coffee still inside
for (let i = 0; i < 16; i++) {                     // rounded handle arc
  const t0 = i / 16, t1 = (i + 1) / 16;
  const pt = (t: number): [number, number] => {
    const a = -2.25 + t * 2.5;
    return [856 + Math.cos(a) * 52, 664 + Math.sin(a) * 58];
  };
  const [ax, ay] = pt(t0), [bx, by] = pt(t1);
  seg(ax, ay, bx, by, 25, C.mug);
}
ellipse(842, 688, 24, 52, C.mugDark, 0.55);        // shaded base end
seg(766, 706, 832, 668, 20, C.white, 0.35);        // glaze highlight
// steam curls rising from the spill, soft and faint
for (const [sx, ph] of [[664, 0], [736, 2.1]] as const)
  for (let i = 0; i < 20; i++) {
    const t = i / 19, y = 766 - t * 138;
    const x = sx + Math.sin(ph + t * 5.2) * 15 * (0.4 + t);
    circle(x, y, 10 + t * 9, C.white, 0.13 * (1 - t * 0.5));
  }

// ---- the cat: sitting upright, paws together, looking anywhere else ----
const cx = 398;
ellipse(cx, 672, 196, 176, C.fur);                 // haunches
ellipse(cx, 566, 142, 176, C.fur);                 // chest
ellipse(cx, 612, 96, 132, C.cream);                // belly patch
// body stripes
for (const s of [-1, 1]) for (let i = 0; i < 3; i++)
  seg(cx + s * 150, 560 + i * 62, cx + s * 196, 584 + i * 62, 17, C.furDark, 0.85);
// tail wrapped around the front, striped tip resting near the spill
for (let i = 0; i <= 44; i++) {
  const t = i / 44, ang = Math.PI * (1.04 - 0.92 * t);
  const x = cx + Math.cos(ang) * 232, y = 818 - Math.sin(ang) * 52;
  circle(x, y, 27 - t * 6, Math.floor(t * 7) % 2 ? C.furDark : C.fur);
}
// front legs + neatly together paws
seg(cx - 52, 640, cx - 46, 812, 58, C.fur);
seg(cx + 52, 640, cx + 46, 812, 58, C.fur);
ellipse(cx - 46, 818, 44, 24, C.cream);
ellipse(cx + 46, 818, 44, 24, C.cream);
for (const s of [-1, 1]) for (const dx of [-16, 2])
  seg(cx + s * 46 + dx, 806, cx + s * 46 + dx, 826, 5, C.furDark, 0.7);
// ears
tri(cx - 138, 318, cx - 118, 168, cx - 34, 252, C.fur);
tri(cx + 138, 318, cx + 118, 168, cx + 34, 252, C.fur);
tri(cx - 116, 296, cx - 104, 206, cx - 52, 256, C.pink);
tri(cx + 116, 296, cx + 104, 206, cx + 52, 256, C.pink);
// head
circle(cx, 368, 156, C.fur);
ellipse(cx, 436, 92, 62, C.cream);                 // muzzle
for (let i = -1; i <= 1; i++)                      // forehead stripes
  seg(cx + i * 44, 228, cx + i * 38, 282, 15, C.furDark, 0.9);
for (const s of [-1, 1])                           // cheek stripes
  seg(cx + s * 132, 398, cx + s * 102, 412, 13, C.furDark, 0.8);
// huge innocent eyes, gaze drifting up-left, away from the evidence
for (const s of [-1, 1]) {
  ellipse(cx + s * 58, 362, 37, 44, C.white);
  circle(cx + s * 58 - 13, 344, 21, C.ink);
  circle(cx + s * 58 - 20, 335, 7, C.white);
  circle(cx + s * 58 - 4, 356, 4, C.white, 0.9);
  // worried-innocent brows: inner ends lifted, outer ends drooping
  seg(cx + s * 58 - s * 30, 306, cx + s * 58, 298, 9, C.ink, 0.85);
  seg(cx + s * 58, 298, cx + s * 58 + s * 32, 310, 9, C.ink, 0.85);
}
ellipse(cx - 104, 428, 30, 17, C.pink, 0.55);      // blush
ellipse(cx + 104, 428, 30, 17, C.pink, 0.55);
tri(cx - 15, 414, cx + 15, 414, cx, 434, C.pink);  // nose
seg(cx, 434, cx, 448, 6, C.ink, 0.8);              // mouth: small "w"
seg(cx, 448, cx - 18, 458, 6, C.ink, 0.8);
seg(cx, 448, cx + 18, 458, 6, C.ink, 0.8);
for (const s of [-1, 1]) for (let i = 0; i < 3; i++) // whiskers
  seg(cx + s * 62, 424 + i * 15, cx + s * 176, 406 + i * 26, 5, C.white, 0.85);
// a slightly crooked halo, because obviously an angel did this
shape(cx - 112, 96, cx + 112, 172, (x, y) => {
  const dx = (x - cx) / 96, dy = (y - 134 + (x - cx) * 0.07) / 23;
  return Math.abs(Math.sqrt(dx * dx + dy * dy) - 1) * 23 - 4.5;
}, C.halo, 0.95);

// ---- PNG encode (filter 0 rows, zlib deflate) ----
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), Buffer.from(data)]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', new Uint8Array(0)),
]);

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/entry.png`, png);
