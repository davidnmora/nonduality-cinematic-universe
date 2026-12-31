"""List what people publish on their own channels, for the topics and Suzanne views.

Usage: python pipeline/channels.py [--offline]

Adds each channel's most watched videos to data/media.json, going by YouTube's own counts on the day. Suzanne Chang's
channel is taken whole, with exact dates read from each video's page, three at a time.
Joan Tollifson writes more than she films, so her Substack posts stand in for a channel.
data/off_topic.txt lists videos about something else (medicine, bedtime stories), found while tagging themes.
Rows already in media.json keep their people, dates and themes.
"""
import html
import json
import re
import subprocess
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

from appearances import SKIP
from fetch_playlists import DATA, DROPPED, RAW, YTDLP, details

FULL, LIGHT = 100, 40  # videos per channel
NEWEST = {"zubin-damania"}  # chosen by date, since the most watched are about medicine
SHORTEST = 120  # seconds; anything shorter is a trailer or a clip
CHANNELS = {  # person: (channel, publisher, how many; None for all). Only channels where that person is the one speaking.
    "suzanne-chang": ("@suzanne-chang", "Suzanne Chang", None),
    "adyashanti": ("@Adyashanti", "Adyashanti", FULL),
    "angelo-dilullo": ("@SimplyAlwaysAwake", "Simply Always Awake", FULL),
    "chris-west": ("@schoolofembodiment", "Chris West", FULL),
    "eckhart-tolle": ("@EckhartTolle", "Eckhart Tolle", FULL),
    "erik-ireland": ("@ListenToSleep", "Erik Ireland / Listen To Sleep", FULL),
    "gangaji": ("@Gangaji-Video", "Gangaji", FULL),
    "lisa-cairns": ("@LisaCairns", "Lisa Cairns", FULL),
    "michael-taft": ("channel/UCnKdQDH10tUQNhdyXhAy0Tw", "Michael Taft Nondual Meditation", FULL),
    "ram-dass": ("@BabaRamDassChannel", "Baba Ram Dass", FULL),
    "raven-rise": ("@RavenRiseCoaching", "Raven Rise", FULL),
    "rupert-spira": ("@rupertspira", "Rupert Spira", FULL),
    "tim-cliss": ("@timclissnonduality", "Tim Cliss", FULL),
    "toni-packer": ("channel/UCj858IadPMS_JfC3DKn4-AA", "Toni Packer", FULL),
    "zubin-damania": ("@ZDoggMD", "Zubin", FULL),
    "alma-campiani": ("@AlmaonAwakening", "Alma on Awakening", LIGHT),
    "francis-lucille": ("@FrancisLucille", "Francis Lucille", LIGHT),
    "jeff-foster": ("@LifeWithoutACentre", "Jeff Foster", LIGHT),
    "jiddu-krishnamurti": ("@KFoundation", "J. Krishnamurti - Official Channel", LIGHT),
    "jim-newman": ("@JimNewman01", "Jim Newman", LIGHT),
    "josh-putnam": ("@So-Awake-", "Josh Putnam", LIGHT),
    "karuna": ("@HubfortheHeart", "Karuna", LIGHT),
    "kogen": ("@See.Your.Nature", "Kogen", LIGHT),
    "loch-kelly": ("@LochKelly", "Loch Kelly", LIGHT),
    "mingyur-rinpoche": ("@mingyurrinpoche", "Mingyur Rinpoche", LIGHT),
    "mira-funk": ("@unjourneying", "Mira Funk", LIGHT),
    "mooji": ("@Moojiji", "Mooji", LIGHT),
    "ryan-burton": ("@afterawakening072", "Ryan Burton", LIGHT),
    "sri-vasudeva": ("channel/UC_uEkPZf8-ZOtqE_xoTsYDg", "Sri Vasudeva", LIGHT),
    "wayne-liquorman": ("@AdvaitaFellowship", "Wayne Liquorman", LIGHT),
}


def listing(person, channel, offline):
    path = RAW / "own-channels" / f"{person}.json"
    if not offline:
        rows = []
        for tab in ("videos", "streams"):
            args = ["--flat-playlist", "--print", "%(.{id,title,duration,view_count,channel})j", f"https://www.youtube.com/{channel}/{tab}"]
            done = subprocess.run([*YTDLP, *args], capture_output=True, text=True, timeout=600)
            rows += [json.loads(line) | {"tab": tab} for line in done.stdout.splitlines()]
        if rows:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(json.dumps(rows, ensure_ascii=False))
        else:
            print(f"could not refresh {person}; using the saved copy if there is one")
    return json.loads(path.read_text()) if path.exists() else []


