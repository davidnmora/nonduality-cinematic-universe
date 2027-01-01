"""Apply hand corrections, validate every table, and write the files the site reads.

Usage: python pipeline/build.py            (writes web/public/data/)
"""
import json
import shutil
import sys
from itertools import combinations
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
OUT = ROOT / "web" / "public" / "data"

KEYS = {
    "people": lambda r: r["id"],
    "relations": lambda r: r["id"],
    "media": lambda r: r["id"],
    "themes": lambda r: r["id"],
    "quotes": lambda r: r["id"],
    "banter": lambda r: r["id"],
    "quote_themes": lambda r: r["quote"],
    "personas": lambda r: r["person"],
    "paths": lambda r: r["id"],
    "faces": lambda r: r["person"],
    "offerings": lambda r: r["id"],
    "scores": lambda r: f"{r['person']}/{r['axis']}",
    "playlists": lambda r: f"{r['playlist']}/{r['position']}",
}


def load(path, default):
    return json.loads(path.read_text()) if path.exists() else default


def apply_overrides(tables, overrides):
    """Return new tables with corrections applied, plus any problems found."""
    out, problems = {}, []
    for name, rows in tables.items():
        key = KEYS[name]
        merged = {}
        for row in rows:
            if key(row) in merged:
                problems.append(f"{name}: duplicate key {key(row)}")
            merged[key(row)] = row
        for k, patch in overrides.get(name, {}).items():
            if patch is None:
                if merged.pop(k, None) is None:
                    problems.append(f"overrides/{name}: nothing to remove at {k}")
            else:
                merged[k] = {**merged.get(k, {}), **patch}
        out[name] = list(merged.values())

    # Removing a person removes every trace of them.
    gone = {k for k, v in overrides.get("people", {}).items() if v is None}
    out["relations"] = [r for r in out["relations"] if not gone & {r.get("from"), r.get("to")}]
    for name in ("scores", "quotes", "banter", "personas", "paths", "faces", "offerings"):
        out[name] = [row for row in out[name] if row.get("person") not in gone]
    out["quote_themes"] = [x for x in out["quote_themes"] if x["quote"].split("/")[0] not in gone]
    out["media"] = [
        {**m, "people": [p for p in m.get("people", []) if p["person"] not in gone]} for m in out["media"]
    ]
    return out, problems


def appearances(media):
    """One appeared_with link per pair of people credited on the same video or interview."""
    shared = {}
    for m in media:
        ids = sorted({c["person"] for c in m["people"] if c["role"] in ("speaker", "host", "guest")})
        for pair in combinations(ids, 2):
            shared.setdefault(pair, []).append(m)
    links = []
    for (a, b), items in sorted(shared.items()):
        # An undated item is no evidence of being recent, so prefer the latest dated one as the source.
        shown = max(items, key=lambda m: m["date"] or "")
        links.append(
            {
                "id": f"{a}--appeared_with--{b}",
                "from": a,
                "to": b,
                "type": "appeared_with",
                "confidence": "high",
                "source": shown["url"],
                "evidence": shown["title"][:300],
                "note": f"{len(items)} times" if len(items) > 1 else None,
            }
        )
    return links


def check_schema(tables):
    problems = []
    for name, rows in tables.items():
        schema = json.loads((DATA / "schema" / f"{name}.schema.json").read_text())
        for err in Draft202012Validator(schema).iter_errors(rows):
            path = list(err.absolute_path)
            row = rows[path[0]] if path else {}
            label = row.get("id") or row.get("person") or (path[0] if path else "")
            problems.append(f"{name}[{label}] {'.'.join(map(str, path[1:]))}: {err.message[:200]}")
    return problems


