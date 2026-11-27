#!/usr/bin/env python3
"""Draw the 27 November 2026 front page: 1024x1024, deterministic.

v2 ("Clean Serif") — built Sat 28 Nov 2026, ~02:30 WIB. This replaces the
v1 "Precise Index" renderer, whose hand-made 5x7 pixel font printed every
block double: bold was a second fill 1px to the right, and line pitch
equalled glyph height everywhere (UTC rows 14px pitch / 14px glyphs, lead
heads 21/21, briefs 14/14), so adjacent lines touched and merged into an
unreadable wall. Root fix: abandon the pixel font entirely and draw with
real vector fonts (DejaVu Serif / Sans from /usr/share/fonts), real
leading (pitch >= 1.25x font size), and width-measured wrapping. Layout
grammar follows the clean 26 Nov template (v27): serif masthead, region
bar, UTC strip + numbers strip, 3 drawn leads, 12 picture cards, world
map + numbered briefs, DATE CHECK footer, source tag per story.

STRICT SAME-DAY BAR: every story on the page happened, or was first
reported, on Friday 27 November 2026 (UTC). Anything first reported
25-26 Nov is LEFT OUT and named in the DATE CHECK instead. Verified live
28 Nov 2026 (~01:30-02:30 WIB) against Reuters / AP / BBC / GOV.UK /
UNI Global / NZ Electoral Commission / FAO-WFP / Guardian / SCMP.
Hard-won date calls (the traps this edition): the Kuwait drone strike
(2 Italians dead), the Gaza strikes (10 killed), the Thanksgiving storm
outages, the Ibiza tanker, Ebola 12,021, the Bangkok blast, the Nepal
4,000 declaration, Kim's nuclear tour (KCNA Thu), UK net migration
77,000 and Depardieu's trial are ALL Thu 26 Nov first-report — they
were v1's headlines and they are OUT of v2. Macy's 100th parade did NOT
step off Thu: it was POSTPONED (decision Wed 25 Nov) to Sat 28 Nov
08:30 ET, the first weather postponement in 100 years (CNN / USA Today /
Reuters 25 Nov). NZ: coalition 65 of 130, one short of 66 — NOT 67 of
131 (that 131 is a recount hypothetical). HK ferry: 22 hurt, 4 serious
(police / SCMP); some wires say 25 — police figure used.

Gate (ndans rule, 26 Nov 16:23 WIB): 5 biggest stories of the day in the
top 15 pictured, 3 of them top-3; Africa >= 3, Europe/Asia/Americas >= 4
(whole poster); sport <= 3/50; market chart <= 1 and never in the top-3;
DATE CHECK headline-intersection empty. All of it is asserted below and
in main.ts; a failed assert exits non-zero instead of shipping mush.

Deterministic: no clock, no randomness, no network. Run twice, the PNG
bytes must match (checked by the builder, sha256 recorded).
"""

import os
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "entry.png")

W = H = 1024
M = 14                      # page margin
CW = W - 2 * M              # content width, 996

PAPER = (246, 238, 220)
PAPER2 = (233, 224, 200)
INK = (27, 23, 18)
INKSOFT = (92, 86, 76)
RED = (160, 30, 35)
RED_DK = (118, 22, 26)
NAVY = (31, 42, 68)
NAVY2 = (22, 31, 52)
BLUE = (38, 80, 140)
GOLD = (198, 158, 58)
SAGE = (122, 136, 108)
TEAL = (40, 110, 110)
SKY = (126, 164, 192)
SAND = (214, 196, 150)
GREY = (150, 146, 138)
WHITE = (250, 248, 242)
GREEN = (46, 110, 70)
RUST = (120, 60, 30)
PURPLE = (110, 40, 90)
OCHRE = (178, 118, 20)
CHARCOAL = (52, 50, 46)

FONT_DIR = "/usr/share/fonts/truetype/dejavu"


def serif(size, bold=False):
    name = "DejaVuSerif-Bold.ttf" if bold else "DejaVuSerif.ttf"
    return ImageFont.truetype(os.path.join(FONT_DIR, name), size)


def sans(size, bold=False):
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    return ImageFont.truetype(os.path.join(FONT_DIR, name), size)


# ------------------------------------------------------------------ the news
# region keys: EU=Europe ME=Middle East AF=Africa AS=Asia AM=Americas
# OC=Oceania WO=World. kind: scene (default), chart, sport.
LEADS = [
    dict(id="dwpcyber", n=1, city="LONDON", beat="CYBER SECURITY",
         region="EU", head="Cyber attack knocks UK benefits offline",
         deck="DWP takes pension and Universal Credit sites down; "
              "payments still paid, no data loss found.",
         source="DWP · GOV.UK", scene="dwp"),
    dict(id="amazon", n=2, city="WORLD", beat="LABOUR",
         region="WO", head="Amazon workers strike in 20 countries",
         deck="Make Amazon Pay walkouts hit warehouses on Black Friday; "
              "11 sites out in Germany.",
         source="UNI GLOBAL", scene="amazon"),
    dict(id="budget", n=3, city="BERLIN", beat="BUDGET",
         region="EU", head="Berlin passes a €556bn record budget",
         deck="Bundestag votes 317–260; €210bn new borrowing, "
              "defence to €109.7bn.",
         source="REUTERS", scene="bundestag"),
]

