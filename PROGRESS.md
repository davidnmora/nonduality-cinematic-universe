# Progress

**Done**

- Phase 1: schemas, validation (`make data`), hand corrections (`data/overrides/`), 98 playlist videos with exact dates, site on Pages.
- Phase 2: 125 people (19 in full depth) and 203 links: 147 about teaching, influence or friendship, and 56 *appeared with*.
  Every quoted source is checked word for word (`make sources`). The site lists everyone with their links, for review.
- Early part of phase 4: `make appearances` credits people on 122 shared videos and interviews (Simply Always Awake, Zubin, Suzanne
  Chang, Chris West, Listen To Sleep, Buddha at the Gas Pump), going by titles. Most of those YouTube videos have no date yet.
- Phase 3: tabs on the site: constellation, timeline (each tradition a stream, with open water between them), leaving the tradition, and
  everyone. Clicking the selected person, empty space or Escape deselects. A person panel is shared by all, and the address holds the view and person (`#timeline/toni-packer`).
  `data/paths.json` has 232 sourced ties for 105 of 125 people: 10 left a tradition, 11 more teach outside theirs, 69 teach within one, 36 not on record.

- Kat van Oudheusden (*Seeing No-Self*) added in full depth at David's request, with quotes, books and the first face. Kat's link to
  Byron Katie came on 2026-12-31 (item 20).
- The site shows quotes, books and faces (switch: *Show faces*). `make faces` cuts the heads out; `data/faces/` and `data/faces.json` are committed.

**Done on 2026-12-30, second session**

1. **Karuna, done** (with Carl Jung and Sri Vasudeva, light tier). Ram Dass, Sri Vasudeva and Rupert Spira are sourced in captions of `qWEfjqN32Zw`;
   Krishnamurti is quoted in `lMaV5S3fUys`, Jean Klein in `luGVZ-3fxXE`; Jung rests on David's word, which settles it: no need to search the
   remaining videos. David confirmed that Sri Vasudeva is the Blue Star teacher from Trinidad. Karuna used to
   teach "Direct Path meditation" and yoga, left out of the paths because it is past and the lineage is unclear.
2. **Phase 4, quotes and books: done** for 121 of 125 people, from three research groups, read through by Claude. No quotes: Arvis Joen
   Justi, Harada Daiun, Marpa and Bhausaheb Maharaj are the gaps to fill if a good source turns up.
   About 20 people are quoted from YouTube's automatic captions; speakers were judged from context. YouTube's `en` captions can be a
   retranslation, so prefer `en-orig`; the checked copies are only in `data/raw/captions/` (not committed), so `make sources` elsewhere may flag them.
3. **Phase 5, faces: done** for 77 people, looked at one by one. David: gaps are fine, only the most loved and popular matter. `make faces` cuts new
   ones from `data/research/faces-*.json` and `data/raw/faces/`; `PEOPLE="name/2"` uses a person's second photo. No face is found in the
   traditional images of Rumi, Laozi, Bodhidharma, Dogen, Shankara, Padmasambhava and Milarepa. Left out: Meister Eckhart (doubtful
   image), Huineng (his mummy), Dhammarato (too dim), Greg Goode and Taizan Maezumi (head tilted too far for the script).

4. **Phase 6, character plots: built**, tab *Vibes*, called Character until 2026-12-31 and still so in the code (`web/src/Character.svelte`, `web/src/lib/character.ts`). `data/scores.json` holds Claude's first
   guesses for 118 people on the four axes, from their quotes and general knowledge. Not placed, for lack of material: Arvis Joen
   Justi, Bhausaheb Maharaj, Eshwar, Harada Daiun, Lisette Larkins, Marpa and Michaela Carlin.
   **Waiting on David:** tick *Move people*, drag, *Export*, and save the file as `data/overrides/scores.json` (it replaces the old one and already
   holds earlier corrections). Then `make data`, commit and push. Unexported changes live only in that browser.

5. **Easier scanning, at David's request:** `major: true` in `data/people.json` marks 26 widely known people, drawn 1.45 times larger on the timeline and
   the character plot, where they always get a name. David named Ram Dass, Adyashanti and Gangaji; Claude chose the rest. *Men* and *Women* boxes filter every
   view but *Leaving the tradition*. `gender` comes from Wikidata or from how a person's own or a host's page refers to them, never from a name or photo.
   Not on record, so shown only when both boxes are ticked: Chris West, Eshwar, Lisette Larkins and Maria Schönfeld. Mira Funk
   describes themself as nonbinary (she/her) and is recorded so, with the same effect.

