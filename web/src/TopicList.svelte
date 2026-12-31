<script lang="ts">
  import ExternalLink from './ExternalLink.svelte';
  import type { Dataset, Media, Person, Theme } from './lib/data';
  import { spoken, watchFirst } from './lib/topics';

  let { data, theme, person, shown }: { data: Dataset; theme: Theme; person: Person | null; shown: Set<string> } = $props();

  const FEW = 12;
  const names = $derived(new Map(data.people.map((p) => [p.id, p.name])));
  const order = $derived(watchFirst(data));
  const all = $derived(
    data.media
      .filter((m) => m.themes.some((t) => t.theme === theme.id) && (person ? spoken(m).includes(person.id) : !spoken(m).length || spoken(m).some((p) => shown.has(p))))
      .sort(order.compare),
  );
  const reading = $derived(all.filter((m) => m.type === 'book' || m.type === 'article'));
  const watching = $derived(all.filter((m) => m.type !== 'book' && m.type !== 'article'));
  const chosen = $derived(watching.filter(order.chosen));

  /** The most watched of each person, so that the largest channels do not fill the list. */
  const oneEach = $derived.by(() => {
    const seen = new Set<string>();
    return watching.filter((m) => {
      const who = m.people[0]?.person;
      if (order.chosen(m) || !who || seen.has(who)) return false;
      seen.add(who);
      return true;
    });
  });
  const rest = $derived(watching.filter((m) => !order.chosen(m)));

  const minutes = (m: Media) => (m.length_seconds ? `${Math.max(1, Math.round(m.length_seconds / 60))} min` : '');
</script>

{#snippet list(items: Media[])}
  <ul>
    {#each items as m (m.id)}
      <li>
        <ExternalLink href={m.url}>{m.title}</ExternalLink>
        <span class="muted">
          {[person ? '' : spoken(m).map((p) => names.get(p)).join(', ') || m.publisher, minutes(m), m.date?.slice(0, 4)].filter(Boolean).join(' · ')}
        </span>
      </li>
    {/each}
  </ul>
{/snippet}

{#snippet section(title: string, items: Media[])}
  {#if items.length}
    <h3>{title}</h3>
    {@render list(items.slice(0, FEW))}
    {#if items.length > FEW}
      <details><summary>{items.length - FEW} more</summary>{@render list(items.slice(FEW))}</details>
    {/if}
  {/if}
{/snippet}

<article>
  <h2>{theme.name}</h2>
  <p>{theme.description}</p>
  {#if person}
    <p><a href="#topics/{person.id}">{person.name}</a> only. <a href="#topics/-/{theme.id}">Show everyone</a></p>
  {/if}
  {@render section("From David's playlists", chosen)}
  {@render section(person ? 'Most watched' : 'Most watched, one from each person', person ? rest : oneEach)}
  {@render section('Read', reading)}
  {#if !all.length}<p>Nothing here is tagged with this theme.</p>{/if}
</article>

<style>
  article { overflow-wrap: anywhere; }
  h2 { margin: 0; font-size: 1.6rem; }
  h3 { margin: 1rem 0 0.2rem; font-size: 0.92rem; }
  p { margin: 0.5rem 0; }
  ul { margin: 0; padding: 0; list-style: none; }
  li { margin: 0.45rem 0; }
  .muted { display: block; color: var(--muted); font-size: 0.82rem; }
</style>
