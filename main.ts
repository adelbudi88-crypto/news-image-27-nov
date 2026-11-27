// THE WORLD IN ONE PAGE — Friday 27 November 2026.
// A make.fun news-image entry: draws one 1024x1024 newspaper front page
// from the day's verified news, using only the Node standard library.
// No network, no files read, no clock, no randomness: two runs write
// byte-identical PNGs.
//
// Run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

// ---------------------------------------------------------------- canvas
const W = 1024;
const H = 1024;
const img = Buffer.alloc(W * H * 3);

const PAPER = [246, 239, 220];
const PAPER_DIM = [232, 222, 198];
const INK = [22, 19, 15];
const RED = [168, 30, 35];
const DARK = [28, 26, 23];
const SAGE = [122, 136, 108];
const SAGE_DK = [96, 110, 84];
const SKY_DUSK = [46, 52, 64];
const SKY_STORM = [36, 49, 61];
const SEA = [38, 66, 84];
const SAND = [214, 196, 150];
const ORANGE = [224, 122, 38];
const YELLOW = [240, 200, 80];
const GREY = [120, 116, 108];
const WHITE = [250, 248, 242];

function px(x: number, y: number, c: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: number[]): void {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w));
  const y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2];
    }
  }
}
function hline(x: number, y: number, w: number, c: number[], t = 1): void {
  fillRect(x, y, w, t, c);
}
function vline(x: number, y: number, h: number, c: number[], t = 1): void {
  fillRect(x, y, t, h, c);
}
function strokeRect(x: number, y: number, w: number, h: number, c: number[], t = 1): void {
  hline(x, y, w, c, t); hline(x, y + h - t, w, c, t);
  vline(x, y, h, c, t); vline(x + w - t, y, h, c, t);
}
function line(x0: number, y0: number, x1: number, y1: number, c: number[]): void {
  let dx = Math.abs(x1 - x0);
  let dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    px(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}
function fillCircle(cx: number, cy: number, r: number, c: number[]): void {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r) px(cx + x, cy + y, c);
    }
  }
}
function fillPoly(pts: Array<[number, number]>, c: number[]): void {
  let minY = H;
  let maxY = 0;
  for (const [, y] of pts) { if (y < minY) minY = y; if (y > maxY) maxY = y; }
  for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(H - 1, Math.ceil(maxY)); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
        xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      fillRect(Math.round(xs[k]), y, Math.round(xs[k + 1]) - Math.round(xs[k]), 1, c);
    }
  }
}
function star(cx: number, cy: number, r: number, c: number[]): void {
  // 8-point burst: two crossed diamonds.
  fillPoly([[cx, cy - r], [cx + r * 0.28, cy - r * 0.28], [cx + r, cy], [cx + r * 0.28, cy + r * 0.28], [cx, cy + r], [cx - r * 0.28, cy + r * 0.28], [cx - r, cy], [cx - r * 0.28, cy - r * 0.28]], c);
  fillPoly([[cx - r * 0.7, cy - r * 0.7], [cx + r * 0.7, cy - r * 0.7], [cx + r * 0.7, cy + r * 0.7], [cx - r * 0.7, cy + r * 0.7]], c);
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows, each a 5-bit number (bit 4 = leftmost pixel).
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
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ';': [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '"': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
  '-': [0, 0, 0, 0x0e, 0, 0, 0],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '/': [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '%': [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  '+': [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '*': [0, 0x04, 0x15, 0x0e, 0x15, 0x04, 0],
  '[': [0x0e, 0x08, 0x08, 0x08, 0x08, 0x08, 0x0e],
  ']': [0x0e, 0x02, 0x02, 0x02, 0x02, 0x02, 0x0e],
};

function textW(s: string, sc: number): number {
  return s.length * 6 * sc;
}
function drawText(x: number, y: number, s: string, sc: number, c: number[], bold = false): number {
  const t = s.toUpperCase();
  let cx = x;
  for (const ch of t) {
    const g = FONT[ch] ?? FONT[' '];
    for (let r = 0; r < 7; r++) {
      const row = g[r];
      for (let col = 0; col < 5; col++) {
        if ((row >> (4 - col)) & 1) {
          fillRect(cx + col * sc, y + r * sc, sc, sc, c);
          if (bold && sc >= 2) fillRect(cx + col * sc + 1, y + r * sc, sc, sc, c);
        }
      }
    }
    cx += 6 * sc;
  }
  return cx;
}
function drawTextC(cx: number, y: number, s: string, sc: number, c: number[], bold = false): void {
  drawText(cx - Math.floor(textW(s, sc) / 2), y, s, sc, c, bold);
}
function wrap(s: string, maxW: number, sc: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const cand = cur ? cur + ' ' + w : w;
    if (textW(cand, sc) <= maxW) {
      cur = cand;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawWrapped(x: number, y: number, s: string, sc: number, c: number[], maxW: number, lh: number, maxLines = 99, bold = false): number {
  const lines = wrap(s, maxW, sc).slice(0, maxLines);
  for (let i = 0; i < lines.length; i++) drawText(x, y + i * lh, lines[i], sc, c, bold);
  return y + lines.length * lh;
}
function labelBar(y: number, text: string): void {
  fillRect(16, y, 992, 18, DARK);
  drawText(24, y + 2, text, 2, PAPER, true);
}

// ---------------------------------------------------------------- the news
// All 50 stories were first reported on Friday 27 November 2026 (in some
// time zone) and verified live against AP / Reuters / BBC / NYT / NDTV /
// Times of India / Newstalk ZB / Mint / Guardian on the morning of 27 Nov.
const UTC_ITEMS: Array<[string, string]> = [
  ['00:03', 'EBOLA TOPS 12,000'],
  ['00:03', 'NEPAL: 4,000 DEAD'],
  ['00:03', 'BELGIUM SAT PLANT'],
  ['05:04', 'AP: RODGERS CUT'],
  ['10:00', 'BLACK FRIDAY OPENS'],
  ['00-24', '50 STORIES, 20+ PLACES'],
];
const NUMBERS: Array<[string, string, string]> = [
  ['2', 'ITALIANS KILLED', 'KUWAIT DRONE'],
  ['10', 'KILLED IN GAZA', '27 NOV'],
  ['12,000+', 'EBOLA CASES', 'CONGO'],
  ['4,000', 'LANDSLIDE DEAD', 'NEPAL'],
  ['7,000T', 'DIESEL TANKER', 'OFF IBIZA'],
  ['800,000+', 'WITHOUT POWER', 'US STORM'],
  ['1,000+', 'FLIGHTS HIT', 'US TRAVEL'],
  ['67/131', 'NZ COALITION', 'SEATS'],
];
type Lead = { kicker: string; head: string; stand: string; tag: string; pic: number };
const LEADS: Lead[] = [
  {
    kicker: 'KUWAIT - DRONE STRIKE',
    head: 'DRONE KILLS 2 IN KUWAIT',
    stand: 'KUWAIT SAYS IT DOWNED THE DRONE; IRAN DENIES ANY ROLE.',
    tag: 'CONFIRMED - NYT / BBC / NDTV',
    pic: 0,
  },
  {
    kicker: 'GAZA - CEASEFIRE STRAIN',
    head: '10 DIE IN GAZA; HAMAS WEIGHS',
    stand: 'HAMAS WEIGHS REPLY AS STRIKES GO ON; 16 PUPILS DEAD IN NOVEMBER.',
    tag: 'REPORTED - REUTERS / GUARDIAN',
    pic: 1,
  },
  {
    kicker: 'USA - THANKSGIVING STORM',
    head: 'STORM STRANDS THANKSGIVING USA',
    stand: '800,000+ DARK; 1,000+ FLIGHTS HIT; 56-MPH GUSTS LASH EAST COAST.',
    tag: 'CONFIRMED - AP / BBC',
    pic: 2,
  },
];
type Pic = { icon: string; head: string; tag: string };
const PICS: Pic[] = [
  { icon: 'ship', head: 'TANKER CAPSIZES OFF IBIZA; 1 DEAD', tag: 'BBC' },
  { icon: 'virus', head: 'EBOLA PASSES 12,000 IN CONGO', tag: 'BRIEFING' },
  { icon: 'mountain', head: 'NEPAL: 4,000 LANDSLIDE DEAD', tag: 'BRIEFING' },
  { icon: 'arrow', head: 'UK NET MIGRATION LOWEST SINCE 1997', tag: 'NYT' },
  { icon: 'gavel', head: 'DEPARDIEU TO FACE 2018 RAPE TRIAL', tag: 'BBC' },
  { icon: 'chess', head: 'GUKESH-SINDAROV DRAW GAME 3', tag: 'INDIA TODAY' },
  { icon: 'ball', head: 'STEELERS CUT RODGERS', tag: 'AP' },
  { icon: 'ballot', head: 'NZ: COALITION WINS 67 OF 131', tag: 'NEWSTALK ZB' },
  { icon: 'satellite', head: 'BELGIUM OPENS BIG SATELLITE PLANT', tag: 'BRIEFING' },
  { icon: 'chart', head: "TRUMP PROBES 'FAKE' GDP DATA", tag: 'MINT' },
  { icon: 'flame', head: 'BANGKOK REFINERY BLAST HURTS 9', tag: 'BBC' },
  { icon: 'bag', head: 'BLACK FRIDAY: ESSENTIALS WIN', tag: 'SALESFORCE' },
];
type Brief = { text: string; tag: string };
const BRIEFS: Brief[] = [
  { text: 'VIETNAM CHASES US TRADE DEAL', tag: 'BRIEFING' },
  { text: 'EU SPLIT ON UKRAINE AID; 45BN LOAN', tag: 'REUTERS' },
  { text: 'BBC APPEALS IN TRUMP CASE', tag: 'BRIEFING' },
  { text: 'BATUMI GAME HALTED IN FAN CLASH', tag: 'BRIEFING' },
  { text: 'SINGAPORE TRIALS CLEAN FUEL', tag: 'BRIEFING' },
  { text: 'INDIA TOP COURT: PMLA BENCH RULE', tag: 'TOI' },
  { text: 'INDIA TOP COURT VOIDS ANAND RELEASE', tag: 'TOI' },
  { text: 'INDIA OKAYS RS11,000CR FACTORY PLAN', tag: 'AIR' },
  { text: 'MUSK: 2 SPACEX SHARES PER CHILD', tag: 'THE HINDU' },
  { text: 'CHINA DRONES RESHAPE ASIA ARMIES', tag: 'MINT' },
  { text: 'BANGLADESH SPEAKER ON 1971', tag: 'INDIA TODAY' },
  { text: '16 SCHOOLCHILDREN DEAD IN GAZA', tag: 'GUARDIAN' },
  { text: '300+ RUSSIANS KILLED IN MALI', tag: 'GUARDIAN' },
  { text: 'FRANCE FACES PRESIDENTIAL VOTE MESS', tag: 'BBC' },
  { text: '400,000-GUEST WEDDING IN INDIA', tag: 'AL JAZEERA' },
  { text: 'JUDGE: FCC VIOLATED ABC FREE SPEECH', tag: 'NPR' },
  { text: 'UK TRAIN KNIFEMAN GUILTY, 14 BIDS', tag: 'BBC' },
  { text: 'PREGNANT US INMATE ESCAPES IN VAN', tag: 'BBC' },
  { text: 'MAN AND DOG ESCAPE OREGON KING TIDE', tag: 'BBC' },
  { text: 'US STORM TEARS ROOFS, FLOODS STREETS', tag: 'BBC' },
  { text: 'BANFF WARNS OF THIN ICE AFTER DEATH', tag: 'BBC' },
  { text: 'IRAN DEATH-ROW WOMEN PLEAD FOR LIVES', tag: 'BBC' },
  { text: 'SPAIN ELECTION: WHAT IS AT STAKE', tag: 'BBC' },
  { text: 'HONG KONG BLAZE TOLL: 168 DEAD', tag: 'BBC' },
  { text: 'ALASKA AIRDROPS TURKEYS', tag: 'BBC' },
  { text: 'CHEAP HIV JAB REACHES AFRICA', tag: 'BBC' },
  { text: 'UK CALLS UP RESERVISTS', tag: 'BBC' },
  { text: 'MYANMAR DEFIES PARTS OF ICJ RULING', tag: 'BBC' },
  { text: 'BARRETT TO CAPTAIN ALL BLACKS', tag: 'NEWSTALK ZB' },
  { text: 'KIBORI TIED 2ND AT AUSTRALIAN PGA', tag: 'NEWSTALK ZB' },
  { text: 'INDIA-NZ TEST IN CHRISTCHURCH', tag: 'NEWSTALK ZB' },
  { text: 'FERRARI SETS HAMILTON TARGET', tag: 'BRIEFING' },
  { text: 'CIA WATERBOARDING: MORE VICTIMS', tag: 'BRIEFING' },
  { text: 'US GROUNDS DCA FLIGHTS IN STORM', tag: 'BRIEFING' },
  { text: 'CAIRO TANKER BLAZE ENGULFS CARS', tag: 'BRIEFING' },
];
// Map dots: [lon, lat, label, label dx, label dy]
const DOTS: Array<[number, number, string, number, number]> = [
  [-74, 40.7, 'NEW YORK', -52, -10],
  [-0.1, 51.5, 'LONDON', -44, -10],
  [30.5, 50.5, 'KYIV', 10, -12],
  [1.4, 39, 'IBIZA', -30, 12],
  [34.5, 31.5, 'GAZA', -14, 13],
  [47.5, 29, 'KUWAIT', 10, -4],
  [15, -4, 'CONGO', 10, -4],
  [85, 27.7, 'NEPAL', -8, -12],
  [77, 28.6, 'DELHI', -34, 13],
  [104, 1.35, 'SINGAPORE', -66, 12],
  [151, -34, 'SYDNEY', -44, 12],
  [174.8, -41.3, 'WELLINGTON', -70, -12],
];
const DATECHECK_A = [
  "MACY'S PARADE TO SAT 28 NOV 08:30 ET - 1ST WEATHER DELAY, NOT 'STEPS OFF'",
  'US TARIFFS ON CHINA/EU/BRAZIL - WED 25 NOV - NOT TODAY.',
  'US ARMY IOWA LEAD-AZIDE BLAST - WED 25 NOV - NOT TODAY.',
];
const DATECHECK_B = [
  'KREMLIN: UKRAINE WIDENING WAR - THU 26 NOV - NOT TODAY.',
  "EU LEADERS' UKRAINE BUDGET TALKS - THU 26 NOV - NOT TODAY.",
  'RSF DRONE STRIKES, BLUE NILE, 19 DEAD - 25 NOV - NOT TODAY.',
];

// ---------------------------------------------------------------- pictograms
function picKuwait(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SKY_DUSK);
  fillRect(x, y + h - 26, w, 26, SEA);
  fillRect(x, y + h - 12, w, 12, SAND);
  // skyline
  fillRect(x + 12, y + h - 52, 26, 26, DARK);
  fillRect(x + 46, y + h - 62, 20, 36, DARK);
  fillRect(x + 74, y + h - 46, 30, 20, DARK);
  fillRect(x + 250, y + h - 58, 22, 32, DARK);
  fillRect(x + 280, y + h - 44, 28, 18, DARK);
  // drone
  const dx = x + 190;
  const dy = y + 30;
  fillRect(dx - 16, dy - 3, 32, 6, INK);
  fillRect(dx - 3, dy - 10, 6, 20, INK);
  fillRect(dx - 26, dy - 12, 18, 2, WHITE);
  fillRect(dx + 8, dy - 12, 18, 2, WHITE);
  fillRect(dx - 26, dy + 10, 18, 2, WHITE);
  fillRect(dx + 8, dy + 10, 18, 2, WHITE);
  fillCircle(dx - 26, dy - 12, 2, WHITE);
  fillCircle(dx + 26, dy - 12, 2, WHITE);
  // explosion burst over the gulf
  star(x + 262, y + 34, 16, ORANGE);
  star(x + 262, y + 34, 9, YELLOW);
  fillCircle(x + 262, y + 34, 4, WHITE);
  // tracer
  line(x + 210, y + 30, x + 248, y + 32, ORANGE);
}
function picGaza(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [58, 47, 42]);
  // skyline silhouettes (heights scaled to panel height)
  const hs = [34, 52, 28, 62, 40, 48, 30, 56, 36, 44].map((v) => Math.round((v * h) / 80));
  const ground = Math.round((18 * h) / 80);
  let bx = x + 8;
  for (let i = 0; i < hs.length; i++) {
    fillRect(bx, y + h - ground - hs[i], 26, hs[i] + ground, DARK);
    bx += 31;
  }
  // lit windows
  for (let i = 0; i < 26; i++) {
    const wx = x + 14 + ((i * 37) % (w - 28));
    const wy = y + 10 + ((i * 23) % (h - 34));
    fillRect(wx, wy, 3, 3, YELLOW);
  }
  // smoke columns
  fillRect(x + 60, y + 5, 8, 32, GREY);
  fillRect(x + 66, y + 2, 12, 8, GREY);
  fillRect(x + 220, y + 8, 8, 28, GREY);
  fillRect(x + 226, y + 5, 12, 8, GREY);
  // red glows
  fillCircle(x + 120, y + h - 24, 7, RED);
  fillCircle(x + 250, y + h - 28, 6, ORANGE);
  // ground
  fillRect(x, y + h - ground, w, ground, INK);
}
function picStorm(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SKY_STORM);
  // skyline (heights scaled to panel height)
  const hs = [58, 74, 44, 64, 52, 40].map((v) => Math.round((v * h) / 80));
  const xs = [14, 52, 84, 126, 250, 286];
  const ws = [30, 24, 34, 26, 28, 24];
  for (let i = 0; i < hs.length; i++) fillRect(x + xs[i], y + h - hs[i], ws[i], hs[i], DARK);
  fillRect(x + 60, y + h - hs[1] - 4, 8, 4, DARK);
  // lit windows
  for (let i = 0; i < 22; i++) {
    const wx = x + 18 + ((i * 41) % (w - 36));
    const wy = y + 6 + ((i * 17) % Math.max(10, h - 24));
    fillRect(wx, wy, 3, 3, YELLOW);
  }
  // rain (diagonal)
  for (let i = 0; i < 26; i++) {
    const rx = x + 8 + ((i * 53) % (w - 16));
    const ry = y + 4 + ((i * 29) % Math.max(10, h - 24));
    line(rx, ry, rx - 5, ry + 12, [170, 190, 205]);
  }
  // lightning
  const lx = x + 190;
  line(lx, y + 3, lx - 8, y + 18, YELLOW);
  line(lx - 8, y + 18, lx + 2, y + 18, YELLOW);
  line(lx + 2, y + 18, lx - 10, y + 35, YELLOW);
  // wind streaks
  line(x + 150, y + 12, x + 210, y + 12, WHITE);
  line(x + 170, y + 19, x + 240, y + 19, WHITE);
  line(x + 230, y + 48, x + 300, y + 48, WHITE);
}
function drawLeadPic(kind: number, x: number, y: number, w: number, h: number): void {
  if (kind === 0) picKuwait(x, y, w, h);
  else if (kind === 1) picGaza(x, y, w, h);
  else picStorm(x, y, w, h);
  strokeRect(x, y, w, h, INK, 2);
}

// ---------------------------------------------------------------- small icons
function drawIcon(kind: string, x: number, y: number): void {
  // 30x30 tile: ink square, paper glyph drawn in paper/red.
  fillRect(x, y, 30, 30, DARK);
  const P = PAPER;
  const R = RED;
  const O = ORANGE;
  if (kind === 'ship') {
    fillPoly([[x + 4, y + 18], [x + 26, y + 18], [x + 22, y + 25], [x + 8, y + 25]], P);
    fillRect(x + 12, y + 9, 6, 9, P);
    fillRect(x + 20, y + 12, 3, 6, R);
    line(x + 4, y + 27, x + 26, y + 27, [110, 150, 180]);
  } else if (kind === 'virus') {
    fillCircle(x + 15, y + 15, 8, R);
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4;
      line(x + 15, y + 15, Math.round(x + 15 + Math.cos(ang) * 13), Math.round(y + 15 + Math.sin(ang) * 13), R);
    }
    fillCircle(x + 12, y + 13, 2, P);
    fillCircle(x + 18, y + 18, 2, P);
  } else if (kind === 'mountain') {
    fillPoly([[x + 2, y + 26], [x + 12, y + 8], [x + 20, y + 26]], P);
    fillPoly([[x + 12, y + 26], [x + 21, y + 12], [x + 28, y + 26]], SAGE);
    fillPoly([[x + 10, y + 12], [x + 12, y + 8], [x + 14, y + 12]], WHITE);
  } else if (kind === 'arrow') {
    fillRect(x + 5, y + 20, 20, 3, P);
    fillPoly([[x + 25, y + 21], [x + 18, y + 15], [x + 18, y + 27]], P);
    fillCircle(x + 8, y + 10, 3, R);
    fillCircle(x + 16, y + 8, 3, R);
    fillCircle(x + 24, y + 10, 3, R);
  } else if (kind === 'gavel') {
    fillRect(x + 6, y + 8, 18, 6, P);
    line(x + 15, y + 14, x + 22, y + 24, P);
    fillRect(x + 6, y + 25, 18, 2, R);
  } else if (kind === 'chess') {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if ((r + c) % 2 === 0) fillRect(x + 4 + c * 7, y + 4 + r * 7, 7, 7, P);
      }
    }
    fillRect(x + 4, y + 25, 22, 2, R);
  } else if (kind === 'ball') {
    fillCircle(x + 15, y + 15, 11, P);
    fillRect(x + 10, y + 13, 10, 2, DARK);
    fillRect(x + 14, y + 10, 2, 8, DARK);
    fillRect(x + 11, y + 18, 8, 2, DARK);
  } else if (kind === 'ballot') {
    fillRect(x + 6, y + 10, 18, 14, P);
    fillRect(x + 9, y + 6, 12, 5, R);
    fillRect(x + 13, y + 14, 4, 6, DARK);
  } else if (kind === 'satellite') {
    fillRect(x + 12, y + 12, 7, 7, P);
    fillRect(x + 4, y + 13, 7, 5, R);
    fillRect(x + 20, y + 13, 7, 5, R);
    line(x + 15, y + 6, x + 18, y + 10, P);
    fillCircle(x + 15, y + 5, 2, YELLOW);
  } else if (kind === 'chart') {
    fillRect(x + 6, y + 18, 4, 8, P);
    fillRect(x + 13, y + 13, 4, 13, P);
    fillRect(x + 20, y + 8, 4, 18, R);
    line(x + 4, y + 26, x + 26, y + 26, P);
  } else if (kind === 'flame') {
    fillPoly([[x + 15, y + 4], [x + 22, y + 16], [x + 19, y + 24], [x + 11, y + 24], [x + 8, y + 16]], O);
    fillPoly([[x + 15, y + 14], [x + 19, y + 20], [x + 15, y + 24], [x + 11, y + 20]], YELLOW);
  } else if (kind === 'bag') {
    fillRect(x + 8, y + 10, 14, 15, P);
    fillRect(x + 11, y + 6, 8, 5, P);
    fillRect(x + 13, y + 8, 4, 3, DARK);
    fillRect(x + 11, y + 17, 8, 2, R);
  }
}