6. **Phase 7, themes, topics and Suzanne views: done.** `make channels` adds people's own channels to `data/media.json`: up to 100 of the most watched videos
   for people in full depth, 40 for others, all of Suzanne's with exact dates, Zubin's newest 100 (the most watched are about medicine), and Joan Tollifson's
   50 latest Substack posts. 28 themes in five groups (`data/themes.json`), tagged from titles and some descriptions by Sonnet agents following
   `pipeline/themes_brief.md`; each tag quotes the words it rests on, and Claude read a random 100: about 5 loose, none plainly wrong.
   Merge new tags with `pipeline/apply_themes.py`. About 450 titles name no theme ("Zoom meeting, 10 Sept."). Tabs *Topics* (`#topics/person/theme`)
   and *Suzanne over time*. *Mountain Awakening* is marked `pick` in `data/overrides/media.json`, so it comes first in its themes.
   Not covered, for lack of a channel with videos: Karl Renz, Eshwar; Kat van Oudheusden, Kevin Schanilec and Thomas Metzinger have too few
   tagged works for the topics table.

7. **Phase 8, search: done.** `web/src/Search.svelte` is the menu, `web/src/lib/search.ts` the matching; `Atlas.svelte` holds the text and passes `matching` and
   `pointed` (the row under the cursor or arrow keys) to every view. 29 people have `aliases`: birth names and other spellings, from general knowledge, not
   sourced one by one. Beyond the plan: typed text of three letters or more is also found inside names, ranked before traditions; Enter with no row chosen takes the first;
   the tabs and search stay in view while scrolling (on a phone, only the search).

8. **Phase 9, start years: done.** Everyone now has a place on the timeline, so its undated column is gone and the recent years have the room. 62 people have
   `active_from_guess` (year, kind of clue, link, evidence), kept in the data only (the dashed ring and the panel's "going by a first video" went on 2026-12-31, at David's request); 9 more got a stated year, with its page in
   `active_from_source`. Brief: `pipeline/start_years_brief.md`. Blind check on 12 people with a sourced year: 9 exact, 3 one to six years early.
   Weakest: Eckhart Tolle (1980), Neem Karoli Baba (1930), Francis Lucille (1985), Kevin Schanilec and Violet Synergy (domain registrations), Culadasa (1996),
   Alma Campiani (2022), Kogen (2023, a book edited), Lisette Larkins (2002). Suzanne Chang is at the first video (2022), not the yoga and meditation classes of 2017.
9. **Also at David's request:** traditions coloured by family (`web/src/app.css`): the Buddhist schools close shades of amber, Advaita pink, modern nonduality violet, Abrahamic
   (once "Christian and Sufi") blue. Playfulness set for Raven Rise, Karuna, Toni Packer and Joan Tollifson in `data/overrides/scores.json`. On the Vibes tab, whoever is
   in focus is joined by lines to their connections.

10. **Phase 10, polish: done, kept light at David's request**, since more rounds will follow. On a phone the tabs are one row that scrolls sideways, the
   panel is a 45% sheet with *Show more*, and whoever or whatever theme is chosen is scrolled into the part still visible (`web/src/lib/reveal.ts`, on
   desktop too, when out of view). Topics has a theme menu on phones. Stream names in the constellation keep clear of faces. Links once labelled "other" show their site's name.
   Performance needed no work (51 kB of script, gzipped). 3D was not built: nothing in 2D has called for it.

11. **Alma Campiani's own channel** (`@AlmaonAwakening`, 8 videos, from March 2026) added on 2026-12-31: themes, two quotes, character guesses from three talks,
   and a sourced link as Angelo's student. It is in `make channels` from now on.

12. **The *Leaving the tradition* tab is gone**, at David's request (2026-12-31). The timeline's legend has a box that highlights the 10 who left; old addresses
   open the timeline. The table of origins and the comparison of families went with it (`web/src/Leaving.svelte` in git, if wanted back).

13. **Teaching ties stand out**, at David's request: *studied with* and *authorized by* are ribbons from teacher to student, thin to thick (flipped on 2026-12-31, and made a little thicker), in the colour of the teacher's stream
   (`curve.ts`), and in the constellation they pull far harder than any other link (`pull` in `layout.ts`). Median distance between teacher and student: 129 before, 82 now.

