# Plan

## What it answers

1. **Constellation:** who is connected to whom, through teaching, influence and shared conversations, and how has that changed over time?
2. **Topics:** what are the big themes, who speaks to each, and what is worth watching first?
3. **Suzanne Chang over time:** her channel as an evolving first-person record.
4. **Character:** where do people sit on serious-playful, intellectual-visceral, structured-intuitive,
   traditional-freeform and past-present?

## Who is in it

About 100 people in two tiers.

- **Full depth (~19):** every video, book and interview we can find. Starting list: Angelo DiLullo,
  Suzanne Chang, Adyashanti, Raven Rise, Chris West, Joan Tollifson, Toni Packer, Gangaji, Zubin, Eckhart Tolle, Rupert Spira,
  Ram Dass, Kat van Oudheusden, Michael Taft, Lisa Cairns, Tim Cliss, Kevin Schanilec, Thomas
  Metzinger, Erik Ireland.
- **Light (~90):** short bio, links and key works. Drawn from the teachers of the first group, the
  historical roots (Advaita, Zen, Theravada, Tibetan, Christian and Sufi mystics), guests on Simply Always Awake,
  and the other people in the two playlists.

Playlist clips that are not from teachers (comedy, music) stay with the playlists and do not become people.

## Dataset

Plain JSON in `data/`, checked against a schema on every build. The views read only these files.

| File | One row is | Main fields |
|---|---|---|
| `people` | a person | id, name, born/died, active years, traditions, tier, bio, links |
| `relations` | a link between two people | from, to, type, source URL, confidence, note |
| `media` | a video, book, talk or article | id, type, title, date, length, URL, people and their roles, themes |
| `quotes` | a short quote | person, exact text, work, date, source URL, own words / translated / attributed |
| `paths` | a tie between a person and a tradition | raised in / trained in / left / teaches in / teaches outside, year, source, quote |
| `themes` | a theme | id, name, description, parent |
| `scores` | a person on an axis | person, axis, value, who set it (guess or corrected) |
| `playlists` | a playlist entry | playlist, position, media id |

Relation types are kept apart, because they are different claims:

- **student of:** they call them their teacher, or studied with them for years
- **spent time with:** retreats, talks, visits, or study of unclear depth
- **authorized by:** asked to teach, permission or formal transmission; drawn as a mark on either of the two above
- **influenced by:** stated by the person, no direct study needed
- **in the lineage of:** a tradition names the descent, but the teachers in between are not on the map
- **companion:** friends who say they went through it together, neither teaching the other
- **appeared with:** computed from shared media

Every teaching or influence link needs a source URL. Without one it is marked unverified and drawn faintly.
Hand corrections live in `data/overrides/`, so re-running the crawl never erases them.

## Sources

| Source | Gives | Tested 2026-12-30 |
|---|---|---|
| YouTube via yt-dlp | videos, dates, lengths, descriptions | Works; exact dates need one request per video |
| YouTube captions | what was actually said | Refused (HTTP 429) on all 3 tries |
| Buddha at the Gas Pump | interviews | API works; full episode list in use |
| Substack | Joan Tollifson's posts | API works |
| Open Library | books and years | API works |
| Wikidata | identifiers, dates, some teacher links | Search works |
| Teachers' own sites | bios, lineage in their own words | By hand, per person |

Large channels are listed in full, but exact dates and descriptions are fetched slowly in the background,
most relevant videos first. Raw downloads and transcripts are git-ignored; the public repo holds facts, links and short quotes.

## Themes

1. Draft about 20 themes from titles and descriptions, such as inquiry, emotion and shadow work, the body,
   no-self, free will, after awakening, and love.
2. Tag each video or text with one to three themes, keeping the evidence for each tag.
3. Check a random sample of 100 tags by hand before publishing.
4. If captions become available, re-tag from what was said, starting with Suzanne and the full-depth group.

## Views

- **Constellation and lineage:** one network with two layouts, a free constellation and a timeline from
  the roots to today. Links can be filtered by type. Click a person for bio, quotes, links
  and media.
- **Leaving the tradition:** many here were formed by a tradition and then left it, or all of them (Toni Packer, J. Krishnamurti).
  The timeline draws each tradition as a stream; people join it, stay in it, or step out into open water. A summary shows who came
  from where and what they teach from now, and whether leaving runs in families of teachers and students.
- **Character plots:** choose any two axes. Traditional-freeform is what someone stands on (a tradition or framework,
  or little of either); structured-intuitive is how they guide people (step by step, or by feel). An edit mode lets you drag people, then export the corrections
  into `data/overrides/`. The site says that the first guesses are Claude's. 3D comes last, if 2D leaves something to want.
- **Topics:** themes by person, opening into the videos and books behind each cell.
- **Suzanne over time:** her videos in order, with themes rising and falling. Her own titles, dates and short
  linked quotes only. No stages, diagnoses or interpretation added by us.

A shared person panel and search connect the four views.

## Start years, inferred

34 living people sit in the timeline's "Teaching now, start year not known" column, and others stand at 35 years old for lack of anything better
(Eckhart Tolle at 1983). David: just infer it, from when their work began to be published or mentioned online. A rough place beats none.

