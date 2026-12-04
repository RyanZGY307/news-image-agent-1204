// news-image-20261204 - a screen-printed news poster for FRIDAY, 4 DECEMBER 2026.
//
// The programme draws one 1024x1024 PNG of the day's world news, in the flat-ink silkscreen style:
// a masthead, one wide lead panel, a row of two story blocks, a row of three, a ticker and a source line.
// Every fact on the poster comes from news reports published on 4 December 2026 (see
// 制作思路/新闻调研-12月04日.md); the headlines stay to what the report itself said.
//
// The 5x7 font is wide: at size s one character is 5s+tracking pixels across, so every block sizes its text
// from the width it has and nothing is guessed at.
//
// Standard library only. Outside the grader's container MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { drawText, textWidth } from './vendor/font.js';
import { createRaster, encodePng } from './vendor/raster.js';

// ------------------------------------------------------------------ palette

const PAPER = '#e8e0cb';
const PAPER2 = '#d7cbb0';
const INK = '#1a2430';
const INK2 = '#45505d';
const CREAM = '#f6f1e2';
const RED = '#b4301c';
const BLUE = '#1d5c8b';
const GOLD = '#a8822a';
const MUTED = '#93a3b3';

// ------------------------------------------------------------------ canvas

const W = 1024;
const H = 1024;
const M = 36;
const INNER = W - 2 * M;

const r = createRaster(W, H);

// ------------------------------------------------------------------ primitives

/** Filled rectangle, snapped to whole pixels so blocks stay crisp. */
function box(x, y, w, h, color) {
  if (w <= 0 || h <= 0) return;
  r.rect(Math.round(x), Math.round(y), Math.round(w), Math.round(h), color);
}

/** Outlined rectangle of the given stroke weight. */
function frame(x, y, w, h, weight, color) {
  box(x, y, w, weight, color);
  box(x, y + h - weight, w, weight, color);
  box(x, y, weight, h, color);
  box(x + w - weight, y, weight, h, color);
}

/** Sampled straight stroke: the raster surface has no line primitive of its own. */
function stroke(x0, y0, x1, y1, weight, color) {
  const len = Math.max(1, Math.hypot(x1 - x0, y1 - y0));
  const n = Math.ceil(len);
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    box(x0 + (x1 - x0) * t - weight / 2, y0 + (y1 - y0) * t - weight / 2, weight, weight, color);
  }
}

/** Upper half disc - a dome, a wave crest, a cup. */
function arcUp(cx, cy, rad, weight, color) {
  r.arc(cx, cy, rad, Math.PI, 2 * Math.PI, weight, color);
}

/** Lower half disc - a bowl, a keel, a sink below a line. */
function arcDown(cx, cy, rad, weight, color) {
  r.arc(cx, cy, rad, 0, Math.PI, weight, color);
}

/** A solid triangle, drawn as shrinking bars so it needs no new primitive. */
function tri(x, y, w, h, color) {
  for (let i = 0; i < h; i += 1) box(x + (w * i) / h / 2, y + i, w - (w * i) / h, 1, color);
}

/** One line of text. y is the top of the glyph row; the advance is 8 units per glyph. */
function txt(str, x, y, size, color, align = 'left', tracking = 0.2) {
  drawText(r, str, x, y, size, color, align, tracking);
}

/** Width a line will take at a given size. */
function tw(str, size, tracking = 0.2) {
  return textWidth(str, size, tracking);
}

/** Shape a label into lines that each fit inside maxWidth, never mid-word. */
function wrap(str, size, maxWidth, tracking = 0.2) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && tw(next, size, tracking) > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** An inverted tag chip with its label, returning the block it took. */
function chip(x, y, label, size, bg, fg, padX = 8, tracking = 0.15) {
  const w = tw(label, size, tracking) + padX * 2;
  const h = size * 7 + 8;
  box(x, y, w, h, bg);
  txt(label, x + padX, y + 4, size, fg, 'left', tracking);
  return { w, h };
}

/** Halftone dot field - the cheapest way to give a flat block some print texture. */
function halftone(x, y, w, h, pitch, dot, color) {
  for (let yy = y; yy < y + h; yy += pitch) {
    for (let xx = x; xx < x + w; xx += pitch) box(xx, yy, dot, dot, color);
  }
}

