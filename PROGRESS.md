# Progress

**Done**

- Phase 1: schemas, validation (`make data`), hand corrections (`data/overrides/`), 105 playlist videos with exact dates, site on Pages.
- Phase 2: 126 people (18 in full depth) and 141 links, 139 of them with a word-for-word quote from the source (`make sources`
  checks them). The site lists everyone with their links and sources, for review.

**Next:** David reviews the people and links. Then phase 3, the constellation and lineage view.

## Reviewed by David (2026-12-30)

- Every thin entry stays (Alma Campiani, Eshwar, Lisette Larkins, Knowe Rata, zuckerabudi).
- Raven Rise is influenced by Angelo and Adyashanti, in Raven's own words on Simply Always Awake.
- Suzanne Chang's close friend in the process is Marc Nolan, now on the map, joined by a new *companion* link. Suzanne's site lists
  Vipassana, Tibetan Buddhist and yoga training but names no teacher.

## Still open

- **Weak or disputed links:** Robert Adams with Ramana Maharshi and Bernadette Roberts with John of the Cross are unverified.
  Francis Lucille's permission to teach from Jean Klein is disputed. Eckhart Tolle's link to Ramana and Krishnamurti rests on
  a reprinted interview.
- **Angelo's Zen teacher:** quoted often, never named on the pages read. Tim Cliss names no teachers either.
- **Controversies:** noted for Osho, Maezumi, Trungpa, Yasutani and the Dalai Lama. Nothing is noted for Mooji, Balsekar, Culadasa or
  Eli Jaxon-Bear: claims exist, but no solid source was opened. The full-depth group got no separate search for controversies.
- **Teachers named but not on the list:** Charlotte Joko Beck (Joan Tollifson), Roger Castillo (Lisa Cairns), Craig Holliday and
  Ananta Kranti (Chris West), Anandi Ma and Paul Muller-Ortega (Michael Taft), Tangen Harada (Kogen), Eugene Gendlin (Ann Weiser
  Cornell), Mumon Yamada (Shodo Harada), Bill Hamilton (Daniel Ingram), Wei Wu Wei (Balsekar), Totapuri (Ramakrishna).

## Decisions

- About 100 people in two tiers. Toni Packer (Joan Tollifson's teacher), Gangaji and Thomas Metzinger (*The Elephant and the Blind*) are in full depth, at David's request. `../pure-consciousness` (his interactive version of the book) has the full text and themes as JSON, useful in phases 4 and 6.
- All four views are in the first version.
- Themes come from titles and descriptions first; captions later if YouTube allows it.
- Every person gets 3-5 short quotes showing the gist of their teaching (collected in phase 4, after the people list is reviewed). Famous misquotes of Rumi, the Buddha and others are the main trap, so each quote needs a traceable source.
- Character axes: serious-playful, intellectual-visceral, structured-intuitive, traditional-freeform, plus time.
- A fifth link type, *in the lineage of*, covers gaps where the teachers in between are not on the map, such as Hakuin and Linji.
- Zubin and ZDoggMD are one person, `zubin-damania`.
- Guests who only told their own story once are not listed.
- The Suzanne view uses only her own words, with no interpretation added.

## Notes

- Use the current yt-dlp (2026.12.12 worked) with `--js-runtimes node`. The version pip installs on Python 3.9 is too old.
- Channel sizes: Simply Always Awake 2,515 videos, 55 streams and 3,397 shorts; Chris West 468 videos, 8 streams and 119 shorts; Suzanne Chang 268 videos.
- Flat playlist listings now do include channel names (2026-12-30). Dates still need one request per video.
- YouTube captions now download for some videos (4 of 6 tried on 2026-12-30), still with 429 errors for others.
- Sites that refuse automated visits may be opened with Claude in Chrome; list them in `OPENED_BY_HAND` in `pipeline/check_sources.py`.
- Bodhidharma, Gaudapada, Kabir, Laozi and Padmasambhava have no years, only `dates_note`; the timeline in phase 3 needs a rough place for them.
- Research drafts are in `data/research/` (not committed). The brief given to the research agents is `pipeline/people_brief.md`.