- **Clues, best first:** their own or a host's words ("teaching since 2009"); the oldest upload on their own channel; their first book, talk,
  retreat or interview; the first capture of their site in the Wayback Machine, or its domain's registration; the earliest dated mention online.
  Take the earliest clue that shows them teaching or publishing, not the earliest trace of the name: many had another career first (Zubin's medical
  videos, Donald Hoffman's papers), and many names are shared.
- **What we already have is not enough:** `data/media.json` holds a dated work for 20 of the 34, but often a recent one, because the lists favour what is
  popular (Chris West's is 2025). Read each channel's oldest upload instead; it is quick, since the listings are saved and a video's page gives its date.
- **Kept apart from facts:** a new `active_from_guess` in `people`, with the year, the kind of clue and its link. `active_from` stays for sourced years and
  always wins. Corrections go in `data/overrides/people.json` as usual.
- **Order on the timeline:** sourced year, then inferred year, then midlife, then the rough list in `layout.ts`. For anyone who died before the web, use only
  works from their lifetime, never reprints or translations; the ancient and medieval stay as they are.
- **Shown honestly:** an inferred place gets a hollow dot or a dashed ring around the face, and the panel says, for example, "Teaching since about 2016,
  going by a first video". The legend explains the mark. The undated column goes away if it empties, giving its room to the crowded recent years.
- **Check:** compare the method with people whose start year is sourced, to see how late the clues tend to run, and read every inferred year by eye.

## Search

Finding a person is a key feature. Today the box is the browser's own suggestion list: it looks different in every browser, shows
names only, and nothing on the page moves until a full name is picked. It becomes our own component, `Search.svelte`, in the same place on every view.

**The menu**
- Opens on typing. Each row has the face (or a dot in the stream's colour), the name with the matching letters marked, and a line with
  years and traditions. On focus with nothing typed, it offers the widely known people.
- Matches ignore accents and case, and look at names, other names (ZDoggMD, Poonja, Stephen Gray) and traditions. Order: names that start with the
  text, then words within names, then other names, then traditions; widely known people first within each. A small spelling slip still
  finds the person when nothing matches exactly. Other names go in a new `aliases` field in `people`.
- Up and Down move through it, Enter chooses, Escape closes the menu first and clears the text second, and `/` puts the cursor in the box from anywhere.
  Built as an ARIA combobox, so screen readers announce the rows and their number. With no match it says so.
- Someone hidden by the *Men* and *Women* boxes is still listed, marked as hidden; choosing them ticks both boxes.

**The page, while typing**
- Every match stays at full strength and gets its name; everyone else fades, and nobody moves or disappears, so the eye keeps its place.
  The row under the cursor or the arrow keys is singled out, as if hovered in the drawing.
- Constellation and timeline: links fade unless they join two matches. Character: other dots and names fade. Topics: other rows fade, and the
  first match scrolls into view. Leaving: other names and entries fade. Everyone: the list filters, and its own separate filter box goes away.
  Suzanne over time: only the menu, as the view has one person.
- Choosing someone opens their panel in the current view and ends the fading; clearing the text brings everything back.

**How:** `Atlas.svelte` holds the text and works out one set of matching ids in `web/src/lib/search.ts`, passed to every view beside `shown`.
`shown` still removes people; the new set only fades them. It stands beside the existing hover focus rather than replacing it.

**Done when:** typing stays smooth with everyone on the map, it works by keyboard alone and by touch, the menu is not cut off by the panel or a phone's
keyboard, and light and dark both look right.

## Faces

- Who: everyone in full depth, then the best connected of the rest. Not everyone needs one; a dot stays a dot.
- Photo choice: one clear face, near frontal, eyes open and visible, even light, sharp, whole head and hair in frame, no microphone or
  hand in front. Colour before black-and-white. A relaxed, dignified expression.
- Source: the best photo from anywhere; licences do not limit the choice (David, 2026-12-30: has permission, and fair use). Every photo keeps
  its source, and its author when known, shown on the site.
- People from before photography get a traditional portrait or statue, labelled as one. Never a generated or altered face.
- Check by eye that each photo is the right person; many names here are shared.

## Care with living people

- Describe what people say and do; never rate how realized someone is.
- Serious public controversies are noted briefly and only with solid sources.
- No private information. Anyone who asks can be removed.

## Stack

- **Pipeline:** Python 3.12 with pinned packages in `requirements.txt`, one script per source in `pipeline/`.
- **Site:** Svelte 5, Vite 8, TypeScript 7 and d3 in `web/`, on Node 26, deployed to GitHub Pages from `main`.
- Versions and config follow the most recent of David's pop-music repos, `pop-music-lyric-map`.

## Phases

Each ends with a commit, a push and an updated PROGRESS.md.

1. **Skeleton:** schema, validation, playlists imported, an empty site live on Pages.
2. **People and relations:** the ~100 people and sourced links. Review the list before going deeper.
3. **Constellation and lineage** live. First, finish the `paths` table for everyone, then show leaving the tradition in the timeline.
4. **Media and quotes:** channels, books, interviews; appeared-with links computed. Three to five quotes per person
   that give the gist of their teaching, each checked word for word against its source. Slow caption attempt starts.
5. **Faces:** a transparent PNG cutout of the head for the major people, made as in `foundational-billboard-hits-data/images`
   (same matte, crop and eye line) and used as in `pop-music-collaboration-network`: heads in place of dots, in the person panel
   and beside names, with a switch to turn them off. See *Faces* below.
6. **Character plots** live, with first-guess scores to correct.
7. **Themes, topics view and Suzanne view** live.
8. **Search:** a real menu, and the page highlighting matches as you type. See *Search* above.
9. **Start years:** infer them from first publications and mentions, and place everyone on the timeline. See *Start years, inferred* above.
10. **Polish:** phone layout, performance, 3D if wanted.