// ---------------------------------------------------------------- world map
const NA: Array<[number, number]> = [[-168, 66], [-140, 70], [-125, 72], [-110, 68], [-95, 69], [-85, 66], [-75, 62], [-60, 55], [-55, 47], [-70, 42], [-75, 35], [-80, 32], [-90, 30], [-97, 26], [-105, 20], [-110, 23], [-115, 30], [-125, 40], [-125, 49], [-140, 60], [-155, 58], [-165, 60], [-168, 66]];
const SA: Array<[number, number]> = [[-80, 10], [-75, 5], [-70, 0], [-60, -5], [-50, -5], [-40, -10], [-35, -15], [-40, -25], [-48, -28], [-55, -35], [-65, -40], [-70, -50], [-73, -45], [-75, -35], [-80, -20], [-80, -10], [-80, 10]];
const EU: Array<[number, number]> = [[-10, 36], [-9, 43], [-2, 48], [0, 50], [5, 53], [8, 57], [10, 59], [18, 56], [21, 55], [24, 59], [28, 60], [30, 62], [25, 65], [20, 70], [15, 68], [10, 64], [5, 60], [0, 55], [-5, 50], [-10, 43], [-10, 36]];
const AF: Array<[number, number]> = [[-17, 15], [-15, 25], [-10, 30], [-5, 35], [10, 37], [20, 32], [30, 31], [35, 28], [40, 20], [43, 12], [48, 11], [51, 10], [44, 0], [40, -10], [35, -20], [30, -30], [20, -35], [15, -30], [12, -18], [10, -5], [8, 4], [0, 6], [-8, 5], [-15, 10], [-17, 15]];
const AS: Array<[number, number]> = [[30, 62], [40, 68], [55, 70], [70, 72], [90, 75], [110, 76], [130, 72], [150, 70], [170, 66], [178, 65], [170, 60], [160, 55], [150, 50], [140, 45], [135, 40], [130, 35], [127, 38], [122, 32], [120, 25], [110, 20], [105, 10], [100, 8], [95, 15], [90, 22], [85, 20], [80, 15], [75, 10], [72, 20], [65, 25], [58, 26], [52, 28], [48, 30], [42, 35], [38, 40], [35, 45], [30, 50], [30, 62]];
const AU: Array<[number, number]> = [[114, -22], [122, -14], [132, -12], [142, -11], [150, -22], [153, -27], [150, -37], [140, -38], [130, -32], [124, -33], [115, -35], [114, -30], [114, -22]];