PICS = [
    dict(id="eu-loan", n=4, city="BRUSSELS", region="EU",
         head="EU fails to agree €45bn Ukraine loan",
         deck="24 of 27 back it; decision put off to December.",
         source="EURONEWS", scene="eu"),
    dict(id="blackfriday", n=5, city="NEW YORK", region="AM",
         head="Black Friday: $12.9bn day ahead",
         deck="Adobe sees a record day online; stores open early.",
         source="ADOBE · FORECAST", scene="bags"),
    dict(id="kospi", n=6, city="SEOUL", region="AS",
         head="Kospi +4.3% as Asian stocks surge",
         deck="Closes 4,915.68; China up ~4% on support hopes.",
         source="KRX · CNA", scene="chart", kind="chart"),
    dict(id="zelensky", n=7, city="KYIV", region="EU",
         head="Zelensky: Putin 'can't be a friend'",
         deck="BBC interview; US 'not pushing Russia hard enough'.",
         source="BBC", scene="kyiv"),
    dict(id="nzcount", n=8, city="WELLINGTON", region="OC",
         head="NZ count: coalition a seat short",
         deck="65 of 130; Opportunity's 7 seats decide it.",
         source="REUTERS", scene="ballot"),
    dict(id="tube", n=9, city="LONDON", region="EU",
         head="Tube drivers begin 8 days of strikes",
         deck="First of eight days of winter walkouts.",
         source="WIRES", scene="tube"),
    dict(id="synagogue", n=10, city="BERLIN", region="EU",
         head="Germany arrests 2 Iraqis over synagogue plot",
         deck="Police say an attack on a synagogue was planned.",
         source="AP", scene="shield"),
    dict(id="taiz", n=11, city="TAIZ", region="ME",
         head="Saudi strike kills 11 civilians",
         deck="Houthi media say a home was hit; most dead children.",
         source="HOUTHI MEDIA · CLAIM", scene="smoke"),
    dict(id="ferry", n=12, city="HONG KONG", region="AS",
         head="Ferry slams floating dock; 22 hurt",
         deck="Helm fails on Sheung Wan–Shekou run; 4 serious.",
         source="SCMP", scene="ferry"),
    dict(id="obado", n=13, city="NAIROBI", region="AF",
         head="Ex-governor jailed 25 years",
         deck="Obado behind the 2018 killing of a pregnant student.",
         source="BBC", scene="scales"),
    dict(id="bamako", n=14, city="BAMAKO", region="AF",
         head="300+ Russians killed backing junta",
         deck="Leaked records list 349 deaths as Moscow props up Mali.",
         source="GUARDIAN", scene="desert"),
    dict(id="hunger", n=15, city="SUDAN", region="AF",
         head="UN: hunger to worsen in 16 hotspots",
         deck="Famine 'plausible' in parts of Sudan by May 2027.",
         source="FAO · WFP", scene="wheat"),
]

# briefs: (city, headline, region). Sport is flagged by headline content;
# only the T20 (no. 35) is sport in the whole poster.
BRIEFS = [
    ("Riga", "Drone breaches Latvian airspace", "EU"),
    ("Oslo", "Norse Atlantic files for bankruptcy", "EU"),
    ("London", "Russian sabotage in Europe up 16%", "EU"),
    ("Madrid", "Last day before Sunday snap election", "EU"),
    ("Islamabad", "Pakistan hosts Saudi-Turkish talks", "AS"),
    ("Baghdad", "Trump backs Iraqi push on oil smuggling", "ME"),
    ("Tehran", "Iran warns Seoul over Gulf naval role", "ME"),
    ("Lubero", "Uganda pulls troops from Congo town", "AF"),
    ("Johannesburg", "Top court throws out NHI cases", "AF"),
    ("Beijing", "Industrial profits jump 20.1% in Oct", "AS"),
    ("Tokyo", "Core inflation 2.9%; BOJ rise likelier", "AS"),
    ("Seoul", "Six fishermen sent north; one stays", "AS"),
    ("Taipei", "Last day before Saturday local polls", "AS"),
    ("New Delhi", "Police free 164 from scam ring", "AS"),
    ("Canberra", "Two sentenced over 2024 firebombings", "OC"),
    ("Sydney", "Guard watched TV as inmate died", "OC"),
    ("Washington", "Hackers breached Air Force cloud", "AM"),
    ("New York", "SpaceX shares jump 4% on gift pledge", "AM"),
    ("Ottawa", "Top court rules on Quebec symbols law", "AM"),
    ("Brisbane", "England rout Australia for 108 in T20", "OC"),
    ("Gaza", "Hamas chief's son survives strike", "ME"),
    ("San José", "Costa Rica bars UN Gaza rapporteur", "AM"),
    ("Hong Kong", "City marks tower-fire year; 168 dead", "AS"),
    ("Washington", "SpaceX cleared for 1m satellites", "AM"),
    ("Washington", "Musk: 2 SpaceX shares per child", "AM"),
    ("Jakarta", "EU, Indonesia finalise trade pact", "AS"),
    ("London", "Knifeman guilty of trying to murder 14", "EU"),
    ("Paris", "Sarkozy faces witness-tampering trial", "EU"),
    ("Helsinki", "Five nations buy BAE combat vehicles", "EU"),
    ("Nevinomyssk", "Drones hit chemical plant", "EU"),
    ("Tehran", "Iran arrests activist Mahmoudi", "ME"),
    ("Jerusalem", "Judges query Netanyahu charges", "ME"),
    ("Sydney", "Qantas, Air NZ planes in airport probe", "OC"),
    ("Atlanta", "Judge halts Georgia 2020 records order", "AM"),
    ("Khartoum", "Sudanese return to ruined capital", "AF"),
]

