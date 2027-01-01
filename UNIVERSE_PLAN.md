# The Universe page: plan

A second page beside the current site: one 3D canvas where everyone on the map is a stick-figure superhero with
their own cutout face, flying between arrangements, quoting themselves and refusing to be solemn about it.

The current site stays as it is. Both pages read the same `data/`.

**The test for every idea:** does it loosen the grip a little? The joke is on seeking, on authority and on "me".
It is never on someone's pain, and there is still room for a line that lands.

## Decisions

| Question | Decision | Why |
|---|---|---|
| Address | `/universe`, a second page in the same Vite project | Shares data, types and deploy; the current site's code and download do not grow |
| 3D | Three.js for the world, Svelte for the text and controls over it | Real 3D flight, with text that stays sharp, selectable and readable by screen readers |
| Current tabs covered | Constellation, Timeline, Vibes and Topics; no Suzanne tab | Topics is needed for the quote conversations |
| Positions | Ties decide, and in Assemble and the cinema age too (phase 6); until then, the map's layout with depth added | Related people stand together |
| New jokes and quotes | New files, not added to `quotes.json` | The current person cards show every row of `quotes.json`, so they would change |
| Look | Paper and ink in space: hand-drawn bodies, props and lettering in a deep, cinematic cosmos (David, 2026-12-31) | Epic light on silly drawings is the joke |
| Real words | A speech bubble holds only sourced words, one click from the source | Many of these people are alive; the real lines are funnier anyway. Invented jokes belong to the narrator and the crowd's awe only (David, 2026-12-31) |
| Marvel | The feel only: our own logo, music and lettering | No borrowed logos, fanfares or characters |

## The world

**Figures.** An ink stick body, a big cutout head and simple hands. They breathe, sway, look at whoever is speaking
and turn their face to the camera. Some have capes; everyone gets one while flying long distances.

**Everyone has a face** since 2026-12-31. Should someone new come without one, a blank paper head: "No face on file. Which is, technically, the teaching."
Douglas Harding ("I found I had no head") has none on purpose; it floats along behind.

**Personas.** Everyone gets a hero title, a power and an idle habit. About 30 get a prop and a special move:

| Who | Bit | Rests on |
|---|---|---|
| Kat van Oudheusden | Eating cake, always. The slice grows back | Quote on file |
| Suzanne Chang | Title card "Spiritual Teacher" keeps falling off | Con-artist quote on file |
| Ram Dass | Slips cookies into a bag; says "Boo!" when all turn to look | Both quotes on file |
| J. Krishnamurti | Walks away from his own followers | "Pathless land" quote on file |
| Thich Nhat Hanh | Everyone flies; he walks, and arrives last | Quote on file |
| Neem Karoli Baba | The cape is a blanket | To source |
| Teresa of Avila | Levitates and looks annoyed about it | To source |
| Bodhidharma | Faces the wall, even in group shots | To source |
| John of the Cross | Own small dark cloud, own small lamp | "Night" quote on file |
| Zhuangzi | Turns into a butterfly mid-sentence, and is not sure which one is talking | Quote on file |
| Zubin, Angelo, Ajahn Brahm, Alan Watts, Osho | From the humor research | Phase 1 |

## One canvas, four arrangements

Changing arrangement never changes page. Figures crouch, leap and fly in curved paths, staggered; the camera follows.

1. **The Multiverse** (constellation). Each tradition is a floating island, and links between people are threads of
   light. Choose someone and their teachers light up.
2. **The Sacred Timeline** (timeline). A river running from the Buddha to today. Scroll to fly along it.
3. **Power Levels** (vibes). The two chosen axes are the floor; there is no height axis any more (David, 2026-12-31). Playful people bounce.
   **Vibe Tribes** is its sibling: 14 camps of like-minded people, loosely strewn: the more two share, the closer they lie. Who belongs where, and where each camp lies, is in `tribes.ts`. Teaching ties show as in the Multiverse, and only Drunk on God now and then jump.
   **Everywhere** (David, 2026-12-31): pointing at someone only lights their circle; words and works come when they are chosen. Zooming out or moving away puts the words and works away, but they stay chosen, with their circle lit; the works return when the visitor does.
4. **Assemble!** (topics). Pick a theme. Those who dwell on it land at the centre, closest first; the rest loiter at
   the edges with tea.

And one hidden filter, **"Show only separate selves"**: everyone vanishes. "0 results."

