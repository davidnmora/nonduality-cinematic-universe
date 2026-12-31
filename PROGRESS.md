# Progress

**Done**

- Phase 1: schemas, validation (`make data`), hand corrections (`data/overrides/`), 101 playlist videos with exact dates, site on Pages.
- Phase 2: 125 people (19 in full depth) and 196 links: 140 about teaching, influence or friendship, and 56 *appeared with*.
  Every quoted source is checked word for word (`make sources`). The site lists everyone with their links, for review.
- Early part of phase 4: `make appearances` credits people on 122 shared videos and interviews (Simply Always Awake, Zubin, Suzanne
  Chang, Chris West, Listen To Sleep, Buddha at the Gas Pump), going by titles. Most of those YouTube videos have no date yet.
- Phase 3: four tabs on the site: constellation, timeline (each tradition a stream, with open water between them), leaving the tradition, and
  everyone. Clicking the selected person, empty space or Escape deselects. A person panel is shared by all, and the address holds the view and person (`#timeline/toni-packer`).
  `data/paths.json` has 228 sourced ties for 102 of 125 people: 10 left a tradition, 11 more teach outside theirs, 68 teach within one, 36 not on record.

- Kat van Oudheusden (*Seeing No-Self*) added in full depth at David's request, with quotes, books and the first face. Kat's teachers and
  influences are not on record: captions of the Zubin episode (`HENI80P_Of0`) answered 429, so try again later.
- The site shows quotes, books and faces (switch: *Show faces*). `make faces` cuts the heads out; `data/faces/` and `data/faces.json` are committed.

**Next** (started 2026-12-30: research agents are writing `data/research/karuna.json`, `quotes-*.json` and `faces-*.json`; merge, check, commit)

1. **Add Karuna** (Hub for the Heart), asked for by David: a related teacher, not "nonduality" as such, who works with childhood trauma. Light
   tier. David says Karuna studied directly with Ram Dass and with Sri Vasudeva (who needs a light entry too) and is influenced by Carl Jung and J. Krishnamurti.
   - Site: https://hubfortheheart.com/about-karuna-cptsd-healing/ (says "in-depth study of nondual philosophy", taught Direct Path meditation).
     Channel: https://www.youtube.com/@HubfortheHeart (142 videos).
   - Ram Dass, sourced in captions: `qWEfjqN32Zw`, "as well as my beloved ramdas I would sit with rondas and suddenly all my insecurities and
     my judgments would just melt". The same video and `ErfmteUzfpI` also name Joan Halifax, Jack Kornfield and Paul Muller-Ortega.
   - Jung and Krishnamurti: not found in the 90 videos with captions read so far (`data/raw/hub-captions/`, not committed); about 50 videos
     are unread. Without a source, mark them `unverified` and say in the note that they come from David. Carl Jung is not on the map yet and needs a light entry.
2. **Phase 4, quotes and books:** the brief is `pipeline/quotes_brief.md`. Plan: three Sonnet agents (modern, Buddhist, the rest), then merge
   into `data/quotes.json` and `data/media.json` and show both in the person panel. `make sources` already checks quotes.
3. **Phase 5, faces:** asked for by David; see *Faces* in PLAN.md. The brief for choosing photos is `pipeline/faces_brief.md`. Plan: two Sonnet agents
   (about 40 living, about 50 past) save photos to `data/raw/faces/`; then reuse the pipeline in
   `../pop-music-meta-folder/foundational-billboard-hits-data/images` (`detect`, `parse`, `compose`, the Swift `faceprobe`; its `.venv` has the
   packages and both models are downloaded), export 256 px WebP and a credits file, and draw them as `web/src/lib/faces.ts` does in
   `../pop-music-meta-folder/pop-music-collaboration-network`.

## Reviewed by David (2026-12-30)

- Every thin entry stays (Alma Campiani, Eshwar, Lisette Larkins, Knowe Rata, zuckerabudi).
- Raven Rise is influenced by Angelo, Adyashanti and Eckhart Tolle, in Raven's own words on Simply Always Awake.
- Suzanne Chang's close friend in the process is Marc Nolan, now on the map, joined by a new *companion* link. Suzanne's site lists
  Vipassana, Tibetan Buddhist and yoga training but names no teacher.
- Daniel Schmachtenberger is off the map (`data/overrides/people.json`): not about nonduality.
- Joan Tollifson was on staff at Springwater for five years and very close to Toni Packer. David adds that Joan taught there and that
  the two sometimes clashed; probably in *Bare-Bones Meditation*, not yet sourced.
- Erik Ireland's *Mountain Awakening* (yt:rkXTW3XfNW4) is a favourite of David's: feature it when the views suggest what to watch first.

## Still open