UTC_ITEMS = [
    ("01:21", "HK ferry crash"),
    ("06:30", "Kospi closes +4.3%"),
    ("06:55", "Zelensky on Putin"),
    ("08:11", "DWP cyber incident"),
    ("12:29", "Overton 5-12 seals win"),
    ("16:16", "Bundestag passes budget"),
]

NUMBERS = [
    ("20+", "AMAZON STRIKE", "COUNTRIES"),
    ("€556BN", "GERMANY BUDGET", "317–260 VOTE"),
    ("65", "NZ COALITION SEATS", "ONE SHORT"),
    ("22", "HURT IN HK FERRY", "4 SERIOUS"),
    ("300+", "RUSSIANS KILLED", "BACKING MALI JUNTA"),
    ("$12.9BN", "BLACK FRIDAY ONLINE", "ADOBE FORECAST"),
]

REGION_NAMES = {"EU": "EUROPE", "ME": "MIDDLE EAST", "AF": "AFRICA",
                "AS": "ASIA", "AM": "AMERICAS", "OC": "OCEANIA",
                "WO": "WORLD"}
REGION_COLORS = {"EU": NAVY, "ME": RUST, "AF": PURPLE, "AS": OCHRE,
                 "AM": RED, "OC": TEAL, "WO": CHARCOAL}

LEFT_OUT = [
    ("kuwait", "Kuwait strike, 2 Italians dead (26 Nov)"),
    ("gaza10", "Gaza strikes, 10 killed (26 Nov)"),
    ("storm", "Thanksgiving storm cuts power (26 Nov)"),
    ("ibiza", "Ibiza tanker capsizes, 1 dead (26 Nov)"),
    ("ebola", "Ebola 12,021 cases in Congo (26 Nov)"),
    ("macys", "Macy's 100th parade POSTPONED to Sat 28 Nov 08:30 ET "
              "(decided 25 Nov; first weather delay in 100 years, "
              "not 'steps off' Thu)"),
    ("bangkok", "Bangkok refinery blast, 9 hurt (26 Nov)"),
    ("nepal", "Nepal: 4,000 flood-missing declared dead (26 Nov)"),
    ("kim", "Kim's nuclear tour, KCNA (26 Nov)"),
    ("migration", "UK net migration 77,000 (26 Nov)"),
    ("depardieu", "Depardieu to stand trial (26 Nov)"),
    ("rodgers", "Steelers release Rodgers (25 Nov)"),
    ("cairo", "Cairo tanker fire, 31 dead (25 Nov)"),
    ("tariff", "Trump 25% India tariff (26 Nov)"),
]

SOURCES_LINE = ("Sources: Reuters · AP · BBC · GOV.UK · UNI Global · NZ "
                "Electoral Commission · FAO/WFP · Guardian · SCMP. "
                "Scenes are drawn illustrations, not photographs.")


# ------------------------------------------------------------------ gate
def gate():
    stories = LEADS + PICS + [
        dict(id="b%d" % (16 + i), n=16 + i, city=c, head=h, region=r)
        for i, (c, h, r) in enumerate(BRIEFS)]
    assert len(stories) == 50, len(stories)
    assert len({s["id"] for s in stories}) == 50, "duplicate story id"
    assert len({s["head"] for s in stories}) == 50, "duplicate headline"
    groups = {"lead": len(LEADS), "pic": len(PICS), "brief": len(BRIEFS)}
    assert groups == {"lead": 3, "pic": 12, "brief": 35}, groups
    counts = {}
    for s in stories:
        counts[s["region"]] = counts.get(s["region"], 0) + 1
    assert counts.get("AF", 0) >= 3, counts
    assert counts.get("EU", 0) >= 4, counts
    assert counts.get("AS", 0) >= 4, counts
    assert counts.get("AM", 0) >= 4, counts
    sports = [s for s in stories if "T20" in s["head"] or "Test" in s["head"]]
    assert len(sports) <= 3, sports
    charts = [s for s in stories if s.get("kind") == "chart"]
    assert len(charts) == 1, charts
    assert charts[0]["n"] > 3, "chart must not be in the top-3"
    big5 = {"dwpcyber", "amazon", "budget", "eu-loan", "blackfriday"}
    top15 = {s["id"] for s in stories[:15]}
    assert big5 <= top15, big5 - top15
    assert {"dwpcyber", "amazon", "budget"} <= {s["id"] for s in stories[:3]}
    left_ids = {i for i, _ in LEFT_OUT}
    assert not (left_ids & {s["id"] for s in stories}), "left-out id is a headline"
    heads = " | ".join(s["head"] for s in stories)
    for _i, text in LEFT_OUT:
        core = text.split(" (")[0]
        assert core not in heads, "left-out headline on the page: %s" % core
    macys = [t for _i, t in LEFT_OUT if _i == "macys"][0]
    assert "POSTPONED to Sat 28 Nov 08:30 ET" in macys, macys
    assert "steps off" not in macys.lower().replace("not 'steps off'", ""), macys
    return counts


