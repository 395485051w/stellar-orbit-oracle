#!/usr/bin/env python3
"""Render screenshots + demo slides from real history.json data (PIL)."""
import json, os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
hist = json.load(open(os.path.join(ROOT, "history.json")))
hist.sort(key=lambda e: e["ts"])
latest = hist[-1]; m = latest["metrics"]
BG, CARD, LINE, TEXT, DIM, ACC, GOOD, BAD = (
    (11,16,32),(20,27,51),(38,48,90),(232,236,248),(154,166,199),
    (125,211,252),(74,222,128),(248,113,113))
FD = "/usr/share/fonts/truetype/dejavu/"
def F(sz, bold=False):
    return ImageFont.truetype(FD + ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"), sz)
def canvas(w=1280, h=720):
    im = Image.new("RGB", (w, h), BG); return im, ImageDraw.Draw(im)
def card(d, x, y, w, h, k, v, sub=""):
    d.rounded_rectangle([x, y, x+w, y+h], 12, fill=CARD, outline=LINE)
    d.text((x+16, y+12), k.upper(), font=F(15), fill=DIM)
    d.text((x+16, y+36), str(v), font=F(34, True), fill=TEXT)
    if sub: d.text((x+16, y+82), sub, font=F(15), fill=DIM)
def title(d, t, s, x=48, y=40):
    d.text((x, y), t, font=F(40, True), fill=TEXT)
    d.text((x, y+54), s, font=F(20), fill=DIM)

os.makedirs(os.path.join(ROOT, "docs"), exist_ok=True)
os.makedirs(os.path.join(ROOT, "slides"), exist_ok=True)

# screenshot 1: dashboard summary
im, d = canvas()
title(d, "Orbit Funding Oracle", "Funding/basis crowding snapshots anchored on Stellar testnet")
d.text((48, 130), f"Latest snapshot {latest['ts']}  ·  SHA-256 {latest['sha256'][:24]}…", font=F(17), fill=ACC)
cards = [("Contracts", m["contracts"], "top perpetuals"), ("Crowding alerts", m["alerts"],
         f"{m['divergences']} divergences"), ("Extreme funding", m["extremeFunding"], "|funding| ≥ 0.05%"),
         ("Anchored snapshots", len(hist), "all verifiable on testnet")]
for i, (k, v, s) in enumerate(cards):
    card(d, 48 + i*302, 180, 282, 120, k, v, s)
d.text((48, 340), "Top crowding alerts", font=F(24, True), fill=TEXT)
alerts = sorted(latest["alerts"], key=lambda a: -abs(a["f"]))[:7]
y = 390
for a in alerts:
    d.text((48, y), a["s"], font=F(19), fill=TEXT)
    d.text((380, y), a["m"], font=F(19), fill=DIM)
    d.text((820, y), f"funding {a['f']:+.4f}%", font=F(19), fill=GOOD if a["f"] >= 0 else BAD)
    d.text((1040, y), f"basis {a['b']:+.4f}%", font=F(19), fill=GOOD if a["b"] >= 0 else BAD)
    y += 38
im.save(os.path.join(ROOT, "docs/screenshot-1.png"))

# screenshot 2: anchored history + trend
im, d = canvas()
title(d, "Anchored history", "Every row is a Stellar testnet transaction — open it on stellar.expert")
y = 150
for e in reversed(hist):
    d.rounded_rectangle([48, y, 1232, y+86], 12, fill=CARD, outline=LINE)
    d.text((68, y+12), e["ts"], font=F(19, True), fill=TEXT)
    d.text((68, y+44), f"sha256 {e['sha256'][:32]}…   tx {e['tx'][:32]}…", font=F(16), fill=DIM)
    d.text((980, y+24), f"{e['metrics']['alerts']} alerts", font=F(24, True), fill=ACC)
    y += 104
vals = [e["metrics"]["alerts"] for e in hist]
d.text((48, y+16), "Alert trend: " + " → ".join(map(str, vals)), font=F(22), fill=GOOD)
im.save(os.path.join(ROOT, "docs/screenshot-2.png"))

# slides for video
def slide(n, t, lines):
    im, d = canvas()
    d.rectangle([0, 0, 1280, 10], fill=ACC)
    title(d, t, "", y=70)
    y = 190
    for ln in lines:
        d.text((64, y), ln, font=F(28), fill=TEXT if not ln.startswith("·") else DIM)
        y += 52
    d.text((64, 650), "Orbit Funding Oracle · Stellar Hacks: Full Orbit", font=F(18), fill=DIM)
    im.save(os.path.join(ROOT, f"slides/slide-{n}.png"))

slide(1, "Orbit Funding Oracle", ["Crowding snapshots you can verify later —",
    "anchored on Stellar, not screenshots."])
slide(2, "The problem", ["Funding/basis dashboards show positioning now,", "but history is editable.",
    "· Backtests and alerts can be quietly rewritten", "· Nobody can prove what the monitor showed"])
slide(3, "How it works", [f"1. Snapshot top {m['contracts']} perpetuals (CoinGecko)",
    "2. Compute crowding alerts, SHA-256 the snapshot",
    "3. Anchor hash on Stellar testnet (manageData)",
    "4. Anyone re-hashes and compares — MATCH or edited"])
slide(4, "Live anchored data", [f"Latest: {m['alerts']} crowding alerts across {m['contracts']} contracts",
    f"Largest |funding|: {m['maxAbsFunding']['s']} {m['maxAbsFunding']['f']:+.4f}%",
    f"Largest |basis|: {m['maxAbsBasis']['s']} {m['maxAbsBasis']['b']:+.4f}%",
    f"{len(hist)} snapshots anchored so far, hourly"])
slide(5, "Verify it yourself", ["node snapshot.mjs  ·  node anchor.mjs  ·  node verify.mjs",
    "→ MATCH ✓ against the on-chain hash",
    "· Every historical entry verifiable by tx hash",
    "· Testnet only, no real funds"])
print("media done", len(hist), "entries")