// ------------------------------------------------------------------ icons

/** Icon box: (x, y) top-left, w wide and h tall. */
function icon(name, x, y, w, h) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  switch (name) {
    case 'tanker': {
      for (let i = 0; i < 5; i += 1) arcUp(x + 6 + i * (w / 5), y + h - 4, 9, 3, INK2);
      tri(x + 2, y + h * 0.42, w * 0.6, h * 0.26, INK);
      box(x + w * 0.1, y + h * 0.5, w * 0.68, h * 0.22, INK);
      box(x + w * 0.58, y + h * 0.26, w * 0.16, h * 0.24, INK);
      stroke(x + w * 0.66, y + h * 0.26, x + w * 0.66, y + h * 0.02, 3, INK);
      for (let k = 0; k < 6; k += 1) {
        const a = (k / 6) * Math.PI * 2;
        box(x + w * 0.86 + Math.cos(a) * 11 - 2, y + h * 0.34 + Math.sin(a) * 11 - 2, 4, 4, RED);
      }
      r.circle(x + w * 0.86, y + h * 0.34, 7, RED);
      break;
    }
    case 'dome': {
      box(x + w * 0.04, y + h * 0.78, w * 0.92, h * 0.12, INK);
      for (let i = 0; i < 4; i += 1) box(x + w * 0.16 + i * (w * 0.22), y + h * 0.62, w * 0.08, h * 0.16, INK);
      box(x + w * 0.3, y + h * 0.44, w * 0.4, h * 0.2, INK);
      arcUp(cx, y + h * 0.44, w * 0.3, h * 0.26, INK);
      stroke(cx, y + h * 0.44 - w * 0.3, cx, y + h * 0.06, 3, INK);
      box(x + w * 0.5 - 9, y + h * 0.04, 18, 12, RED);
      break;
    }
    case 'wafer': {
      r.circle(cx, cy, Math.min(w, h) * 0.42, INK);
      for (let i = -2; i <= 2; i += 1) {
        stroke(cx + i * (w * 0.16), cy - h * 0.4, cx + i * (w * 0.16), cy + h * 0.4, 2, PAPER);
        stroke(cx - w * 0.4, cy + i * (h * 0.16), cx + w * 0.4, cy + i * (h * 0.16), 2, PAPER);
      }
      for (let i = -2; i <= 2; i += 1) box(cx + i * (w * 0.16) - 3, cy + i * (h * 0.16) - 3, 6, 6, PAPER);
      box(x, cy - 2, 6, 4, GOLD);
      box(x + w - 6, cy - 2, 6, 4, GOLD);
      break;
    }
    case 'ballot': {
      box(x + w * 0.1, y + h * 0.58, w * 0.8, h * 0.34, INK);
      box(x + w * 0.36, y + h * 0.7, w * 0.28, 3, PAPER);
      box(x + w * 0.34, y + h * 0.08, w * 0.32, h * 0.5, PAPER2);
      frame(x + w * 0.34, y + h * 0.08, w * 0.32, h * 0.5, 2, INK);
      stroke(x + w * 0.4, y + h * 0.32, x + w * 0.46, y + h * 0.42, 5, RED);
      stroke(x + w * 0.46, y + h * 0.42, x + w * 0.6, y + h * 0.16, 5, RED);
      break;
    }
    case 'flame': {
      for (let k = 0; k < 3; k += 1) {
        const a = -Math.PI / 2 + (k / 3) * Math.PI * 2;
        r.circle(cx + Math.cos(a) * (w * 0.2), cy + Math.sin(a) * (h * 0.2), 5, RED);
      }
      r.circle(cx, cy, 5, RED);
      arcUp(cx, cy + h * 0.12, w * 0.3, h * 0.3, INK);
      tri(cx - w * 0.16, y + h * 0.3, w * 0.32, h * 0.5, INK);
      box(cx - 2, y + h * 0.18, 4, h * 0.4, INK);
      break;
    }
    case 'anchor': {
      stroke(cx, y + h * 0.06, cx, y + h * 0.8, 6, INK);
      r.circle(cx, y + h * 0.1, 8, INK);
      stroke(x + w * 0.14, y + h * 0.34, x + w * 0.86, y + h * 0.34, 6, INK);
      arcDown(cx, y + h * 0.44, w * 0.36, h * 0.28, INK);
      stroke(x + w * 0.1, y + h * 0.62, x + w * 0.24, y + h * 0.5, 6, INK);
      stroke(x + w * 0.9, y + h * 0.62, x + w * 0.76, y + h * 0.5, 6, INK);
      break;
    }
    default:
      break;
  }
}