# ------------------------------------------------------------------ drawing
img = Image.new("RGB", (W, H), PAPER)
d = ImageDraw.Draw(img)

# Text boxes are registered per section; two boxes in one section may
# never overlap. This is the automatic backstop for the v1 bug: if a
# layout change ever packs lines tighter than the glyphs, the build
# fails loudly instead of shipping a smeared poster.
BOXES = {}


def put(section, x, y, s, font, fill):
    """Draw text, register its ink box, fail on any overlap in the section.

    The box is the actual ink (textbbox), not the font metrics box: the
    v1 bug was lines packed at metrics height, so this measures what the
    eye sees and demands at least 1px of clear ink between neighbours.
    """
    bbox = d.textbbox((x, y), s, font=font)
    box = (bbox[0], bbox[1], bbox[2], bbox[3])
    if box[0] < 0 or box[1] < 0 or box[2] > W or box[3] > H:
        raise SystemExit("text out of page in %s: %r at %s,%s" % (section, s, x, y))
    for (ox, oy, ox2, oy2, os_) in BOXES.setdefault(section, []):
        if box[0] < ox2 and ox < box[2] and box[1] < oy2 and oy < box[3]:
            raise SystemExit("OVERLAP in %s: %r hits %r" % (section, s, os_))
    BOXES[section].append((box[0], box[1], box[2], box[3], s))
    d.text((x, y), s, font=font, fill=fill)
    return box


def put_c(section, cx, y, s, font, fill):
    w = d.textlength(s, font=font)
    return put(section, cx - w / 2, y, s, font, fill)


def wrap(s, font, maxw):
    lines, cur = [], ""
    for word in s.split(" "):
        cand = word if not cur else cur + " " + word
        if d.textlength(cand, font=font) <= maxw:
            cur = cand
        else:
            if cur:
                lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)
    return lines


def wrap_put(section, x, y, s, font, fill, maxw, lh, max_lines):
    lines = wrap(s, font, maxw)
    if len(lines) > max_lines:
        raise SystemExit("wrap overflow in %s: %r -> %d lines (max %d)"
                         % (section, s, len(lines), max_lines))
    for i, line in enumerate(lines):
        put(section, x, y + i * lh, line, font, fill)
    return y + len(lines) * lh


def rule(y, weight=2):
    d.rectangle([M, y, M + CW, y + weight - 1], fill=INK)


