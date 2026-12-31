"""Cut the head out of each chosen photo (data/research/faces-*.json) and write data/faces/ and data/faces.json.

A photo or picture the face detector cannot read (statues, ink paintings, tilted heads) is cut by hand instead: trace it in
pipeline/face_outlines.json, `"<person>-<n>": {"outline": [[x, y], ...], "eyes": [x, y] midpoint, "face_w": width}`, in pixels
of the image, with an optional "roll" in degrees to straighten the head.

Usage: python pipeline/faces.py [person ...]     (all people without a face; named people are rebuilt; person/2 uses only their second photo)

The cutting itself is done by the pop-music data repo, a sibling folder: same matte, crop and eye line. Run this with that
repo's .venv, as `make faces` does. The finished files are committed, so the site never needs it.
"""
import json
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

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


def even(img, most=1.6):
    """One even grey for photos, paintings and statues alike: spread each face over the same range of tones."""
    p = np.asarray(img.convert("RGBA")).astype(np.float32)
    grey = p[..., :3] @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    solid = p[..., 3] > 200
    low, high = np.percentile(grey[solid], [2, 98])
    gain = min(most, 215 / max(1.0, high - low))
    grey = np.clip((grey - (low + high) / 2) * gain + 132, 0, 255)
    return Image.fromarray(np.dstack([grey, grey, grey, p[..., 3]]).round().astype(np.uint8), "RGBA")


def trim(img):
    """Paintings and statues: fade out below the chin, where the parser mistakes robes and stone for hair."""
    p = np.asarray(img).copy()
    rows = np.arange(p.shape[0]) / p.shape[0]
    p[..., 3] = (p[..., 3] * np.clip((0.69 - rows) / 0.03, 0, 1)[:, None]).astype(np.uint8)
    return Image.fromarray(p, "RGBA")


def cut_by_hand(path, trace):
    """The head inside a hand-traced outline, with the same size and eye line as the others."""
    img = Image.open(path).convert("RGB")
    pts = np.array(trace["outline"], float)
    a, b, c, d = pts, np.roll(pts, -1, 0), np.roll(pts, -2, 0), np.roll(pts, 1, 0)
    t = np.linspace(0, 1, 12, endpoint=False)[:, None, None]
    smooth = 0.5 * (2 * a + (b - d) * t + (2 * d - 5 * a + 4 * b - c) * t**2 + (3 * a - d - 3 * b + c) * t**3)
    smooth = smooth.transpose(1, 0, 2).reshape(-1, 2)  # a closed Catmull-Rom curve through the points
    side = C.SIZE * 2  # drawn at double size, then halved, for a soft edge
    k = C.FACE_W * side / trace["face_w"]
    r = np.radians(trace.get("roll", 0))
    turn = np.array([[np.cos(r), np.sin(r)], [-np.sin(r), np.cos(r)]])  # from the picture to the canvas
    centre, eyes = np.array([side / 2, C.EYE_Y * side]), np.array(trace["eyes"], float)
    back = turn.T / k
    shift = eyes - back @ centre
    head = img.transform((side, side), Image.AFFINE, (*back[0], shift[0], *back[1], shift[1]), resample=Image.BICUBIC)
    mask = Image.new("L", (side, side))
    ImageDraw.Draw(mask).polygon([tuple(q) for q in (smooth - eyes) @ turn.T * k + centre], fill=255)
    head.putalpha(mask)
    return head.resize((C.SIZE, C.SIZE), Image.LANCZOS)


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
    if results[best][2]["face_opaque"] < 0.6:
        return None, "the matte lost the face"
    return results[best][0], f"{best}, face {faces[0]['bbox'][2]:.0f} px, opaque {results[best][2]['face_opaque']:.2f}"


def main():
    chosen = {}
    for f in sorted((DATA / "research").glob("faces-*.json")):
        for row in json.loads(f.read_text()):
            chosen.setdefault(row["person"], []).append(row)
    traces = json.loads((ROOT / "pipeline" / "face_outlines.json").read_text())
    table = DATA / "faces.json"
    done = {r["person"]: r for r in json.loads(table.read_text())} if table.exists() else {}
    wanted = sys.argv[1:] or [p for p in chosen if p not in done]
    OUT.mkdir(exist_ok=True)
    for name in wanted:
        person, _, only = name.partition("/")
        for n, row in enumerate(chosen.get(person, []), 1):
            if only and n != int(only):
                continue
            path = next(iter(sorted(RAW.glob(f"{person}-{n}.*"))), None)
            if "none" in row or path is None:
                print(f"-  {person}: {row.get('none', 'no file')}")
                continue
            by_hand = path.stem in traces
            try:
                img, why = (cut_by_hand(path, traces[path.stem]), "by hand") if by_hand else cut(path)
            except Exception as e:
                img, why = None, f"failed: {e}"
            print(f"{'ok' if img else 'no'} {path.name}: {why}", flush=True)
            if img is None:
                continue
            if row["kind"] != "photo" and not by_hand:
                img = trim(img)
            even(img, 2.6 if by_hand else 1.6).resize((SIZE, SIZE), Image.LANCZOS).save(OUT / f"{person}.webp", quality=86, method=6)
            done[person] = {
                "person": person,
                "kind": row["kind"],
                "author": row["author"] or None,
                "license": row["license"],
                "source": row["page_url"],
            }
            table.write_text(json.dumps([done[k] for k in sorted(done)], indent=1, ensure_ascii=False) + "\n")
            break


if __name__ == "__main__":
    main()