def check_references(t):
    problems = []
    people = {p["id"]: p for p in t["people"]}
    media = {m["id"] for m in t["media"]}
    themes = {x["id"] for x in t["themes"]}

    def need(ok, message):
        if not ok:
            problems.append(message)

    for p in people.values():
        if p["born"] is not None and p["died"] is not None:
            need(p["born"] <= p["died"], f"people[{p['id']}]: died before born")
        need(not (p["living"] and p["died"] is not None), f"people[{p['id']}]: living but has a death year")
        dated = [p["active_from"], p["born"], p["died"], p.get("active_from_guess"), p["dates_note"]]
        need(any(d is not None for d in dated), f"people[{p['id']}]: nothing to place them on the timeline by")
        need(p["active_from"] is None or "active_from_guess" not in p, f"people[{p['id']}]: a sourced start year and a guess")
        urls = [link["url"] for link in p["links"]]
        need(len(urls) == len(set(urls)), f"people[{p['id']}]: the same link twice")
    for r in t["relations"]:
        rid = r["id"]
        for end in ("from", "to"):
            need(r[end] in people, f"relations[{rid}]: unknown person {r[end]}")
        need(r["from"] != r["to"], f"relations[{rid}]: links a person to themselves")
        need(rid == f"{r['from']}--{r['type']}--{r['to']}", f"relations[{rid}]: id does not match its fields")
        need(
            (r["source"] is None) == (r["confidence"] == "unverified"),
            f"relations[{rid}]: a link has a source, or is marked unverified, never both or neither",
        )
        student, teacher = people.get(r["from"]), people.get(r["to"])
        if student and r["to"] == "buddha":  # he influenced nearly everyone here, so only his early heirs are linked
            need(not student["living"] and (student["born"] or 0) < 600, f"relations[{rid}]: too late to link to the Buddha")
        if student and teacher and r["type"] in ("student_of", "spent_time_with", "authorized_by"):
            if teacher["died"] is not None and student["born"] is not None:
                need(student["born"] <= teacher["died"], f"relations[{rid}]: student born after the teacher died")
    for m in t["media"]:
        for c in m["people"]:
            need(c["person"] in people, f"media[{m['id']}]: unknown person {c['person']}")
        for x in m["themes"]:
            need(x["theme"] in themes, f"media[{m['id']}]: unknown theme {x['theme']}")
    for x in t["themes"]:
        need(x["parent"] is None or x["parent"] in themes, f"themes[{x['id']}]: unknown parent {x['parent']}")
    for s in t["scores"]:
        need(s["person"] in people, f"scores: unknown person {s['person']}")
    for name in ("quotes", "banter"):
        for q in t[name]:
            need(q["person"] in people, f"{name}[{q['id']}]: unknown person {q['person']}")
            need(q["id"].startswith(q["person"] + "/"), f"{name}[{q['id']}]: id does not match its person")
    lines = {q["id"] for name in ("quotes", "banter") for q in t[name]}
    groups = {x["id"] for x in t["themes"] if x["parent"] is None}
    for x in t["quote_themes"]:
        need(x["quote"] in lines, f"quote_themes: unknown quote {x['quote']}")
        for theme in x["themes"]:
            need(theme in themes - groups, f"quote_themes[{x['quote']}]: unknown theme, or a group: {theme}")
    for x in t["personas"]:
        need(x["person"] in people, f"personas: unknown person {x['person']}")
    for f in t["faces"]:
        need(f["person"] in people, f"faces: unknown person {f['person']}")
        need((DATA / "faces" / f"{f['person']}.webp").exists(), f"faces: no image for {f['person']}")
    for x in t["paths"]:
        need(x["person"] in people, f"paths[{x['id']}]: unknown person {x['person']}")
        need(x["id"] == f"{x['person']}/{x['tie']}/{x['tradition']}", f"paths[{x['id']}]: id does not match its fields")
        need(x["tradition"] != "any" or x["tie"] == "teaches_outside", f"paths[{x['id']}]: 'any' needs teaches_outside")
    for x in t["offerings"]:
        need(x["person"] in people, f"offerings[{x['id']}]: unknown person {x['person']}")
        need(x["id"].startswith(x["person"] + "/"), f"offerings[{x['id']}]: id does not match its person")
        need(people.get(x["person"], {}).get("living") is not False, f"offerings[{x['id']}]: no longer living")
    for p in t["playlists"]:
        need(p["media"] in media, f"playlists: unknown media {p['media']}")
    return problems


def main():
    raw = {name: load(DATA / f"{name}.json", []) for name in KEYS}
    overrides = {name: load(DATA / "overrides" / f"{name}.json", {}) for name in KEYS}
    tables, problems = apply_overrides(raw, overrides)
    tables["relations"] += appearances(tables["media"])
    problems += check_schema(tables)
    if not problems:  # reference checks assume well-formed rows
        problems += check_references(tables)
    if problems:
        print("\n".join(problems), file=sys.stderr)
        sys.exit(f"{len(problems)} problems; nothing written")
    OUT.mkdir(parents=True, exist_ok=True)
    for name, rows in tables.items():
        (OUT / f"{name}.json").write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")))
    shutil.rmtree(OUT / "faces", ignore_errors=True)  # so a removed person's picture goes too
    (OUT / "faces").mkdir()
    for f in tables["faces"]:
        shutil.copy(DATA / "faces" / f"{f['person']}.webp", OUT / "faces")
    print(", ".join(f"{len(rows)} {name}" for name, rows in tables.items()))
    plain = {p["id"] for p in tables["people"]} - {x["person"] for x in tables["personas"]}
    if plain:
        print(f"no persona yet: {', '.join(sorted(plain))}")
    untagged = {q["id"] for name in ("quotes", "banter") for q in tables[name]} - {x["quote"] for x in tables["quote_themes"]}
    if untagged:
        print(f"quotes with no themes yet: {len(untagged)}")


if __name__ == "__main__":
    main()