# ------------------------------------------------------------------ scenes
def scene(kind, x, y, w, h):
    """Flat drawn illustration for one story. Simple shapes only."""
    if kind == "dwp":
        d.rectangle([x, y, x + w, y + h], fill=NAVY2)
        d.rectangle([x + 18, y + 12, x + w - 90, y + h - 22], fill=(210, 216, 228))
        d.rectangle([x + 30, y + 22, x + w - 102, y + 30], fill=RED)
        d.rectangle([x + 30, y + 36, x + w - 150, y + 42], fill=NAVY2)
        d.rectangle([x + 30, y + 46, x + w - 120, y + 52], fill=NAVY2)
        d.polygon([(x + w - 52, y + 12), (x + w - 22, y + 52),
                   (x + w - 82, y + 52)], fill=GOLD)
        d.text((x + w - 55, y + 30), "!", font=sans(20, True), fill=NAVY2)
        d.rectangle([x + 10, y + h - 12, x + w - 10, y + h - 8], fill=INK)
    elif kind == "amazon":
        d.rectangle([x, y, x + w, y + h], fill=(232, 222, 196))
        d.rectangle([x, y, x + w, y + 14], fill=RED)
        for i in range(5):
            d.rectangle([x + 14 + i * 58, y + 22, x + 52 + i * 58, y + 52],
                        fill=(176, 138, 74))
            d.rectangle([x + 14 + i * 58, y + 22, x + 52 + i * 58, y + 28],
                        fill=(140, 104, 52))
        d.rectangle([x + w - 120, y + 56, x + w - 16, y + h - 6], fill=WHITE)
        d.rectangle([x + w - 120, y + 56, x + w - 16, y + h - 6], outline=INK)
        d.text((x + w - 113, y + 58), "PAY · FAIR · UNION",
               font=sans(9, True), fill=RED)
    elif kind == "bundestag":
        d.rectangle([x, y, x + w, y + h], fill=(214, 202, 170))
        d.rectangle([x + 20, y + 44, x + w - 20, y + h - 8], fill=NAVY)
        for i in range(7):
            d.rectangle([x + 30 + i * 40, y + 50, x + 40 + i * 40, y + h - 8],
                        fill=PAPER)
        d.pieslice([x + w / 2 - 34, y + 2, x + w / 2 + 34, y + 56],
                   180, 360, fill=NAVY)
        d.rectangle([x + w - 118, y + 8, x + w - 12, y + 30], fill=RED)
        d.text((x + w - 112, y + 11), "€556BN", font=sans(13, True), fill=WHITE)
    elif kind == "eu":
        d.rectangle([x, y, x + w, y + h], fill=NAVY)
        for i in range(12):
            import math
            a = i * math.pi / 6
            cx = x + w / 2 + 52 * math.cos(a)
            cy = y + h / 2 + (h / 2 - 4) * math.sin(a)
            d.ellipse([cx - 2, cy - 2, cx + 2, cy + 2], fill=GOLD)
        d.text((x + w / 2 - 26, y + h / 2 - 10), "€45bn",
               font=sans(13, True), fill=WHITE)
    elif kind == "bags":
        d.rectangle([x, y, x + w, y + h], fill=(232, 214, 180))
        for i, col in enumerate((RED, NAVY, OCHRE)):
            bx = x + 24 + i * 66
            d.rectangle([bx, y + 16, bx + 52, y + h - 8], fill=col)
            d.arc([bx + 12, y + 4, bx + 40, y + 22], 180, 360, fill=INK, width=3)
        d.ellipse([x + w - 44, y + 6, x + w - 14, y + 26], fill=RED)
        d.text((x + w - 38, y + 9), "%", font=sans(14, True), fill=WHITE)
    elif kind == "chart":
        d.rectangle([x, y, x + w, y + h], fill=NAVY2)
        pts = [(x + 8, y + h - 8), (x + 52, y + h - 14), (x + 96, y + h - 12),
               (x + 140, y + h - 20), (x + 184, y + h - 18),
               (x + w - 34, y + 8)]
        d.line(pts, fill=GOLD, width=3)
        d.polygon([(x + w - 46, y + 4), (x + w - 30, y + 4),
                   (x + w - 34, y + 18)], fill=GOLD)
        d.text((x + 10, y + 4), "+4.3%", font=sans(13, True), fill=WHITE)
    elif kind == "kyiv":
        d.rectangle([x, y, x + w, y + h], fill=(196, 188, 158))
        for i, frac in enumerate((0.45, 0.65, 0.35, 0.55)):
            hh = frac * h
            d.rectangle([x + 16 + i * 56, y + h - hh - 8,
                         x + 44 + i * 56, y + h - 8], fill=CHARCOAL)
        d.ellipse([x + w - 62, y + 4, x + w - 22, y + 24], fill=GOLD)
        d.rectangle([x + 12, y + h - 8, x + w - 12, y + h - 4], fill=INK)
    elif kind == "ballot":
        d.rectangle([x, y, x + w, y + h], fill=(214, 202, 170))
        d.rectangle([x + w / 2 - 42, y + 10, x + w / 2 + 42, y + h - 6],
                    fill=NAVY)
        d.rectangle([x + w / 2 - 26, y + 6, x + w / 2 + 26, y + 16], fill=WHITE)
        d.line([(x + w / 2 - 14, y + 11), (x + w / 2 - 4, y + 14),
                (x + w / 2 + 15, y + 7)], fill=GOLD, width=4)
        d.text((x + 12, y + h - 22), "65 / 130", font=sans(13, True), fill=RED)
    elif kind == "tube":
        d.rectangle([x, y, x + w, y + h], fill=(232, 222, 196))
        d.ellipse([x + w / 2 - 30, y + 6, x + w / 2 + 30, y + h - 6],
                  outline=RED, width=6)
        d.rectangle([x + 16, y + h / 2 - 8, x + w - 16, y + h / 2 + 8], fill=NAVY)
        d.text((x + w / 2 - 34, y + h / 2 - 7), "TUBE",
               font=sans(11, True), fill=WHITE)
    elif kind == "shield":
        d.rectangle([x, y, x + w, y + h], fill=(196, 188, 158))
        d.polygon([(x + w / 2, y + 2), (x + w - 24, y + 8),
                   (x + w - 24, y + h - 8), (x + w / 2, y + h - 2),
                   (x + 24, y + h - 8), (x + 24, y + 8)], fill=NAVY)
        d.line([(x + w / 2 - 14, y + h / 2), (x + w / 2 - 3, y + h / 2 + 7),
                (x + w / 2 + 16, y + h / 2 - 7)], fill=GOLD, width=4)
    elif kind == "smoke":
        d.rectangle([x, y, x + w, y + h], fill=(206, 188, 158))
        for i, frac in enumerate((0.35, 0.5, 0.28, 0.42)):
            hh = frac * h
            d.rectangle([x + 14 + i * 52, y + h - hh - 6,
                         x + 40 + i * 52, y + h - 6], fill=CHARCOAL)
        d.ellipse([x + 30, y + 2, x + 62, y + 22], fill=GREY)
        d.ellipse([x + 120, y + 6, x + 150, y + 24], fill=GREY)
        d.ellipse([x + w - 52, y + h - 22, x + w - 30, y + h - 6], fill=RED)
    elif kind == "ferry":
        d.rectangle([x, y, x + w, y + h], fill=SKY)
        d.polygon([(x + 16, y + 26), (x + w - 30, y + 26),
                   (x + w - 52, y + h - 16), (x + 34, y + h - 16)], fill=WHITE)
        d.rectangle([x + 60, y + 10, x + 150, y + 26], fill=NAVY)
        for i in range(3):
            yy = y + h - 10 + i * 4
            d.line([(x + 8, yy), (x + w - 8, yy)], fill=NAVY, width=2)
    elif kind == "scales":
        d.rectangle([x, y, x + w, y + h], fill=(214, 202, 170))
        d.line([(x + w / 2, y + 4), (x + w / 2, y + h - 8)], fill=INK, width=3)
        d.line([(x + 40, y + 12), (x + w - 40, y + 12)], fill=INK, width=3)
        for cx in (x + 52, x + w - 52):
            d.line([(cx, y + 12), (cx, y + 18)], fill=INK, width=2)
            d.polygon([(cx - 13, y + 18), (cx + 13, y + 18), (cx, y + h - 4)],
                      fill=GOLD)
        d.rectangle([x + w / 2 - 14, y + h - 10, x + w / 2 + 14, y + h - 6],
                    fill=INK)
    elif kind == "desert":
        d.rectangle([x, y, x + w, y + h], fill=(232, 204, 150))
        d.ellipse([x + w - 56, y + 2, x + w - 16, y + 26], fill=GOLD)
        d.polygon([(x, y + h - 2), (x + 70, y + 12), (x + 150, y + h - 2)],
                  fill=(198, 158, 92))
        d.polygon([(x + 110, y + h - 2), (x + 190, y + 14),
                   (x + w, y + h - 2)], fill=(176, 132, 74))
        d.text((x + 12, y + 8), "300+", font=sans(16, True), fill=RED_DK)
    elif kind == "wheat":
        d.rectangle([x, y, x + w, y + h], fill=(214, 202, 170))
        for i in range(3):
            cx = x + 50 + i * 60
            d.line([(cx, y + 6), (cx, y + h - 6)], fill=(140, 110, 50), width=3)
            for j in range(4):
                yy = y + 8 + j * 4
                d.ellipse([cx - 8, yy, cx - 1, yy + 5], fill=GOLD)
                d.ellipse([cx + 1, yy, cx + 8, yy + 5], fill=GOLD)
        d.polygon([(x + w - 46, y + 4), (x + w - 20, y + 22),
                   (x + w - 62, y + 22)], fill=RED)
        d.text((x + w - 45, y + 8), "!", font=sans(12, True), fill=WHITE)


