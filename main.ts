// news-image-20261206 — "The World in One Day"
// Sums up Sunday 6 December 2026 in one fully procedural 1024x1024 PNG.
// Node 22 stdlib only (node:fs, node:zlib, node:crypto). No network, no
// randomness, no borrowed images: every pixel is drawn by this file.
// Stories (all happened, or were first reported, on 6 Dec 2026):
//  1. U.S. military executes Fort Hood gunman Nidal Hasan by firing squad
//     — first U.S. military execution in 65 years.
//  2. Expressway tunnel fire in eastern China kills 26.
//  3. Militant attack on a gold mine in Balochistan, Pakistan: 8 killed.
//  4. Saudi-led coalition strikes Houthis as they threaten Riyadh.
//  5. Israel: Gadi Eisenkot faces a midnight deadline to form a government.
//  6. The Gambia counts votes; Barrow seeks a third term (footer).
// Footer also notes: UK spy chief on 600,000 Russian troops killed in
// Ukraine; Trump names Mike Waltz press secretary.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { createHash } from "node:crypto";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
const PAPER = [246, 241, 227];
const INK = [20, 20, 20];
const NAVY = [27, 42, 74];
const NAVY_D = [18, 30, 56];
const RED = [179, 39, 30];
const RED_D = [140, 28, 22];
const GOLD = [201, 162, 39];
const SKY = [176, 205, 224];
const SKY_D = [140, 178, 205];
const WALL = [74, 66, 60];
const FLAME1 = [240, 120, 20];
const FLAME2 = [250, 190, 40];
const FLAME3 = [255, 230, 120];
const SMOKE = [120, 118, 112];
const GREEN = [46, 110, 68];
const BROWN = [122, 84, 52];
const BROWN_D = [88, 60, 36];
const GREY = [90, 90, 88];
const WHITE = [255, 255, 255];
const CREAM = [232, 222, 196];

// ---------------------------------------------------------------- canvas
const px = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  px[i * 3] = PAPER[0];
  px[i * 3 + 1] = PAPER[1];
  px[i * 3 + 2] = PAPER[2];
}

function setPx(x: number, y: number, c: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 3;
  px[o] = c[0];
  px[o + 1] = c[1];
  px[o + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: number[]): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const o = (yy * W + xx) * 3;
      px[o] = c[0];
      px[o + 1] = c[1];
      px[o + 2] = c[2];
    }
  }
}

function hline(x: number, y: number, w: number, c: number[]): void {
  fillRect(x, y, w, 1, c);
}

function vline(x: number, y: number, h: number, c: number[]): void {
  fillRect(x, y, 1, h, c);
}

// Bresenham line, thickness t (square brush).
function line(x0: number, y0: number, x1: number, y1: number, c: number[], t = 1): void {
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  const r = Math.floor(t / 2);
  for (;;) {
    fillRect(x - r, y - r, t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function circle(cx: number, cy: number, r: number, c: number[]): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) setPx(cx + x, cy + y, c);
  }
}

function ring(cx: number, cy: number, r: number, t: number, c: number[]): void {
  for (let a = 0; a < 360; a += 1) {
    const rad = (a * Math.PI) / 180;
    for (let k = 0; k < t; k++) {
      setPx(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
    }
  }
}

// Filled triangle via scanline interpolation.
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[]): void {
  const minY = Math.max(0, Math.min(y0, y1, y2));
  const maxY = Math.min(H - 1, Math.max(y0, y1, y2));
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges: [number, number, number, number][] = [
      [x0, y0, x1, y1],
      [x1, y1, x2, y2],
      [x2, y2, x0, y0],
    ];
    for (const [ax, ay, bx, by] of edges) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) {
        xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
      }
    }
    if (xs.length >= 2) {
      const a = Math.min(...xs);
      const b = Math.max(...xs);
      for (let x = Math.max(0, Math.ceil(a)); x <= Math.min(W - 1, Math.floor(b)); x++) setPx(x, y, c);
    }
  }
}

function roundedRect(x: number, y: number, w: number, h: number, r: number, c: number[]): void {
  fillRect(x + r, y, w - 2 * r, h, c);
  fillRect(x, y + r, w, h - 2 * r, c);
  circle(x + r, y + r, r, c);
  circle(x + w - r - 1, y + r, r, c);
  circle(x + r, y + h - r - 1, r, c);
  circle(x + w - r - 1, y + h - r - 1, r, c);
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows of 5 bits, '#' = on.
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "\u2022": ["00000", "00000", "01100", "01100", "01100", "00000", "00000"],
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(s: string, x: number, y: number, scale: number, c: number[]): void {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch] ?? FONT["?"];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "1") fillRect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentered(s: string, cx: number, y: number, scale: number, c: number[]): void {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}