- **Weak or disputed links:** Robert Adams with Ramana Maharshi and Bernadette Roberts with John of the Cross are unverified.
  Francis Lucille's permission to teach from Jean Klein is disputed. Eckhart Tolle's link to Ramana and Krishnamurti rests on
  a reprinted interview.
- **Angelo's Zen teacher:** quoted often, never named on the pages read. Tim Cliss names no teachers either.
- **Metzinger's teachers:** David says he had some, on retreats in India. His book leaves out places and techniques on purpose, and his
  interviews name only Krishnamurti. A New Yorker profile (2018) reports a ten-week retreat at 19.
- **Controversies:** noted for Osho, Maezumi, Trungpa, Yasutani and the Dalai Lama. Nothing is noted for Mooji, Balsekar, Culadasa or
  Eli Jaxon-Bear: claims exist, but no solid source was opened. The full-depth group got no separate search for controversies.
- **Teachers named but not on the list:** Charlotte Joko Beck (Joan Tollifson), Roger Castillo (Lisa Cairns), Craig Holliday and
  Ananta Kranti (Chris West), Anandi Ma and Paul Muller-Ortega (Michael Taft), Tangen Harada (Kogen), Eugene Gendlin (Ann Weiser
  Cornell), Mumon Yamada (Shodo Harada), Bill Hamilton (Daniel Ingram), Wei Wu Wei (Balsekar), Totapuri (Ramakrishna).

- **Paths, left out for lack of a clear source:** Greg Goode leaving Pentecostal Christianity (only implied), Papaji and Sam Harris moving on from
  a practice, Robert Adams training with Ramana. Adyashanti says "I didn't leave Buddhism", so there is no row for leaving Zen.
- **Paths, weaker sources:** Neem Karoli Baba (devotional blog), Shams (newspaper essay), Gangaji's Zen and Vipassana (third-party blog),
  Byron Katie (publisher's text), Tilopa (Simple English Wikipedia).
- **Paths, nothing found:** among the full-depth people, Tim Cliss, Erik Ireland, Raven Rise, Chris West and Zubin.
- **No value yet for** Judaism, Islam, Taoism and Osho's movement as formative traditions.

## Decisions

- About 100 people in two tiers. Toni Packer (Joan Tollifson's teacher), Gangaji, Erik Ireland and Thomas Metzinger (*The Elephant and the Blind*) are in full depth, at David's request. `../pure-consciousness` (his interactive version of the book) has the full text and themes as JSON, useful in phases 4 and 7.
- All four views are in the first version.
- Themes come from titles and descriptions first; captions later if YouTube allows it.
- Every person gets 3-5 short quotes showing the gist of their teaching (collected in phase 4, after the people list is reviewed). Famous misquotes of Rumi, the Buddha and others are the main trap, so each quote needs a traceable source.
- Character axes: serious-playful, intellectual-visceral, structured-intuitive, traditional-freeform, plus time.
- A fifth link type, *in the lineage of*, covers gaps where the teachers in between are not on the map, such as Hakuin and Linji.
- Zubin and ZDoggMD are one person, `zubin-damania`.
- Guests who only told their own story once are not listed.
- A main theme, from David: people formed by a tradition who then leave it, or all of them. `data/paths.json` holds this. Leaving always needs a source, never a guess.
- The Suzanne view uses only her own words, with no interpretation added.

- The stream someone is drawn in follows their sourced ties first, then their `traditions` tags (`web/src/lib/streams.ts`).
- `buddhist-other` is for Buddhist groups of no single school. It has no stream, so Lisa Cairns and Kevin Schanilec leaving theirs shows in
  the panel and the leaving tab, not as a line on the timeline.

## Notes

- Testing in headless Chrome: a tab opened with `background: true` draws no frames, so mouse events hang. Open it in the foreground; headless never takes focus.
- Use the current yt-dlp (2026.12.12 worked) with `--js-runtimes node`. The version pip installs on Python 3.9 is too old.
- Channel sizes: Simply Always Awake 2,515 videos, 55 streams and 3,397 shorts; Chris West 468 videos, 8 streams and 119 shorts; Suzanne Chang 268 videos.
- Flat playlist listings now do include channel names (2026-12-30). Dates still need one request per video.
- YouTube captions now download for some videos (4 of 6 tried on 2026-12-30), still with 429 errors for others.
- Sites that refuse automated visits may be opened with Claude in Chrome; list them in `OPENED_BY_HAND` in `pipeline/check_sources.py`.
- Bodhidharma, Gaudapada, Kabir, Laozi and Padmasambhava have no years, only `dates_note`; `web/src/lib/layout.ts` gives them a rough place.
- Research drafts are in `data/research/` (not committed). The brief given to the research agents is `pipeline/people_brief.md`, and for paths `pipeline/paths_brief.md`.
