"""Write data/research/cast.html, a page for reading through everyone's superhero persona and funny lines (not published).

Usage: python pipeline/cast.py      (after `make data`)
"""
import json
from html import escape as e
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "research" / "cast.html"

STYLE = """
body{font:16px/1.45 system-ui;background:#14141c;color:#e9e5dc;margin:2rem auto;max-width:92rem;padding:0 1rem}
h1,h2{font-family:Georgia,serif;font-weight:400}h2{margin:.1rem 0;font-size:1.35rem}a{color:#e0b063}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(22rem,1fr));gap:1rem}
article{background:#1e1e2a;border-radius:10px;padding:1rem}.top{display:flex;gap:.8rem;align-items:center}
.face{width:84px;height:84px;flex:none;object-fit:contain}.blank{background:#f4efe2;border-radius:50%}
.name{color:#a09aa8;margin:0}.joke{font-style:italic;color:#e0b063}dl{margin:.5rem 0;font-size:.92rem}dt{float:left;clear:left;width:4.2rem;color:#a09aa8}dd{margin:0 0 0 4.4rem}
blockquote{margin:.6rem 0;padding:.5rem .8rem;background:#f4efe2;color:#26232b;border-radius:10px}blockquote a{color:#8a5a12}
small{display:block;color:#6a6470}li{font-size:.88rem;color:#c3bdcb}ul{padding-left:1.1rem;margin:.4rem 0}
"""


def main():
    load = lambda name: json.loads((ROOT / "web/public/data" / f"{name}.json").read_text())
    people = {p["id"]: p for p in load("people")}
    faces = {f["person"] for f in load("faces")}
    cards = []
    first = ["kat-van-oudheusden", "suzanne-chang", "zubin-damania", "angelo-dilullo", "christina-guimond", "zhuangzi", "ram-dass"]
    order = lambda x: (first.index(x["person"]) if x["person"] in first else 99, not people[x["person"]]["major"], people[x["person"]]["name"])
    for x in sorted(load("personas"), key=order):
        i = x["person"]
        face = f'<img class="face" loading="lazy" alt="" src="../faces/{i}.webp">' if i in faces else '<div class="face blank"></div>'
        lines = "".join(
            f'<blockquote>{f"<small>{e(q["context"])}</small>" if "context" in q else ""}“{e(q["text"])}”'
            f'<small><a href="{e(q["source"])}">{e(q["work"] or "source")}</a> · {q["id"]}</small></blockquote>'
            for q in load("banter") if q["person"] == i
        )
        facts = "".join(f'<li>{e(f["fact"])} <a href="{e(f["source"])}">source</a></li>' for f in x["facts"])
        cards.append(
            f'<article id="{i}"><div class="top">{face}<div><h2>{e(x["title"])}</h2><p class="name">{e(people[i]["name"])}</p></div></div>'
            f'<p class="joke">{e(x["narrator"])}</p><dl><dt>Power</dt><dd>{e(x["power"])}</dd><dt>Prop</dt><dd>{e(x["prop"])}</dd>'
            f'<dt>Wears</dt><dd>{e(x["cape"] or "no cape")}</dd><dt>Habit</dt><dd>{e(x["habit"])}</dd></dl>{lines}<ul>{facts}</ul></article>'
        )
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(
        f'<!doctype html><html lang="en"><meta charset="utf-8"><title>The cast</title><style>{STYLE}</style><h1>The cast</h1>'
        "<p>White boxes are real, sourced words. Everything else in a card is our joke, except the facts at the bottom.</p>"
        f'<main>{"".join(cards)}</main></html>'
    )
    print(f"{len(cards)} people in {OUT}")


if __name__ == "__main__":
    main()
