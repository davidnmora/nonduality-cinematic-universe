"""Import the two YouTube playlists into data/playlists.json and data/media.json.

Usage: python pipeline/fetch_playlists.py [--offline]

Lists each playlist, then asks for each video once to get its exact date. Raw answers are kept in
data/raw/, so a second run only fetches what is missing. --offline uses only what is already there.
Existing media rows keep their people and themes.
"""
import json
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA, RAW = ROOT / "data", ROOT / "data" / "raw"
PLAYLISTS = {"waking-up": "PL6oJ6o8OuPTYSqw-rnuaRPUU3ETQfM_jE", "awake": "PLaBsdXfc0aws"}
DROPPED = {"2EvPjlduFuE", "I2bm-peau-M", "j9iPqY5hx8I", "MtLt_pn3t9M", "3UdAVhv2_LA"}  # in a playlist, but left out of the map at David's request
YTDLP = [str(Path(sys.executable).parent / "yt-dlp"), "--js-runtimes", "node", "--no-warnings"]


def ytdlp(*args):
    done = subprocess.run([*YTDLP, *args], capture_output=True, text=True, timeout=180)
    return json.loads(done.stdout) if done.returncode == 0 and done.stdout.strip() else None


def listing(playlist_id, offline):
    path = RAW / "playlists" / f"{playlist_id}.json"
    if not offline:
        fresh = ytdlp("--flat-playlist", "-J", f"https://www.youtube.com/playlist?list={playlist_id}")
        if fresh and fresh.get("entries"):
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(json.dumps(fresh))
        else:
            print(f"could not refresh {playlist_id}; using the saved copy")
    return json.loads(path.read_text())["entries"]


def details(video_id, offline):
    path = RAW / "videos" / f"{video_id}.json"
    if path.exists():
        return json.loads(path.read_text())
    if offline:
        return {}
    info = ytdlp("--skip-download", "--ignore-no-formats-error", "-J", f"https://www.youtube.com/watch?v={video_id}")
    time.sleep(3)  # be gentle; YouTube blocks fast clients
    if not info or not info.get("upload_date"):
        return {}
    keep = ("id", "title", "description", "upload_date", "duration", "channel", "channel_id", "uploader_id", "tags")
    info = {k: info.get(k) for k in keep}
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(info, ensure_ascii=False))
    return info


def main():
    offline = "--offline" in sys.argv
    media_path = DATA / "media.json"
    media = {m["id"]: m for m in json.loads(media_path.read_text())} if media_path.exists() else {}
    rows, undated = [], []
    for name, playlist_id in PLAYLISTS.items():
        for position, entry in enumerate(listing(playlist_id, offline), 1):
            if entry["id"] in DROPPED:
                continue
            mid = f"yt:{entry['id']}"
            rows.append({"playlist": name, "position": position, "media": mid})
            old = media.get(mid, {})
            info = details(entry["id"], offline)
            day = info.get("upload_date")
            date = f"{day[:4]}-{day[4:6]}-{day[6:]}" if day else old.get("date")
            if not date:
                undated.append(entry["id"])
            seconds = entry.get("duration") or info.get("duration")
            media[mid] = {
                "id": mid,
                "type": "video",
                "title": entry["title"].strip(),
                "date": date,
                "length_seconds": int(seconds) if seconds else None,
                "url": f"https://www.youtube.com/watch?v={entry['id']}",
                "publisher": (entry.get("channel") or info.get("channel") or "").strip() or None,
                "people": old.get("people", []),
                "themes": old.get("themes", []),
            }
    for path, table in ((DATA / "playlists.json", rows), (media_path, list(media.values()))):
        path.write_text(json.dumps(table, ensure_ascii=False, indent=1) + "\n")
    print(f"{len(rows)} playlist entries, {len(media)} media, {len(undated)} without a date: {' '.join(undated)}")


if __name__ == "__main__":
    main()
