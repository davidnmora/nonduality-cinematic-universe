PY := .venv/bin/python

.PHONY: setup playlists appearances channels data faces sources dev site check

## Python environment and web packages (Python 3.12, Node 26).
setup:
	/opt/homebrew/opt/python@3.12/bin/python3.12 -m venv .venv && .venv/bin/pip install -q -r requirements.txt
	cd web && npm ci

## Refresh the two YouTube playlists (slow the first time: one request per video).
playlists:
	$(PY) pipeline/fetch_playlists.py

## Credit people on shared videos and interviews, from the titles on a few shows' lists.
appearances:
	$(PY) pipeline/appearances.py

## List the videos on people's own channels (about two minutes).
channels:
	$(PY) pipeline/channels.py

## Apply the hand corrections, validate everything and write the site's data (web/public/data/, not committed).
data:
	$(PY) pipeline/build.py

## Cut the heads out of newly chosen photos (needs the pop-music data repo beside this one; see pipeline/faces.py).
FACE_CUTTER ?= ../pop-music-meta-folder/foundational-billboard-hits-data
faces:
	"$(FACE_CUTTER)/.venv/bin/python" -W ignore pipeline/faces.py $(PEOPLE)

## Check that every quoted link source still says what we quote, and that links open.
sources:
	$(PY) pipeline/check_sources.py

dev: data
	cd web && npm run dev

site: data
	cd web && npm run build

## Type-check the site.
check:
	cd web && npm run check
