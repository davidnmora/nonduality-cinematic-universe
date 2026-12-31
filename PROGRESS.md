# Progress

**Done:** sources tested, plan written.

**Next:** phase 1 (schema, playlist import, empty site on Pages).

## Decisions

- About 100 people in two tiers. Toni Packer (Joan Tollifson's teacher), Gangaji and Thomas Metzinger (*The Elephant and the Blind*) are in full depth, at David's request. `../pure-consciousness` (his interactive version of the book) has the full text and themes as JSON, useful in phases 4 and 6.
- All four views are in the first version.
- Themes come from titles and descriptions first; captions later if YouTube allows it.
- Every person gets 3-5 short quotes showing the gist of their teaching (collected in phase 4, after the people list is reviewed). Famous misquotes of Rumi, the Buddha and others are the main trap, so each quote needs a traceable source.
- Character axes: serious-playful, intellectual-visceral, structured-intuitive, traditional-freeform, plus time.
- The Suzanne view uses only her own words, with no interpretation added.

## Notes

- Use the current yt-dlp (2026.12.12 worked) with `--js-runtimes node`. The version pip installs on Python 3.9 is too old.
- Flat playlist listings have no channel names or dates. YouTube's oEmbed gives channels, but returned 401 for 10 of the 105 playlist videos.
- Channel sizes: Simply Always Awake 2,515 videos, 55 streams and 3,397 shorts; Chris West 468 videos, 8 streams and 119 shorts; Suzanne Chang 268 videos.