14. **Quotes can carry `context`**, a line of ours saying what prompted the words, shown above them. First used for Kat van Oudheusden on cake (David's wording,
   lightly tidied from the captions). The captions of that episode did download on 2026-12-31, but a keyword search finds no teacher named by Kat, only by Zubin.

15. **The *Everyone* tab is gone**, at David's request (2026-12-31). Search finds anyone; old `#people` addresses open the constellation.

16. **Topics tab tightened** at David's request: faces beside names, rows that glide when sorted, slanted theme names, prominent group titles, and a tooltip with
   the row and column names lit when pointing at a square. Sorted by a theme, those with nothing on it are grayed out. The sorting stays when a person is chosen or the panel closed. Where the table fits the window (about 1440 px and up) its head stays in view while scrolling.

17. **Teaching ties are two bonds and a mark**, chosen by David: `student_of` (*Their teacher*: called so, or years of study), `spent_time_with` (retreats, talks, visits)
   and `authorized_by`, now a diamond on the ribbon (`drawn` in `streams.ts`). They replace `studied_with`. Sorted by the quoted sources; unclear ones are *spent time with*:
   Ajahn Chah and Ajahn Mun, Michael Taft and Shinzen Young, Kogen's four, Adyashanti and Kwong, Lisa Cairns's two, Tony Parsons and Osho, Robert Adams (unverified).
   That Karuna calls Ram Dass her teacher is from David: captions of 29 of her 37 videos were searched (the rest did not download) and do not say it in those words.

18. **Sam Harris kept, less prominent**, at David's request: no longer `major`, and three books on religion and ethics are out (`data/overrides/`). 15 talks added to
   `data/media.json` by hand: 13 from the Waking Up app's public pages (`wakingup:`) and two *Making Sense* episodes, linking 13 people on the map.
   All 415 teacher pages of the app and the public *Making Sense* feed were searched.

19. **Nobody without a link** (David's rule, 2026-12-31: people are here because the network of teaching and influence reaches them). Laozi (Alan Watts), Satish Kumar
   (Krishnamurti) and Geshe Dorji Damdul (the Dalai Lama) got sourced links; Culadasa a talk with Michael Taft. No link was found for Abhinavagupta, Anandamayi Ma, Ibn Arabi,
   Julian of Norwich and Karl Renz: they are off the map by a `null` in `data/overrides/people.json`, and deleting that line brings one back.

20. **Links for people known only as guests: researched** (2026-12-31, `pipeline/links_brief.md`). Six sourced links: Kat van Oudheusden (Byron Katie), Tim Cliss (Eckhart Tolle),
   Michaela Carlin, Josh Putnam and Pamela Olson (all Angelo), and Zubin influenced by Donald Hoffman. Nothing firm for ten: Ann Weiser Cornell, Britt Hartley,
   Culadasa, David Berceli, Eshwar, Jill Bolte Taylor, Lisette Larkins, Mira Funk, Rick Archer and Violet Synergy.
   David then chose: Rick Archer *spent time with* Adyashanti (visits to the house) and Eshwar *influenced by* Neem Karoli Baba (a "huge heart opening"), both with a note;
   Ann Weiser Cornell, Culadasa and David Berceli are hidden by a `null` in `data/overrides/people.json`; Britt Hartley, Jill Bolte Taylor, Lisette Larkins,
   Mira Funk and Violet Synergy stay as guests. YouTube answered 429, so unread captions remain:
   `5E_B0J7yH10` (Mira), `dlhKwIcFYTU` (Violet), `_wjRKz4_r-U` (Kat) and Eshwar's episodes with Zubin.
21. **Angelo and Zubin are close friends**, from David (2026-12-31): a *close friend* link (type `close_friend`, called *companion* until David found that confusing) beside Zubin's *influenced by*. Zubin's chapter title "Gratitude for Spiritual Friends"
   (`KqaODTDq_l0`) is the source; that they are close is David's word.

22. **Faces for all 119 people** (2026-12-31). What the face detector cannot read (statues, ink paintings, thangkas) is traced by hand in `pipeline/face_outlines.json`,
   which `make faces` uses by itself. Arvis Joen Justi's photo is from David, lightly sharpened, its page not known. Doubtful: Meister Eckhart is the picture Wikipedia uses, from
   a fresco painted after Eckhart's death; U. G. Krishnamurti is from a captioned YouTube thumbnail. This replaces the gaps listed in item 3.

23. **Universe page, phase 4 done** (2026-12-31): speech bubbles, conversations, props, moves and circling works. Phase 5 is next.

24. **Universe page, phase 5 done** (2026-12-31): the Convergence with three questions, the paper cinema and the advert. To check by ear and eye in a normal browser: the ritual's sound, and that
   the two long cinema clips start (YouTube would not play deep into a video in headless Chrome, with or without our code). Phase 6, the intro, is next.

25. **Universe page: *Post-credits* is gone, its parts redistributed**, at David's request (2026-12-31): the Convergence ends in the cinema, with the artefact flying into the screen; the puppets clip (to 1:22:31)
   follows the boring one in *Why explore nonduality?*; "2 minutes of Angelo and Christina laughing" (to 1:31:44) is a button on both their cards that sends everyone to the cinema. The stops were tested with a stand-in
   for YouTube's player, which does not play in headless Chrome.

26. **Ways to work with people**, at David's request (2026-12-31): `data/offerings.json` has 89 sessions, open meetings, classes, retreats and communities from 44 living people, each with a quote
   and the day its page was read (brief: `pipeline/offerings_brief.md`; `make sources` checks them, so a failing quote means an offer changed). They show in the map's panel and, on the Universe page, on a phone
   the person pulls out (`Phone.svelte`, `call` in `world.ts`). `free` means it costs nothing; a requested donation does not count. Nothing current was found for Adyashanti (only prerecorded broadcasts),
   Arvis Joen Justi, Donald Hoffman, Eshwar, Geshe Dorji Damdul, Jill Bolte Taylor, Kevin Schanilec (takes no one on), Lisette Larkins, Pamela Olson, Rick Archer, Sam Harris, Shinzen Young (site was down), Sri Vasudeva and
   Thomas Metzinger. Greg Goode's site blocks even Chrome. Left out: Jeff Foster's membership (waiting list, perhaps dormant) and Mira Funk's psychedelic retreats. Many entries name dates in early 2027: reread the pages every few months.

27. **Vibe Tribes, and the way to the deepest truths**, at David's request (2026-12-31): a new place with 14 tribes around campfires (who is where: `tribes.ts`, grouped by hand by Claude, for David to
   correct; a person who is added later must be put in a tribe there). Power Levels lost its height axis. *Deepest truths ever* is under the topics, opens a warning sign, and the three questions are glowing doors. Second round, same day: camps placed by kinship and no longer in rows, teaching ties, speech on
   pointing, works only for whoever is chosen, letting go by zooming out or moving away.

