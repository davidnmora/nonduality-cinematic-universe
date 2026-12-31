"""Cut the head out of each chosen photo (data/research/faces-*.json) and write data/faces/ and data/faces.json.

Usage: python pipeline/faces.py [person ...]     (all people without a face; named people are rebuilt)

The cutting itself is done by the pop-music data repo, a sibling folder: same matte, crop and eye line. Run this with that
repo's .venv, as `make faces` does. The finished files are committed, so the site never needs it.
"""
import json
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
RAW = DATA / "raw" / "faces"
OUT = DATA / "faces"
CUTTER = Path(os.environ.get("FACE_CUTTER", ROOT.parent / "pop-music-meta-folder" / "foundational-billboard-hits-data"))
SIZE = 256  # px; the eye line is at 42% of it and the face 30% wide

sys.path.insert(0, str(CUTTER))
from images.pipeline import config as C  # noqa: E402

C.IMAGES, C.RAW, C.WORK = DATA, RAW, RAW / "work"  # leave the other repo untouched
from images.pipeline.run import pick_default  # noqa: E402
from images.pipeline.compose import compose, matte, quality  # noqa: E402
from images.pipeline.detect import choose, prepare  # noqa: E402


def even(img):
    """One even grey for photos, paintings and statues alike: spread each face over the same range of tones."""
    p = np.asarray(img.convert("RGBA")).astype(np.float32)
    grey = p[..., :3] @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    solid = p[..., 3] > 200
    low, high = np.percentile(grey[solid], [2, 98])
    gain = min(1.6, 215 / max(1.0, high - low))
    grey = np.clip((grey - (low + high) / 2) * gain + 132, 0, 255)
    return Image.fromarray(np.dstack([grey, grey, grey, p[..., 3]]).round().astype(np.uint8), "RGBA")


def cut(path):
    """The head as a transparent image, or None and why not."""
    prep = prepare(path)
    faces, reason = choose(prep.probe, "solo")
    if faces is None:
        return None, reason
    results = {}
    for method in ("source-alpha",) if prep.alpha is not None else C.METHODS:
        alpha = matte(prep, method)
        if alpha is not None:
            img, info = compose(prep, faces, alpha, "solo")
            results[method] = (img, info, quality(img, info))
    best = pick_default(results)
    return results[best][0], f"{best}, face {faces[0]['bbox'][2]:.0f} px, opaque {results[best][2]['face_opaque']:.2f}"


def main():
    chosen = {}
    for f in sorted((DATA / "research").glob("faces-*.json")):
        for row in json.loads(f.read_text()):
            chosen.setdefault(row["person"], []).append(row)
    table = DATA / "faces.json"
    done = {r["person"]: r for r in json.loads(table.read_text())} if table.exists() else {}
    wanted = sys.argv[1:] or [p for p in chosen if p not in done]
    OUT.mkdir(exist_ok=True)
    for person in wanted:
        for n, row in enumerate(chosen.get(person, []), 1):
            path = next(iter(sorted(RAW.glob(f"{person}-{n}.*"))), None)
            if "none" in row or path is None:
                print(f"-  {person}: {row.get('none', 'no file')}")
                continue
            try:
                img, why = cut(path)
            except Exception as e:
                img, why = None, f"failed: {e}"
            print(f"{'ok' if img else 'no'} {path.name}: {why}", flush=True)
            if img is None:
                continue
            even(img).resize((SIZE, SIZE), Image.LANCZOS).save(OUT / f"{person}.webp", quality=86, method=6)
            done[person] = {
                "person": person,
                "kind": row["kind"],
                "author": row["author"] or None,
                "license": row["license"],
                "source": row["page_url"],
            }
            break
    table.write_text(json.dumps([done[k] for k in sorted(done)], indent=1, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
