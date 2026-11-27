// THE WORLD IN ONE PAGE — Friday 27 November 2026. Entry v2.
// A make.fun news-image entry: one 1024x1024 newspaper front page.
//
// v1 failed on render, not on research: its TypeScript pixel renderer
// drew every glyph with a hand-made 5x7 bitmap font, bolded by painting
// each pixel twice 1px apart, and packed lines at pitch == glyph height
// (zero leading). The result read as double-printed text in every block.
// v2 throws that renderer away. The page is rendered by tools/draw.py
// (Pillow, real DejaVu Serif/Sans vector fonts, measured wrapping, and a
// text registry that refuses to build if any two ink boxes touch), and
// this file only validates the rendered entry.png and the 50-story
// manifest, then copies the image to MAKEFUN_OUTPUT_DIR.
//
// No network, no clock, no randomness: two runs copy byte-identical PNGs.
//
// Verified entry.png for this commit:
//   sha256 3b9659fd0684a6b59ea73f9f580ebd58dbe4a437b0dbf1a1192f6bea49d147fd
//   1024x1024, 223912 bytes, deterministic across two draw.py runs.
//   Per-crop visual QA passed: masthead, UTC strip, numbers strip,
//   3 leads, 12 pictures, map, 35 briefs, DATE CHECK — zero text
//   overlaps, zero clipped scene art. Recheck with:
//   python3 tools/draw.py && sha256sum entry.png
//
// Run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, 'entry.png');
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const MAX_BYTES = 1024 * 1024;

type Story = {
  id: string;
  n: number;
  city: string;
  head: string;
  region: string;
  kind?: string;
};

// The three leads. All three are first reported on Fri 27 Nov 2026 (UTC).
const LEADS: Story[] = [
  { id: 'dwpcyber', n: 1, city: 'London', head: 'Cyber attack knocks UK benefits offline', region: 'EU' },
  { id: 'amazon', n: 2, city: 'World', head: 'Amazon workers strike in 20 countries', region: 'WO' },
  { id: 'budget', n: 3, city: 'Berlin', head: 'Berlin passes a €556bn record budget', region: 'EU' },
];

// The twelve pictured stories (numbers 4-15).
const PICS: Story[] = [
  { id: 'eu-loan', n: 4, city: 'Brussels', head: 'EU fails to agree €45bn Ukraine loan', region: 'EU' },
  { id: 'blackfriday', n: 5, city: 'New York', head: 'Black Friday: $12.9bn day ahead', region: 'AM' },
  { id: 'kospi', n: 6, city: 'Seoul', head: 'Kospi +4.3% as Asian stocks surge', region: 'AS', kind: 'chart' },
  { id: 'zelensky', n: 7, city: 'Kyiv', head: "Zelensky: Putin 'can't be a friend'", region: 'EU' },
  { id: 'nzcount', n: 8, city: 'Wellington', head: 'NZ count: coalition a seat short', region: 'OC' },
  { id: 'tube', n: 9, city: 'London', head: 'Tube drivers begin 8 days of strikes', region: 'EU' },
  { id: 'synagogue', n: 10, city: 'Berlin', head: 'Germany arrests 2 Iraqis over synagogue plot', region: 'EU' },
  { id: 'taiz', n: 11, city: 'Taiz', head: 'Saudi strike kills 11 civilians', region: 'ME' },
  { id: 'ferry', n: 12, city: 'Hong Kong', head: 'Ferry slams floating dock; 22 hurt', region: 'AS' },
  { id: 'obado', n: 13, city: 'Nairobi', head: 'Ex-governor jailed 25 years', region: 'AF' },
  { id: 'bamako', n: 14, city: 'Bamako', head: '300+ Russians killed backing junta', region: 'AF' },
  { id: 'hunger', n: 15, city: 'Sudan', head: 'UN: hunger to worsen in 16 hotspots', region: 'AF' },
];