function project(lon: number, lat: number, mx: number, my: number, mw: number, mh: number): [number, number] {
  return [mx + Math.round(((lon + 180) / 360) * mw), my + Math.round(((90 - lat) / 180) * mh)];
}

// ---------------------------------------------------------------- PNG writer
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function writePng(outDir: string): void {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    img.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'entry.png'), png);
}

// ---------------------------------------------------------------- page build
function build(): void {
  fillRect(0, 0, W, H, PAPER);
  // paper edge
  strokeRect(4, 4, W - 8, H - 8, INK, 2);

  // ---- masthead block
  drawText(16, 12, 'MAKE.FUN DAILY NEWS IMAGE', 1, INK);
  const rightKick = 'FRIDAY EDITION';
  drawText(1024 - 16 - textW(rightKick, 1), 12, rightKick, 1, INK);
  hline(16, 24, 992, INK, 2);
  drawTextC(512, 28, 'THE WORLD IN ONE PAGE', 5, INK, true);
  drawTextC(512, 67, 'FRIDAY 27 NOVEMBER 2026', 3, RED, true);
  drawTextC(512, 91, '50 STORIES - FIRST REPORTED TODAY - ALL TIMES UTC', 2, INK);
  hline(16, 109, 992, INK, 3);
  hline(16, 113, 992, INK, 1);

  // ---- THE DAY IN UTC
  let y = 121;
  labelBar(y, 'THE DAY IN UTC');
  y += 22;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const it = UTC_ITEMS[r * 3 + c];
      const cx = 16 + c * 331;
      drawText(cx, y + r * 14, it[0], 2, RED, true);
      drawText(cx + 66, y + r * 14, it[1], 2, INK);
    }
  }
  y += 32;

  // ---- THE DAY IN NUMBERS
  labelBar(y, 'THE DAY IN NUMBERS');
  y += 22;
  for (let i = 0; i < NUMBERS.length; i++) {
    const cx = 16 + i * 124;
    const num = NUMBERS[i][0];
    const sc = num.length > 5 ? 2 : 3;
    drawText(cx, y, num, sc, RED, true);
    drawText(cx, y + 24, NUMBERS[i][1], 1, INK, true);
    drawText(cx, y + 34, NUMBERS[i][2], 1, INK);
    if (i < NUMBERS.length - 1) vline(cx + 118, y + 2, 42, PAPER_DIM, 1);
  }
  y += 46;

  // ---- leads
  for (let i = 0; i < LEADS.length; i++) {
    const lx = 16 + i * 336;
    const L = LEADS[i];
    drawLeadPic(L.pic, lx, y, 322, 64);
    let ly = y + 68;
    drawText(lx, ly, L.kicker, 2, RED, true);
    ly += 17;
    ly = drawWrapped(lx, ly, L.head, 3, INK, 322, 21, 2, true);
    ly += 3;
    ly = drawWrapped(lx, ly, L.stand, 2, INK, 322, 14, 3);
    ly += 4;
    drawText(lx, ly, L.tag, 1, RED, true);
  }
  y += 182;

  // ---- where it happened
  labelBar(y, 'WHERE IT HAPPENED');
  y += 22;
  const mapX = 16;
  const mapY = y;
  const mapW = 640;
  const mapH = 100;
  fillRect(mapX, mapY, mapW, mapH, PAPER_DIM);
  strokeRect(mapX, mapY, mapW, mapH, INK, 1);
  for (const poly of [NA, SA, EU, AF, AS, AU]) {
    fillPoly(poly.map(([lo, la]) => project(lo, la, mapX, mapY, mapW, mapH)), SAGE);
  }
  for (let i = 0; i < DOTS.length; i++) {
    const [lo, la, name, dx, dy] = DOTS[i];
    const [pxx, pyy] = project(lo, la, mapX, mapY, mapW, mapH);
    fillCircle(pxx, pyy, 7, PAPER);
    fillCircle(pxx, pyy, 6, RED);
    drawTextC(pxx, pyy - 3, String(i + 1), 1, WHITE, true);
    drawText(pxx + dx, pyy + dy, name, 1, INK, true);
  }
  // legend
  const legX = 672;
  drawText(legX, mapY + 2, 'THE 12 DOTS', 2, RED, true);
  for (let i = 0; i < DOTS.length; i++) {
    const lx = legX + (i % 2) * 168;
    const ly = mapY + 22 + Math.floor(i / 2) * 15;
    const num = String(i + 1) + '.';
    drawText(lx, ly, num, 2, RED, true);
    drawText(lx + textW(num, 2) + 4, ly, DOTS[i][2], 2, INK);
  }
  y += 100 + 6;

  // ---- in pictures
  labelBar(y, 'IN PICTURES - 12 STORIES');
  y += 22;
  for (let i = 0; i < PICS.length; i++) {
    const cx = 16 + (i % 4) * 250;
    const cy = y + Math.floor(i / 4) * 38;
    drawIcon(PICS[i].icon, cx, cy);
    drawWrapped(cx + 36, cy + 1, PICS[i].head, 2, INK, 206, 14, 2, true);
    drawText(cx + 36, cy + 30, PICS[i].tag, 1, RED, true);
  }
  y += 3 * 38 + 6;

  // ---- briefs
  labelBar(y, 'THE BRIEFS - 35 MORE STORIES');
  y += 22;
  for (let i = 0; i < BRIEFS.length; i++) {
    const col = i < 18 ? 0 : 1;
    const row = i < 18 ? i : i - 18;
    const bx = 16 + col * 496;
    const by = y + row * 14;
    const num = String(i + 1) + '.';
    const tx = bx + textW(num, 2) + 6;
    drawText(bx, by, num, 2, RED, true);
    drawText(tx, by, BRIEFS[i].text, 2, INK);
    drawText(tx + textW(BRIEFS[i].text, 2) + 6, by + 4, BRIEFS[i].tag, 1, RED, true);
  }
  y += 18 * 14 + 4;

  // ---- date check footer
  labelBar(y, 'DATE CHECK - SOURCES: AP REUTERS BBC NYT NDTV TOI ZB MINT GUARDIAN');
  y += 22;
  for (let i = 0; i < 3; i++) {
    drawText(16, y + i * 9, 'X ' + DATECHECK_A[i], 1, INK);
    drawText(512, y + i * 9, 'X ' + DATECHECK_B[i], 1, INK);
  }
}

build();
writePng(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
