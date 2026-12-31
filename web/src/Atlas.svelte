<script lang="ts">
  import type { Dataset } from './lib/data';
  import { search } from './lib/search';
  import { homeStream, LINK_GROUPS } from './lib/streams';
  import Character from './Character.svelte';
  import Network from './Network.svelte';
  import PersonCard from './PersonCard.svelte';
  import Search from './Search.svelte';
  import Suzanne from './Suzanne.svelte';
  import TopicList from './TopicList.svelte';
  import Topics from './Topics.svelte';

  let { data }: { data: Dataset } = $props();

  const VIEWS = [
    ['constellation', 'Constellation'],
    ['timeline', 'Timeline'],
    ['vibes', 'Vibes'],
    ['topics', 'Topics'],
    ['suzanne', 'Suzanne over time'],
  ] as const;

  // The address holds the view and the person, as in #timeline/toni-packer, so both can be shared and the back button works.
  // Topics adds a theme, with - for no person: #topics/-/death.
  let hash = $state(location.hash);
  const parts = $derived(hash.slice(1).split('/'));
  // Addresses from before: leaving the tradition had a view of its own, now a box on the timeline, and Vibes was called Character.
  const MOVED: Record<string, string> = { leaving: 'timeline', character: 'vibes' };
  const view = $derived(VIEWS.find(([id]) => id === (MOVED[parts[0]] ?? parts[0]))?.[0] ?? 'constellation');
  const person = $derived(data.people.find((p) => p.id === parts[1]) ?? null);
  const theme = $derived(view === 'topics' ? (data.themes.find((t) => t.parent !== null && t.id === parts[2]) ?? null) : null);

  const ties = $derived(Map.groupBy(data.paths, (x) => x.person));
  const home = $derived(new Map(data.people.map((p) => [p.id, homeStream(p, ties.get(p.id) ?? [])])));

  let groups = $state(LINK_GROUPS.map((g) => g.id));

  let genders = $state(['man', 'woman']);
  // With both ticked nothing is filtered, so those who are neither, or not on record, show as well.
  const shown = $derived(new Set(data.people.filter((p) => genders.length === 2 || genders.includes(p.gender ?? '')).map((p) => p.id)));

  let showFaces = $state(localStorage.getItem('faces') !== 'off');
  $effect(() => localStorage.setItem('faces', showFaces ? 'on' : 'off'));

  // On the drawn views, a click on any empty part of the page lets go of the selected person.
  const drawn = $derived(view === 'constellation' || view === 'timeline' || view === 'vibes');
  function background(event: MouseEvent) {
    const target = event.target as Element;
    if (person && drawn && !target.closest('a, aside, input, label, select, button')) location.hash = view;
  }

  let query = $state('');
  let pointed = $state<string | null>(null);
  const results = $derived(search(data.people, query));
  // The boxes for men and women do not apply to the view without them.
  const visible = $derived(view === 'suzanne' ? new Set(data.people.map((p) => p.id)) : shown);
  /** Who matches the typed text, best first; null when nothing is typed. The views fade everyone else. */
  const matching = $derived(query.trim() ? new Set(results.map((r) => r.person.id).filter((id) => visible.has(id))) : null);
  // With no match at all, fading everyone would only empty the page.
  const lit = $derived(matching?.size ? matching : null);

  // Kept here so the box stays ticked while the panel shows someone, and across views.
  let leavers = $state(false);
  const gone = $derived(new Set([...shown].filter((id) => ties.get(id)?.some((t) => t.tie === 'left'))));
  // On the timeline the box fades the others as a search does, but typed text comes first.
  const highlit = $derived(matching || view !== 'timeline' || !leavers || !gone.size ? lit : gone);

  function choose(id: string) {
    if (!visible.has(id)) genders = ['man', 'woman'];
    location.hash = `${view}/${id}`;
  }

  function move() {
    const before = person?.id;
    hash = location.hash;
    // Choosing someone in the drawing ends the search too.
    if (person && person.id !== before) query = '';
  }

  let barHeight = $state(0);

  // On a phone the tabs are one row that scrolls sideways.
  let nav: HTMLElement;
  $effect(() => {
    const tab = nav.querySelector<HTMLElement>(`[href^="#${view}"]`)!;
    nav.scrollLeft = tab.offsetLeft - nav.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2;
  });

  /** On a phone, whether the open panel takes most of the screen. */
  let tall = $state(false);
  let panel: HTMLElement;
  $effect(() => {
    const open = [person, theme].some(Boolean); // reads both, so a change of either starts the panel at its top
    if (!open) tall = false;
    panel.scrollTop = 0;
  });
</script>

<svelte:window
  onclick={background}
  onhashchange={move}
  onkeydown={(e) => e.key === 'Escape' && (person || theme) && (location.hash = view)}
/>

