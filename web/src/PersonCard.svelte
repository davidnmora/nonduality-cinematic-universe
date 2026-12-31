<script lang="ts">
  import { lifespan, type Dataset, type Path, type Person, type Relation, type RelationType } from './lib/data';
  import { traditionName } from './lib/streams';

  let { data, person: p, ties, view }: { data: Dataset; person: Person; ties: Path[]; view: string } = $props();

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
    raised_in: 'Raised in',
    trained_in: 'Trained in',
    left: 'Left',
    teaches_in: 'Teaches in',
    teaches_outside: 'Teaches outside',
  };
  const ORDER: Path['tie'][] = ['raised_in', 'trained_in', 'left', 'teaches_in', 'teaches_outside'];

  const names = $derived(new Map(data.people.map((x) => [x.id, x.name])));
  const path = $derived(
    ties.toSorted((a, b) => (a.year !== null && b.year !== null && a.year - b.year) || ORDER.indexOf(a.tie) - ORDER.indexOf(b.tie)),
  );
  const both = Object.keys(OUT).filter((t) => OUT[t as RelationType] === IN[t as RelationType]);
  const relations = $derived([
    ...Map.groupBy(
      data.relations
        .filter((r) => r.from === p.id || r.to === p.id)
        .map((r) => ({ r, other: r.from === p.id ? r.to : r.from, label: (r.from === p.id ? OUT : IN)[r.type] }))
        .sort((a, b) => Number(both.includes(a.r.type)) - Number(both.includes(b.r.type)) || Number(a.r.from !== p.id) - Number(b.r.from !== p.id)),
      (x) => x.label,
    ),
  ]);
  const media = $derived(
    data.media
      .filter((m) => m.people.some((x) => x.person === p.id))
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')),
  );
  const FEW = 6;
</script>

{#snippet source(r: Relation | Path)}
  {#if r.source}<a class="source" href={r.source} title={r.evidence}>source</a>{:else}<span class="source">unverified</span>{/if}
  {#if r.note}<span class="note">{r.note}</span>{/if}
{/snippet}

{#snippet item(m: Dataset['media'][number])}
  <li><a href={m.url}>{m.title}</a> {#if m.date}<span class="note">{m.date.slice(0, 4)}</span>{/if}</li>
{/snippet}

<article>
  <h2>{p.name}</h2>
  <p class="muted">
    {#if lifespan(p)}{lifespan(p)}<br />{/if}
    {#if p.dates_note}{p.dates_note}<br />{/if}
    {p.traditions.map(traditionName).join(', ')}
  </p>
  <p>{p.bio} <a class="source" href={p.bio_source}>source</a></p>
  {#if p.controversy}<p>{p.controversy.note} <a class="source" href={p.controversy.source}>source</a></p>{/if}
  <p class="links">{#each p.links as l (l.url)}<a href={l.url}>{l.label}</a>{/each}</p>

  {#if path.length}
    <h3>Path</h3>
    <ol>
      {#each path as t (t.id)}
        <li>{p.living === false ? TIE[t.tie].replace('Teaches', 'Taught') : TIE[t.tie]} {traditionName(t.tradition)}{t.year ? `, ${t.year}` : ''} {@render source(t)}</li>
      {/each}
    </ol>
  {/if}

  {#each relations as [label, rows] (label)}
    <h3>{label}</h3>
    <ul>
      {#each rows as { r, other } (r.id)}
        <li><a href="#{view}/{other}">{names.get(other)}</a> {@render source(r)}</li>
      {/each}
    </ul>
  {/each}

  {#if media.length}
    <h3>Watch and listen</h3>
    <ul>{#each media.slice(0, FEW) as m (m.id)}{@render item(m)}{/each}</ul>
    {#if media.length > FEW}
      <details>
        <summary>{media.length - FEW} more</summary>
        <ul>{#each media.slice(FEW) as m (m.id)}{@render item(m)}{/each}</ul>
      </details>
    {/if}
  {/if}
</article>

<style>
  article { font-size: 0.92rem; overflow-wrap: anywhere; }
  h2 { margin: 0; font-size: 1.6rem; }
  h3 { margin: 1rem 0 0.2rem; font-size: 0.92rem; }
  p { margin: 0.5rem 0; }
  ul, ol { margin: 0; padding: 0; list-style: none; }
  li { margin: 0.2rem 0; }
  .muted, .note, .source { color: var(--muted); font-size: 0.82rem; }
  .links { display: flex; flex-wrap: wrap; gap: 0 1rem; }
</style>