28. **Quotes from YouTube captions are tidied**, at David's request (2026-12-31): capitals, punctuation, no "um", repeated words or false starts. Where the words themselves changed, the
   caption is kept in `verbatim`, which `make sources` checks; it is not shown. Every other quote now starts with a capital and ends with a stop, its words untouched.

**Next:** the Universe page; its plan and state are in `UNIVERSE_PLAN.md`.

## Reviewed by David (2026-12-30)

- Every thin entry stays (Alma Campiani, Eshwar, Lisette Larkins). One anonymous YouTube channel was removed on 2026-12-31 at David's request;
  its two playlist videos are in `DROPPED` in `pipeline/fetch_playlists.py`, so they do not come back.
  One light-tier guest of Simply Always Awake was removed the same day; the two videos are in `data/off_topic.txt`.
- Raven Rise is influenced by Angelo, Adyashanti and Eckhart Tolle, in Raven's own words on Simply Always Awake.
- Suzanne Chang's close friend in the process is Marc Nolan: on the map until 2026-12-31, then dropped by David
  (two links, little public presence) with a `null` in `data/overrides/people.json`. Suzanne's bio still names Marc. Suzanne's site lists
  Vipassana, Tibetan Buddhist and yoga training but names no teacher.
- Daniel Schmachtenberger is off the map (`data/overrides/people.json`): not about nonduality.
- Joan Tollifson was on staff at Springwater for five years and very close to Toni Packer. David adds that Joan taught there and that
  the two sometimes clashed; probably in *Bare-Bones Meditation*, not yet sourced.
- Erik Ireland's *Mountain Awakening* (yt:rkXTW3XfNW4) is a favourite of David's: feature it when the views suggest what to watch first.

## Still open

- **Weak or disputed links:** Robert Adams with Ramana Maharshi and Bernadette Roberts with John of the Cross are unverified.
  Francis Lucille's permission to teach from Jean Klein is disputed. Eckhart Tolle's link to Ramana and Krishnamurti rests on
  a reprinted interview.
