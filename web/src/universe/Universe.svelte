<script lang="ts">
  import { onMount } from 'svelte';
  import ExternalLink from '../ExternalLink.svelte';
  import Advert from './Advert.svelte';
  import Bubble from './Bubble.svelte';
  import Clip from './Clip.svelte';
  import Phone from './Phone.svelte';
  import Murmur from './Murmur.svelte';
  import Questions from './Questions.svelte';
  import Warning from './Warning.svelte';
  import Ritual from './Ritual.svelte';
  import Screening from './Screening.svelte';
  import Search from '../Search.svelte';
  import { sharedWorks } from './bonds';
  import { AXES, keyOf, loadDrafts, type AxisId } from '../lib/character';
  import { faceUrl, lifespan, loadDataset, offersOf, table, type Dataset, type Media, type Quote } from '../lib/data';
  import { search } from '../lib/search';
  import { drawn, groupOf, homeStream, STREAMS, type StreamId } from '../lib/streams';
  import { groups } from '../lib/topics';
  import type { Axes } from './board';
  import type { Phase } from './convergence';
  import type { Persona } from './figures';
  import { GIGGLES, GIGGLERS } from './films';
  import { bar } from './letterbox';
  import { QUESTIONS, type QuestionId } from './questions';
  import type { Dwellers, QuoteTheme } from './stage';
  import { tribeOf, TRIBES, type TribeId } from './tribes';
  import type { Turn } from './voices';
  import type { Journey, Murmur as Thought, Place, Tale, World } from './world';

  const PLACES: { id: Place; name: string; hint: string }[] = [
    { id: 'multiverse', name: 'The Multiverse', hint: 'Drag to travel, scroll or pinch to come closer, choose anyone to meet them' },
    { id: 'timeline', name: 'The Illusion of Time(line)', hint: 'Scroll up or drag down to travel along the river, from the Buddha to today' },
    { id: 'power', name: 'Power Levels', hint: 'Choose what the axes stand for. The playful cannot keep still' },
    { id: 'tribes', name: 'Vibe Tribes', hint: 'Choose a tribe, or anyone around its fire' },
    { id: 'assemble', name: '(There’s no one to) Assemble!', hint: 'Pick a topic, and those who dwell on it take the stage' },
  ];
  /** Places that are not arrangements of the map, and have a way in of their own. */
  const ELSEWHERE: Place[] = ['together', 'convergence', 'cinema', 'advert'];
  const ANSWERS = 'universe-answers';
  const INSIGHT = 'universe-insight';
  /** On a first visit the joke on the loading screen gets at least this long, in milliseconds, however fast the page is. */
  const NOTHING_TO_LOAD = 2000;
  const JOKE_SEEN = 'universe-joke-seen';
  /** Kept once someone has seen the origin story, or enough of it. */
  const STORY = 'universe-story';
  /** How many works the card lists. */
  const LISTED = 12;
  const USUAL: Axes = { x: 'traditional-freeform', y: 'serious-playful' };

  let canvas: HTMLCanvasElement;
  let nav = $state<HTMLElement>();
  let world = $state.raw<World | null>(null);
  let data = $state.raw<Dataset | null>(null);
  let personas = $state.raw(new Map<string, Persona>());
  let dwellers = $state.raw<Dwellers | null>(null);
  let status = $state<'loading' | 'ready' | 'no3d' | 'failed'>('loading');
  let pointed = $state<string | null>(null);
  let query = $state('');
  let touched = $state(false);
  /** The area of topics that is open, on the stage. */
  let area = $state<string | null>(null);
  let selfless = $state(false);
  let turns = $state.raw<Turn[]>([]);
  let hovered = $state.raw<Media | null>(null);
  /** The sound of the Convergence is off. */
  let muted = $state(false);
  let worksOf = $state.raw<((data: Dataset, person: string, theme: string | null) => Media[]) | null>(null);
  let card = $state<HTMLElement>();
  let dock = $state<HTMLElement>();
  let phone = $state<HTMLElement>();
  /** Whose phone is out. */
  let calling = $state<string | null>(null);
  let journey = $state.raw<Journey>({ year: -500, along: 0, era: null, beyond: 0 });
  let eras = $state.raw<{ name: string; from: number; to: number }[]>([]);

  // The address holds the arrangement, the person (- for none) and then the theme or the axes, so any view can be shared:
  // #timeline/kabir, #assemble/-/death, #power/-/time.serious-playful, the island: #multiverse/-/zen, or the tribe: #tribes/-/tender
  let hash = $state(location.hash);
  const parts = $derived(hash.slice(1).split('/'));
  const place = $derived<Place>(ELSEWHERE.find((p) => p === parts[0]) ?? PLACES.find((p) => p.id === parts[0])?.id ?? 'multiverse');
  const chosen = $derived(!['convergence', 'cinema', 'advert'].includes(place) && data?.people.some((p) => p.id === parts[1]) ? parts[1] : null);
  const theme = $derived(place === 'assemble' ? (data?.themes.find((t) => t.parent !== null && t.id === parts[2]) ?? null) : null);
  const island = $derived(place === 'multiverse' && !chosen ? (STREAMS.find((s) => s.id === parts[2])?.id ?? null) : null);
  const tribe = $derived(place === 'tribes' && !chosen ? (TRIBES.find((t) => t.id === parts[2]) ?? null) : null);
  const axes = $derived.by((): Axes => {
    const [x, y] = place === 'power' ? (parts[2] ?? '').split('.').map((id) => AXES.find((a) => a.id === id)?.id) : [];
    return x && y && x !== y ? { x, y } : USUAL;
  });
  const extra = $derived(place === 'power' ? (axes === USUAL ? '' : `${axes.x}.${axes.y}`) : place === 'assemble' ? (theme?.id ?? '') : place === 'multiverse' ? (island ?? '') : place === 'tribes' ? (tribe?.id ?? '') : (parts[2] ?? ''));

  /** The great question, from #convergence/-/self; with `.again` its artefact is there at once. */
  const question = $derived(place === 'convergence' ? (QUESTIONS.find((q) => q.id === parts[2]?.split('.')[0]) ?? null) : null);
  const again = $derived(!!question && !!parts[2]?.endsWith('.again'));
  /** Someone has asked here, on this page. A link alone does not start the ritual: browsers allow no sound before a click. */
  let asked = $state(false);
  /** They have been told what may become of them. */
  let warned = $state(false);
  const ritual = $derived(question && (asked || again) ? question : null);
  let phase = $state<Phase>('question');
  let answered = $state.raw<QuestionId[]>(recall());
  /** For every question answered, the lines that went into its artefact, by their ids. */
  let offered = $state.raw<Partial<Record<QuestionId, string[]>>>(recallLines());
  const insight = $derived.by(() => {
    const byId = new Map(data?.quotes.map((q) => [q.id, q]));
    return Object.fromEntries(Object.entries(offered).map(([id, lines]) => [id, lines.flatMap((l) => byId.get(l) ?? [])])) as Partial<Record<QuestionId, Quote[]>>;
  });
  let murmurs = $state.raw<Thought[]>([]);
  let near = $state(false);
  let film = $state<HTMLElement>();
  /** Where the origin story is, while it is told. */
  let tale = $state.raw<Tale | null>(null);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Where the visitor was before the lights went down. */
  let before = '';
  /** Nothing but the show. */
  const showtime = $derived(!!tale || place === 'advert' || place === 'cinema' || !!ritual);

  function recall(): QuestionId[] {
    try {
      return QUESTIONS.map((q) => q.id).filter((id) => localStorage.getItem(ANSWERS)?.split(' ').includes(id));
    } catch {
      return [];
    }
  }
  function recallLines(): Partial<Record<QuestionId, string[]>> {
    try {
      return JSON.parse(localStorage.getItem(INSIGHT) ?? '{}') ?? {};
    } catch {
      return {};
    }
  }
  function keep(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Then it lasts until the page is closed.
    }
  }
  function ask(id: QuestionId, once: boolean) {
    // The same one once more: the address stays as it is, so the world has to be told.
    if (ritual?.id === id && again === once) return world?.repeat();
    asked = true;
    go({ place: 'convergence', person: null, extra: once ? `${id}.again` : id });
  }
  /** Everyone to the cinema, and back to whoever's card it began on. */
  function giggle() {
    before = location.hash;
    go({ place: 'cinema', person: chosen, extra: '' });
  }
  function backHome() {
    if (before) location.hash = before;
    else go({ place: 'multiverse', person: GIGGLERS.includes(parts[1]) ? parts[1] : null });
  }
  function proceed(to?: Phase) {
    world?.proceed(to);
  }
  function enter(to: Phase) {
    phase = to;
    if (to !== 'after' || !question) return;
    if (!again) {
      offered = { ...offered, [question.id]: world!.insight.map((q) => q.id) };
      keep(INSIGHT, JSON.stringify(offered));
    }
    if (answered.includes(question.id)) return;
    answered = [...answered, question.id];
    keep(ANSWERS, answered.join(' '));
  }

  function go(to: { place?: Place; person?: string | null; extra?: string }) {
    const next = to.place ?? place;
    const person = to.person === undefined ? chosen : to.person;
    const more = to.extra ?? (next === place ? extra : '');
    location.hash = [next, person ?? (more ? '-' : ''), more].filter(Boolean).join('/');
    touched = true;
  }
  const choose = (id: string | null) => {
    if (id === chosen && !island && !tribe) return;
    if (id) bringBack();
    calling = null;
    go({ person: id, extra: ['multiverse', 'tribes'].includes(place) ? '' : undefined });
  };

  /** Go to an arrangement; from within it, back out to the whole of it, or to the start of the timeline. */
  function visit(to: Place) {
    area = null;
    if (to !== place) return go({ place: to });
    choose(null);
    world?.overview();
  }

  const people = $derived(new Map(data?.people.map((p) => [p.id, p])));
  const person = $derived(chosen ? people.get(chosen) : null);
  const persona = $derived(chosen ? personas.get(chosen) : null);
  const face = $derived(data?.faces.find((f) => f.person === chosen));
  const offers = $derived(chosen && data ? offersOf(data, chosen) : []);
  const ties = $derived(data ? drawn(data.relations) : []);
  const teachers = $derived(ties.filter((t) => t.from === chosen && ['teacher', 'time'].includes(groupOf(t))).map((t) => people.get(t.to)!));
  const students = $derived(ties.filter((t) => t.to === chosen && ['teacher', 'time'].includes(groupOf(t))).map((t) => people.get(t.from)!));
  const shared = $derived(data ? sharedWorks(data) : () => 0);
  /** The rest of their circle, each with its name on the card. */
  const circle = $derived.by(() => {
    const of = (type: string, to: 'from' | 'to') => ties.filter((t) => t.type === type && t[to === 'to' ? 'from' : 'to'] === chosen).map((t) => people.get(t[to])!);
    const beside = [...of('appeared_with', 'to'), ...of('appeared_with', 'from')].sort((a, b) => shared(chosen!, b.id) - shared(chosen!, a.id));
    return [
      ['Influenced by', of('influenced_by', 'to')],
      ['Influence on', of('influenced_by', 'from')],
      ['In the lineage of', of('in_lineage_of', 'to')],
      ['Close friends', [...of('close_friend', 'to'), ...of('close_friend', 'from')]],
      ['Appeared with', beside],
    ] as const;
  });
  const home = $derived(new Map(data?.people.map((p) => [p.id, homeStream(p, data!.paths.filter((t) => t.person === p.id))])));
  const everyone = $derived(new Set(people.keys()));
  const results = $derived(data ? search(data.people, query) : []);
  const themes = $derived(data ? groups(data.themes) : []);
  const scores = $derived(new Map(data ? [...data.scores.map((s) => [keyOf(s.person, s.axis), s.value] as const), ...Object.entries(loadDrafts(data.scores))] : []));
  const stats = $derived(chosen && place === 'power' ? AXES.flatMap((a) => {
    const value = scores.get(keyOf(chosen, a.id));
    return value === undefined ? [] : [{ ...a, value }];
  }) : []);
  const claim = $derived(chosen && theme ? dwellers?.claim(chosen, theme.id) : null);
  const works = $derived(chosen && data && worksOf ? worksOf(data, chosen, theme?.id ?? null) : []);
  /** The same person on the map, in the view that matches this one. */
  const onMap = $derived(`../#${{ multiverse: 'constellation', together: 'constellation', convergence: 'constellation', cinema: 'constellation', advert: 'constellation', timeline: 'timeline', power: 'vibes', tribes: 'vibes', assemble: 'topics' }[place]}/${chosen}${theme ? `/${theme.id}` : ''}`);
  const yearName = $derived(
    journey.beyond < 0 ? 'Before the beginning' : journey.beyond > 0 ? 'The future' : journey.year >= 2026 ? 'Today' : journey.year < 0 ? `${-journey.year} BCE` : `${journey.year}`,
  );
  const aside = $derived(
    journey.beyond < 0 ? 'It was also today.' : journey.beyond > 0 ? 'Not available. It never has been.' : journey.year >= 2026 ? 'It was always today.' : (journey.era ?? 'No one on this map'),
  );

  // While the question is being chosen, everyone waits at the stage.
  $effect(() => world?.show({ place: place === 'convergence' && !ritual ? 'assemble' : place, person: chosen, island, tribe: tribe?.id ?? null, theme: theme?.id ?? null, axes, question: ritual?.id ?? null, again }));
  $effect(() => world?.found(answered));
  $effect(() => {
    if (place !== 'convergence') asked = warned = false;
  });
  // While a name is typed, those who match stay lit.
  $effect(() => world?.light(query.trim() && results.length ? new Set(results.map((r) => r.person.id)) : null));
  $effect(() => world?.point(pointed));
  $effect(() => {
    void place; // A new scene puts away whatever was in their hands.
    world?.call(calling === chosen && offers.length ? chosen : null);
  });
  $effect(() => world?.vanish(selfless));
  $effect(() => world?.hush(place === 'convergence' && !ritual));

  // On a phone the row of arrangements scrolls sideways: keep the current one in view.
  $effect(() => {
    const tab = place && nav?.querySelector<HTMLElement>('[aria-current]');
    if (tab) nav!.scrollLeft = tab.offsetLeft - (nav!.clientWidth - tab.offsetWidth) / 2;
  });

  /** What the card, the heading and the controls leave free for faces and bubbles. */
  function room() {
    const narrow = innerWidth < 720;
    if (ritual) {
      const edge = bar(innerWidth, innerHeight) * innerHeight + 10;
      return { left: 12, top: edge + (narrow ? 62 : 0), right: innerWidth - 12, bottom: innerHeight - edge };
    }
    const panel = (narrow ? card : (phone ?? card))?.getBoundingClientRect();
    const floor = dock?.getBoundingClientRect().top ?? innerHeight;
    return {
      left: 12,
      top: narrow ? 132 : 128,
      right: panel && !narrow ? panel.left - 14 : innerWidth - 12,
      bottom: (panel && narrow ? panel.top : floor) - 10,
    };
  }

  /** True once per browser; where nothing can be stored, never, so that nobody waits every time. */
  function firstVisit() {
    try {
      if (localStorage.getItem(JOKE_SEEN)) return false;
      localStorage.setItem(JOKE_SEEN, '1');
      return true;
    } catch {
      return false;
    }
  }

  /** Where nothing can be stored the story counts as told, so that nobody has to skip it every time. */
  function storyTold() {
    try {
      return localStorage.getItem(STORY) !== null;
    } catch {
      return true;
    }
  }
  function replay() {
    bringBack();
    area = null;
    go({ place: 'multiverse', person: null, extra: '' });
    world!.replay();
  }
  // Any click, key or scroll is enough of the story, and does nothing else.
  const telling = $derived(!!tale);
  $effect(() => {
    if (!telling) return;
    const enough = (e: Event) => {
      if (e instanceof KeyboardEvent && (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.key === 'Shift')) return;
      e.stopPropagation();
      world?.endStory();
    };
    const kinds = ['pointerdown', 'keydown', 'wheel'];
    for (const kind of kinds) addEventListener(kind, enough, { capture: true, passive: true });
    return () => kinds.forEach((kind) => removeEventListener(kind, enough, { capture: true }));
  });

  function bringBack() {
    selfless = false;
  }
  function vanish(on: boolean) {
    if (on && chosen) go({ person: null });
    selfless = on;
    if (on) (document.activeElement as HTMLElement | null)?.blur();
  }
  function pickAxis(which: keyof Axes, id: AxisId) {
    // Choosing the axis that the other way has swaps the two.
    const other = which === 'x' ? 'y' : 'x';
    const next: Axes = { ...axes, [which]: id, [other]: axes[other] === id ? axes[which] : axes[other] };
    go({ extra: `${next.x}.${next.y}` });
  }
  function key(e: KeyboardEvent) {
    if (e.key !== 'Escape' ) return;
    if (area) area = null;
    else if (calling && calling === chosen) calling = null;
    else if (place === 'cinema') backHome();
    else if (['convergence', 'advert'].includes(place)) go({ place: place === 'convergence' ? 'assemble' : 'multiverse' });
    else if (selfless) bringBack();
    else if (chosen || island || tribe) choose(null);
  }

  onMount(() => {
    let gone = false;
    let made: World | null = null;
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) {
      status = 'no3d';
      return;
    }
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    const began = performance.now();
    const small = matchMedia('(pointer: coarse)').matches;
    (async () => {
      const [dataset, cast, banter, tags, { World, PARTS }, { Dwellers }, made3d] = await Promise.all([
        loadDataset(), table('personas') as Promise<Persona[]>, table('banter') as Promise<Quote[]>, table('quote_themes') as Promise<QuoteTheme[]>,
        import('./world'), import('./stage'), import('./works'),
      ]);
      if (gone) return;
      data = dataset;
      worksOf = made3d.worksOf;
      personas = new Map(cast.map((p) => [p.person, p]));
      eras = PARTS;
      dwellers = new Dwellers(dataset, banter, tags);
      const report = {
        point: (id: string | null) => (pointed = id),
        choose,
        room,
        hover: (work: Media | null) => (hovered = work),
        talk: (said: Turn[]) => {
          turns = said;
          if (!said.length && made) made.held = false;
        },
        ritual: enter,
        touch: (id: QuestionId | null) => (id ? ask(id, true) : proceed('theatre')),
        visit: (id: StreamId | TribeId) => (id === island ? world?.approach(id) : id === tribe?.id ? world?.gather(id as TribeId) : go({ person: null, extra: id })),
        near: (is: boolean) => (near = is),
        murmur: (list: Thought[]) => (murmurs = list),
        film: () => film?.getBoundingClientRect() ?? null,
        tell: (to: Tale | null) => {
          if (to?.year !== tale?.year || to?.island !== tale?.island) tale = to;
          if (!to) keep(STORY, '1');
        },
        travel: (to: Journey) => {
          if (to.year !== journey.year || to.era !== journey.era || to.beyond !== journey.beyond || Math.abs(to.along - journey.along) > 0.0005) journey = to;
          if (to.along > 0.02) touched = true;
        },
      };
      made = new World(canvas, report, still, small);
      await made.load(dataset, cast, dwellers, banter, tags);
      if (firstVisit()) await new Promise((done) => setTimeout(done, NOTHING_TO_LOAD - (performance.now() - began)));
      if (gone) return made.dispose();
      if (import.meta.env.DEV) Object.assign(window, { world: made });
      made.tells = !still && !storyTold();
      world = made;
      status = 'ready';
    })().catch((error) => {
      console.error(error);
      status = 'failed';
    });
    return () => {
      gone = true;
      made?.dispose();
    };
  });
