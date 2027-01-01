"""Check that every quote (links, paths and people's own) really is on the page it cites, and that every other URL opens.

Usage: python pipeline/check_sources.py [folder-or-file ...]

Reads data/ by default, or research files holding {"people": [...], "relations": [...], "quotes": [...]}.
Pages are cached in data/raw/pages/, so a re-run only fetches what is new.
"""
import hashlib
import html
import io
import json
import re
import subprocess
import sys
import threading
import unicodedata
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import unquote, urlsplit

from pypdf import PdfReader
from pypdf.errors import PyPdfError

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "data" / "raw" / "pages"
# Sites that refuse automated visits, opened by hand in Chrome on the date given.
OPENED_BY_HAND = {
    "https://www.opengatesangha.org": "2026-12-30",
    "https://gangaji.org/": "2026-12-30",
    "https://gangaji.org/about-gangaji": "2026-12-30",
    "https://pemachodronfoundation.org/": "2026-12-30",
    "https://www.simplyalwaysawake.com": "2026-12-30",
    "https://www.shambhala.com/throw-yourself-into-house-of-buddha.html": "2026-12-30",
    "https://www.samyeinstitute.org/wiki/tulku-urgyen-rinpoche/": "2026-12-30",
    "https://simplyalwaysawake.com/personal-inquiries/": "2026-12-31",
    "https://simplyalwaysawake.com/winter-online-retreat-2027/": "2026-12-31",
    "https://simplyalwaysawake.com/retreats/": "2026-12-31",
    "https://hubfortheheart.com/services/": "2026-12-31",
    "https://francislucille.com/all-events/": "2026-12-31",
    "https://gangaji.org/upcoming-events": "2026-12-31",
    "https://gangaji.org/online-events": "2026-12-31",
    "https://calendly.com/soawake/satsang": "2026-12-31",
    "https://calendly.com/soawake/stillawake": "2026-12-31",
    "https://www.youtube.com/watch?v=HENI80P_Of0&t=154s": "2026-12-31",  # compared with the captions by eye: David tidied the wording
}
AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140 Safari/537.36"
HOST_LOCKS = defaultdict(lambda: threading.Semaphore(2))  # at most two requests at a time per site


def fetch(url):
    """Return (status, text). Status is the HTTP code, or 0 when nothing came back."""
    path = CACHE / (hashlib.sha1(url.encode()).hexdigest() + ".json")
    if path.exists():
        return json.loads(path.read_text())
    host = urlsplit(url).netloc.removeprefix("www.")
    with HOST_LOCKS[host]:
        if host in ("youtube.com", "youtu.be"):
            text = youtube(url)
            result = [200 if text else 0, text]
        else:
            done = subprocess.run(
                ["curl", "-sL", "--compressed", "-m", "40", "-A", AGENT, "-w", "\n%{http_code}", "--", url],
                capture_output=True,
            )
            body, _, code = done.stdout.rpartition(b"\n")
            if body[:5] == b"%PDF-":
                try:
                    text = "\n".join(page.extract_text() for page in PdfReader(io.BytesIO(body)).pages)
                except PyPdfError:  # it opens in a browser, but its text cannot be read here
                    text = ""
            else:
                text = body.decode("utf-8", "replace")
            result = [int(code or 0), text]
    if result[0] == 200:
        CACHE.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(result))
    return result


def youtube(url):
    ytdlp = [str(Path(sys.executable).parent / "yt-dlp"), "--js-runtimes", "node", "--no-warnings"]
    video = re.search(r"(?:v=|youtu\.be/|/shorts/|/live/)([\w-]{11})", url)
    args = ["--skip-download", "--ignore-no-formats-error"] if video else ["--flat-playlist", "--playlist-items", "0"]
    try:
        done = subprocess.run([*ytdlp, *args, "-J", url], capture_output=True, text=True, timeout=60)
        info = json.loads(done.stdout)
    except (subprocess.TimeoutExpired, json.JSONDecodeError):
        return ""
    if not info:
        return ""
    return f"{info.get('title')}\n{info.get('description')}\n{captions(video[1], ytdlp) if video else ''}"