// Word-wrap a string into lines that fit maxW (in px) at the given scale.
function wrap(s: string, scale: number, maxW: number): string[] {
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

function drawPara(s: string, x: number, y: number, scale: number, maxW: number, c: number[], lh: number): number {
  const lines = wrap(s, scale, maxW);
  for (let i = 0; i < lines.length; i++) drawText(lines[i], x, y + i * lh, scale, c);
  return y + lines.length * lh;
}

// ---------------------------------------------------------------- scenes
function drawFlag(x: number, y: number, w: number, h: number): void {
  // Simplified U.S. flag: 7 stripes + blue canton with star dots.
  const stripeH = Math.floor(h / 7);
  for (let i = 0; i < 7; i++) {
    fillRect(x, y + i * stripeH, w, stripeH, i % 2 === 0 ? RED : WHITE);
  }
  const cw = Math.floor(w * 0.4);
  const ch = stripeH * 4;
  fillRect(x, y, cw, ch, NAVY);
  for (let r = 0; r < 4; r++) {
    for (let cIdx = 0; cIdx < 5; cIdx++) {
      circle(x + 6 + cIdx * 10, y + 5 + r * 8, 2, WHITE);
    }
  }
  // pole
  fillRect(x - 3, y - 8, 4, h + 8, BROWN_D);
  circle(x - 1, y - 10, 4, GOLD);
}

function drawSoldier(x: number, y: number, s: number, c: number[]): void {
  // Bold silhouette rifleman, facing right, rifle raised. s = height in px.
  const u = s / 100;
  circle(x, Math.round(y - 88 * u), Math.round(13 * u), c); // head
  fillRect(Math.round(x - 11 * u), Math.round(y - 76 * u), Math.round(22 * u), Math.round(34 * u), c); // torso
  fillRect(Math.round(x - 11 * u), Math.round(y - 42 * u), Math.round(10 * u), Math.round(42 * u), c); // back leg
  fillRect(Math.round(x + 1 * u), Math.round(y - 42 * u), Math.round(10 * u), Math.round(42 * u), c); // front leg
  line(x + 4 * u, y - 66 * u, x + 30 * u, y - 82 * u, c, Math.max(3, Math.round(6 * u))); // arm + rifle
  line(x + 30 * u, y - 82 * u, x + 48 * u, y - 76 * u, c, Math.max(3, Math.round(5 * u))); // barrel
}

function drawFlame(x: number, y: number, s: number): void {
  // Layered flame tongues.
  tri(x - 16 * s, y, x, y - 46 * s, x + 16 * s, y, FLAME1);
  tri(x - 10 * s, y, x + 2 * s, y - 34 * s, x + 12 * s, y, FLAME2);
  tri(x - 5 * s, y, x, y - 20 * s, x + 6 * s, y, FLAME3);
}

function drawMissile(x: number, y: number, angleDeg: number, s: number): void {
  const a = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const pxn = -dy;
  const pyn = dx;
  const L = 46 * s;
  const Wd = 7 * s;
  const tipX = x + dx * L;
  const tipY = y + dy * L;
  const b1x = x + pxn * Wd;
  const b1y = y + pyn * Wd;
  const b2x = x - pxn * Wd;
  const b2y = y - pyn * Wd;
  tri(tipX, tipY, b1x, b1y, b2x, b2y, INK);
  tri(b1x, b1y, x - dx * 10 * s + pxn * 12 * s, y - dy * 10 * s + pyn * 12 * s, x - dx * 6 * s, y - dy * 6 * s, RED);
  tri(b2x, b2y, x - dx * 10 * s - pxn * 12 * s, y - dy * 10 * s - pyn * 12 * s, x - dx * 6 * s, y - dy * 6 * s, RED);
  circle(Math.round(x - dx * 12 * s), Math.round(y - dy * 12 * s), Math.round(6 * s), FLAME2);
}

// ---------------------------------------------------------------- layout
// Masthead
fillRect(0, 0, W, 118, NAVY);
fillRect(0, 118, W, 6, RED);
drawTextCentered("SUNDAY 6 DECEMBER 2026", 512, 22, 6, WHITE);
drawTextCentered("THE WORLD IN ONE DAY", 512, 74, 3, GOLD);
drawText("NO. 340", 28, 30, 2, GOLD);

// Lead story ---------------------------------------------------------------
const LEAD_Y = 140;
drawText("UNITED STATES  \u2022  FORT HOOD, TEXAS", 28, LEAD_Y, 2, RED);
drawText("U.S. EXECUTES", 28, LEAD_Y + 30, 5, INK);
drawText("FORT HOOD", 28, LEAD_Y + 70, 5, INK);
drawText("GUNMAN", 28, LEAD_Y + 110, 5, INK);
drawPara(
  "Firing squad ends a 17-year wait. The first U.S. military execution in 65 years.",
  28, LEAD_Y + 168, 2, 500, INK, 22,
);
drawText("Nidal Hasan, convicted of the 2009", 28, LEAD_Y + 240, 2, GREY);
drawText("shooting that killed 13, was put to", 28, LEAD_Y + 262, 2, GREY);
drawText("death on Saturday at Fort Hood.", 28, LEAD_Y + 284, 2, GREY);

// Lead illustration: flag + firing squad against a wall (x 580..996, y 140..452)
fillRect(580, 140, 416, 312, SKY);
circle(920, 190, 34, FLAME3);
fillRect(580, 352, 416, 100, WALL);
for (let i = 0; i < 7; i++) hline(580, 368 + i * 12, 416, [64, 57, 51]);
drawFlag(620, 168, 150, 84);
drawSoldier(660, 448, 118, INK);
drawSoldier(790, 448, 118, INK);
drawSoldier(920, 448, 118, INK);
fillRect(580, 448, 416, 4, INK);
drawText("THE FIRING SQUAD AT FORT HOOD", 592, 146, 2, NAVY);

// Divider under lead
fillRect(28, 470, 968, 3, INK);
fillRect(28, 478, 968, 1, INK);

// Grid of four stories -----------------------------------------------------
const GY = 496;
const GH = 208;
const GW = 476;
const GX = [28, 520];

function gridCell(cx: number, cy: number, kicker: string, head: string, sub: string, drawArt: () => void): void {
  fillRect(cx, cy, GW, GH, CREAM);
  fillRect(cx, cy, GW, 4, RED);
  // art panel on the left
  fillRect(cx + 12, cy + 16, 168, 176, WHITE);
  drawArt();
  drawText(kicker, cx + 196, cy + 22, 2, RED);
  const after = drawPara(head, cx + 196, cy + 48, 3, GW - 212, INK, 30);
  drawPara(sub, cx + 196, after + 8, 2, GW - 212, GREY, 20);
}

// 1. China tunnel fire
gridCell(GX[0], GY, "CHINA", "TUNNEL FIRE KILLS 26", "Blaze in an expressway tunnel in the east traps drivers.", () => {
  const ax = GX[0] + 12;
  const ay = GY + 16;
  fillRect(ax, ay, 168, 176, NAVY_D);
  // tunnel mouth with fire glow
  fillRect(ax + 24, ay + 60, 120, 116, [30, 30, 34]);
  tri(ax + 24, ay + 60, ax + 84, ay + 20, ax + 144, ay + 60, [30, 30, 34]);
  fillRect(ax + 40, ay + 110, 88, 66, FLAME1);
  fillRect(ax + 52, ay + 126, 64, 50, FLAME2);
  // road
  fillRect(ax + 24, ay + 140, 120, 36, GREY);
  line(ax + 84, ay + 140, ax + 84, ay + 176, FLAME3, 3);
  drawFlame(ax + 58, ay + 152, 1.7);
  drawFlame(ax + 110, ay + 154, 1.5);
  // smoke rising from the arch
  circle(ax + 48, ay + 16, 8, SMOKE);
  circle(ax + 84, ay + 6, 11, SMOKE);
  circle(ax + 120, ay + 16, 8, SMOKE);
});

// 2. Pakistan mine attack
gridCell(GX[1], GY, "PAKISTAN", "8 KILLED IN MINE ATTACK", "Gunmen hit a gold mine camp in Balochistan; hostages die.", () => {
  const ax = GX[1] + 12;
  const ay = GY + 16;
  fillRect(ax, ay, 168, 176, SKY);
  tri(ax, ay + 176, ax + 84, ay + 40, ax + 168, ay + 176, BROWN);
  tri(ax + 30, ay + 176, ax + 110, ay + 90, ax + 150, ay + 176, BROWN_D);
  circle(ax + 140, ay + 30, 18, FLAME3);
  // mine entrance
  fillRect(ax + 58, ay + 128, 52, 48, [28, 24, 20]);
  tri(ax + 58, ay + 128, ax + 84, ay + 108, ax + 110, ay + 128, [28, 24, 20]);
  // headframe (A-frame tower with wheel)
  line(ax + 128, ay + 176, ax + 140, ay + 96, INK, 6);
  line(ax + 152, ay + 176, ax + 140, ay + 96, INK, 6);
  line(ax + 132, ay + 140, ax + 148, ay + 140, INK, 4);
  circle(ax + 140, ay + 92, 10, INK);
  circle(ax + 140, ay + 92, 4, FLAME3);
  fillRect(ax, ay + 168, 168, 8, GREEN);
});

// 3. Saudi / Houthis
gridCell(GX[0], GY + GH + 16, "YEMEN  \u2022  SAUDI ARABIA", "SAUDI STRIKES BACK AT HOUTHIS", "Coalition hits back after threats to ports and the capital.", () => {
  const ax = GX[0] + 12;
  const ay = GY + GH + 16 + 16;
  fillRect(ax, ay, 168, 176, NAVY);
  // dashed arc
  for (let t = 0; t <= 20; t++) {
    const a = Math.PI * (0.15 + (0.7 * t) / 20);
    circle(ax + 14 + Math.round(140 * t / 20), ay + 150 - Math.round(90 * Math.sin(a)), 3, FLAME3);
  }
  drawMissile(ax + 40, ay + 130, -38, 1.6);
  drawMissile(ax + 118, ay + 60, -58, 1.3);
  // skyline
  fillRect(ax, ay + 150, 168, 26, NAVY_D);
  fillRect(ax + 10, ay + 128, 18, 48, NAVY_D);
  fillRect(ax + 40, ay + 118, 14, 58, NAVY_D);
  fillRect(ax + 120, ay + 132, 22, 44, NAVY_D);
  fillRect(ax + 148, ay + 140, 12, 36, NAVY_D);
});

// 4. Israel deadline
gridCell(GX[1], GY + GH + 16, "ISRAEL", "EISENKOT FACES MIDNIGHT DEADLINE", "Must tell the president he can form a government.", () => {
  const ax = GX[1] + 12;
  const ay = GY + GH + 16 + 16;
  fillRect(ax, ay, 168, 176, CREAM);
  // big clock
  circle(ax + 84, ay + 82, 62, WHITE);
  ring(ax + 84, ay + 82, 62, 5, INK);
  for (let k = 0; k < 12; k++) {
    const a = (k * 30 * Math.PI) / 180;
    const r1 = k % 3 === 0 ? 50 : 55;
    line(
      ax + 84 + Math.round(r1 * Math.sin(a)), ay + 82 - Math.round(r1 * Math.cos(a)),
      ax + 84 + Math.round(58 * Math.sin(a)), ay + 82 - Math.round(58 * Math.cos(a)),
      INK, 3,
    );
  }
  // hands at midnight
  line(ax + 84, ay + 82, ax + 84, ay + 82 - 40, INK, 5);
  line(ax + 84, ay + 82, ax + 84, ay + 82 - 28, RED, 5);
  circle(ax + 84, ay + 82, 5, INK);
  drawText("MIDNIGHT", ax + 40, ay + 156, 2, RED);
});

// Footer -------------------------------------------------------------------
const FY = 948;
fillRect(0, FY, W, 76, NAVY);
drawTextCentered("ALSO TODAY", 512, FY + 10, 2, GOLD);
drawTextCentered("GAMBIA COUNTS VOTES AS BARROW SEEKS A THIRD TERM", 512, FY + 30, 2, WHITE);
drawTextCentered("UK SPY CHIEF: 600K RUSSIAN TROOPS KILLED  \u2022  TRUMP NAMES WALTZ PRESS SECRETARY", 512, FY + 52, 2, WHITE);

// ---------------------------------------------------------------- PNG encode
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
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

const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 3 + 1)] = 0; // filter: none
  raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (W * 3 + 1) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // colour type RGB
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const outPath = `${outDir}/entry.png`;
writeFileSync(outPath, png);
const hash = createHash("sha256").update(png).digest("hex");
console.log(`wrote ${outPath} (${png.length} bytes) sha256=${hash}`);
