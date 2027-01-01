<script lang="ts">
  import ExternalLink from '../ExternalLink.svelte';
  import { lifespan, type Dataset, type Media, type Path, type Person, type Relation } from '../lib/data';
  import { traditionName } from '../lib/streams';
  import { onSubstack } from '../lib/topics';
  import { pathOf, relationsOf, tieName } from '../lib/ties';

  /** Who someone is, in plain words, with everything on file about them folded away underneath. `works` come in the order to list them. */
  let { data, person: p, works, onchoose }: { data: Dataset; person: Person; works: Media[]; onchoose?: (id: string) => void } = $props();

  const names = $derived(new Map(data.people.map((x) => [x.id, x.name])));
  const quotes = $derived(data.quotes.filter((q) => q.person === p.id).sort((a, b) => a.id.localeCompare(b.id)));
  const path = $derived(pathOf(data.paths.filter((t) => t.person === p.id)));
  const relations = $derived(relationsOf(data, p.id));
  const face = $derived(data.faces.find((f) => f.person === p.id));
  const books = $derived(works.filter((m) => m.type === 'book'));
  const shows = $derived(works.filter((m) => m.type !== 'book'));
  const label = (l: { label: string; url: string }) => (l.label === 'other' ? new URL(l.url).hostname.replace(/^www\./, '') : l.label.replace(/^./, (c) => c.toUpperCase()));
  /** Works listed before the rest is asked for. */
  const FEW = 12;
  let all = $state(false);
</script>

{#snippet source(r: Relation | Path)}
  {#if r.source}<ExternalLink quiet href={r.source} title={r.evidence}>source</ExternalLink>{:else}<small>unverified</small>{/if}
  {#if r.note}<small>{r.note}</small>{/if}
{/snippet}
{#snippet item(m: Media)}
  <li>{#if onSubstack(m)}<span class="substack">Substack</span>{' '}{/if}<ExternalLink href={m.url}>{m.title}</ExternalLink>{#if m.date}{' '}<small>{m.date.slice(0, 4)}</small>{/if}</li>
{/snippet}

<section>
  <p>{p.bio} <ExternalLink quiet href={p.bio_source}>source</ExternalLink></p>
  {#if p.controversy}<p>{p.controversy.note} <ExternalLink quiet href={p.controversy.source}>source</ExternalLink></p>{/if}
  {#if p.links.length || p.id === 'suzanne-chang'}
    <p class="links">
      {#each p.links as l (l.url)}<ExternalLink href={l.url}>{label(l)}</ExternalLink>{/each}
      {#if p.id === 'suzanne-chang'}<ExternalLink href="../suzanne/">Suzanne’s videos over time</ExternalLink>{/if}
    </p>
  {/if}

  {#if quotes.length}
    <details>
      <summary>In their words <small>{quotes.length}</small></summary>
      {#each quotes as q (q.id)}
        <blockquote>
          {#if q.context}<small>{q.context}</small><br />{/if}
          {q.text}
          <footer>{q.attribution === 'attributed' ? 'Attributed. ' : ''}{[q.work, q.date?.slice(0, 4)].filter(Boolean).join(', ')} <ExternalLink quiet href={q.source}>source</ExternalLink></footer>
        </blockquote>
      {/each}
    </details>
  {/if}

  {#if books.length}
    <details>
      <summary>Books <small>{books.length}</small></summary>
      <ul>{#each books as m (m.id)}{@render item(m)}{/each}</ul>
    </details>
  {/if}

  {#if shows.length}
    <details>
      <summary>Watch, listen and read <small>{shows.length}</small></summary>
      <ul>{#each all ? shows : shows.slice(0, FEW) as m (m.id)}{@render item(m)}{/each}</ul>
      {#if shows.length > FEW && !all}<button class="rest" onclick={() => (all = true)}>Show the other {shows.length - FEW}</button>{/if}
    </details>
  {/if}

  <details>
    <summary>Path and sources</summary>
    <p>
      {#if lifespan(p)}{lifespan(p).replace(/^./, (c) => c.toUpperCase())}.{/if}
      {#if p.dates_note}{p.dates_note}{/if}
      {#if p.active_from !== null || p.active_from_guess}
        {p.living === false ? 'Taught from' : 'Teaching since'} {p.active_from ?? `about ${p.active_from_guess!.year}`}.
        {#if p.active_from !== null && p.active_from_source}<ExternalLink quiet href={p.active_from_source}>source</ExternalLink>{/if}
      {/if}
      {p.traditions.map(traditionName).join(', ').replace(/^./, (c) => c.toUpperCase())}.
    </p>
    {#if path.length}
      <ul>{#each path as t (t.id)}<li>{tieName(t.tie, p.living)} {traditionName(t.tradition)}{t.year ? `, ${t.year}` : ''} {@render source(t)}</li>{/each}</ul>
    {/if}
    {#each relations as [name, rows] (name)}
      <h3>{name}</h3>
      <ul>
        {#each rows as { r, other } (r.id)}
          <li>{#if onchoose}<button onclick={() => onchoose(other)}>{names.get(other)}</button>{:else}{names.get(other)}{/if} {@render source(r)}</li>
        {/each}
      </ul>
    {/each}
    {#if face}
      <p><small>
        {face.kind === 'photo' ? 'Photo' : `Face from a ${face.kind}, not a likeness from life`}: {face.author ?? 'author not named'}, {face.license}{#if face.source}{' '}<ExternalLink quiet href={face.source}>source</ExternalLink>{/if}. Cut out and made grey for this site.
      </small></p>
    {/if}
  </details>
</section>

<style>
  section { --muted: #6b6170; margin-top: 0.8rem; padding-top: 0.1rem; border-top: 1.5px dashed #1c1826; overflow-wrap: break-word; }
  p { margin: 0.6rem 0 0; }
  small { font-size: 0.9rem; color: var(--muted); }
  section :global(a) { color: #8a4d10; }
  section :global(a.quiet) { color: var(--muted); font-size: 0.9rem; }
  .links { display: flex; flex-wrap: wrap; gap: 0 1rem; }
  details { margin-top: 0.5rem; }
  summary { cursor: pointer; }
  summary:hover { color: #8a4d10; }
  ul { margin: 0.3rem 0 0; padding-left: 1.1rem; }
  li { margin: 0.2rem 0; }
  .substack { padding: 0 0.35rem; font: 400 0.88rem 'Londrina Solid', sans-serif; letter-spacing: 0.03em; color: #1c1826; background: #ff6719; border: 1.5px solid #1c1826; border-radius: 5px 7px 4px 8px; }
  h3 { margin: 0.6rem 0 0; font: 400 1rem 'Londrina Solid', sans-serif; letter-spacing: 0.04em; color: #8a4d10; }
  blockquote { margin: 0.5rem 0 0; padding: 0.45rem 0.7rem; background: #fffaf0; border: 1.5px solid #1c1826; border-radius: 9px 12px 8px 13px / 12px 8px 13px 9px; line-height: 1.25; }
  blockquote footer { margin-top: 0.15rem; font-size: 0.9rem; color: var(--muted); }
  button { padding: 0; font: inherit; color: inherit; background: none; border: 0; border-bottom: 1.5px solid #8a4d10; cursor: pointer; }
  button:hover { color: #8a4d10; }
  .rest { margin-top: 0.4rem; }
  :focus-visible { outline: 3px solid #8a4d10; outline-offset: 2px; }
</style>
