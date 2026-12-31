"""Merge themes chosen with pipeline/themes_brief.md into data/media.json.

Usage: python pipeline/apply_themes.py TAGS.tsv [...]

Rows marked `off` lose their place on the map unless they are in a playlist, are books, or are shared by two people;
data/off_topic.txt remembers them, so channels.py does not bring them back.
"""
import json
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"


def main():
    media = {m["id"]: m for m in json.loads((DATA / "media.json").read_text())}
    listed = {p["media"] for p in json.loads((DATA / "playlists.json").read_text())}
    path = DATA / "off_topic.txt"
    off = set(path.read_text().split()) if path.exists() else set()
    for name in sys.argv[1:]:
        for line in Path(name).read_text().splitlines():
            mid, tags = line.split("\t")
            row = media.get(mid)
            if row is None:
                continue
            if tags == "off" and mid.startswith("yt:") and mid not in listed and len(row["people"]) < 2:
                off.add(mid.removeprefix("yt:"))
                del media[mid]
                continue
            pairs = [] if tags in ("off", "none") else [part.split("=", 1) for part in tags.split(" ;; ")]
            row["themes"] = [{"theme": t, "evidence": e} for t, e in pairs]
    path.write_text("\n".join(sorted(off)) + "\n")
    (DATA / "media.json").write_text(json.dumps(list(media.values()), ensure_ascii=False, indent=1) + "\n")
    tagged = sum(bool(m["themes"]) for m in media.values())
    print(f"{len(media)} media, {tagged} with themes, {len(off)} off topic")


if __name__ == "__main__":
    main()