// ------------------------------------------------------------------ the day's stories

type Story = {
  tag: string;
  head: string;
  body: string;
  icon: string;
  accent: string;
};

const LEAD: Story = {
  tag: 'MIDDLE EAST / ENERGY',
  head: '3 TANKERS HIT MINES IN HORMUZ',
  body: 'EXPLOSIONS AND FIRES SINCE THURSDAY NIGHT',
  icon: 'tanker',
  accent: RED,
};

const WIDE: Story[] = [
  {
    tag: 'US / CONGRESS',
    head: 'DEMOCRATS: 260 SEATS',
    body: 'BIGGEST MAJORITY SINCE 1990',
    icon: 'dome',
    accent: BLUE,
  },
  {
    tag: 'TECH / INVESTMENT',
    head: 'TSMC: $365BN ARIZONA',
    body: 'A NEW $100BN, 40000 JOBS',
    icon: 'wafer',
    accent: GOLD,
  },
];

const NARROW: Story[] = [
  {
    tag: 'ISRAEL / COALITION',
    head: 'EISENKOT NEARS A DEAL',
    body: 'NETANYAHU OFFERS CONCESSIONS',
    icon: 'ballot',
    accent: RED,
  },
  {
    tag: 'RUSSIA / ACCIDENT',
    head: 'SAROV FIRE KILLS 5',
    body: 'SAYS ROSATOM: RADIATION NORMAL',
    icon: 'flame',
    accent: INK2,
  },
  {
    tag: 'EUROPE / SANCTIONS',
    head: 'SHADOW FLEET CLAMPDOWN',
    body: 'ALLIES VOW TOUGHER LINE',
    icon: 'anchor',
    accent: BLUE,
  },
];

const TICKER: string[] = ['INDIA: SLUR', 'CUBA FLIERS', 'BOLTON: 6 MO', 'LAGARDE: WEF'];

// ------------------------------------------------------------------ background and masthead

box(0, 0, W, H, PAPER);
r.gradient(0, 0, W, 204, '#202d3f', '#16202c');
box(0, 0, W, 8, RED);
halftone(M, 966, INNER, 8, 22, 4, PAPER2);

txt('4 DEC 2026', M + 6, 28, 14, CREAM, 'left', 0.4);
box(872, 28, 116, 116, RED);
frame(872, 28, 116, 116, 4, CREAM);
txt('1204', 930, 62, 6, CREAM, 'center', 0.2);
txt('WORLD NEWS - SIX STORIES, FOUR MORE BELOW', M + 8, 152, 4, MUTED, 'left', 0.5);
stroke(M + 6, 200, W - M, 200, 3, RED);

// ------------------------------------------------------------------ lead panel

const L0 = 218;
const L1 = 576;
const HEAD_SIZE = 7;
const HEAD_W = 620;

box(M, L0, INNER, L1 - L0, PAPER);
frame(M, L0, INNER, L1 - L0, 4, INK);
box(M, L0, 8, L1 - L0, LEAD.accent);

chip(M + 26, L0 + 22, LEAD.tag, 5, LEAD.accent, CREAM);

let ly = L0 + 76;
for (const line of wrap(LEAD.head, HEAD_SIZE, HEAD_W)) {
  txt(line, M + 26, ly, HEAD_SIZE, INK);
  ly += HEAD_SIZE * 8;
}
ly += 12;
stroke(M + 26, ly, M + 26 + 130, ly, 3, LEAD.accent);
ly += 14;
for (const line of wrap(LEAD.body, 5, HEAD_W)) {
  txt(line, M + 26, ly, 5, INK2);
  ly += 5 * 8;
}

// the lead right rail: the illustration and what else the day carried
const RX = M + 26 + HEAD_W + 26;
const RW = INNER - (RX - M) - 26;
box(RX, L0 + 22, RW, L1 - L0 - 40, PAPER2);
frame(RX, L0 + 22, RW, L1 - L0 - 40, 2, INK2);
box(RX, L0 + 22, RW, 22, INK);
txt('ALSO TODAY', RX + 10, L0 + 26, 3, CREAM);