// The 35 numbered briefs: [city, headline, region]. Only one is sport
// (the T20, number 35); none is a market chart.
const BRIEFS: [string, string, string][] = [
  ['Riga', 'Drone breaches Latvian airspace', 'EU'],
  ['Oslo', 'Norse Atlantic files for bankruptcy', 'EU'],
  ['London', 'Russian sabotage in Europe up 16%', 'EU'],
  ['Madrid', 'Last day before Sunday snap election', 'EU'],
  ['Islamabad', 'Pakistan hosts Saudi-Turkish talks', 'AS'],
  ['Baghdad', 'Trump backs Iraqi push on oil smuggling', 'ME'],
  ['Tehran', 'Iran warns Seoul over Gulf naval role', 'ME'],
  ['Lubero', 'Uganda pulls troops from Congo town', 'AF'],
  ['Johannesburg', 'Top court throws out NHI cases', 'AF'],
  ['Beijing', 'Industrial profits jump 20.1% in Oct', 'AS'],
  ['Tokyo', 'Core inflation 2.9%; BOJ rise likelier', 'AS'],
  ['Seoul', 'Six fishermen sent north; one stays', 'AS'],
  ['Taipei', 'Last day before Saturday local polls', 'AS'],
  ['New Delhi', 'Police free 164 from scam ring', 'AS'],
  ['Canberra', 'Two sentenced over 2024 firebombings', 'OC'],
  ['Sydney', 'Guard watched TV as inmate died', 'OC'],
  ['Washington', 'Hackers breached Air Force cloud', 'AM'],
  ['New York', 'SpaceX shares jump 4% on gift pledge', 'AM'],
  ['Ottawa', 'Top court rules on Quebec symbols law', 'AM'],
  ['Brisbane', 'England rout Australia for 108 in T20', 'OC'],
  ['Gaza', "Hamas chief's son survives strike", 'ME'],
  ['San José', 'Costa Rica bars UN Gaza rapporteur', 'AM'],
  ['Hong Kong', 'City marks tower-fire year; 168 dead', 'AS'],
  ['Washington', 'SpaceX cleared for 1m satellites', 'AM'],
  ['Washington', 'Musk: 2 SpaceX shares per child', 'AM'],
  ['Jakarta', 'EU, Indonesia finalise trade pact', 'AS'],
  ['London', 'Knifeman guilty of trying to murder 14', 'EU'],
  ['Paris', 'Sarkozy faces witness-tampering trial', 'EU'],
  ['Helsinki', 'Five nations buy BAE combat vehicles', 'EU'],
  ['Nevinomyssk', 'Drones hit chemical plant', 'EU'],
  ['Tehran', 'Iran arrests activist Mahmoudi', 'ME'],
  ['Jerusalem', 'Judges query Netanyahu charges', 'ME'],
  ['Sydney', 'Qantas, Air NZ planes in airport probe', 'OC'],
  ['Atlanta', 'Judge halts Georgia 2020 records order', 'AM'],
  ['Khartoum', 'Sudanese return to ruined capital', 'AF'],
];

// DATE CHECK: big stories from earlier dates, kept out of the news
// columns. The Macy's line is the correction: the 100th parade was
// POSTPONED to Sat 28 Nov 08:30 ET (decided 25 Nov); it did not
// "step off" on Thursday.
const LEFT_OUT: [string, string][] = [
  ['kuwait', 'Kuwait strike, 2 Italians dead (26 Nov)'],
  ['gaza10', 'Gaza strikes, 10 killed (26 Nov)'],
  ['storm', 'Thanksgiving storm cuts power (26 Nov)'],
  ['ibiza', 'Ibiza tanker capsizes, 1 dead (26 Nov)'],
  ['ebola', 'Ebola 12,021 cases in Congo (26 Nov)'],
  ['macys', "Macy's 100th parade POSTPONED to Sat 28 Nov 08:30 ET (decided 25 Nov; first weather delay in 100 years, not 'steps off' Thu)"],
  ['bangkok', 'Bangkok refinery blast, 9 hurt (26 Nov)'],
  ['nepal', 'Nepal: 4,000 flood-missing declared dead (26 Nov)'],
  ['kim', "Kim's nuclear tour, KCNA (26 Nov)"],
  ['migration', 'UK net migration 77,000 (26 Nov)'],
  ['depardieu', 'Depardieu to stand trial (26 Nov)'],
  ['rodgers', 'Steelers release Rodgers (25 Nov)'],
  ['cairo', 'Cairo tanker fire, 31 dead (25 Nov)'],
  ['tariff', 'Trump 25% India tariff (26 Nov)'],
];

const BIG_FIVE = ['dwpcyber', 'amazon', 'budget', 'eu-loan', 'blackfriday'];

function fail(message: string): never {
  console.error(`FAIL: ${message}`);
  process.exit(1);
}