- **Angelo's Zen teacher:** quoted often, never named on the pages read. Tim Cliss names no teachers either, only having been into Eckhart Tolle.
- **Metzinger's teachers:** David says he had some, on retreats in India. His book leaves out places and techniques on purpose, and his
  interviews name only Krishnamurti. A New Yorker profile (2018) reports a ten-week retreat at 19.
- **Controversies:** noted for Osho, Maezumi, Trungpa, Yasutani and the Dalai Lama. Nothing is noted for Mooji, Balsekar, Culadasa or
  Eli Jaxon-Bear: claims exist, but no solid source was opened. The full-depth group got no separate search for controversies.
- **Teachers named but not on the list:** Charlotte Joko Beck (Joan Tollifson), Roger Castillo (Lisa Cairns), Craig Holliday and
  Ananta Kranti (Chris West), Anandi Ma and Paul Muller-Ortega (Michael Taft), Tangen Harada (Kogen), Eugene Gendlin (Ann Weiser
  Cornell), Mumon Yamada (Shodo Harada), Bill Hamilton (Daniel Ingram), Wei Wu Wei (Balsekar), Totapuri (Ramakrishna), Swami Muktananda (Sri Vasudeva), and Jack Kornfield,
  Joan Halifax and Paul Muller-Ortega (Karuna).

- **Paths, left out for lack of a clear source:** Greg Goode leaving Pentecostal Christianity (only implied), Papaji and Sam Harris moving on from
  a practice, Robert Adams training with Ramana. Adyashanti says "I didn't leave Buddhism", so there is no row for leaving Zen.
- **Paths, weaker sources:** Neem Karoli Baba (devotional blog), Shams (newspaper essay), Gangaji's Zen and Vipassana (third-party blog),
  Byron Katie (publisher's text), Tilopa (Simple English Wikipedia).
- **Paths, nothing found:** among the full-depth people, Tim Cliss, Erik Ireland, Raven Rise, Chris West and Zubin.
- **No value yet for** Judaism, Islam, Taoism and Osho's movement as formative traditions.

## Decisions

- Links that leave the site open in a new tab, through `web/src/ExternalLink.svelte`; links within it stay in the same tab.
- About 100 people in two tiers. Toni Packer (Joan Tollifson's teacher), Gangaji, Erik Ireland and Thomas Metzinger (*The Elephant and the Blind*) are in full depth, at David's request. `../pure-consciousness` (his interactive version of the book) has the full text and themes as JSON, useful in phases 4 and 7.
- All four views are in the first version.
- Themes come from titles and descriptions first; captions later if YouTube allows it.
- *What to watch first* means David's favourites, then his playlists, then YouTube's view counts on the day of listing, one video per person.
- Every person gets 3-5 short quotes showing the gist of their teaching (collected in phase 4, after the people list is reviewed). Famous misquotes of Rumi, the Buddha and others are the main trap, so each quote needs a traceable source.
- Character axes: serious-playful, intellectual-embodied (still `intellectual-visceral` in the data, so unsaved drags in a browser keep working), structured-intuitive, traditional-freeform, plus time.
- A fifth link type, *in the lineage of*, covers gaps where the teachers in between are not on the map, such as Hakuin and Linji.
- Seung Sahn was added (2026-12-31) so that Mira Funk's Korean Zen training shows as a tie: *influenced by*, not *in the lineage of*, since Mira
  trained with teachers of the Kwan Um School but no source says Mira was authorized in it. Seung Sahn's scores are first guesses.
- The Buddha is linked only to people close to him in time whom he taught or directly influenced (now Nagarjuna and Bodhidharma), since nearly
  all of nonduality owes something to him. Later people get no link to him, even when sourced; `make data` refuses one.
- Zubin and ZDoggMD are one person, `zubin-damania`.
- **Universe page** (plan and state in `UNIVERSE_PLAN.md`): the humor was cut by Claude from 238 lines to 207. Out went crude lines about the
  living, drugs, and what needs explaining. 39 lines cite scans of books on archive.org or terebess.hu, some likely in copyright: decide before they are linked publicly.
  Speakers in some video captions were inferred from context, so listen before showing them.
- Zhuangzi was added (2026-12-31) for the humor, at David's request. He is linked to Laozi as *influenced by*: he came later, and was not Laozi's teacher. The scores are first guesses.
- Christina (Chris) Guimond was added (2026-12-31): Angelo DiLullo asked Chris to teach and refers people to Chris, in a video on Chris's channel. Drawn as *spent time
  with* plus *asked to teach*. Gary Weber, an earlier teacher, is not on the map. The scores are first guesses.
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