**Speaking.** People speak only when asked: choose someone, or point at them for two seconds. Choose an island (its ground or its name) and the camera
goes there, with two lines picked by hand (`WELCOME` in `multiverse.ts`).
All of it is picked from tagged quotes in the data; nothing is generated live.

**Media.** Choose a person, or stay close to one, and their works float beside them: books with titled spines, small TVs with video thumbnails,
microphones for podcasts. The top eight (four on a phone, so that titles can be read) are titled, by the same "watch first" order as now, and the rest are in the card's list and on the map.
With a theme chosen, works on that theme come forward. A click opens the work.

**Search and links.** Type a name and the camera flies there. The address holds arrangement, person and theme, so any
view can be shared.

## The Convergence

David's idea (2026-12-31): everyone combines their spiritual energy to distill all their insight into a single artefact, which answers one great question.
It replaces the two hidden shrines. A button that glows a little too seriously, **"Deepest truths ever"**, starts it. It is the last button under "Pick a topic to explore" in *(There's no one to) Assemble!*. First a warning sign asks whether to proceed (`Warning.svelte`), then come the three questions as glowing doors (`Questions.svelte`) (David, 2026-12-31).

1. **The question.** The visitor picks one of the three great questions (table below). The sky dims and the question hangs
   there in huge letters. The narrator: "Twenty-five centuries of insight. One hundred and twenty masters. What if they
   combined it all... into a single answer?"
2. **The gathering.** All fly in and form rings by tradition. One arrives on foot; everyone waits.
3. **The offering.** Each stream sends up a beam in its own color, and real one-line quotes rise into the light, faster and
   faster, until they blur. In between, four offer what they have: Kat cake, Harding his head, Ram Dass cookies (reluctantly), Zubin his medical degree.
4. **The strain.** Capes whip, the ground shakes, the music climbs. The beams fuse, blinding white. Then one bell rings out through the white (David took full silence for a bug).
5. **The artefact.** It descends slowly, turning, in a shaft of light. All kneel. "Touch it, if you are ready."
6. **The truth.** The visitor touches it and it opens. Everyone flies to the paper cinema, the curtains part, and the artefact flies into the screen and becomes the film.

| The question | The artefact | The answer |
|---|---|---|
| **What is the secret to direct enlightenment?** | **The Final Scripture**, a huge book bound in chains | [Key & Peele, continental breakfast](https://www.youtube.com/watch?v=yPhLlniGGVs), 2:46 to 3:05 |
| **What is the nature of self and suffering?** | **The Unstruck Song**, a humming golden orb | [I'm Mr. Meeseeks](https://www.youtube.com/watch?v=eKBbUdfvwrU) |
| **If awakening is so wonderful, why isn't everyone awake?** (David, 2026-12-31) | **The Borrowed Glasses**, huge, golden, and folded until touched | [Trying on a friend's glasses](https://www.youtube.com/watch?v=TDse7XKyFXY), 0:00 to 0:28, filmed upright: suddenly the world has features, and then back to the comfort of not seeing |

Each question has its own offering: the quotes that rise into the light in step 3 are real ones on that question's themes
(awakening, seeking and inquiry; no self, suffering and thoughts; seeing, awakening and fear). So the build-up is sincere, and the answer is not. After an
answer the narrator says how many questions remain.

The crowd watches in worship, murmuring in awe ("It was never about the breakfast." "Lifetimes. Lifetimes I have waited.").
These lines are ours, so they come in a different, wobbly thought bubble. When it ends, everyone sits in silence for a
moment, nods, and flies home changed. Nothing has changed.

Afterwards the artefacts rest on pedestals at the edge of the world, to replay without the ritual. The ritual takes about 70
seconds (64 on a phone), can be skipped, and has its own link for sharing. With reduced motion it is a series of still cards.

The touch in step 5 is also practical: browsers may block sound that does not follow a click. All three videos allow embedding.
They must play in a visible YouTube player, with no bubble over it, and YouTube may show an ad first. If one is ever removed,
the artefact reads "The secret has been removed. This is also the secret."

## Post-credits scenes

**Redistributed by David (2026-12-31); this holds over the text below.** There is no *Post-credits* button. The cinema is where the Convergence ends. The puppets clip is
the second half of *Why explore nonduality?*. The third is an easter egg: a button on Angelo's and Christina's cards, "2 minutes of Angelo and Christina laughing", sends everyone
to the cinema to watch it, and then back. Films stop exactly where David says (`films.ts`): `Clip.svelte` watches the player's clock, because YouTube's own end holds only once.
It leaves out YouTube's control bar, draws our own progress bar with the time left, and gets ready out of sight when mounted before it is `playing`: muted until there is a picture, then held at the start.
YouTube still shows its title for about three seconds whenever a film starts; no setting stops that. Nothing may lie over the player: its title and logo, which come up on hover, lead to the original video (David), though from its beginning; *YouTube ↗* beside our bar opens it where the film is. Leaving the tab pauses the film, and an ad needs its skip button. On 2026-12-31 only Kat's film had ad slots, at 33:51, 1:12:38 and the end: none in the part shown.

Real footage of people cracking up, picked by David (2026-12-31). As in Marvel films, they come after the end: one plays
after the intro's title card if you wait, and all of them live in a small paper cinema where the figures sit with popcorn.
All allow embedding. Lines are from automatic captions, so check them by ear before they go on screen.

| Clip | Plays | The bit |
|---|---|---|
| [Where are All the Cool Things??](https://www.youtube.com/watch?v=NIWQAUP0G_A&t=20s), a guest at Angelo's retreat | 0:20 to about 1:40 | "It's so boring. All the cool things I expected, they aren't here." Someone on stage had just asked to use it as an advertisement (0:14), so we do |
| [Zubin and Suzanne](https://www.youtube.com/watch?v=0-SagRrj-1U&t=4920s) | 1:22:00 to 1:22:15 | "we should have done this all with puppets", then helpless laughter. Their figures get sock puppets |
| [Chris Guimond and Angelo](https://www.youtube.com/watch?v=kuqmDYYnLSA&t=5376s) | 1:29:36 to 1:31:44 | After years of seeking exactly this: "I've taken this process too far." Angelo cannot stop giggling |

**The advert.** The boring clip gets a glossy trailer inside the world: "Years of practice. Total dedication. And at the end
of it all..." "It's so boring." Then the stamp: *Nonduality. All the cool things you expected aren't here.*
A "Why explore nonduality?" button opens it.

The retreat guest stays unnamed. Chris Guimond is on the map, as someone Angelo asked to teach. Chris's clip also mentions thoughts of
death amid the laughter, so it is introduced as an awakening story, not as a gag.

## The intro

About 70 seconds. It opens on a "Begin" button, because browsers block sound until a click. Skip is always visible.

| Beat | On screen |
|---|---|
| Dark | One point of light. "In the beginning, there was no beginning." |
| Ages | Flight along the river past the Buddha, Laozi, Rumi, Teresa, Ramana. "For thousands of years, a few have pointed to the end of the separate self." |
| Rising | Faces flicker by faster, music swelling. "They crossed deserts. They sat in caves. They gave up everything." |
| The turn | Silence. "When you truly see that most spiritual teachers are no different than a con-artist, you're closer to freedom than most." |
| Reveal | A hero landing: **SUZANNE CHANG**. A beat. Then, stamped below: *Spiritual Teacher* |
| Again | Music rebuilds. "What drove you on this journey?" **KAT VAN OUDHEUSDEN**, back turned. "It never made sense... I'd just rather go eat a piece of cake." Turns round. Cake. |
| Title | All 120 land in a group pose, and one arrives late, on foot. **NONDUALITY CINEMATIC UNIVERSE**, then "Starring: no one" |

When it ends the address gains `?intro=off`, so reloads and bookmarks skip it. "Replay intro" stays in the menu.

## New data

| File | Holds |
|---|---|
| `data/personas.json` | hero title, power, prop, cape, idle habit, narrator joke, and a source for any factual claim |
| `data/banter.json` | funny and extra quotes: the `quotes` fields plus a tone |
| `data/quote_themes.json` | up to three themes for every quote in both quote files |

All three get a schema and are checked by the build; the source checker covers banter and persona claims.

**Humor research** covers the 40 full-depth or widely known people first, then the rest. It
starts with Zubin (only two quotes on file, neither funny), Angelo and Kat. Video lines are cited to the second. Where
someone has no joke on record, the seriousness is the joke, told by the narrator.

## Phases

Now: phase 1 is done. David approved the personas and the 207 funny lines on 2026-12-31 (`python pipeline/cast.py` writes a page to read them on), and
all 607 lines have themes (`data/quote_themes.json`, brief in `pipeline/quote_themes_brief.md`). Phase 2 is built and live at `/universe/`, unlinked and hidden from search engines. David approved the look on
2026-12-31. Phase 3 is built and live: all four arrangements, search, shareable addresses and "Show only separate selves" (at the foot of the search menu).
Phase 4 is built and live: bubbles and conversations, everyone's prop and a move, and works that float beside people.
Phase 5 is built and live: the Convergence with its three questions, the paper cinema and the advert (*Why explore nonduality?*).
Phase 6a is built and live: the Multiverse goes by ties (see *Who stands where* below).
The origin story is built and live (see *The origin story* below).
**Next: David looks at the origin story, then 6b and 6c**, then the move to `/`, and the rest of the intro. Measured at 60 frames a second in every arrangement on David's laptop; phone size checked in a desktop browser only, not yet on a real phone.

**Where things are** (`web/src/universe/`): `Universe.svelte` the page and card; `world.ts` camera, loop and pointer; `multiverse.ts` who stands where, and the group
pose; `figures.ts` everyone's bodies, flight, names and pointing; `poses.ts` the poses; `ribbon.ts` the pen line that limbs and threads share; `atlas.ts` heads and
lettering; `islands.ts`, `sky.ts`, `threads.ts`, `look.ts` colours; `cutout.ts` painted paper and signs; `river.ts` the timeline; `board.ts` Power Levels; `stage.ts` Assemble and who
dwells on a theme; `voices.ts` who says what and who answers; `Bubble.svelte` one bubble; `propArt.ts` the props as SVG; `moves.ts` the moves and who does which; `works.ts` the floating works;
`convergence.ts` the ritual step by step, `questions.ts` the questions, films and murmurs, `artefact.ts` the artefacts, `relics.ts` their pedestals, `score.ts` its sound (all synthesized), `Ritual.svelte` its text and film;
`cinema.ts` the cinema, `films.ts` what is shown and from when to when, `Screening.svelte` the laughing film, `Advert.svelte` the advert, `Clip.svelte` a YouTube player that stops where told. An arrangement (`arrangement.ts`) is places, manners (bouncing, tea), scenery that folds in and out, and a view; `World.show` moves between them.

**Addresses:** `#multiverse/rumi`, `#timeline/kabir`, `#assemble/-/death`, `#multiverse/-/zen` (an island), `#power/-/time.serious-playful` (across, back), `#tribes/-/tender` (a tribe), `#together`,
`#convergence/-/self` (or `enlightenment`, `awake`; with `.again` the artefact is there at once), `#cinema` (the laughing film), `#advert`. The `-` stands for no person.

**Decided in phase 3:** the river flows away from the camera toward the light, one current per stream, wider for more people. It comes in
eight eras (`ERAS` in `river.ts`), each with an even scale of its own, a title, and a line across the water every 10, 50 or 100 years; where nobody on the map lived, the river is torn and a
sign says for how long. Past today the camera goes on alone to the edge, where a sign and the slider read "The future. Not available. It never has been.", and before the start "It was also today." The camera
rides a rail there (scroll up, drag down or the slider), and whoever is right in front of it steps aside. On the stage come first those with 8 or more tagged works, by the share on the
theme (at least 2 works, up to 17 people), then those with fewer works, by their quotes on it; 31 places in all. Links show only for the chosen person outside the
Multiverse. The card shows the four scores on Power Levels, and works on the theme in Assemble.

**Decided while building:** cape or robe follows the persona, in the stream's colour; faces are printed as one warm black and white; threads show teaching ties, and all
of a person's links when chosen; whoever blocks the view of the chosen person steps aside; a group pose (`#together`, without a button since David found it redundant beside Assemble) is ready for the title and
the Convergence. The card shows title, power, prop and narrator joke.

**Decided in phase 4:** bubbles are page elements that the world moves, so their text stays sharp and their source is a link. A conversation has up to four turns, each sharing a theme with the
one before; the chosen person begins, and people linked to the last speaker or standing near are preferred. Nobody answers death, suffering, trauma or fear with a joke. Pointing at a
bubble holds it. *Noble silence* turns the talk off. With nobody chosen, short lines come up by themselves. On a phone one bubble shows beside a card, two otherwise. All 119 have a
drawn prop and one of 28 moves: the chosen person does theirs on arrival, others at random. Works do not circle after all (David found it far too much movement): up to eight float gently in one spot
beside whoever is chosen, up to three of them books; four for someone pointed at for a second, or whom the camera is close to; the card lists the first twelve as links. Thumbnails come from YouTube, only for whoever's works are out.

**Decided in phase 5:** a link to a question shows it with its button, because browsers allow no sound before a click. The crowd sits in a bowl, each stream a wedge in its colour, and the bowl
goes dark so that the light and the lines can be seen. Artefacts found are kept per browser (`universe-answers`), so the pedestals appear one by one.
After David's first look (2026-12-31): reading the quotes is part of the experience, so one rises from its speaker every 3 seconds, settles in the sky and stays until the strain draws them all into the light
(nine on a desktop, six on a phone: `letterbox.ts`, which makes the offering 31.5 or 22.5 seconds); the rest rush by at the very end. The picture is 2.39 to 1 on a desktop, with the question in the upper bar
until the film is over and the narrator in the lower one. All three questions always show as cards (`Questions.svelte`); those answered are marked as seen, and each keeps its own *What went into it*, every line
with its source (`universe-insight`). The sound is to be holy, choir, organ and bells, not an engine. The lines rising are short ones from `quotes.json`, one per person, in a new order each time. In the cinema everyone faces the visitor; Zubin and Suzanne have sock puppets.
The advert plays only 0:21 to 0:37 of the boring clip. After the puppets come Chris West on the power of doing nothing (0:02 to 0:09) and Kat on making sense of awakening (2:36 to 2:54), and the closing stamp recalls them all (David, 2026-12-31). There is no *See it all* button (David): choosing the current arrangement again goes back to the whole of it, or to the start of the timeline.

**Changed after David's second look (2026-12-31); where this differs from the decisions above, this holds:** the crowd no longer talks by itself and nobody answers anybody, which was too chaotic. Bubbles are smaller, opaque (see-through was
hard to read), and have an × to dismiss them, so there is no *Noble silence* button any more. In Assemble the title and the areas of topics are page elements over the stage ("There's no one to learn but.. Pick a topic to be taught"). In the Convergence fewer
lines rise (six, four on a phone) and they take turns with the four gifts, each of which flies up large and rises while no line does; the lines stay fully lit with its words right under it; the narrator speaks in the middle of the picture, not in the lower bar (`GIFTS` and `programme` in `letterbox.ts`). At the end
*I've seen enough*, beside the sound button under the cards, goes back to the stage and not to the Multiverse.

**From David (2026-12-31, later):** less movement: works hold still, capes barely stir. the loading line "There is nothing to load... and no one to load it for..." shows for at least 2 seconds on a first visit, on purpose, and after that only while the page loads (a flag in `localStorage`). The search says "There is no one to
search for". On this page only: Abrahamic is "Abrahamic traditions (barely)", Modern nonduality is “Modern” nonduality, Open water is "Pathless path (or whatever)" (`NAMES` in `multiverse.ts`); *Assemble!* is "(There's no one to) Assemble!",
*The Sacred Timeline* is "The Illusion of Time(line)". The widely known are a little larger still, with larger names that show first.

Each ends in a commit and a deploy, and is recorded in `PROGRESS.md`. The page is linked from the current site only at the end.

1. **Material.** Humor research, personas, quote themes, schemas. *Done when* every person has a persona, and the 40
   above have a sourced funny line or a deadpan one.
2. **World.** Page, figures, faces, camera, the Multiverse, flight. *Done when* all 120 fly smoothly on a laptop and a
   phone. You judge the look here, before more is built on it.
3. **Arrangements.** Timeline, Power Levels, Assemble, search, shareable addresses.
4. **Voices and things.** Bubbles, conversations, media, props and special moves.
5. **The Convergence.** The ritual, both artefacts and the awe; then the paper cinema and the advert.
6. **Who stands where.** 6a the Multiverse, by ties alone; 6b Assemble and 6c the cinema, by ties and age. David looks after 6a, before the rest.
7. **One site.** The Universe moves to `/`, and the old tabs retire.
8. **Intro.** Last of the big pieces, because it films the finished world. Includes the music.
9. **Finish.** Phones, reduced motion, keyboard and speed.

## Who stands where

Planned 2026-12-31 with David. **People stand near those they are tied to.** In the Multiverse nothing else counts: no sorting by age (David).
In Assemble and the cinema, the past is also further away. Teaching counts
most, then time spent together, then shared appearances (more for more of them: Angelo and Zubin have 21), then influence.

**The Multiverse is the constellation** (David: no separate button). It already starts from the map's positions; what got lost is the *links*. Teaching
threads are faint, the low camera hides them behind heads, and influences and appearances show only for someone chosen, when the camera is too close to see where they lead.

As built, 6a against what was there before:

| Typical distance | Before | Now |
|---|---|---|
| Teacher to student | 4.5 | 3.0 |
| People who spent time together | 8.2 | 3.2 |
| Influence | 14.6 | 11.1 |
| People who appeared together | 11.9 | 9.5 |
| Longest teaching tie | 25.7 | 16.8 |

People stand 1.3 times further apart than they need to (`ROOMY`), so that the ties between them can be seen; closer together, teacher and student came to 2.3.

**6a. The Multiverse** (done 2026-12-31). Weights are in `bonds.ts`, for 6b and 6c too; placing is `gather` in `multiverse.ts`. "Spent time with" and "asked to teach" are painted like
teaching, only thinner, since the card calls them teachers and students as well. Advaita moved to the front right, and the artefacts' pedestals to the front left. Painted ties show by themselves
only here: in the advert they were a tangle.
From David after a first look: no mountain on Advaita and no boats on the Pathless path, which hid what was behind them. An island's name is part of the scene: it hangs on the front cliff, and whatever is in front
of it covers it, so places are chosen to keep all eight clear. Advaita's lies on the ground at the front, because the buttons cover its cliff. People keep off the back edges, where their heads would hide a name.
- Placing (`multiverse.ts`): ties alone decide, in both directions, and ties to other islands pull people toward that shore. Age plays no part.
- Islands closer together, with less difference in height. Modern nonduality, the Pathless path and Advaita share the most ties (33, 20 and 10), so they stay neighbours.
- Camera higher: `rise` from 0.2 to about 0.5. This shows who stands near whom in depth too, and threads over the ground instead of behind heads. Judge it by eye: faces must stay large.
- Teaching threads much stronger: thicker, brighter, always on, a lower arc within an island, light running from teacher to student. Everything else stays off until asked for.
- Pointing at or choosing someone lights their teaching lineage as far back and forward as it goes (David), including *in the lineage of*. It also lights the rest of their circle, each kind of tie in its own way, and dims everyone else, without moving the camera. Choosing someone backs the camera off enough to hold their
  teachers and students on the same island.
- The card adds *Influenced by* and *Appeared with* to Teachers and Students.

The first landing plays time out (David): people touch down from the oldest to the newest, nobody before their own teachers (`generations` in `bonds.ts`), over about 7.5 seconds (since the origin story, only on later visits), and each tie grows from teacher
to student once both stand. Thich Nhat Hanh still walks, and is last. An address that names a person lands everyone in the old, quicker way.

### The origin story

Asked for by David on 2026-12-31, as a phase of its own. The landing is still too fast, and the islands should arrive too, each only when history has made it possible. The Buddha is the obvious first, and directly
enables three islands. The Abrahamic one waits for Christianity and Islam. Modern nonduality and the Pathless path wait for the teachers from everywhere else who mentored the people on them.

As built, in this order, with the first person on the map for each (years as `placedAt` gives them):

| Island | Comes when | First here |
|---|---|---|
| The O.G. (Original Gautama) | The start: the Buddha, alone in the dark on a tiny island of his own (David: he is the source, not a member of any tradition) | The Buddha |
| Theravada and insight | Moments later, from the Buddha, before anyone on it has landed | Ajahn Mun's generation |
| Zen and Mahayana | The Buddha's teaching travels: a tie grows to where it rises | Nagarjuna, 185, then Bodhidharma, about 500 |
| Advaita and Hindu | By itself: its roots are older than the Buddha, so no tie from the Buddha | Gaudapada, about 550 |
| Tibetan Buddhism | The Buddha's teaching travels again | Padmasambhava, about 780 |
| Abrahamic traditions (barely) | By itself, after Christianity and Islam | 1220 |
| Pathless path | When teachers of the older islands have students who settle nowhere | See Laozi, below |
| Modern nonduality | Last, out of Advaita | 1953 |

Built 2026-12-31, 25 seconds long. Where the proposal left things open, Claude decided; David has yet to look:
- **The Buddha** stands alone in the dark at the start, close up. The sky and the sun brighten as the centuries pass, and the camera backs off to the whole.
- **Laozi and Zhuangzi** drift on scraps of ground of their own. So does everyone else who settles nowhere before 1950 (Kabir, Jung, Krishnamurti, Watts), until the Pathless path rises under them (`SETTLING`).
- **Strands of light** run from island to island, or from the Buddha, just before an island rises, and fade (`SOURCES`). They stand for a teaching that travels, not for ties between people: no link to the Buddha was added to the data.
  The Pathless path gets one each from Zen, Tibetan Buddhism and Advaita, where the teachers of people on it come from; Modern nonduality gets one from Advaita.
- **Descent** (*in the lineage of*) shows during the story, then fades.
- **From the Buddha** a strand to each of Theravada, Zen and Tibetan Buddhism stays after the story (David; `descent.ts`): they go to the island as a whole, and light for him and anyone at home there. They are not ties between people, and the data has none to add.
- **On screen** are the year and the name of the newest island. Nobody speaks and there is no sound: words and music are to be settled with the intro's script.
- Any click, key or scroll skips to the end and does nothing else. It plays once per browser (`universe-story` in `localStorage`), on a first visit to the whole Multiverse; *Origin story* beside the advert's button replays it.
  Links to a person or an island skip it. With reduced motion there is no story and no button.

Where things are: `origin.ts` has the schedule (`schedule`), scraps and strands; `tell`, `narrate` and `endStory` in `world.ts` run it; `stand` in `islands.ts` raises one island; `veiled` in `figures.ts` hides those who have yet to set out.

**6b. Assemble!** Who is on the stage, and on which layer, still follows the theme. Within a layer, people stand beside those they are tied to. At tea, the oldest are at the back of both wings
and the newest at the front, with ties deciding the wing and the neighbours. Tea places stay the same for every theme, so that people can be found again.

**6c. The cinema.** The oldest sit nearest the screen (David), the newest nearest the visitor, loosely by row; tied people sit side by side. The four hosts keep the front row. While a film plays, zoom out from about three
rows to about five, which makes the film about a fifth smaller on a desktop; phones stay as they are. The caption and button move off the faces.

*Done when* the numbers above hold in the real layout, no face is covered more than now in the opening view, and it still runs at 60 frames a second.

**Changed on 2027-01-01 (David):** the Multiverse is seen from about 50 degrees up. The chosen person's bubble is a carousel of their lines (arrows only there), and every bubble keeps the spot it first
found. While someone is chosen, a click on anything but another person or a work only lets go of them, and so does a click on them. *Modern* has no landmark. Teaching lines are thinner. Nothing on the page leads to the old map: `About.svelte` holds the
bio, quotes, works, path, sources and credits on the card, `Plain.svelte` lists everyone where there is no 3D, and *Suzanne over time* has its own page at `/suzanne/`. A `pick` book always floats beside its author.

## One site

The Universe becomes `/` (David). Before the old tabs go, what only they have must move:
- **To the card**, behind *More about them*: bio, dates, path, links, all quotes, every tie with its source, controversy notes, all works, and the face credits (their licences ask for them).
- **To the page**: "one fan's map, not an authority", the GitHub link, and how to ask for a correction or removal.
- **To Suzanne's card**: a link to *Suzanne over time*, which becomes a page of its own at `/suzanne`.
- **Without 3D**: a plain list of people with the same cards, since the page now sends such visitors to the map.
- **Old addresses** keep working: `/universe/#…` goes to `/#…`; `#constellation` to `#multiverse`, `#vibes` and `#character` to `#power`, `#topics` to `#assemble`, `#leaving` to `#timeline`,
  `#suzanne` to `/suzanne`. Person and theme are kept.
- **Dropped** unless David objects: the men and women filter, the topics table of everyone by every theme, and the box for those who left a tradition (each person's path still says so).

Then delete the old views, and the parts of `layout.ts` that only they use.

## Risks

- **39 humor lines cite scans that may be in copyright** (see `PROGRESS.md`). Decide before the Universe is the front page.

- **120 animated figures on a phone.** Bodies are drawn in batches and all faces share one image; phones get fewer effects. Tested in phase 2.
- **Faces are 256 px**, soft in the intro's close-ups. Suzanne and Kat may need larger cutouts from better photos.
- **Teasing living people.** Affectionate only, nothing about controversies, looks or illness. The existing "open an issue to be removed" note appears here too.
- **Motion sickness.** With reduced motion set, people fade between places and the intro becomes still cards.
- **No 3D support.** The page says so and links to the current site.