def published(video_id):
    """The day a video came out, from its page: much faster than yt-dlp, and the same day (in UTC) on the 15 compared."""
    url = f"https://www.youtube.com/watch?v={video_id}"
    headers = {"User-Agent": "Mozilla/5.0", "Accept-Language": "en", "Cookie": "SOCS=CAI"}
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=30) as r:
            found = re.search(r'"uploadDate":"([^"]+)"', r.read().decode("utf-8", "replace"))
    except OSError:
        return None
    time.sleep(1)
    return datetime.fromisoformat(found[1]).astimezone(timezone.utc).date().isoformat() if found else None


def dates(ids, offline):
    """Known days, kept in data/raw/, with the missing ones looked up."""
    path = RAW / "own-channels" / "dates.json"
    known = json.loads(path.read_text()) if path.exists() else {}
    for i in ids:
        if i not in known and (day := details(i, True).get("upload_date")):
            known[i] = f"{day[:4]}-{day[4:6]}-{day[6:]}"
    if not offline:
        missing = [i for i in ids if i not in known]
        with ThreadPoolExecutor(3) as pool:
            known |= {i: day for i, day in zip(missing, pool.map(published, missing)) if day}
        path.write_text(json.dumps(known, indent=0))
    return known


def posts(offline):
    path = RAW / "own-channels" / "joan-tollifson.json"
    if not offline:
        # The newest 50: Substack refuses to go further back.
        url = "https://joantollifson.substack.com/api/v1/posts?limit=50"
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=60) as r:
            page = json.load(r)["posts"]
        rows = [{k: p.get(k) for k in ("slug", "title", "subtitle", "description", "post_date", "canonical_url")} for p in page]
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(rows, ensure_ascii=False))
    return json.loads(path.read_text()) if path.exists() else []


def main():
    offline = "--offline" in sys.argv
    media = {m["id"]: m for m in json.loads((DATA / "media.json").read_text())}
    off_topic = set((DATA / "off_topic.txt").read_text().split()) if (DATA / "off_topic.txt").exists() else set()
    undated = []
    for person, (channel, publisher, most) in CHANNELS.items():
        rows = [v for v in listing(person, channel, offline) if (v.get("duration") or 0) >= SHORTEST and v["id"] not in SKIP | DROPPED]
        for v in rows:  # what is on the map already gets its count, however low
            if f"yt:{v['id']}" in media:
                media[f"yt:{v['id']}"]["views"] = v.get("view_count")
        if person not in NEWEST:  # YouTube lists the newest first
            rows.sort(key=lambda v: -(v.get("view_count") or 0))
        rows = [v for v in rows[:most] if v["id"] not in off_topic]
        days = dates([v["id"] for v in rows], offline) if person == "suzanne-chang" else {}
        undated += [v["id"] for v in rows if person == "suzanne-chang" and v["id"] not in days]
        for v in rows:
            mid, date = f"yt:{v['id']}", days.get(v["id"])
            row = dict(id=mid, type="stream" if v["tab"] == "streams" else "video", title=v["title"].strip(), date=date,
                       length_seconds=int(v["duration"]), url=f"https://www.youtube.com/watch?v={v['id']}", publisher=publisher,
                       people=[{"person": person, "role": "speaker"}], themes=[])
            old = media.get(mid, {})
            media[mid] = {**row, **old, "date": old.get("date") or date, "people": old.get("people") or row["people"], "views": v.get("view_count")}
    for p in posts(offline):
        mid = f"substack:{p['slug']}"
        row = dict(id=mid, type="article", title=html.unescape(p["title"]).strip(), date=p["post_date"][:10], length_seconds=None,
                   url=p["canonical_url"], publisher="Joan Tollifson", people=[{"person": "joan-tollifson", "role": "author"}], themes=[])
        media[mid] = {**row, **media.get(mid, {})}
    (DATA / "media.json").write_text(json.dumps(list(media.values()), ensure_ascii=False, indent=1) + "\n")
    print(f"{len(media)} media, {len(undated)} of Suzanne's without a date: {' '.join(undated)}")


if __name__ == "__main__":
    main()