{#snippet tools()}
  <div class="tools">
    <button aria-expanded={tall} onclick={() => (tall = !tall)}>{tall ? 'Show less' : 'Show more'}</button>
    <a href="#{view}">Close</a>
  </div>
{/snippet}

<div class="bar" bind:offsetHeight={barHeight}>
  <nav aria-label="Views" bind:this={nav}>
    {#each VIEWS as [id, name] (id)}
      <a href="#{id}{person ? `/${person.id}` : ''}" aria-current={id === view ? 'page' : undefined}>{name}</a>
    {/each}
  </nav>
  {#if view !== 'suzanne'}
    <div class="genders" role="group" aria-label="Show" title="Those who are neither, or whose gender is not on record, show when both are ticked.">
      <label><input type="checkbox" value="man" bind:group={genders} /> Men</label>
      <label><input type="checkbox" value="woman" bind:group={genders} /> Women</label>
    </div>
  {/if}
  <div class="find"><Search {data} {home} {results} shown={visible} bind:query bind:pointed onchoose={choose} /></div>
</div>

<div class={['page', { covered: person || theme }]} style:--bar="{barHeight}px">
  <div class="view">
    {#if view === 'constellation' || view === 'timeline'}
      <Network {data} {ties} {home} {view} {groups} {showFaces} {shown} matching={highlit} searching={lit !== null} {pointed} selected={person?.id ?? null} />
    {:else if view === 'vibes'}
      <Character {data} {home} {showFaces} {shown} matching={lit} {pointed} selected={person?.id ?? null} />
    {:else if view === 'topics'}
      <Topics {data} {home} {shown} matching={lit} {pointed} person={person?.id ?? null} theme={theme?.id ?? null} />
    {:else}
      <Suzanne {data} />
    {/if}
  </div>

  <aside class={{ open: person || theme, tall }} bind:this={panel}>
    {#if theme}
      {@render tools()}
      <TopicList {data} {theme} {person} {shown} />
    {:else if person}
      {@render tools()}
      {#key person.id}<PersonCard {data} {person} {view} ties={ties.get(person.id) ?? []} />{/key}
    {:else}
      {#if view === 'suzanne'}
        <p>Suzanne Chang's channel from its first video to the latest, in Suzanne's own titles. <a href="#suzanne/suzanne-chang">About Suzanne</a></p>
        <p>
          An AI, Claude, tagged each video with up to three themes, going by the title alone. What was said in a video but not
          named in its title is missing here, and nothing here is a reading of Suzanne's inner life.
        </p>
      {:else if view === 'topics'}
        <p>Choose a theme for who dwells on it and what to watch first, a square for one person on that theme, or a name for that person's story.</p>
        <p>
          An AI, Claude, tagged each video, book and post with up to three themes, going by titles and some descriptions, not by
          what was said. From most channels only the most watched videos are counted.
        </p>
      {:else}
        <p>Choose anyone to see their story, their teachers and where to watch them.</p>
      {/if}
      {#if view === 'constellation' || view === 'timeline'}
        <fieldset>
          <legend>Links between people</legend>
          {#each LINK_GROUPS as g (g.id)}
            <label>
              <input type="checkbox" value={g.id} bind:group={groups} />
              <svg width="30" height="8" aria-hidden="true">{#if g.id === 'teacher'}<path d="M0,1L30,3.6V4.4L0,7Z" />{:else if g.id === 'time'}<path d="M0,3L30,3.7V4.3L0,5Z" />{:else}<line class={g.id} x1="0" x2="30" y1="4" y2="4" />{/if}</svg>
              {g.name}
            </label>
          {/each}
          <p>
            <em>Their teacher</em> is someone they call their teacher or studied with for years. <em>Spent time with</em> covers retreats, talks and visits, and
            study whose depth is not on record. Both lines are widest at the teacher, in the colour of the teacher's stream.{view === 'constellation' ? ' A teacher and student are also drawn together.' : ''}
          </p>
          <p><svg width="30" height="8" aria-hidden="true"><path d="M0,3L30,3.7V4.3L0,5ZM9.5,4L15,0L20.5,4L15,8Z" /></svg> Asked or authorized to teach by that teacher</p>
        </fieldset>
      {/if}
      {#if drawn}<label class="faces"><input type="checkbox" bind:checked={showFaces} /> Show faces</label>{/if}
      {#if view === 'vibes'}
        <p>
          Where people sit is a first guess by an AI, Claude, at their manner of teaching, to be corrected by hand. It says
          nothing about how deep or true the teaching is.
        </p>
        <p>
          Widely known people are drawn larger. People too close together are nudged apart. Not every name fits: point at a face or dot to see whose it is and whom they are connected to. Bold names
          are covered in full depth.
        </p>
      {:else if drawn}
        <p>
          Colour shows the stream someone teaches from now, by their own words where we have them. Grey is open water: no
          tradition, or an independent path. Bold names are covered in full depth.
        </p>
      {/if}
      {#if view === 'timeline'}
        <label title="Highlight only the people who left a tradition">
          <input type="checkbox" bind:checked={leavers} />
          <svg width="30" height="8" aria-hidden="true"><line class="left" x1="0" x2="30" y1="4" y2="4" /></svg>
          <span>Left the tradition, on record <span class="count">{gone.size}</span></span>
        </label>
        <p>Some left traditions with no stream here, such as Theosophy, so they have no line. Choose a person to see what they left.</p>
        <p><svg width="30" height="8" aria-hidden="true"><line class="formed" x1="0" x2="30" y1="4" y2="4" /></svg> Formed by it and now in open water, with no break on record. Choose a person to see every tradition that formed them.</p>
        <p>
          Widely known people are drawn larger. Each dot sits where the person began teaching, or in midlife when that year is not known. Time is stretched toward the
          present.
        </p>
        <p>
          <svg width="16" height="16" viewBox="-8 -8 16 16" aria-hidden="true"><circle r="4" /><circle class="inferred" r="6.5" /></svg>
          Start year inferred, for example from a first video or book. Choose the person to see from what.
        </p>
      {/if}
    {/if}
  </aside>
</div>

<style>
  /* Stays in view, so the search is at hand and its menu keeps still when a match is scrolled to. */
  .bar {
    position: sticky; z-index: 10; top: 0; display: flex; flex-wrap: wrap; gap: 0.75rem 2rem; align-items: center; justify-content: space-between;
    margin-bottom: 0.5rem; padding: 0.5rem 0; background: var(--bg);
  }
  .genders { display: flex; gap: 1rem; margin-left: auto; font-size: 0.9rem; }
  nav { display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; }
  nav a { padding: 0.35rem 0; color: var(--muted); text-decoration: none; border-bottom: 2px solid transparent; }
  nav a[aria-current] { color: var(--text); border-color: var(--accent); }
  .page { display: grid; grid-template-columns: minmax(0, 1fr) 19rem; gap: 1.5rem; align-items: start; }
  aside { position: sticky; top: calc(var(--bar) + 0.5rem); box-sizing: border-box; max-height: calc(100vh - var(--bar) - 1.5rem); overflow-y: auto; font-size: 0.9rem; }
  aside > p { margin: 0 0 0.9rem; color: var(--muted); }
  .tools { float: right; margin-left: 1rem; }
  .tools button { display: none; }
  fieldset { margin: 0 0 1rem; padding: 0; border: 0; }
  legend { padding: 0; font-weight: 600; }
  label { display: flex; gap: 0.5rem; align-items: center; padding: 0.2rem 0; }
  .faces { margin-bottom: 1rem; }
  .count { color: var(--muted); }
  line { stroke: var(--muted); stroke-width: 1.4; }
  path { fill: var(--muted); }
  fieldset p { margin: 0.4rem 0 0; color: var(--muted); }
  .influence { stroke-dasharray: 5 3; }
  .lineage { stroke-dasharray: 1 3; }
  .company { stroke-width: 0.6; }
  circle { fill: var(--muted); }
  .inferred { fill: none; stroke: var(--muted); stroke-width: 1.3; stroke-dasharray: 2.5 2; }
  .left { stroke: var(--zen); stroke-width: 2.6; }
  .formed { stroke: var(--zen); stroke-dasharray: 2 4; }

  @media (max-width: 60rem) {
    /* Only the search stays in view here. */
    .bar { display: contents; }
    nav {
      flex-wrap: nowrap; margin-right: -1.25rem; padding-right: 3rem; overflow-x: auto; white-space: nowrap; scrollbar-width: none;
      mask-image: linear-gradient(to right, #000 calc(100% - 3rem), transparent);
    }
    nav a { flex: none; padding: 0.6rem 0; }
    .genders { margin: 0.5rem 0 0; }
    .find { position: sticky; z-index: 10; top: 0; margin-bottom: 0.5rem; padding: 0.5rem 0; background: var(--bg); }
    .page { grid-template-columns: minmax(0, 1fr); }
    aside { position: static; max-height: none; }
    aside.open {
      position: fixed; z-index: 5; inset: auto 0 0; max-height: 45dvh; padding: 0 1.25rem 1rem; overscroll-behavior: contain;
      background: var(--bg); border-top: 1px solid var(--line); box-shadow: 0 -4px 20px rgb(0 0 0 / 0.2);
    }
    aside.tall { z-index: 11; max-height: 85dvh; }
    /* So the end of the page can be scrolled out from behind the panel. */
    .covered { padding-bottom: 45dvh; }
    .tools {
      position: sticky; z-index: 1; top: 0; display: flex; float: none; justify-content: space-between; margin: 0 -1.25rem; padding: 0 1.25rem;
      background: var(--bg);
    }
    .tools button, .tools a { display: block; padding: 0.7rem 0; font: inherit; color: var(--accent); background: none; border: 0; text-decoration: underline; cursor: pointer; }
  }
</style>