def captions(video_id, ytdlp):
    """The video's automatic captions, or nothing when YouTube refuses them (it often does)."""
    path = ROOT / "data" / "raw" / "captions" / f"{video_id}.en.json3"
    if not path.exists():
        args = ["--skip-download", "--write-auto-subs", "--sub-langs", "en", "--sub-format", "json3"]
        out = str(path.parent / "%(id)s")
        subprocess.run([*ytdlp, *args, "-o", out, "--", video_id], capture_output=True, timeout=60)
    if not path.exists():
        return ""
    events = json.loads(path.read_text())["events"]
    return " ".join("".join(s["utf8"] for s in e.get("segs", [])) for e in events)


def plain(text):
    """Letters and digits only, so markup, footnote marks, quotes and spacing cannot cause a mismatch."""
    text = re.sub(r"(?is)<(script|style)\b.*?</\1>", " ", text)
    text = re.sub(r"(?s)<sup\b.*?</sup>", " ", text)
    text = html.unescape(re.sub(r"(?s)<[^>]*>", "", text))
    text = re.sub(r"\[[\w\s]{1,12}\]", "", text)
    text = unicodedata.normalize("NFKD", text).lower()
    return "".join(c for c in text if c.isalnum())


def check_quote(r):
    if r["source"] in OPENED_BY_HAND:  # the quote was copied from the page then
        return None
    status, text = fetch(r["source"])
    if status != 200:
        return f"PAGE {status}", r["id"], r["source"]
    # Scripts can hold the text on pages built in the browser, so look in the raw page as well.
    parts = [plain(p) for p in re.split(r"\.\.\.|…|\[\.*\]", r["evidence"] or "")]
    parts = [p for p in parts if p]
    raw = "".join(c for c in unicodedata.normalize("NFKD", html.unescape(text)).lower() if c.isalnum())
    page = plain(text)
    if parts and all(p in page or p in raw for p in parts):
        return None
    return "NO QUOTE", r["id"], f"{r['source']} :: {r['evidence']}"


def as_evidence(quote):
    """A person's quote, in the shape check_quote reads: as captioned, if the text shown was tidied."""
    return {"id": quote["id"], "source": quote["source"], "evidence": quote.get("verbatim", quote["text"])}


def check_url(item):
    owner, url = item
    if url in OPENED_BY_HAND:
        return None
    status, _ = fetch(url)
    return None if status == 200 else (f"LINK {status}", owner, unquote(url))


def main():
    people, relations = [], []
    files = [Path(a) for a in sys.argv[1:]]
    if files:
        for f in files:
            d = json.loads(f.read_text())
            people += d["people"]
            relations += d["relations"] + [as_evidence(q) for q in d.get("quotes", [])]
    else:
        people = json.loads((ROOT / "data/people.json").read_text())
        relations = json.loads((ROOT / "data/relations.json").read_text())
        relations += json.loads((ROOT / "data/paths.json").read_text())  # quoted the same way
        for name in ("quotes", "banter"):
            relations += [as_evidence(q) for q in json.loads((ROOT / f"data/{name}.json").read_text())]
        for x in json.loads((ROOT / "data/personas.json").read_text()):
            relations += [{**f, "id": f"{x['person']} persona, fact {n}"} for n, f in enumerate(x["facts"], 1)]
    offerings = [] if files else json.loads((ROOT / "data/offerings.json").read_text())
    relations += [{**x, "source": x["source"] or x["url"]} for x in offerings]
    urls = [(x["id"], x["url"]) for x in offerings] + [
        (p["id"], u)
        for p in people
        for u in [
            p["bio_source"],
            *(l["url"] for l in p["links"]),
            *([p["controversy"]["source"]] if p["controversy"] else []),
            *([p["active_from_source"]] if "active_from_source" in p else []),
            *([p["active_from_guess"]["source"]] if "active_from_guess" in p else []),
        ]
    ]
    sourced = [r for r in relations if r["source"]]
    with ThreadPoolExecutor(16) as pool:
        quotes = pool.map(check_quote, sourced)
        links = pool.map(check_url, dict.fromkeys(urls))
        bad = [x for x in [*quotes, *links] if x]
    for kind, owner, detail in sorted(bad):
        print(f"{kind:9} {owner}  {detail}")
    print(f"{len(sourced)} quotes and {len(set(urls))} links checked, {len(bad)} to look at")


if __name__ == "__main__":
    main()