# ------------------------------------------------------------------ map
NA = [(-168, 66), (-140, 70), (-125, 72), (-110, 68), (-95, 69), (-85, 66),
      (-75, 62), (-60, 55), (-55, 47), (-70, 42), (-75, 35), (-80, 32),
      (-90, 30), (-97, 26), (-105, 20), (-110, 23), (-115, 30), (-125, 40),
      (-125, 49), (-140, 60), (-155, 58), (-165, 60), (-168, 66)]
SA = [(-80, 10), (-75, 5), (-70, 0), (-60, -5), (-50, -5), (-40, -10),
      (-35, -15), (-40, -25), (-48, -28), (-55, -35), (-65, -40), (-70, -50),
      (-73, -45), (-75, -35), (-80, -20), (-80, -10), (-80, 10)]
EU = [(-10, 36), (-9, 43), (-2, 48), (0, 50), (5, 53), (8, 57), (10, 59),
      (18, 56), (21, 55), (24, 59), (28, 60), (30, 62), (25, 65), (20, 70),
      (15, 68), (10, 64), (5, 60), (0, 55), (-5, 50), (-10, 43), (-10, 36)]
AF = [(-17, 15), (-15, 25), (-10, 30), (-5, 35), (10, 37), (20, 32),
      (30, 31), (35, 28), (40, 20), (43, 12), (48, 11), (51, 10), (44, 0),
      (40, -10), (35, -20), (30, -30), (20, -35), (15, -30), (12, -18),
      (10, -5), (8, 4), (0, 6), (-8, 5), (-15, 10), (-17, 15)]
AS = [(30, 62), (40, 68), (55, 70), (70, 72), (90, 75), (110, 76),
      (130, 72), (150, 70), (170, 66), (178, 65), (170, 60), (160, 55),
      (150, 50), (140, 45), (135, 40), (130, 35), (127, 38), (122, 32),
      (120, 25), (110, 20), (105, 10), (100, 8), (95, 15), (90, 22),
      (85, 20), (80, 15), (75, 10), (72, 20), (65, 25), (58, 26), (52, 28),
      (48, 30), (42, 35), (38, 40), (35, 45), (30, 50), (30, 62)]
AU = [(114, -22), (122, -14), (132, -12), (142, -11), (150, -22),
      (153, -27), (150, -37), (140, -38), (130, -32), (124, -33),
      (115, -35), (114, -30), (114, -22)]

# pins: (story number, lon, lat, display dx, display dy). Two London and
# two Berlin stories share a city, so the second dot is nudged with a
# leader line back to its true spot instead of being drawn on top.
PINS = [
    (1, -0.1, 51.5, -9, -9), (2, -30, 10, 0, 0), (3, 13.4, 52.5, 7, -11),
    (4, 4.35, 50.85, -11, 9), (5, -74, 40.7, 0, 0), (6, 127, 37.5, 0, 0),
    (7, 30.5, 50.5, 13, -3), (8, 174.8, -41.3, 0, 0), (9, -0.1, 51.5, 11, 3),
    (10, 13.4, 52.5, 11, 9), (11, 44, 13.6, 0, 0), (12, 114.2, 22.3, 0, 0),
    (13, 36.8, -1.3, 0, 0), (14, -8, 12.6, 0, 0), (15, 32.5, 15.6, -13, 10),
]


