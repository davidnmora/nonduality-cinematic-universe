"""Credit people on videos and interviews, going by the titles on a few shows' own lists.

Usage: python pipeline/appearances.py [--offline]

Adds the shared videos to data/media.json; build.py turns shared media into appeared_with links.
Titles are the only evidence, so SKIP lists those that match a name without the two appearing together.
"""
import html
import json
import re
import subprocess
import sys
import unicodedata
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA, RAW = ROOT / "data", ROOT / "data" / "raw"

SHOWS = {  # YouTube handle: (host, publisher)
    "SimplyAlwaysAwake": ("angelo-dilullo", "Simply Always Awake"),
    "ZDoggMD": ("zubin-damania", "Zubin"),
    "suzanne-chang": ("suzanne-chang", "Suzanne Chang"),
    "schoolofembodiment": ("chris-west", "Chris West"),
    "ListenToSleep": ("erik-ireland", "Erik Ireland / Listen To Sleep"),
}
OWN_CHANNELS = {  # publisher of a playlist video: the person speaking
    "Adyashanti": "adyashanti", "Baba Ram Dass": "ram-dass", "Chris West": "chris-west", "Culadasa": "culadasa",
    "Culadasa Audio Archive": "culadasa", "Dhammarato Dhamma": "dhammarato", "Eckhart Tolle": "eckhart-tolle",
    "Erik Ireland / Listen To Sleep": "erik-ireland",
    "Geshe Dorji Damdul": "geshe-dorji-damdul", "Knowe Rata": "knowe-rata", "Maria Schönfeld": "maria-schonfeld",
    "Michael Taft Nondual Meditation": "michael-taft", "Saja Fendél": "saja-fendel", "Shinzen Videos": "shinzen-young",
    "Simply Always Awake": "angelo-dilullo", "Suzanne Chang": "suzanne-chang", "Zubin": "zubin-damania",
    "zuckerabudi": "zuckerabudi",
}
ALIASES = {  # how titles name people, when not by the full name; first names alone only where unmistakable
    "angelo-dilullo": r"\bangelo dil+ul+o\b", "alma-campiani": r"\balma\b", "eshwar": r"\beshwar\b", "kogen": r"\bkogen\b", "michael-taft": r"\bmichael (w\. )?taft\b",
    "michaela-carlin": r"\bmichaela\b", "violet-synergy": r"\bviolet synergy\b", "zubin-damania": r"\bzdogg(md)?\b|\bdr z\b",
}
SKIP = {
    # about the person, not with them
    "uwvUkEh3Khk", "QegS0FKJTL8", "tqgWZ7J2ndU", "tdPU3fgK6ms", "AXXa5rMaKaU", "Y1yyiZQTY6Q", "kabir-helminski",
    # the guest seems to be alone
    "D8y4zZxc8OM", "m3HB_F2ZCVk", "OaXsPl8L2OM", "OMX_elL9GqI", "V8SvyzogRpw", "GM2t-x1MZRI", "MQ2cShXZpHo", "ysOcuI_Qrs4",
    "whZLjPbplLY", "SOWaKAjypS0", "WfRiDbrrdEM",
}
SOLO = re.compile(r"live q&a with alma", re.I)  # Alma's own monthly sessions
NO_HOST = {"cUCoVCFpZ-w"}  # guests with each other, not with the host
GUEST_IS_RICK = {"rick-archer-interviewed-by-angelo-dilullo"}


def fold(text):
    text = unicodedata.normalize("NFD", html.unescape(text))
    return "".join(c for c in text if not unicodedata.combining(c)).lower()


def channel_list(handle, offline):
    """(id, title) of every video and stream on a channel."""
    path = RAW / "channels" / f"{handle}.json"
    if not offline or not path.exists():
        rows = []
        for tab in ("videos", "streams"):
            ytdlp = [str(Path(sys.executable).parent / "yt-dlp"), "--js-runtimes", "node", "--no-warnings"]
            args = ["--flat-playlist", "--print", "%(.{id,title,duration})j", f"https://www.youtube.com/@{handle}/{tab}"]
            done = subprocess.run([*ytdlp, *args], capture_output=True, text=True, timeout=300)
            rows += [json.loads(line) | {"tab": tab} for line in done.stdout.splitlines()]
        if rows:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(json.dumps(rows, ensure_ascii=False))
    return json.loads(path.read_text()) if path.exists() else []


def batgap_list(offline):
    path = RAW / "batgap.json"
    if not offline or not path.exists():
        posts, page, pages = [], 1, 1
        while page <= pages:
            url = f"https://batgap.com/wp-json/wp/v2/posts?per_page=100&page={page}&_fields=date,link,title"
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=60) as r:
                pages = int(r.headers["X-WP-TotalPages"])
                posts += json.load(r)
            page += 1
        path.write_text(json.dumps(posts, ensure_ascii=False))
    return json.loads(path.read_text())


def main():
    offline = "--offline" in sys.argv
    people = json.loads((DATA / "people.json").read_text())
    names = {p["id"]: re.compile(ALIASES.get(p["id"], rf"\b{re.escape(fold(p['name']))}\b")) for p in people}
    media = {m["id"]: m for m in json.loads((DATA / "media.json").read_text())}

    def credit(mid, title, host, row):
        guests = [i for i, pattern in names.items() if i != host and pattern.search(fold(title))]
        if not guests:
            return
        roles = [{"person": g, "role": "guest"} for g in guests]
        if host:
            roles.insert(0, {"person": host, "role": "host"})
        media[mid] = {**row, **media.get(mid, {}), "people": roles}

    for m in media.values():
        if m["publisher"] in OWN_CHANNELS:
            m["people"] = [{"person": OWN_CHANNELS[m["publisher"]], "role": "speaker"}]
    for handle, (host, publisher) in SHOWS.items():
        for v in channel_list(handle, offline):
            if v["id"] in SKIP or SOLO.search(v["title"]):
                continue
            url = f"https://www.youtube.com/watch?v={v['id']}"
            row = dict(id=f"yt:{v['id']}", type="stream" if v["tab"] == "streams" else "video", title=v["title"].strip(),
                       date=None, length_seconds=int(v["duration"]) if v["duration"] else None, url=url,
                       publisher=publisher, people=[], themes=[])
            credit(row["id"], v["title"], None if v["id"] in NO_HOST else host, row)
    for post in batgap_list(offline):
        slug, title = post["link"].rstrip("/").rsplit("/", 1)[1], html.unescape(post["title"]["rendered"])
        if slug in SKIP or ("rick archer" in title.lower() and slug not in GUEST_IS_RICK):
            continue
        row = dict(id=f"batgap:{slug}", type="interview", title=title, date=post["date"][:10], length_seconds=None,
                   url=post["link"], publisher="Buddha at the Gas Pump", people=[], themes=[])
        credit(row["id"], title, "rick-archer", row)
        if slug in GUEST_IS_RICK:
            media[row["id"]]["people"] = [{"person": "angelo-dilullo", "role": "host"}, {"person": "rick-archer", "role": "guest"}]
    (DATA / "media.json").write_text(json.dumps(list(media.values()), ensure_ascii=False, indent=1) + "\n")
    shared = [m for m in media.values() if len(m["people"]) > 1]
    print(f"{len(media)} media, {len(shared)} shared by two or more people on the map")


if __name__ == "__main__":
    main()
