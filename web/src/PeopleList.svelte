<script lang="ts">
  import { lifespan, type Dataset, type Path, type Person, type Relation, type RelationType } from './lib/data';

  let { data }: { data: Dataset } = $props();

  let query = $state('');

  // How each link type reads from the student's side and from the teacher's side.
  const OUT: Record<RelationType, string> = {
    studied_with: 'Studied with',
    authorized_by: 'Authorized by',
    influenced_by: 'Influenced by',
    in_lineage_of: 'In the lineage of',
    companion: 'Companion of',
    appeared_with: 'Appeared with',
  };
  const IN: Record<RelationType, string> = {
    studied_with: 'Taught',
    authorized_by: 'Authorized',
    influenced_by: 'Influenced',
    in_lineage_of: 'Lineage leads to',
    companion: 'Companion of',
    appeared_with: 'Appeared with',
  };

  const TIE: Record<Path['tie'], string> = {
    raised_in: 'raised in',
    trained_in: 'trained in',
    left: 'left',
    teaches_in: 'teaches in',
    teaches_outside: 'teaches outside',
  };

  const paths = $derived(Map.groupBy(data.paths, (x) => x.person));
  const names = $derived(new Map(data.people.map((p) => [p.id, p.name])));
  const outgoing = $derived(Map.groupBy(data.relations, (r) => r.from));
  const incoming = $derived(Map.groupBy(data.relations, (r) => r.to));

  const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const matches = $derived(
    data.people
      .filter((p) => fold(`${p.name} ${p.traditions.join(' ')}`).includes(fold(query.trim())))
      .sort((a, b) => a.name.localeCompare(b.name)),
  );
  const tiers = $derived([
    { title: 'In full depth', people: matches.filter((p) => p.tier === 'full') },
    { title: 'Teachers, roots and neighbours', people: matches.filter((p) => p.tier === 'light') },
  ]);

  function show(event: MouseEvent, id: string) {
    event.preventDefault();
    query = '';
    // Wait for the cleared search to render the target before scrolling to it.
    requestAnimationFrame(() => {
      const card = document.getElementById(id);
      card?.scrollIntoView();
      card?.focus({ preventScroll: true });
    });
  }
</script>

{#snippet link(r: Relation, other: string, label: string)}
  <li class={{ faint: r.confidence === 'unverified' }}>
    {label} <a href="#{other}" onclick={(e) => show(e, other)}>{names.get(other)}</a>
    {#if r.source}
      <a class="source" href={r.source} title={r.evidence}>source</a>
    {:else}
      <span class="source">unverified</span>
    {/if}
    {#if r.note}<span class="note">{r.note}</span>{/if}
  </li>
{/snippet}

{#snippet card(p: Person)}
  <article id={p.id} tabindex="-1">
    <h3>{p.name} <span class="dates" title={p.dates_note}>{lifespan(p)}</span></h3>
    <p class="traditions">{p.traditions.join(', ').replaceAll('-', ' ')}</p>
    <p>{p.bio} <a class="source" href={p.bio_source}>source</a></p>
    {#if p.controversy}
      <p>{p.controversy.note} <a class="source" href={p.controversy.source}>source</a></p>
    {/if}
    {#if paths.has(p.id)}
      <p class="path">
        Path:
        {#each paths.get(p.id) ?? [] as x, i (x.id)}
          {i ? '→ ' : ''}<a href={x.source} title={x.evidence}>{TIE[x.tie]} {x.tradition === 'any' ? 'any tradition' : x.tradition.replaceAll('-', ' ')}</a>{x.year ? ` (${x.year})` : ''}
        {/each}
      </p>
    {/if}
    <ul>
      {#each outgoing.get(p.id) ?? [] as r (r.id)}{@render link(r, r.to, OUT[r.type])}{/each}
      {#each incoming.get(p.id) ?? [] as r (r.id)}{@render link(r, r.from, IN[r.type])}{/each}
    </ul>
    <p class="links">
      {#each p.links as l (l.url)}<a href={l.url}>{l.label}</a>{/each}
    </p>
  </article>
{/snippet}

<label>
  Find a person or tradition
  <input type="search" bind:value={query} />
</label>
<p class="count">{matches.length} of {data.people.length} people, {data.relations.length} links between them</p>

{#each tiers as tier (tier.title)}
  {#if tier.people.length}
    <h2>{tier.title}</h2>
    {#each tier.people as p (p.id)}{@render card(p)}{/each}
  {/if}
{/each}

<style>
  label { display: block; }
  input {
    display: block; width: 100%; box-sizing: border-box; margin-top: 0.25rem; padding: 0.6rem 0.75rem;
    font: inherit; color: inherit; background: transparent; border: 1px solid var(--line); border-radius: 6px;
  }
  h2 { margin: 2.5rem 0 0.5rem; font-size: 1.6rem; }
  h3 { margin: 0; font-size: 1.1rem; }
  article { padding: 1.25rem 0; border-top: 1px solid var(--line); scroll-margin-top: 1rem; }
  article p { margin: 0.4rem 0; overflow-wrap: anywhere; }
  .dates, .traditions, .count, .note, .source { color: var(--muted); font-weight: 400; font-size: 0.9rem; }
  .note::before { content: '· '; }
  ul { margin: 0.5rem 0; padding: 0; list-style: none; }
  .faint { opacity: 0.65; }
  .links { display: flex; flex-wrap: wrap; gap: 0 1rem; }
</style>
