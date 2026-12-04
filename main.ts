// news-image-20261204 — "The World in One Day: Friday, 4 December 2026"
// A program that draws a newspaper front page summing up the day's world news
// and writes it to $MAKEFUN_OUTPUT_DIR/entry.png (./entry.png locally).
// Node 22, standard library only. No network, no dependencies, fully deterministic:
// the same run twice produces a byte-identical PNG.
//
// Stories (researched from live 4 Dec 2026 reporting — AP, Reuters, Just Security,
// One Turn): Papua riots (62 dead, 11,000 displaced); fire at Russia's Sarov
// nuclear-weapons research centre (5 dead); three tankers mined in the Strait of
// Hormuz; Kremlin's bogus Macron–Burnham transcript; Senegal boat tragedy
// (100+ dead or missing); markets slide on AI-spending fears.

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024;
const H = 1024;

// ---- palette (RGB triples) ----
const PAPER: RGB = [247, 243, 234];
const INK: RGB = [22, 22, 22];
const NAVY: RGB = [15, 35, 64];
const RED: RGB = [185, 28, 28];
const GOLD: RGB = [232, 184, 75];
const BLUE: RGB = [29, 78, 137];
const SEA: RGB = [23, 94, 140];
const GREY: RGB = [107, 114, 128];
const ORANGE: RGB = [249, 115, 22];
const AMBER: RGB = [251, 191, 36];
const SMOKE: RGB = [156, 163, 175];
const WHITE: RGB = [255, 255, 255];
const DARK: RGB = [31, 41, 55];
const LIGHTGREY: RGB = [229, 231, 235];

type RGB = [number, number, number];

