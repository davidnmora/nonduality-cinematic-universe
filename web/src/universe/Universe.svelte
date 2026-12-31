<script lang="ts">
  import { onMount } from 'svelte';
  import ExternalLink from '../ExternalLink.svelte';
  import { faceUrl, lifespan, loadDataset, table, type Dataset } from '../lib/data';
  import { drawn, groupOf } from '../lib/streams';
  import type { Persona } from './figures';
  import type { World } from './world';

  let canvas: HTMLCanvasElement;
  let world: World | null = null;
  let data = $state.raw<Dataset | null>(null);
  let personas = $state.raw(new Map<string, Persona>());
  let status = $state<'loading' | 'ready' | 'no3d' | 'failed'>('loading');
  let chosen = $state<string | null>(null);
  let pointed = $state<string | null>(null);
  let together = $state(false);
  let touched = $state(false);

  const people = $derived(new Map(data?.people.map((p) => [p.id, p])));
  const person = $derived(chosen ? people.get(chosen) : null);
  const persona = $derived(chosen ? personas.get(chosen) : null);
  const face = $derived(data?.faces.find((f) => f.person === chosen));
  const ties = $derived(data ? drawn(data.relations) : []);
  const teachers = $derived(ties.filter((t) => t.from === chosen && ['teacher', 'time'].includes(groupOf(t))).map((t) => people.get(t.to)!));
  const students = $derived(ties.filter((t) => t.to === chosen && ['teacher', 'time'].includes(groupOf(t))).map((t) => people.get(t.from)!));

  function choose(id: string | null) {
    chosen = id;
    touched = true;
    world?.choose(id);
  }
  function point(id: string | null) {
    if (pointed === id) return;
    pointed = id;
    world?.point(id);
  }
  function gather() {
    together = !together;
    world?.gather(together);
  }

  onMount(() => {
    let gone = false;
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) {
      status = 'no3d';
      return;
    }
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = matchMedia('(pointer: coarse)').matches;
    (async () => {
      const [dataset, cast, { World }] = await Promise.all([loadDataset(), table('personas') as Promise<Persona[]>, import('./world')]);
      if (gone) return;
      data = dataset;
      personas = new Map(cast.map((p) => [p.person, p]));
      world = new World(canvas, { point, choose }, still, small);
      await world.load(dataset, cast);
      if (import.meta.env.DEV) Object.assign(window, { world });
      status = 'ready';
    })().catch((error) => {
      console.error(error);
      status = 'failed';
    });
    return () => {
      gone = true;
      world?.dispose();
    };
  });
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && chosen && choose(null)} />

<main class={{ pointing: pointed }}>
  <canvas bind:this={canvas} aria-label="Everyone on the map as paper superheroes on seven floating islands, one for each tradition"></canvas>
  <div class="vignette"></div>

  <header>
    <h1><span>Nonduality</span> Cinematic Universe</h1>
    <p>Starring: no one</p>
  </header>

  {#if status === 'loading'}
    <p class="notice" role="status">Assembling everyone. There is no one to assemble.</p>
  {:else if status === 'no3d' || status === 'failed'}
    <div class="notice" role="alert">
      <p>{status === 'no3d' ? 'This browser cannot draw in 3D.' : 'The universe did not load. Reload the page to try again.'}</p>
      <p><a href="../">See everyone on the map instead</a></p>
    </div>
  {:else}
    <nav aria-label="World">
      <button onclick={gather}>{together ? 'Send everyone home' : 'Gather everyone'}</button>
      <button onclick={() => { choose(null); world?.overview(); }}>See it all</button>
    </nav>
    {#if !touched}<p class="hint">Drag to travel, scroll or pinch to come closer, choose anyone to meet them</p>{/if}
  {/if}

  {#if person && persona}
    {#key person.id}
      <article aria-label={person.name}>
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
        <p class="narrator">{persona.narrator}</p>
        {#each [['Teachers', teachers], ['Students', students]] as const as [title, list] (title)}
          {#if list.length}
            <p class="ties"><b>{title}</b>
              {#each list as p (p.id)}<button onclick={() => choose(p.id)}>{p.name}</button>{/each}
            </p>
          {/if}
        {/each}
        <p class="more"><a href="../#constellation/{person.id}">Bio, quotes and works on the map</a> · <ExternalLink href={person.bio_source}>Source</ExternalLink></p>
      </article>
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
  nav { position: absolute; bottom: max(1.2rem, env(safe-area-inset-bottom)); left: 1.4rem; display: flex; gap: 0.6rem; }
  nav button {
    padding: 0.55rem 1rem 0.6rem; font: 400 1.12rem/1 'Londrina Solid', sans-serif; letter-spacing: 0.03em; color: var(--ink); background: var(--paper); cursor: pointer;
    border: 2.5px solid var(--ink); box-shadow: 0 0 0 3px var(--paper); border-radius: 9px 12px 8px 13px / 12px 8px 13px 9px;
  }
  nav button:hover { background: var(--gold); }
  .hint { position: absolute; bottom: 5rem; left: 1.4rem; margin: 0; max-width: 20rem; text-shadow: 0 0 8px #05040f, 0 0 3px #05040f; }
  .notice { position: absolute; inset: 0; display: grid; place-content: center; margin: 0; text-align: center; font-size: 1.3rem; padding: 1rem; pointer-events: none; }
  .notice a { color: var(--gold); pointer-events: auto; }
  article {
    position: absolute; right: 1.6rem; top: 50%; transform: translateY(-50%) rotate(-0.6deg); width: min(23rem, 38vw); box-sizing: border-box; max-height: calc(100% - 3rem); overflow: auto;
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
  .more { font-size: 0.98rem; }
  article :global(a) { color: #8a4d10; }
  .close { position: absolute; top: 0.4rem; right: 0.6rem; font: 1.7rem/1 system-ui; color: var(--ink); background: none; border: 0; cursor: pointer; padding: 0.3rem; }
  :focus-visible { outline: 3px solid var(--gold); outline-offset: 3px; }
  article :focus-visible { outline-color: #8a4d10; }
  @media (max-width: 45rem) {
    header { top: 0.9rem; left: 1rem; }
    nav { left: 1rem; }
    .hint { left: 1rem; right: 1rem; }
    article { inset: auto 0.8rem 0.9rem; top: auto; width: auto; max-height: 52%; transform: rotate(-0.4deg); padding: 1rem 1.1rem 0.9rem; }
    .head { width: 4.4rem; height: 5rem; }
    .head img { width: 9rem; }
    h2 { font-size: 1.45rem; }
    @keyframes in { from { opacity: 0; transform: translateY(2rem); } }
  }
  @media (prefers-reduced-motion: reduce) { article { animation: none; } }
</style>