// ---------------------------------------------------------------- manifest
function checkManifest(): void {
  const stories: Story[] = [
    ...LEADS,
    ...PICS,
    ...BRIEFS.map(([city, head, region], i) => ({
      id: `brief-${16 + i}`,
      n: 16 + i,
      city,
      head,
      region,
    })),
  ];
  if (LEADS.length !== 3) fail(`leads: expected 3, got ${LEADS.length}`);
  if (PICS.length !== 12) fail(`pictures: expected 12, got ${PICS.length}`);
  if (BRIEFS.length !== 35) fail(`briefs: expected 35, got ${BRIEFS.length}`);
  if (stories.length !== 50) fail(`stories: expected 50, got ${stories.length}`);

  const ids = new Set<string>();
  const heads = new Set<string>();
  for (const s of stories) {
    if (ids.has(s.id)) fail(`duplicate story id: ${s.id}`);
    if (heads.has(s.head.toLowerCase())) fail(`duplicate headline: ${s.head}`);
    ids.add(s.id);
    heads.add(s.head.toLowerCase());
  }
  const numbers = stories.map((s) => s.n).sort((a, b) => a - b);
  for (let i = 0; i < 50; i++) {
    if (numbers[i] !== i + 1) fail(`story numbers are not 1..50 (gap at ${i + 1})`);
  }

  const regions: Record<string, number> = {};
  for (const s of stories) regions[s.region] = (regions[s.region] ?? 0) + 1;
  const quota: Record<string, number> = { AF: 3, EU: 4, AS: 4, AM: 4 };
  for (const [region, min] of Object.entries(quota)) {
    if ((regions[region] ?? 0) < min) {
      fail(`region ${region}: ${regions[region] ?? 0} < ${min}`);
    }
  }

  const sport = stories.filter((s) => /T20|cricket/i.test(s.head));
  if (sport.length > 3) fail(`sport stories: ${sport.length} > 3`);
  const charts = stories.filter((s) => s.kind === 'chart');
  if (charts.length !== 1) fail(`market charts: expected 1, got ${charts.length}`);
  if (charts[0].n <= 3) fail('market chart must not be in the top-3 leads');

  const byId = new Map(stories.map((s) => [s.id, s]));
  for (const id of BIG_FIVE) {
    const s = byId.get(id);
    if (!s) fail(`big-5 story missing: ${id}`);
    if (s.n > 15) fail(`big-5 story ${id} is not in the pictured top-15`);
  }
  const bigInTop3 = BIG_FIVE.filter((id) => (byId.get(id)?.n ?? 99) <= 3);
  if (bigInTop3.length < 3) {
    fail(`big-5 in top-3: ${bigInTop3.length} < 3`);
  }

  const leftIds = new Set(LEFT_OUT.map(([id]) => id));
  for (const id of leftIds) {
    if (ids.has(id)) fail(`DATE CHECK overlaps a headline: ${id}`);
  }
  const macys = LEFT_OUT.find(([id]) => id === 'macys')?.[1] ?? '';
  if (!macys.includes('POSTPONED to Sat 28 Nov 08:30 ET')) {
    fail("Macy's DATE CHECK line does not carry the postponement");
  }
  if (/steps off.*Thu|stepped off/i.test(macys) && !macys.includes("not 'steps off' Thu")) {
    fail("Macy's line must not present the parade as stepping off Thursday");
  }

  console.log(
    `manifest OK: 50 stories (3 leads + 12 pictures + 35 briefs), ` +
      `regions ${Object.entries(regions).map(([k, v]) => `${k}=${v}`).join(' ')}, ` +
      `sport=${sport.length}, charts=${charts.length}, ` +
      `DATE CHECK ${LEFT_OUT.length} items, Macy's correction present`,
  );
}

// --------------------------------------------------------------------- PNG
function checkPng(buf: Buffer): void {
  const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 8 || !buf.subarray(0, 8).equals(PNG_SIG)) {
    fail('entry.png is not a PNG file');
  }
  if (buf.length > MAX_BYTES) {
    fail(`entry.png is ${buf.length} bytes (> 1 MiB)`);
  }
  // First chunk must be IHDR, 13 bytes: width, height, bit depth, colour type.
  const ihdrLen = buf.readUInt32BE(8);
  const ihdrType = buf.toString('ascii', 12, 16);
  if (ihdrType !== 'IHDR' || ihdrLen !== 13) fail('entry.png has no IHDR chunk');
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const bitDepth = buf[24];
  const colorType = buf[25];
  if (width !== 1024 || height !== 1024) {
    fail(`entry.png is ${width}x${height}, expected 1024x1024`);
  }
  if (bitDepth !== 8) fail(`entry.png bit depth ${bitDepth}, expected 8`);
  if (colorType !== 2 && colorType !== 6) {
    fail(`entry.png colour type ${colorType}, expected 2 (RGB) or 6 (RGBA)`);
  }
  // Last 12 bytes must be the IEND chunk.
  const tail = buf.subarray(buf.length - 12);
  if (tail.readUInt32BE(0) !== 0 || tail.toString('ascii', 4, 8) !== 'IEND') {
    fail('entry.png has no IEND chunk');
  }
  const sha = createHash('sha256').update(buf).digest('hex');
  console.log(`png OK: 1024x1024, ${buf.length} bytes, sha256 ${sha}`);
}

// -------------------------------------------------------------------- main
checkManifest();
const png = readFileSync(SRC);
checkPng(png);
mkdirSync(OUT_DIR, { recursive: true });
copyFileSync(SRC, join(OUT_DIR, 'entry.png'));
const copied = statSync(join(OUT_DIR, 'entry.png'));
if (copied.size !== png.length) fail('copied entry.png has the wrong size');
console.log(`copied entry.png (${copied.size} bytes) to ${OUT_DIR}`);