</script>

<svelte:window onkeydown={key} onhashchange={() => { hash = location.hash; if (chosen) selfless = false; }} />

<main class={{ pointing: pointed || hovered || near }}>
  <canvas bind:this={canvas} aria-label="Everyone on the map as paper superheroes, in space. The search and the buttons lead to the same people."></canvas>
  <div class="vignette"></div>

  <header class={{ away: showtime }}>
    <h1><span>Nonduality</span> Cinematic Universe</h1>
    <p>Starring: no one</p>
  </header>

  {#if status === 'loading'}
    <p class="notice nothing" role="status"><span>There is nothing to load...</span> <span>and no one to load it for...</span></p>
  {:else if status === 'no3d' || status === 'failed'}
    <div class="notice" role="alert">
      <p>{status === 'no3d' ? 'This browser cannot draw in 3D.' : 'The universe did not load. Reload the page to try again.'}</p>
      <p><a href="../">See everyone on the map instead</a></p>
    </div>
  {:else}
    {#if !showtime && place !== 'convergence'}<div class="find">
      <Search data={data!} {home} {results} shown={everyone} placeholder="There is no one to search for" bind:query bind:pointed onchoose={choose}>
        {#snippet foot()}
          <label class="filter"><input type="checkbox" bind:checked={() => selfless, vanish} /> Show only separate selves</label>
        {/snippet}
      </Search>
    </div>{/if}

    {#if selfless}
      <div class="nobody" role="status">
        <p>0 results</p>
        <button onclick={bringBack}>Show everyone anyway</button>
      </div>
    {/if}

    <div class="bubbles" aria-live={person || island ? 'polite' : 'off'}>
      {#each turns as turn (turn.id)}
        <!-- Pointing at a bubble only keeps it from leaving. -->
        <div
          class="bubble"
          role="group"
          aria-label={people.get(turn.line.person)?.name}
          onpointerenter={(e) => e.pointerType === 'mouse' && (world!.held = true)}
          onpointerleave={() => (world!.held = false)}
          onfocusin={() => (world!.held = true)}
          onfocusout={() => (world!.held = false)}
          {@attach (el) => world!.hang(turn.id, turn.line.person, el)}
        >
          <Bubble line={turn.line} name={people.get(turn.line.person)?.name ?? ''} ondismiss={() => world!.dismiss(turn.id)} />
        </div>
      {/each}
      {#each murmurs as m (m.id)}
        <div class="bubble" role="note" aria-label="Someone in the crowd, in awe" {@attach (el) => world!.hang(m.id, m.person, el)}><Murmur text={m.text} /></div>
      {/each}
    </div>

    {#if tale}
      <div class="tale">
        <p aria-hidden="true">{tale.year < 0 ? `${-tale.year} BCE` : tale.year >= 2026 ? 'Today' : tale.year}<small>{tale.island}</small></p>
        <button class="minor" onclick={() => world?.endStory()}>Skip</button>
      </div>
    {/if}

    {#if ritual}
      {#key ritual.id}
        <Ritual
          question={ritual} {phase} {still} {answered} count={people.size} {insight} name={(id) => people.get(id)?.name ?? ''}
          bind:silent={muted} bind:film pin={(el) => world!.pin(el)} onnext={proceed} onskip={() => world?.skip()} onask={ask} onleave={() => go({ place: 'assemble' })}
        />
      {/key}
    {:else if place === 'convergence'}
      <div class="ask">
        {#if warned}
          <p>You may ask one question.</p>
          <Questions {answered} {insight} name={(id) => people.get(id)?.name ?? ''} linked={question?.id} onask={ask} />
          <button class="minor" onclick={() => go({ place: 'assemble' })}>Some other time</button>
        {:else}
          <Warning onproceed={() => (warned = true)} onleave={() => go({ place: 'assemble' })} />
        {/if}
      </div>
    {:else if place === 'assemble' && !person && !selfless}
      <section class="teach" aria-label="Topics">
        {#if !theme}<p>There’s no one to learn but..</p>{/if}
        <h2>{theme?.name ?? 'Pick a topic to explore'}</h2>
        {#if theme}<p>{theme.description}</p>{/if}
        <div class="areas">
          {#each themes as g (g.id)}
            <button class={{ holds: theme?.parent === g.id }} aria-expanded={area === g.id} aria-controls="topics" onclick={() => (area = area === g.id ? null : g.id)}>{g.name}</button>
          {/each}
          <button class="deepest" onclick={() => { area = null; go({ place: 'convergence', person: null }); }}>Deepest truths ever</button>
        </div>
        <div id="topics">
          {#if area}
            <div class="panel chips">
              {#each themes.find((g) => g.id === area)?.themes ?? [] as t (t.id)}
                <button aria-pressed={t.id === theme?.id} onclick={() => { area = null; go({ person: null, extra: t.id }); }}>{t.name}</button>
              {/each}
            </div>
          {/if}
        </div>
      </section>
    {:else if place === 'cinema'}
      <Screening {still} bind:film pin={(el) => world!.pin(el)} onopen={() => world?.screen()} onleave={backHome} />
    {:else if place === 'advert'}
      <Advert onleave={() => go({ place: 'multiverse' })} />
    {/if}

    {#if !showtime && place !== 'convergence'}<div class="dock" bind:this={dock}>
      {#if !touched && place !== 'assemble' && !person && !tribe}<p class="hint">{PLACES.find((p) => p.id === place)?.hint}</p>{/if}
      {#if place === 'timeline'}
        <div class="panel river">
          <output>{yearName} <small>{aside}</small></output>
          <div class="eras" aria-hidden="true">{#each eras as e (e.name)}<i class={{ on: e.name === journey.era }} style:left="{e.from * 100}%" style:width="{(e.to - e.from) * 100}%"></i>{/each}</div>
          <input type="range" min="0" max="1000" aria-label="Travel along the river" aria-valuetext="{yearName}. {aside}" value={journey.along * 1000} oninput={(e) => world?.travelTo(e.currentTarget.valueAsNumber / 1000)} />
        </div>
      {:else if place === 'power'}
        <div class="panel axes">
          {#each [['x', 'Across'], ['y', 'Back']] as const as [which, name] (which)}
            <label>{name}
              <select value={axes[which]} onchange={(e) => pickAxis(which, e.currentTarget.value as AxisId)}>
                {#each AXES as a (a.id)}<option value={a.id}>{a.low} to {a.high.toLowerCase()}</option>{/each}
              </select>
            </label>
          {/each}
          <p>First guesses by an AI, Claude, at a manner of teaching. They say nothing about how deep or true it is.</p>
        </div>
      {:else if place === 'tribes'}
        <div class={{ panel: true, tribe: true, open: tribe }}>
          <select aria-label="Tribe" value={tribe?.id ?? ''} onchange={(e) => go({ person: null, extra: e.currentTarget.value })}>
            <option value="">{tribe ? 'All tribes' : 'Find a tribe'}</option>
            {#each TRIBES as t (t.id)}<option value={t.id}>{t.name}</option>{/each}
          </select>
          {#if tribe}
            <p><b>{tribe.traits.join(' · ')}</b></p>
            <p>{tribe.about}</p>
          {/if}
          <p class="guess">Grouped by an AI, Claude, by manner of teaching and lineage. Nobody was asked.</p>
        </div>
      {/if}
      <nav aria-label="Arrangements" bind:this={nav}>
        {#each PLACES as p (p.id)}
          <button aria-current={place === p.id ? 'page' : undefined} title={place === p.id ? (p.id === 'timeline' ? 'Back to the start' : 'See it all') : undefined} onclick={() => visit(p.id)}>{p.name}</button>
        {/each}
        <span></span>
        <button class="minor" onclick={() => go({ place: 'advert', person: null })}>Why explore nonduality?</button>
        {#if !still}<button class="minor" onclick={replay}>Origin story</button>{/if}
      </nav>
    </div>{/if}
  {/if}

  {#if person && persona}
    {#key person.id}
      <article aria-label={person.name} bind:this={card}>
        <button class="close" aria-label="Close" onclick={() => choose(null)}>×</button>
        <div class="top">
          <div class="head">
            {#if face}<img src={faceUrl(face)} alt="" />{:else}<i></i>{/if}
          </div>
          <div>
            <h2>{persona.title}</h2>
            <p class="name">{person.name}{#if lifespan(person)}<small>{lifespan(person)}</small>{/if}</p>
          </div>
        </div>
        <p class="power"><b>Power</b> {persona.power}</p>
        <p class="power"><b>Never without</b> {persona.prop}</p>
        <p class="narrator">{persona.narrator}</p>
        {#if offers.length}
          <button class="ring" aria-expanded={calling === person.id} onclick={() => (calling = calling === person.id ? null : person.id)}>
            <svg viewBox="0 0 20 32" width="17" aria-hidden="true"><rect x="1.5" y="1.5" width="17" height="29" rx="3.5" /><path d="M4.5 6.5h11v17h-11zM8.5 27h3" /></svg>
            <span>Work with {person.name}<small>{offers.length === 1 ? 'One way' : `${offers.length} ways`}{offers.some((x) => x.free) ? (offers.every((x) => x.free) ? ', free' : ', some free') : ''}</small></span>
          </button>
        {/if}
        <button class="again" onclick={() => world?.more()}>Say something else</button>
        {#if GIGGLERS.includes(person.id)}<button class="again" onclick={giggle}>{Math.round((GIGGLES.to - GIGGLES.from) / 60)} minutes of Angelo and Christina laughing</button>{/if}
        {#if place === 'tribes' && tribeOf.has(person.id)}<p><b>{tribeOf.get(person.id)!.name}</b> {tribeOf.get(person.id)!.traits.join(', ')}</p>{/if}
        {#if stats.length}
          <dl class="stats">
            {#each stats as a (a.id)}
              <div><dt>{a.low}</dt><dd><i style:left="{(a.value + 1) * 50}%"></i><span>{Math.round((a.value + 1) * 50)} of 100 toward {a.high.toLowerCase()}</span></dd><dt>{a.high}</dt></div>
            {/each}
          </dl>
        {/if}
        {#if claim && theme}
          <p><b>{theme.name}</b>
            {#if claim.works}{claim.works.on} of {claim.works.of} tagged works{claim.works.on ? '' : '. Here for the tea'}{:else if claim.lines}{claim.lines} {claim.lines === 1 ? 'quote' : 'quotes'} on file{:else}Nothing on file. Here for the tea{/if}
          </p>
        {/if}
        {#each [['Teachers', teachers], ['Students', students], ...circle] as const as [title, list] (title)}
          {#if list.length}
            <p class="ties"><b>{title}</b>
              {#each list as p (p.id)}<button onclick={() => choose(p.id)}>{p.name}</button>{/each}
            </p>
          {/if}
        {/each}
        {#if works.length}
          <details>
            <summary>{works.length === 1 ? 'Their one work here' : works.length > LISTED ? `First ${LISTED} of ${works.length} works` : `All ${works.length} works`}</summary>
            <ul>{#each works.slice(0, LISTED) as w (w.id)}<li><ExternalLink href={w.url}>{w.title}</ExternalLink></li>{/each}</ul>
          </details>
        {/if}
        <p class="more"><a href={onMap}>Bio, quotes and works on the map</a> · <ExternalLink href={person.bio_source}>Source</ExternalLink></p>
      </article>
      {#if calling === person.id && offers.length}
        <Phone {offers} name={person.name} face={face ? faceUrl(face) : null} bind:el={phone} onclose={() => (calling = null)} />
      {/if}
    {/key}
  {/if}
</main>

<style>
  :global(:root) { color-scheme: dark; background: #0b0a18; }
  :global(body) { margin: 0; overflow: hidden; }
  main {
    --ink: #1c1826; --paper: #f7efdd; --gold: #ffcf6b;
    position: fixed; inset: 0; color: var(--paper); font: 1.06rem/1.4 'Patrick Hand', system-ui, sans-serif;
  }
  canvas { display: block; width: 100%; height: 100%; touch-action: none; cursor: grab; outline: none; }
  canvas:active { cursor: grabbing; }
  .pointing canvas { cursor: pointer; }
  .vignette { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse at 50% 45%, transparent 55%, #05040fb0 115%); }
  header { position: absolute; top: 1.1rem; left: 1.4rem; pointer-events: none; }
  h1, h2 { margin: 0; font-family: 'Londrina Solid', system-ui, sans-serif; font-weight: 900; text-transform: uppercase; line-height: 0.95; }
  h1 { font-size: clamp(1.25rem, 2.2vw, 1.8rem); letter-spacing: 0.04em; text-shadow: 0 0 18px #05040f; }
  h1 span { display: block; font-size: 1.62em; color: var(--gold); }
  header p { margin: 0.25rem 0 0; opacity: 0.85; text-shadow: 0 0 8px #05040f; }
  .find {
    --bg: var(--paper); --text: var(--ink); --muted: #6b6170; --line: var(--ink); --accent: #8a4d10;
    --theravada: #e8b02f; --tibetan: #a8501f; --mystics: #2b93cf; --zen: #d2792a; --open: #4f8f97; --modern: #8257d6; --advaita: #dd5f98;
    position: absolute; z-index: 3; top: 1.2rem; right: 1.6rem; color: var(--ink); color-scheme: light;
  }
  .find :global(input[type='search']) {
    display: block; width: 100%; box-sizing: border-box; padding: 0.45rem 0.8rem; font: inherit; color: inherit; background: var(--paper);
    border: 2.5px solid var(--ink); box-shadow: 0 0 0 3px var(--paper); border-radius: 9px 12px 8px 13px / 12px 8px 13px 9px;
  }
  .filter { display: flex; gap: 0.6rem; align-items: center; margin-top: 0.3rem; padding: 0.6rem; border-top: 1.5px dashed var(--ink); cursor: pointer; }
  .nobody { position: absolute; z-index: 1; inset: 0; display: grid; place-content: center; justify-items: center; gap: 1rem; pointer-events: none; animation: late 0.8s 1.5s backwards; }
  .nobody p { margin: 0; font: 900 clamp(3rem, 9vw, 7rem)/1 'Londrina Solid', sans-serif; text-shadow: 0 0 30px #05040f; }
  .nobody button { pointer-events: auto; }
  @keyframes late { from { opacity: 0; } }
  .bubbles { position: absolute; z-index: 1; inset: 0; overflow: hidden; pointer-events: none; }
  .bubble { position: absolute; left: 0; top: 0; visibility: hidden; pointer-events: auto; }
  .dock { position: absolute; z-index: 1; left: 1.4rem; right: 1.4rem; bottom: max(1.2rem, env(safe-area-inset-bottom)); display: grid; justify-items: start; gap: 0.9rem; pointer-events: none; }
  .dock > :global(*) { pointer-events: auto; }
  nav { display: flex; flex-wrap: wrap; gap: 0.7rem; }
  nav span { width: 0.4rem; }
  /* The two that lead elsewhere keep to the right; the gap between is still the world's, to drag. */
  .dock nav { width: 100%; pointer-events: none; }
  nav button { pointer-events: auto; }
  nav span + .minor { margin-left: auto; }
  .tale { position: absolute; z-index: 2; left: 1.4rem; right: 1.4rem; bottom: max(1.4rem, env(safe-area-inset-bottom)); display: flex; justify-content: space-between; align-items: end; pointer-events: none; }
  .tale p { margin: 0; font: 900 clamp(2.6rem, 6vw, 4.6rem)/0.95 'Londrina Solid', sans-serif; font-variant-numeric: tabular-nums; color: var(--gold); text-shadow: 0 0 24px #05040f, 0 0 6px #05040f; }
  .tale small { margin-top: 0.3rem; font: 1.3rem/1.1 'Patrick Hand', sans-serif; color: var(--paper); }
  .tale button { pointer-events: auto; }
  nav button, .nobody button, .areas button, .ask .minor, .tale button {
    padding: 0.55rem 1rem 0.6rem; font: 400 1.12rem/1 'Londrina Solid', sans-serif; letter-spacing: 0.03em; color: var(--ink); background: var(--paper); cursor: pointer; white-space: nowrap;
    border: 2.5px solid var(--ink); box-shadow: 0 0 0 3px var(--paper); border-radius: 9px 12px 8px 13px / 12px 8px 13px 9px;
  }
  nav button:hover, .nobody button:hover, .areas button:hover, .areas [aria-expanded='true'], .areas .holds, nav button[aria-current] { background: var(--gold); }
  nav button[aria-current] { box-shadow: 0 0 0 3px var(--gold); }
  .minor { color: var(--paper); background: #1c1826cc; border-color: var(--paper); box-shadow: none; }
  .minor:hover { color: var(--ink); background: var(--gold); }
  .away { opacity: 0; }
  header { transition: opacity 0.6s; }
  /* Over the middle of the stage, where its sign would hang. */
  .teach { position: absolute; z-index: 2; top: clamp(1rem, 8dvh, 6rem); left: 50%; transform: translateX(-50%); width: min(46rem, 100vw - 2rem); display: grid; justify-items: center; gap: 0.5rem; text-align: center; pointer-events: none; }
  .teach p { margin: 0; text-wrap: balance; text-shadow: 0 0 8px #05040f, 0 0 3px #05040f; }
  .teach h2 { font-size: clamp(1.9rem, 3.9vw, 3.5rem); color: var(--gold); text-shadow: 0 0 40px #ff9c3a80, 0 0 10px #05040f; }
  .teach button { pointer-events: auto; }
  .areas { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.7rem; margin-top: 0.4rem; }
  #topics { margin-top: 0.4rem; }
  .areas .deepest { font-weight: 900; text-transform: uppercase; background: radial-gradient(circle at 50% 30%, #fff6d8, var(--gold) 70%); animation: glow 2.6s ease-in-out infinite; }
  @keyframes glow { 0%, 100% { box-shadow: 0 0 0 3px var(--gold), 0 0 18px 4px #ffb84d80; } 50% { box-shadow: 0 0 0 3px #fff6d8, 0 0 46px 10px #ffb84dcc; } }
  .ask { position: absolute; z-index: 2; inset: 0; display: grid; align-content: safe center; justify-items: center; gap: 1.4rem; padding: 1rem; overflow: auto; text-align: center; background: radial-gradient(ellipse at 50% 50%, #05040fe0, #05040ff5); }
  .ask > p { margin: 0; font-size: 1.5rem; }
  .ask .minor { color: var(--paper); background: none; border-color: transparent; box-shadow: none; }
  .ask .minor:hover { color: var(--gold); }
  .hint { margin: 0; text-shadow: 0 0 8px #05040f, 0 0 3px #05040f; pointer-events: none; }
  .panel {
    box-sizing: border-box; padding: 0.7rem 0.9rem; color: var(--ink); background: var(--paper); border: 2.5px solid var(--ink); box-shadow: 0 0 0 3px var(--paper), 0 12px 40px #05040f99;
    border-radius: 13px 9px 14px 10px / 10px 14px 9px 13px; color-scheme: light;
  }
  .panel p { margin: 0.4rem 0 0; text-wrap: pretty; }
  .river { display: grid; gap: 0.2rem; width: min(34rem, 100%); }
  .river output { font: 900 1.7rem/1 'Londrina Solid', sans-serif; }
  .river small { display: inline; margin-left: 0.4rem; font: 1.06rem/1 'Patrick Hand', sans-serif; }
  /* The eras as pieces, with the breaks between them; as wide as the slider's own travel. */
  .eras { position: relative; height: 0.6rem; margin: 0.25rem 0.5rem 0; }
  .eras i { position: absolute; height: 100%; box-sizing: border-box; background: #e6d6b4; border: 1.5px solid var(--ink); border-radius: 3px; }
  .eras .on { background: var(--gold); }
  .river input { width: 100%; margin: 0; accent-color: #8a4d10; }
  .axes { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.2rem 0.8rem; width: min(30rem, 100%); }
  .axes label { display: grid; gap: 0.15rem; }
  .axes p { grid-column: 1 / -1; }
  select { min-width: 0; padding: 0.3rem 0.4rem; font: inherit; color: inherit; background: #fffaf0; border: 1.5px solid var(--ink); border-radius: 6px; }
  .axes p { font-size: 0.9rem; line-height: 1.25; color: #6b6170; }
  .tribe { display: flex; gap: 0.2rem 0.8rem; align-items: center; max-width: 100%; }
  .tribe p { margin: 0; }
  .tribe:not(.open) { width: min(27rem, 100%); }
  .tribe .guess { font-size: 0.9rem; line-height: 1.25; color: #6b6170; }
  .open { display: grid; justify-items: start; width: min(24rem, 100%); }
  .open select { font: 900 1.45rem/1.1 'Londrina Solid', sans-serif; }
  .chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.4rem; pointer-events: auto; }
  .chips button { padding: 0.25rem 0.7rem; font: inherit; color: inherit; background: #fffaf0; border: 1.5px solid var(--ink); border-radius: 9px 12px 8px 13px / 12px 8px 13px 9px; cursor: pointer; }
  .chips button:hover, .chips [aria-pressed='true'] { background: var(--gold); }
  .stats { display: grid; gap: 0.35rem; margin: 0.8rem 0 0; font-size: 0.95rem; }
  .stats div { display: grid; grid-template-columns: 5.2rem 1fr 5rem; gap: 0.5rem; align-items: center; }
  .stats dt:first-child { text-align: right; }
  .stats dd { position: relative; height: 0.5rem; margin: 0; border: 2px solid var(--ink); border-radius: 5px; }
  .stats i { position: absolute; top: 50%; width: 0.95rem; height: 0.95rem; transform: translate(-50%, -50%); background: var(--gold); border: 2px solid var(--ink); border-radius: 50%; box-sizing: border-box; }
  .stats span { position: absolute; overflow: hidden; width: 1px; height: 1px; clip-path: inset(50%); }
  .notice { position: absolute; inset: 0; display: grid; place-content: center; margin: 0; text-align: center; font-size: 1.3rem; padding: 1rem; pointer-events: none; }
  .nothing span { opacity: 0; animation: nothing 0.5s 0.1s forwards; }
  .nothing span + span { animation-delay: 0.8s; }
  @keyframes nothing { to { opacity: 1; } }
  .notice a { color: var(--gold); pointer-events: auto; }
  article {
    position: absolute; z-index: 2; right: 1.6rem; top: 50%; transform: translateY(-50%) rotate(-0.6deg); width: min(23rem, 38vw); box-sizing: border-box; max-height: calc(100% - 9.5rem); overflow: auto;
    padding: 1.3rem 1.4rem 1.1rem; color: var(--ink); background: var(--paper); border: 3px solid var(--ink); outline: 5px solid var(--paper); box-shadow: 0 18px 60px #05040fcc;
    border-radius: 16px 10px 18px 11px / 11px 17px 10px 15px; animation: in 0.45s 0.35s cubic-bezier(0.2, 1.3, 0.4, 1) backwards;
  }
  @keyframes in { from { opacity: 0; transform: translateY(-46%) rotate(2deg) scale(0.94); } }
  .top { display: flex; gap: 0.9rem; align-items: center; padding-right: 1.4rem; }
  .head { position: relative; flex: none; width: 5.6rem; height: 6.2rem; display: grid; place-items: center; }
  .head img { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -46%); width: 11.5rem; pointer-events: none; filter: sepia(0.35) contrast(1.05); }
  .head i { width: 4rem; height: 4.8rem; border: 3px solid var(--ink); border-radius: 50%; box-sizing: border-box; }
  h2 { font-size: 1.75rem; text-wrap: balance; }
  article p { margin: 0.7rem 0 0; }
  .top .name { margin-top: 0.3rem; font-size: 1.12rem; }
  small { display: block; color: #6b6170; font-size: 0.95rem; }
  b { font: 400 1rem 'Londrina Solid', sans-serif; letter-spacing: 0.04em; color: #8a4d10; margin-right: 0.3rem; }
  .narrator { padding: 0.55rem 0.8rem; background: var(--gold); border: 2px solid var(--ink); font-size: 1.14rem; }
  .ties button { font: inherit; color: inherit; background: none; border: 0; border-bottom: 1.5px solid #8a4d10; padding: 0; margin: 0 0.55rem 0.15rem 0; cursor: pointer; }
  .ties button:hover { color: #8a4d10; }
  .again { margin-top: 0.7rem; padding: 0.3rem 0.8rem; font: inherit; color: inherit; background: #fffaf0; border: 1.5px solid var(--ink); border-radius: 9px 12px 8px 13px / 12px 8px 13px 9px; cursor: pointer; }
  .again:hover { background: var(--gold); }
  .ring { display: flex; gap: 0.8rem; align-items: center; width: 100%; margin-top: 0.8rem; padding: 0.45rem 0.9rem; font: 400 1.2rem/1.1 'Londrina Solid', sans-serif; letter-spacing: 0.02em; text-align: left; color: var(--paper); background: var(--ink); border: 2px solid var(--ink); border-radius: 11px 14px 10px 15px / 14px 10px 15px 11px; cursor: pointer; }
  .ring svg { flex: none; fill: none; stroke: var(--gold); stroke-width: 2; stroke-linecap: round; transform: rotate(-8deg); }
  .ring small { margin-top: 0.15rem; font: 0.95rem/1.1 'Patrick Hand', sans-serif; letter-spacing: 0; color: var(--gold); }
  .ring:hover, .ring[aria-expanded='true'] { color: var(--ink); background: var(--gold); }
  .ring:hover svg, .ring[aria-expanded='true'] svg { stroke: var(--ink); }
  .ring:hover small, .ring[aria-expanded='true'] small { color: var(--ink); }
  details { margin-top: 0.7rem; }
  summary { cursor: pointer; }
  details ul { margin: 0.4rem 0 0; padding-left: 1.1rem; }
  .more { font-size: 0.98rem; }
  article :global(a) { color: #8a4d10; }
  .close { position: absolute; top: 0.4rem; right: 0.6rem; font: 1.7rem/1 system-ui; color: var(--ink); background: none; border: 0; cursor: pointer; padding: 0.3rem; }
  :focus-visible { outline: 3px solid var(--gold); outline-offset: 3px; }
  article :focus-visible { outline-color: #8a4d10; }
  @media (max-width: 45rem) {
    header { top: 0.9rem; left: 1rem; }
    header p { display: none; }
    .find { top: 4.9rem; left: 1rem; right: 1rem; }
    .dock { left: 1rem; right: 1rem; }
    .dock nav { pointer-events: auto; flex-wrap: nowrap; width: calc(100% + 2rem); box-sizing: border-box; margin: -5px -1rem; padding: 5px 1rem; overflow-x: auto; scrollbar-width: none; }
    .axes { grid-template-columns: 1fr; gap: 0.4rem; }
    .axes label { grid-template-columns: 4rem 1fr; align-items: center; }
    .teach { top: 8.4rem; gap: 0.35rem; }
    .areas { gap: 0.6rem; }
    .areas button { padding: 0.4rem 0.7rem 0.45rem; font-size: 1rem; }
    .ask { gap: 0.8rem; }
    select { font-size: 16px; }
    article { inset: auto 0.8rem 0.9rem; top: auto; width: auto; max-height: 52%; transform: rotate(-0.4deg); padding: 1rem 1.1rem 0.9rem; }
    .head { width: 4.4rem; height: 5rem; }
    .head img { width: 9rem; }
    h2 { font-size: 1.45rem; }
    @keyframes in { from { opacity: 0; transform: translateY(2rem); } }
  }
  @media (prefers-reduced-motion: reduce) { article, .nobody, .areas .deepest { animation: none; } .nothing span { opacity: 1; animation: none; } }
</style>
