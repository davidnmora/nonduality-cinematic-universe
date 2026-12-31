<script lang="ts">
  import { loadDataset } from './lib/data';
  import PeopleList from './PeopleList.svelte';

  const dataset = loadDataset();
</script>

<main>
  <header>
    <h1>Nonduality Cinematic Universe</h1>
    <p>
      One fan's map of the people of nonduality and its neighbours. It is not an authority, and being on it says
      nothing about anyone's realization. The constellation is being built; this is the data so far.
    </p>
  </header>

  {#await dataset}
    <p>Loading…</p>
  {:then data}
    <PeopleList {data} />
  {:catch error}
    <p role="alert">The data did not load ({error.message}). Reload the page to try again.</p>
  {/await}

  <footer>
    <a href="https://github.com/davidnmora/nonduality-cinematic-universe">Data and code on GitHub</a>. If you are
    on this map and want something corrected or removed,
    <a href="https://github.com/davidnmora/nonduality-cinematic-universe/issues">open an issue</a>.
  </footer>
</main>

<style>
  main { max-width: 52rem; margin: 0 auto; padding: 3rem 1.25rem; }
  h1 { font-size: clamp(2rem, 6vw, 3.2rem); margin: 0 0 1rem; }
  header p { max-width: 38rem; margin: 0 0 2rem; }
  footer { margin-top: 3rem; padding-top: 1rem; border-top: 1px solid var(--line); color: var(--muted); font-size: 0.9rem; }
</style>
