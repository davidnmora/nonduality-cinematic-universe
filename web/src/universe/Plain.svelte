<script lang="ts">
  import { lifespan, type Dataset, type Media } from '../lib/data';
  import { spoken, watchFirst } from '../lib/topics';
  import About from './About.svelte';

  /** Everyone as a list, for a browser that cannot draw the world. */
  let { data }: { data: Dataset } = $props();

  const people = $derived(data.people.toSorted((a, b) => a.name.localeCompare(b.name)));
  const { compare } = $derived(watchFirst(data));
  const works = (id: string): Media[] => data.media.filter((m) => spoken(m).includes(id)).sort(compare);
  let open = $state<Record<string, boolean>>({});
</script>

<ul>
  {#each people as p (p.id)}
    <li>
      <details bind:open={open[p.id]}>
        <summary>{p.name} <small>{lifespan(p)}</small></summary>
        {#if open[p.id]}<About {data} person={p} works={works(p.id)} />{/if}
      </details>
    </li>
  {/each}
</ul>

<style>
  ul { width: min(36rem, 100%); box-sizing: border-box; margin: 1rem auto 0; padding: 0.8rem 1.2rem; list-style: none; text-align: left; font-size: 1.06rem; color: #1c1826; background: #f7efdd; border: 2.5px solid #1c1826; border-radius: 13px 9px 14px 10px / 10px 14px 9px 13px; color-scheme: light; }
  li { padding: 0.25rem 0; }
  summary { cursor: pointer; font-size: 1.15rem; }
  small { color: #6b6170; }
</style>