// ---- 5x7 bitmap font: each glyph is 7 rows, 5 bits per row (my own drawings) ----
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  "3": [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0x00, 0x00, 0x00, 0x00, 0x00, 0x0c, 0x0c],
  ",": [0x00, 0x00, 0x00, 0x00, 0x0c, 0x04, 0x08],
  ":": [0x00, 0x0c, 0x0c, 0x00, 0x0c, 0x0c, 0x00],
  ";": [0x00, 0x0c, 0x0c, 0x00, 0x0c, 0x04, 0x08],
  "'": [0x04, 0x04, 0x08, 0x00, 0x00, 0x00, 0x00],
  "-": [0x00, 0x00, 0x00, 0x0e, 0x00, 0x00, 0x00],
  "!": [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
  "?": [0x0e, 0x11, 0x01, 0x02, 0x04, 0x00, 0x04],
  "%": [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  "(": [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ")": [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  "/": [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  "+": [0x00, 0x04, 0x04, 0x1f, 0x04, 0x04, 0x00],
  "&": [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '"': [0x0a, 0x0a, 0x0a, 0x00, 0x00, 0x00, 0x00],
  "=": [0x00, 0x00, 0x1f, 0x00, 0x1f, 0x00, 0x00],
  "·": [0x00, 0x00, 0x00, 0x0c, 0x0c, 0x00, 0x00],
  "*": [0x00, 0x04, 0x15, 0x0e, 0x15, 0x04, 0x00],
};

// ---- raster canvas ----
class Canvas {
  buf: Uint8Array;
  constructor() {
    this.buf = new Uint8Array(W * H * 3);
  }
  fill(c: RGB) {
    for (let i = 0; i < W * H; i++) {
      this.buf[i * 3] = c[0];
      this.buf[i * 3 + 1] = c[1];
      this.buf[i * 3 + 2] = c[2];
    }
  }
  px(x: number, y: number, c: RGB) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.buf[i] = c[0];
    this.buf[i + 1] = c[1];
    this.buf[i + 2] = c[2];
  }
  rect(x: number, y: number, w: number, h: number, c: RGB) {
    const x0 = Math.max(0, x);
    const y0 = Math.max(0, y);
    const x1 = Math.min(W, x + w);
    const y1 = Math.min(H, y + h);
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) this.px(xx, yy, c);
    }
  }
  hline(x: number, y: number, len: number, c: RGB) {
    for (let i = 0; i < len; i++) this.px(x + i, y, c);
  }
  vline(x: number, y: number, len: number, c: RGB) {
    for (let i = 0; i < len; i++) this.px(x, y + i, c);
  }
  // filled disc
  disc(cx: number, cy: number, r: number, c: RGB) {
    for (let dy = -r; dy <= r; dy++) {
      const dx = Math.floor(Math.sqrt(r * r - dy * dy));
      this.hline(cx - dx, cy + dy, dx * 2 + 1, c);
    }
  }
  // filled triangle, scanline
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB) {
    const pts = [
      [x0, y0],
      [x1, y1],
      [x2, y2],
    ].sort((a, b) => a[1] - b[1]);
    const [ax, ay] = pts[0];
    const [bx, by] = pts[1];
    const [cx, cy] = pts[2];
    const span = (y: number, xa: number, ya: number, xb: number, yb: number) => {
      if (yb === ya) return xa;
      return xa + ((xb - xa) * (y - ya)) / (yb - ya);
    };
    for (let y = ay; y <= cy; y++) {
      let l: number;
      let r: number;
      if (y < by) {
        l = span(y, ax, ay, bx, by);
        r = span(y, ax, ay, cx, cy);
      } else {
        l = span(y, bx, by, cx, cy);
        r = span(y, ax, ay, cx, cy);
      }
      const xa = Math.min(l, r);
      const xb = Math.max(l, r);
      this.hline(Math.round(xa), y, Math.round(xb) - Math.round(xa) + 1, c);
    }
  }
  // ring (circle outline)
  ring(cx: number, cy: number, r: number, t: number, c: RGB) {
    for (let a = 0; a < 360; a += 2) {
      const rad = (a * Math.PI) / 180;
      for (let k = 0; k < t; k++) {
        this.px(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
      }
    }
  }
}

// ---- text ----
function glyph(ch: string): number[] {
  return FONT[ch] ?? FONT["?"];
}
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawText(cv: Canvas, s: string, x: number, y: number, scale: number, c: RGB) {
  let cx = x;
  for (const ch of s) {
    const g = glyph(ch);
    for (let row = 0; row < 7; row++) {
      const bits = g[row];
      for (let col = 0; col < 5; col++) {
        if (bits & (1 << (4 - col))) {
          cv.rect(cx + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}
function drawCentered(cv: Canvas, s: string, y: number, scale: number, c: RGB) {
  drawText(cv, s, Math.round((W - textWidth(s, scale)) / 2), y, scale, c);
}
function wrapText(s: string, maxW: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (textWidth(trial, scale) <= maxW) {
      cur = trial;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---- panels ----
function panel(cv: Canvas, x: number, y: number, w: number, h: number, accent: RGB) {
  cv.rect(x, y, w, h, WHITE);
  cv.rect(x, y, w, 6, accent);
  // 2px ink border
  cv.rect(x, y, w, 2, INK);
  cv.rect(x, y + h - 2, w, 2, INK);
  cv.rect(x, y, 2, h, INK);
  cv.rect(x + w - 2, y, 2, h, INK);
}

// ---- little scenes (all fixed coordinates, deterministic) ----
function flame(cv: Canvas, x: number, baseY: number, w: number, h: number) {
  cv.tri(x, baseY, x + w / 2, baseY - h, x + w, baseY, ORANGE);
  cv.tri(x + w * 0.25, baseY, x + w / 2, baseY - h * 0.55, x + w * 0.75, baseY, AMBER);
}

function smokePuffs(cv: Canvas, puffs: [number, number, number][]) {
  for (const [cx, cy, r] of puffs) {
    cv.disc(cx, cy, r, SMOKE);
    cv.disc(cx - r * 0.5, cy + r * 0.4, Math.round(r * 0.7), GREY);
  }
}

// Hero scene: burning skyline at dusk
function heroScene(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.rect(x, y, w, h, [43, 32, 28]); // dusk sky
  cv.disc(x + w - 90, y + 34, 22, AMBER); // low sun / glow
  // buildings
  const heights = [86, 118, 70, 132, 96, 60, 110, 78];
  const bw = Math.floor(w / heights.length);
  for (let i = 0; i < heights.length; i++) {
    const bx = x + i * bw + 4;
    const bh = heights[i];
    cv.rect(bx, y + h - bh, bw - 8, bh, DARK);
    // lit windows
    for (let wy = y + h - bh + 10; wy < y + h - 12; wy += 16) {
      for (let wx = bx + 6; wx < bx + bw - 14; wx += 14) {
        if ((wx + wy) % 3 === 0) cv.rect(wx, wy, 4, 5, AMBER);
      }
    }
  }
  // flames licking two rooftops
  flame(cv, x + 2 * bw + 8, y + h - heights[2] + 2, 34, 44);
  flame(cv, x + 5 * bw + 10, y + h - heights[5] + 2, 28, 36);
  // smoke rising
  smokePuffs(cv, [
    [x + 2 * bw + 26, y + 26, 16],
    [x + 2 * bw + 44, y + 12, 12],
    [x + 5 * bw + 26, y + 34, 13],
  ]);
  // ground glow
  cv.rect(x, y + h - 8, w, 8, ORANGE);
}

// Sarov scene: lab building with a warning triangle (fits a 58px strip)
function labScene(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.rect(x, y, w, h, LIGHTGREY);
  cv.rect(x + 30, y + h - 38, 150, 38, DARK);
  cv.rect(x + 196, y + h - 48, 22, 48, DARK); // chimney
  cv.rect(x + 40, y + h - 30, 12, 12, AMBER);
  cv.rect(x + 64, y + h - 30, 12, 12, AMBER);
  cv.rect(x + 88, y + h - 30, 12, 12, AMBER);
  flame(cv, x + 197, y + h - 46, 20, 20);
  cv.disc(x + 207, y + 8, 8, SMOKE);
  // warning triangle on the right
  const tx = x + w - 92;
  const ty = y + 6;
  cv.tri(tx, ty + 46, tx + 26, ty, tx + 52, ty + 46, AMBER);
  cv.tri(tx + 5, ty + 40, tx + 26, ty + 10, tx + 47, ty + 40, INK);
  drawText(cv, "!", tx + 22, ty + 14, 2, AMBER);
}

// Hormuz scene: tankers on a burning sea (fits a 58px strip)
function seaScene(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.rect(x, y, w, h, SEA);
  // waves
  for (let wy = y + 8; wy < y + h - 4; wy += 14) {
    for (let wx = x + 8; wx < x + w - 30; wx += 44) {
      cv.hline(wx, wy, 26, WHITE);
    }
  }
  // tanker 1 (left, burning)
  const t1x = x + 26;
  const t1y = y + h - 30;
  cv.rect(t1x, t1y, 150, 16, INK);
  cv.tri(t1x + 150, t1y, t1x + 170, t1y + 8, t1x + 150, t1y + 16, INK);
  cv.rect(t1x + 104, t1y - 14, 22, 14, INK);
  flame(cv, t1x + 40, t1y - 2, 30, 24);
  cv.disc(t1x + 55, y + 8, 9, SMOKE);
  // tanker 2 (right)
  const t2x = x + w - 190;
  const t2y = y + h - 26;
  cv.rect(t2x, t2y, 130, 14, DARK);
  cv.tri(t2x + 130, t2y, t2x + 146, t2y + 7, t2x + 130, t2y + 14, DARK);
  cv.rect(t2x + 92, t2y - 12, 18, 12, DARK);
  flame(cv, t2x + 24, t2y - 2, 24, 20);
}

// Transcript scene: two documents, one stamped FAKE (fits a 58px strip)
function transcriptScene(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.rect(x, y, w, h, LIGHTGREY);
  // doc A
  cv.rect(x + 24, y + 6, 150, h - 12, WHITE);
  cv.rect(x + 24, y + 6, 150, 2, INK);
  for (let i = 0; i < 3; i++) cv.rect(x + 36, y + 18 + i * 10, 126 - i * 22, 3, GREY);
  // doc B
  cv.rect(x + 196, y + 6, 150, h - 12, WHITE);
  cv.rect(x + 196, y + 6, 150, 2, INK);
  for (let i = 0; i < 3; i++) cv.rect(x + 208, y + 18 + i * 10, 126 - i * 18, 3, GREY);
  // red FAKE stamp across the bottom of doc B
  cv.rect(x + 196, y + h - 22, 150, 22, RED);
  drawText(cv, "FAKE", x + 226, y + h - 20, 2, WHITE);
}

// Senegal scene: small boat on waves with a life ring
function boatScene(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.rect(x, y, w, h, SEA);
  for (let wy = y + 12; wy < y + h - 6; wy += 16) {
    for (let wx = x + 8; wx < x + w - 30; wx += 44) {
      cv.hline(wx, wy, 26, WHITE);
    }
  }
  // boat: wooden hull with a bow, mast and white sail
  const bx = x + Math.floor(w / 2) - 70;
  const by = y + h - 40;
  cv.rect(bx, by, 122, 14, [120, 72, 20]);
  cv.tri(bx + 122, by, bx + 140, by + 7, bx + 122, by + 14, [120, 72, 20]);
  cv.rect(bx + 10, by + 14, 118, 4, [90, 52, 14]);
  cv.vline(bx + 70, by - 16, 16, INK);
  cv.tri(bx + 70, by - 16, bx + 70, by - 2, bx + 96, by - 2, WHITE);
  // life ring
  cv.ring(x + w - 56, y + 30, 18, 6, ORANGE);
  cv.ring(x + w - 56, y + 30, 18, 6, WHITE);
  cv.disc(x + w - 56, y + 30, 4, ORANGE);
}

// ---- PNG encoder (truecolour, filter 0) ----
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(cv: Canvas): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(cv.buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- compose the front page ----
function build(): Canvas {
  const cv = new Canvas();
  cv.fill(PAPER);

  // Masthead
  cv.rect(0, 0, W, 116, NAVY);
  drawCentered(cv, "THE WORLD IN ONE DAY", 24, 5, WHITE);
  cv.rect(212, 84, 600, 3, GOLD);
  drawCentered(cv, "FRIDAY, 4 DECEMBER 2026", 94, 2, GOLD);

  // ---- HERO: Papua riots ----
  const hx = 24;
  const hy = 132;
  const hw = 976;
  const hh = 330;
  panel(cv, hx, hy, hw, hh, RED);
  drawText(cv, "INDONESIA - PAPUA", hx + 24, hy + 20, 2, RED);
  drawText(cv, "RIOT TOLL HITS 62 AS 11,000 FLEE HOMES", hx + 24, hy + 48, 4, INK);
  const heroBody = wrapText(
    "RIOTS AFTER THE INDEPENDENCE ANNIVERSARY LEFT 62 DEAD AND 69 INJURED, POLICE SAID. MORE THAN 11,000 PEOPLE HAVE FLED THEIR HOMES.",
    hw - 48,
    2,
  );
  heroBody.forEach((ln, i) => drawText(cv, ln, hx + 24, hy + 96 + i * 20, 2, DARK));
  heroScene(cv, hx + 24, hy + 158, hw - 48, hh - 158 - 16);

  // ---- Row 2: Sarov + Hormuz ----
  const r2y = 478;
  const r2h = 218;
  const colW = 480;
  const gap = 16;

  panel(cv, 24, r2y, colW, r2h, RED);
  drawText(cv, "RUSSIA - NUCLEAR CENTRE", 48, r2y + 18, 2, RED);
  wrapText("FIRE AT TOP NUCLEAR ARMS LAB KILLS 5", colW - 48, 3).forEach((ln, i) =>
    drawText(cv, ln, 48, r2y + 44 + i * 26, 3, INK),
  );
  wrapText(
    "FIVE STAFF DIED IN A FIRE AT THE SAROV RESEARCH CENTRE. OFFICIALS SAY RADIATION LEVELS ARE NORMAL.",
    colW - 48,
    2,
  ).forEach((ln, i) => drawText(cv, ln, 48, r2y + 100 + i * 17, 2, DARK));
  labScene(cv, 48, r2y + 152, colW - 48, 58);

  panel(cv, 24 + colW + gap, r2y, colW, r2h, BLUE);
  drawText(cv, "STRAIT OF HORMUZ", 24 + colW + gap + 24, r2y + 18, 2, BLUE);
  wrapText("THREE TANKERS HIT MINES AND CATCH FIRE", colW - 48, 3).forEach((ln, i) =>
    drawText(cv, ln, 24 + colW + gap + 24, r2y + 44 + i * 26, 3, INK),
  );
  wrapText(
    "THREE TANKERS CAUGHT FIRE AND EXPLODED AFTER STRIKING MINES IN THE STRAIT, IRAN'S NAVY SAID.",
    colW - 48,
    2,
  ).forEach((ln, i) => drawText(cv, ln, 24 + colW + gap + 24, r2y + 100 + i * 17, 2, DARK));
  seaScene(cv, 24 + colW + gap + 24, r2y + 152, colW - 48, 58);

  // ---- Row 3: fake transcript + Senegal boats ----
  const r3y = 712;
  const r3h = 218;

  panel(cv, 24, r3y, colW, r3h, RED);
  drawText(cv, "RUSSIA - UKRAINE WAR", 48, r3y + 18, 2, RED);
  wrapText("KREMLIN READS OUT 'FAKE' MACRON CALL", colW - 48, 3).forEach((ln, i) =>
    drawText(cv, ln, 48, r3y + 44 + i * 26, 3, INK),
  );
  wrapText(
    "MOSCOW SUMMONED UK AND FRENCH ENVOYS OVER A BOGUS BURNHAM-MACRON CALL TRANSCRIPT. BOTH CALL IT FAKE.",
    colW - 48,
    2,
  ).forEach((ln, i) => drawText(cv, ln, 48, r3y + 100 + i * 17, 2, DARK));
  transcriptScene(cv, 48, r3y + 152, colW - 48, 58);

  panel(cv, 24 + colW + gap, r3y, colW, r3h, BLUE);
  drawText(cv, "MIGRATION - SENEGAL", 24 + colW + gap + 24, r3y + 18, 2, BLUE);
  wrapText("BOAT TRAGEDY KILLS MORE THAN 100", colW - 48, 3).forEach((ln, i) =>
    drawText(cv, ln, 24 + colW + gap + 24, r3y + 44 + i * 26, 3, INK),
  );
  wrapText(
    "OVER 100 MIGRANTS ARE DEAD OR MISSING AFTER BOAT CROSSINGS FROM SENEGAL TO THE CANARY ISLANDS.",
    colW - 48,
    2,
  ).forEach((ln, i) => drawText(cv, ln, 24 + colW + gap + 24, r3y + 100 + i * 17, 2, DARK));
  boatScene(cv, 24 + colW + gap + 24, r3y + 152, colW - 48, 58);

  // ---- Markets ticker ----
  cv.rect(24, 946, 976, 40, NAVY);
  drawCentered(
    cv,
    "MARKETS: NIKKEI -2.7% - HANG SENG -1.7% - BITCOIN -3.2% - OIL -2.4% - GOLD -2.7%",
    960,
    2,
    GOLD,
  );

  // ---- Footer ----
  drawCentered(
    cv,
    "SOURCES: AP - REUTERS - JUST SECURITY - ONE TURN - 4 DECEMBER 2026",
    998,
    2,
    GREY,
  );

  return cv;
}

function main() {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? ".";
  mkdirSync(outDir, { recursive: true });
  const png = encodePNG(build());
  const outPath = join(outDir, "entry.png");
  writeFileSync(outPath, png);
  console.log(`wrote ${outPath} (${png.length} bytes, ${W}x${H})`);
}

main();
