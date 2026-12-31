# Nonduality Cinematic Universe

The people of nonduality and its neighbours: who taught whom, who talks with whom, what they talk
about, and where to watch, read and listen.

**Live:** https://davidnmora.github.io/nonduality-cinematic-universe/ (published by GitHub Actions on every push to `main`)

[PLAN.md](PLAN.md) has the design and [PROGRESS.md](PROGRESS.md) what is done and next. [UNIVERSE_PLAN.md](UNIVERSE_PLAN.md) plans a second, playful page.

This is one fan's map, not an authority. Being on it says nothing about anyone's realization, and
the vibes plots are opinions.

## Run

Needs Python 3.12 and Node 26.

```
make setup      # once: Python environment and web packages
make dev        # validate the data and open the site at http://localhost:5173

make playlists  # refresh the two YouTube playlists
make sources    # check every cited quote against its page
make check      # type-check the site
```

The tables are in `data/`, their schemas in `data/schema/`, and hand corrections in
[`data/overrides/`](data/overrides/README.md).
