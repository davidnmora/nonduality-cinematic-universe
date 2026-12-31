<script lang="ts">
  import Face from './Face.svelte';
  import { lifespan, type Dataset } from './lib/data';
  import { traditionName } from './lib/streams';

  interface Props {
    data: Dataset;
    shown: Set<string>;
    /** Who matches the search, which filters this list; null when nothing is typed. */
    matching: Set<string> | null;
    /** The person singled out in the search menu. */
    pointed: string | null;
  }
  let { data, shown, matching, pointed }: Props = $props();

  const faces = $derived(new Map(data.faces.map((f) => [f.person, f])));

  const matches = $derived(
    data.people
      .filter((p) => shown.has(p.id) && (matching?.has(p.id) ?? true))
      .sort((a, b) => a.name.localeCompare(b.name)),
  );
</script>

<p class="muted">{matches.length} of {data.people.length} people</p>
<ul>
  {#each matches as p (p.id)}
    {const face = $derived(faces.get(p.id))}
    <li class={{ pointed: p.id === pointed }}>
      <span class="slot">{#if face}<Face {face} width={26} />{/if}</span>
      <div>
        <a href="#people/{p.id}" class={p.tier}>{p.name}</a> <span class="muted">{lifespan(p)}</span>
        <div class="muted">{p.traditions.map(traditionName).join(', ')}</div>
      </div>
    </li>
  {/each}
</ul>

<style>
  ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: 0 1.5rem; padding: 0; list-style: none; }
  li { display: flex; gap: 0.6rem; align-items: center; padding: 0.6rem 0; border-top: 1px solid var(--line); }
  .pointed { background: color-mix(in oklab, var(--accent) 14%, var(--bg)); }
  .slot { flex: none; width: 2.5rem; }
  .full { font-weight: 600; }
  .muted { color: var(--muted); font-size: 0.88rem; }
</style>
