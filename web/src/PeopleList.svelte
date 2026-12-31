<script lang="ts">
  import Face from './Face.svelte';
  import { lifespan, type Dataset } from './lib/data';
  import { traditionName } from './lib/streams';

  let { data, shown }: { data: Dataset; shown: Set<string> } = $props();

  const faces = $derived(new Map(data.faces.map((f) => [f.person, f])));

  let query = $state('');
  const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const matches = $derived(
    data.people
      .filter((p) => shown.has(p.id) && fold(`${p.name} ${p.traditions.map(traditionName).join(' ')}`).includes(fold(query.trim())))
      .sort((a, b) => a.name.localeCompare(b.name)),
  );
</script>

<label>
  Filter by name or tradition
  <input type="search" bind:value={query} />
</label>
<p class="muted">{matches.length} of {data.people.length} people</p>
<ul>
  {#each matches as p (p.id)}
    {const face = $derived(faces.get(p.id))}
    <li>
      <span class="slot">{#if face}<Face {face} width={26} />{/if}</span>
      <div>
        <a href="#people/{p.id}" class={p.tier}>{p.name}</a> <span class="muted">{lifespan(p)}</span>
        <div class="muted">{p.traditions.map(traditionName).join(', ')}</div>
      </div>
    </li>
  {/each}
</ul>

<style>
  input { max-width: 24rem; }
  ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: 0 1.5rem; padding: 0; list-style: none; }
  li { display: flex; gap: 0.6rem; align-items: center; padding: 0.6rem 0; border-top: 1px solid var(--line); }
  .slot { flex: none; width: 2.5rem; }
  .full { font-weight: 600; }
  .muted { color: var(--muted); font-size: 0.88rem; }
</style>
