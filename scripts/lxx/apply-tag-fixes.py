"""Re-apply hand-corrected English tagging of the LXX pane after a rebuild.

build-lxx.py aligns the English (Brenton) to the Greek automatically; a few verses
were then corrected by hand (e.g. Ps 22:16 "they pierced" = ὤρυξαν, G3736). Those
verses' tokens are kept in scripts/lxx/tag-fixes.json ("book:chapter:verse" ->
tokens). After build-lxx.py, run this, then rebuild the LXX concordance
(node scripts/build-concordance.mjs ...) and the manifest.

    python3 scripts/lxx/apply-tag-fixes.py
"""
import json
import os

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
FIXES = json.load(open(os.path.join(os.path.dirname(__file__), "tag-fixes.json"), encoding="utf-8"))

by_book = {}
for ref, toks in FIXES.items():
    b, c, v = map(int, ref.split(":"))
    by_book.setdefault(b, []).append((c, v, toks))

for b, items in by_book.items():
    path = os.path.join(ROOT, "public", "data", "bibles", "lxx", f"{b}.json")
    raw = open(path, encoding="utf-8").read()
    d = json.loads(raw)
    for c, v, toks in items:
        text = d["v"][str(c)][v - 1]
        if " ".join(t["t"] for t in toks) != text:
            print(f"skipped {b}:{c}:{v}: the verse text changed")
            continue
        d["w"][str(c)][v - 1] = toks
        print(f"fixed {b}:{c}:{v}")
    out = json.dumps(d, ensure_ascii=False, separators=(",", ":"))
    open(path, "w", encoding="utf-8").write(out + ("\n" if raw.endswith("\n") else ""))