const IW = RW - 20;
icon(LEAD.icon, RX + 10, L0 + 52, IW, 104);

const RAIL_LINES = ['TWO MORE SHIPS', 'TURNED BACK', 'OFF IT.', 'IRAN OPENS THE', 'ECO SUMMIT IN', 'TEHRAN, SAYS'];
let ry = L0 + 168;
box(RX + 10, ry - 6, 60, 3, LEAD.accent);
ry += 8;
for (const line of RAIL_LINES) {
  txt(line, RX + 10, ry, 3, INK2);
  ry += 3 * 9;
}

// ------------------------------------------------------------------ two wide story blocks

function wideBlock(story: Story, x: number, y: number, w: number, h: number) {
  box(x, y, w, h, PAPER);
  frame(x, y, w, h, 3, INK);
  box(x, y, w, 4, story.accent);
  const tag = chip(x + 14, y + 14, story.tag, 4, INK, CREAM, 6, 0.1);
  const iw = 54;
  icon(story.icon, x + w - iw - 12, y + 12, iw, 54);
  let hy = y + 14 + tag.h + 8;
  for (const line of wrap(story.head, 5, w - 32)) {
    txt(line, x + 14, hy, 5, INK);
    hy += 5 * 8;
  }
  hy += 6;
  box(x + 14, hy, 90, 3, story.accent);
  hy += 10;
  for (const line of wrap(story.body, 3, w - 32)) {
    txt(line, x + 14, hy, 3, INK2);
    hy += 3 * 8;
  }
}

function narrowBlock(story: Story, x: number, y: number, w: number, h: number) {
  box(x, y, w, h, PAPER);
  frame(x, y, w, h, 3, INK);
  box(x, y, w, 4, story.accent);
  const tag = chip(x + 10, y + 12, story.tag, 3, INK, CREAM, 5, 0.08);
  const iw = 40;
  icon(story.icon, x + w - iw - 8, y + 10, iw, 40);
  let hy = y + 12 + tag.h + 6;
  for (const line of wrap(story.head, 4, w - 16)) {
    txt(line, x + 10, hy, 4, INK);
    hy += 4 * 8;
  }
  hy += 6;
  box(x + 10, hy, 36, 3, story.accent);
  hy += 10;
  for (const line of wrap(story.body, 3, w - 16)) {
    txt(line, x + 10, hy, 3, INK2);
    hy += 3 * 8;
  }
}

const ROW_A_Y = 590;
const ROW_A_H = 190;
const AW = (INNER - 16) / 2;
for (let i = 0; i < WIDE.length; i += 1) wideBlock(WIDE[i]!, M + i * (AW + 16), ROW_A_Y, AW, ROW_A_H);

const ROW_B_Y = 784;
const ROW_B_H = 176;
const GAP = 12;
const NW = (INNER - GAP * (NARROW.length - 1)) / NARROW.length;
for (let i = 0; i < NARROW.length; i += 1) narrowBlock(NARROW[i]!, M + i * (NW + GAP), ROW_B_Y, NW, ROW_B_H);

// ------------------------------------------------------------------ ticker

const T0 = 970;
const T1 = 1024;
box(0, T0, W, T1 - T0, INK);
box(0, T0, W, 3, RED);
txt('MORE NEWS', M, T0 + 6, 3, RED);
const TI = M + 170;
const TI_STEP = (W - M - TI) / TICKER.length;
for (let i = 0; i < TICKER.length; i += 1) {
  txt(TICKER[i]!, TI + i * TI_STEP, T0 + 6, 3, CREAM);
}
txt('REPORTS: WIRE AP REUTERS AL JAZEERA', W / 2, T0 + 30, 3, MUTED, 'center');

// ------------------------------------------------------------------ output

const out = join(process.env.MAKEFUN_OUTPUT_DIR ?? '/output', 'entry.png');
mkdirSync(process.env.MAKEFUN_OUTPUT_DIR ?? '/output', { recursive: true });
writeFileSync(out, encodePng(r.buf, W, H));

const bytes = statSync(out).size;
console.log(`entry.png ${bytes} bytes, ${W}x${H}`);
if (bytes > 1048576) console.error(`entry.png over the 1 MiB cap by ${bytes - 1048576} bytes`);