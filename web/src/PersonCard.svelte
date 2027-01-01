<script lang="ts">
  import ExternalLink from './ExternalLink.svelte';
  import Face from './Face.svelte';
  import { checkedOn, KINDS, lifespan, offersOf, type Dataset, type Path, type Person, type Relation, type RelationType } from './lib/data';
  import { traditionName } from './lib/streams';
  import { ENOUGH, watchFirst } from './lib/topics';

  let { data, person: p, ties, view }: { data: Dataset; person: Person; ties: Path[]; view: string } = $props();

  // How each link type reads from the student's side and from the teacher's side.
  const OUT: Record<RelationType, string> = {
    student_of: 'Their teacher',
    spent_time_with: 'Spent time with',
    authorized_by: 'Asked or authorized to teach by',
    influenced_by: 'Influenced by',
    in_lineage_of: 'In the lineage of',
    close_friend: 'Close friend of',
    appeared_with: 'Appeared with',
  };
  const IN: Record<RelationType, string> = {
    student_of: 'Teacher of',
    spent_time_with: 'Spent time with them',
    authorized_by: 'Asked or authorized to teach',
    influenced_by: 'Influenced',
    in_lineage_of: 'Lineage leads to',
    close_friend: 'Close friend of',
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
        .sort((a, b) => Number(both.includes(a.r.type)) - Number(both.includes(b.r.type)) || Number(a.r.from !== p.id) - Number(b.r.from !== p.id) || Object.keys(OUT).indexOf(a.r.type) - Object.keys(OUT).indexOf(b.r.type)),
      (x) => x.label,
    ),
  ]);
  const media = $derived(
    data.media
      .filter((m) => m.people.some((x) => x.person === p.id))
      .sort(watchFirst(data).compare),
  );
  /** Everything two people are credited on together, newest first: the same rule as `appearances` in pipeline/build.py. */
  const together = (other: string) =>
    media
      .filter((m) => [p.id, other].every((id) => m.people.some((x) => x.person === id && ['speaker', 'host', 'guest'].includes(x.role))))
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  const tagged = $derived(media.filter((m) => m.themes.length));
  const themes = $derived(
    data.themes
      .map((t) => ({ ...t, works: tagged.filter((m) => m.themes.some((x) => x.theme === t.id)).length }))
      .filter((t) => t.works > 1)
      .sort((a, b) => b.works - a.works)
      .slice(0, 5),
  );
  const FEW = 6;
  const SHARED = 3;

  const offers = $derived(offersOf(data, p.id));
  const face = $derived(data.faces.find((f) => f.person === p.id));
  const quotes = $derived(data.quotes.filter((q) => q.person === p.id).sort((a, b) => a.id.localeCompare(b.id)));
  const books = $derived(media.filter((m) => m.type === 'book').sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')));
  const shows = $derived(media.filter((m) => m.type !== 'book'));
</script>

{#snippet source(r: Relation | Path)}
  {#if r.source}<ExternalLink quiet href={r.source} title={r.evidence}>source</ExternalLink>{:else}<span class="source">unverified</span>{/if}
  {#if r.note}<span class="note">{r.note}</span>{/if}
{/snippet}

{#snippet start()}
  {const began = $derived(p.living === false ? 'Taught from' : 'Teaching since')}
  {#if p.active_from !== null}{began} {p.active_from}{#if p.active_from_source}{" "}<ExternalLink quiet href={p.active_from_source}>source</ExternalLink>{/if}
  {:else if p.active_from_guess}
    {began} about {p.active_from_guess.year}
  {/if}
{/snippet}

{#snippet item(m: Dataset['media'][number])}
  <li><ExternalLink href={m.url}>{m.title}</ExternalLink> {#if m.date}<span class="note">{m.date.slice(0, 4)}</span>{/if}</li>
{/snippet}

<article>
  <header>
    {#if face}<Face {face} width={44} />{/if}
    <h2>{p.name}</h2>
  </header>
  <p class="muted">
    {#if lifespan(p)}{lifespan(p)}<br />{/if}
    {#if p.dates_note}{p.dates_note}<br />{/if}
    {#if p.active_from !== null || p.active_from_guess}{@render start()}<br />{/if}
    {p.traditions.map(traditionName).join(', ')}
  </p>
  <p>{p.bio} <ExternalLink quiet href={p.bio_source}>source</ExternalLink></p>
  {#if p.controversy}<p>{p.controversy.note} <ExternalLink quiet href={p.controversy.source}>source</ExternalLink></p>{/if}
  <p class="links">{#each p.links as l (l.url)}<ExternalLink href={l.url}>{l.label === 'other' ? new URL(l.url).hostname.replace(/^www\./, '') : l.label}</ExternalLink>{/each}</p>

  {#if offers.length}
    <h3>Meet or work with them</h3>
    <ul>
      {#each offers as x (x.id)}
        <li>
          <ExternalLink href={x.url}>{x.title}</ExternalLink>
          <span class="note">{[KINDS[x.kind], x.price, x.note].filter(Boolean).join(' · ')}</span>
        </li>
      {/each}
    </ul>
    <p class="note">As their pages said on {checkedOn(offers)}.</p>
  {/if}

  {#if quotes.length}
    <h3>In their words</h3>
    {#each quotes as q (q.id)}
      <blockquote>
        {#if q.context}<p class="note">{q.context}</p>{/if}
        {q.text}
        <footer>{q.attribution === 'attributed' ? 'Attributed. ' : ''}{q.work ?? ''}{q.date ? `, ${q.date.slice(0, 4)}` : ''} <ExternalLink quiet href={q.source}>source</ExternalLink></footer>
      </blockquote>
    {/each}
  {/if}

  {#if tagged.length >= ENOUGH && themes.length}
    <h3>Speaks most about</h3>
    <p>{#each themes as t, i (t.id)}{i ? ', ' : ''}<a href="#topics/{p.id}/{t.id}">{t.name}</a>{/each}</p>
  {/if}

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
        <li>
          <a href="#{view}/{other}">{names.get(other)}</a>
          {#if r.type === 'appeared_with'}
            {const items = $derived(together(other))}
            {#if items.length > 1}
              <span class="note">{items.length} times</span>
              <ul class="shared">
                {#each items.slice(0, SHARED) as m (m.id)}{@render item(m)}{/each}
              </ul>
              {#if items.length > SHARED}
                <details class="shared">
                  <summary>{items.length - SHARED} more</summary>
                  <ul>{#each items.slice(SHARED) as m (m.id)}{@render item(m)}{/each}</ul>
                </details>
              {/if}
            {:else}{@render source(r)}{/if}
          {:else}{@render source(r)}{/if}
        </li>
      {/each}
    </ul>
  {/each}

  {#if books.length}
    <h3>Books</h3>
    <ul>{#each books as m (m.id)}{@render item(m)}{/each}</ul>
  {/if}

  {#if shows.length}
    <h3>Watch and listen</h3>
    <ul>{#each shows.slice(0, FEW) as m (m.id)}{@render item(m)}{/each}</ul>
    {#if shows.length > FEW}
      <details>
        <summary>{shows.length - FEW} more</summary>
        <ul>{#each shows.slice(FEW) as m (m.id)}{@render item(m)}{/each}</ul>
      </details>
    {/if}
  {/if}

  {#if face}
    <p class="note">
      {face.kind === 'photo' ? 'Photo' : `Face from a ${face.kind}, not a likeness from life`}: {face.author ?? 'author not named'}, {face.license}{#if face.source}{' '}<ExternalLink quiet href={face.source}>source</ExternalLink>{/if}. Cut out and made grey for this site.
    </p>
  {/if}
</article>

<style>
  article { font-size: 0.92rem; overflow-wrap: anywhere; }
  header { display: flex; align-items: center; gap: 1.1rem; }
  blockquote { margin: 0.5rem 0 0.8rem; font: 1.02rem/1.45 Georgia, 'Times New Roman', serif; }
  blockquote footer { margin-top: 0.15rem; font: 0.82rem/1.4 system-ui, sans-serif; color: var(--muted); }
  h2 { margin: 0; font-size: 1.6rem; }
  h3 { margin: 1rem 0 0.2rem; font-size: 0.92rem; }
  p { margin: 0.5rem 0; }
  ul, ol { margin: 0; padding: 0; list-style: none; }
  li { margin: 0.2rem 0; }
  .muted, .note, .source { color: var(--muted); font-size: 0.82rem; }
  .shared { margin-left: 0.9rem; font-size: 0.86rem; }
  blockquote .note { margin: 0; font-family: system-ui, sans-serif; }
  .links { display: flex; flex-wrap: wrap; gap: 0 1rem; }
</style>