def project(lon, lat, mx, my, mw, mh):
    return (mx + ((lon + 180) / 360) * mw,
            my + ((90 - lat) / 180) * mh)


# ------------------------------------------------------------------ page
def build():
    counts = gate()
    d.rectangle([0, 0, W, H], fill=PAPER)
    d.rectangle([4, 4, W - 5, H - 5], outline=INK, width=2)

    # ---- top bar
    put("topbar", M, 8, "THE WORLD IN ONE PAGE", sans(11, True), RED)
    put_c("topbar", 512, 8, "DAY 331 OF 2026", sans(11, True), INK)
    right = "50 STORIES · 7 REGIONS · FRIDAY'S NEWS"
    put("topbar", W - M - d.textlength(right, font=sans(11, True)), 8,
        right, sans(11, True), INK)
    rule(24)

    # ---- masthead
    put_c("masthead", 512, 22, "Friday 27 November 2026",
          serif(56, True), INK)
    put_c("masthead", 512, 94,
          "Cyber attack downs UK benefits · Amazon strikers walk out in "
          "20 countries · Berlin passes a €556bn budget",
          serif(15), RED)
    rule(114)
    rule(117, 1)

    # ---- region bar
    y = 121
    order = ["EU", "ME", "AF", "AS", "AM", "OC", "WO"]
    chip_w = (CW - 6 * 4) / 7
    for i, key in enumerate(order):
        cx0 = M + i * (chip_w + 4)
        d.rectangle([cx0, y, cx0 + chip_w, y + 18], fill=REGION_COLORS[key])
        label = "%s %d" % (REGION_NAMES[key], counts[key])
        put_c("regions", cx0 + chip_w / 2, y + 3, label, sans(11, True), WHITE)

    # ---- THE DAY IN UTC
    y = 143
    d.rectangle([M, y, M + 108, y + 34], fill=NAVY)
    put("utc", M + 8, y + 4, "THE DAY", sans(11, True), WHITE)
    put("utc", M + 8, y + 18, "IN UTC", sans(11, True), WHITE)
    cell_w = (CW - 108 - 6 * 3) / 6
    for i, (t, txt) in enumerate(UTC_ITEMS):
        cx = M + 108 + 3 + i * (cell_w + 3)
        put("utc", cx + 4, y + 2, t, sans(11, True), RED)
        lines = wrap(txt, sans(10), cell_w - 8)
        if len(lines) > 2:
            raise SystemExit("UTC item too long: %r" % txt)
        for j, line in enumerate(lines):
            put("utc", cx + 4, y + 16 + j * 11, line, sans(10), INK)
        if i < 5:
            d.line([(cx + cell_w, y + 4), (cx + cell_w, y + 30)],
                   fill=PAPER2, width=1)

    # ---- THE DAY IN NUMBERS
    y = 181
    d.rectangle([M, y, M + 108, y + 52], fill=INK)
    put("numbers", M + 8, y + 8, "THE DAY", sans(11, True), WHITE)
    put("numbers", M + 8, y + 22, "IN NUMBERS", sans(11, True), WHITE)
    for i, (num, cap1, cap2) in enumerate(NUMBERS):
        cx = M + 108 + 3 + i * (cell_w + 3)
        put("numbers", cx + 4, y + 2, num, serif(24, True), RED)
        put("numbers", cx + 4, y + 32, cap1, sans(9, True), INK)
        put("numbers", cx + 4, y + 42, cap2, sans(9), INKSOFT)
        if i < 5:
            d.line([(cx + cell_w, y + 4), (cx + cell_w, y + 48)],
                   fill=PAPER2, width=1)

    # ---- leads
    y = 239
    lead_w = 322
    for i, L in enumerate(LEADS):
        lx = M + i * (lead_w + 15)
        sec = "lead%d" % (i + 1)
        scene(L["scene"], lx, y, lead_w, 74)
        d.rectangle([lx, y, lx + lead_w, y + 74], outline=INK, width=2)
        d.ellipse([lx + lead_w - 30, y + 6, lx + lead_w - 6, y + 30],
                  fill=RED)
        put_c("badges", lx + lead_w - 18, y + 9, str(L["n"]),
              sans(13, True), WHITE)
        ly = y + 80
        put(sec, lx, ly, "%s · %s" % (L["city"], L["beat"]),
            sans(11, True), RED)
        ly += 16
        ly = wrap_put(sec, lx, ly, L["head"], serif(20, True), INK,
                      lead_w, 23, 2)
        ly += 3
        ly = wrap_put(sec, lx, ly, L["deck"], sans(11.5), INK,
                      lead_w, 14.5, 2)
        ly += 5
        put(sec, lx, ly, "REPORTED · " + L["source"], sans(9, True), RED)
    y = 239 + 192

    # ---- in pictures
    d.rectangle([M, y, M + CW, y + 18], fill=INK)
    put("picslabel", M + 8, y + 3, "IN PICTURES — 12 STORIES",
        sans(11, True), WHITE)
    y += 24
    card_w, card_h = 242, 82
    for i, P in enumerate(PICS):
        cx = M + (i % 4) * (card_w + 8)
        cy = y + (i // 4) * (card_h + 7)
        sec = "pic%d" % P["n"]
        scene(P["scene"], cx, cy, card_w, 28)
        d.rectangle([cx, cy, cx + card_w, cy + 28], outline=INK, width=1)
        d.ellipse([cx + card_w - 24, cy + 4, cx + card_w - 6, cy + 22],
                  fill=RED)
        put_c("badges", cx + card_w - 15, cy + 6, str(P["n"]),
              sans(10, True), WHITE)
        ty = cy + 31
        put(sec, cx, ty, "%d · %s" % (P["n"], P["city"]),
            sans(9.5, True), RED)
        ty += 11
        ty = wrap_put(sec, cx, ty, P["head"], serif(12.5, True), INK,
                      card_w, 15.5, 2)
        put(sec, cx, cy + card_h - 9, P["source"], sans(8.5, True), INKSOFT)
    y += 3 * card_h + 2 * 7 + 6

    # ---- where it happened + briefs
    d.rectangle([M, y, M + CW, y + 18], fill=INK)
    put("maplabel", M + 8, y + 3, "WHERE IT HAPPENED", sans(11, True), WHITE)
    put("maplabel", 358, y + 3,
        "ALSO ON FRIDAY 27 NOVEMBER — 35 MORE STORIES",
        sans(11, True), WHITE)
    y += 24
    map_x, map_y, map_w, map_h = M, y, 330, 213
    d.rectangle([map_x, map_y, map_x + map_w, map_y + map_h], fill=PAPER2)
    d.rectangle([map_x, map_y, map_x + map_w, map_y + map_h],
                outline=INK, width=1)
    # continents drawn in a 330x133 band, centred vertically
    band_h = 133
    band_y = map_y + 18
    for poly in (NA, SA, EU, AF, AS, AU):
        pts = [project(lo, la, map_x, band_y, map_w, band_h) for lo, la in poly]
        d.polygon(pts, fill=SAGE)
    put("map", map_x + 10, band_y + 8, "ATLANTIC", sans(8, True), INKSOFT)
    put("map", map_x + 218, band_y + 96, "INDIAN", sans(8, True), INKSOFT)
    put("map", map_x + 8, band_y + 112, "PACIFIC", sans(8, True), INKSOFT)
    for n, lo, la, dx, dy in PINS:
        px, py = project(lo, la, map_x, band_y, map_w, band_h)
        qx, qy = px + dx, py + dy
        if dx or dy:
            d.line([(px, py), (qx, qy)], fill=INKSOFT, width=1)
        d.ellipse([qx - 7, qy - 7, qx + 7, qy + 7], fill=WHITE)
        d.ellipse([qx - 6, qy - 6, qx + 6, qy + 6], fill=RED)
        put_c("badges", qx, qy - 5, str(n), sans(8, True), WHITE)
    put("map", map_x + 6, map_y + map_h - 62,
        "Pins = story numbers 1–15.", sans(9, True), INK)
    put("map", map_x + 6, map_y + map_h - 51,
        "2 is worldwide; 9 and 10 are nudged", sans(9), INKSOFT)
    put("map", map_x + 6, map_y + map_h - 40,
        "off London and Berlin with leader lines.", sans(9), INKSOFT)
    wrap_put("map", map_x + 6, map_y + map_h - 28, SOURCES_LINE,
             sans(8.5), INKSOFT, map_w - 12, 10, 3)
    # briefs, two columns, 18 + 17 rows
    bx0, bw = 358, 320
    for i, (city, head, _r) in enumerate(BRIEFS):
        col, row = (0, i) if i < 18 else (1, i - 18)
        bx = bx0 + col * (bw + 12)
        by = map_y + row * 11.8
        num = "%d." % (16 + i)
        put("briefs", bx, by, num, sans(10, True), RED)
        nx = bx + d.textlength(num + " ", font=sans(10, True))
        line = "%s — %s" % (city, head)
        w = d.textlength(line, font=sans(10))
        if nx + w > bx + bw:
            raise SystemExit("brief too wide: %r" % line)
        put("briefs", nx, by, city, sans(10, True), INK)
        cx2 = nx + d.textlength(city + " — ", font=sans(10))
        put("briefs", cx2, by, head, sans(10), INK)
    y = map_y + map_h + 6

    # ---- DATE CHECK footer
    intro = ("DATE CHECK — Every story here happened, or was first "
             "reported, on Fri 27 Nov 2026. LEFT OUT: ")
    left = " · ".join(t for _i, t in LEFT_OUT) + "."
    d.rectangle([M, y, M + CW, y + 54], outline=RED, width=2)
    d.rectangle([M, y, M + 108, y + 54], fill=RED)
    put("datecheck", M + 8, y + 10, "DATE", sans(11, True), WHITE)
    put("datecheck", M + 8, y + 26, "CHECK", sans(11, True), WHITE)
    wrap_put("datecheck", M + 116, y + 4, intro + left, sans(9.5), INK,
             CW - 124, 12.5, 4)
    y += 54
    if y > 1018:
        raise SystemExit("page overflow: ends at y=%d" % y)
    img.save(OUT, optimize=True)
    print("entry.png: %dx%d, %d bytes -> %s"
          % (W, H, os.path.getsize(OUT), OUT))
    print("stories: 3 leads + 12 pictures + 35 briefs = 50; regions %s"
          % (counts,))
    print("gate: big-5 in top-15, chart=1 (not top-3), sport<=3, "
          "DATE CHECK consistent")


if __name__ == "__main__":
    build()
