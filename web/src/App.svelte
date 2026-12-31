<script lang="ts">
  import ExternalLink from './ExternalLink.svelte';
  import { loadDataset } from './lib/data';
  import Atlas from './Atlas.svelte';

  const dataset = loadDataset();
</script>

<main>
  <header>
    <h1>Nonduality Cinematic Universe</h1>
    <p>
      One fan's map of the people of nonduality and its neighbours. It is not an authority, and being on it says
      nothing about anyone's realization.
    </p>
  </header>

  {#await dataset}
    <p>Loading…</p>
  {:then data}
    <Atlas {data} />
  {:catch error}
    <p role="alert">The data did not load ({error.message}). Reload the page to try again.</p>
  {/await}

  <footer>
    <ExternalLink href="https://github.com/davidnmora/nonduality-cinematic-universe">Data and code on GitHub</ExternalLink>. If you are
    on this map and want something corrected or removed,
    <ExternalLink href="https://github.com/davidnmora/nonduality-cinematic-universe/issues">open an issue</ExternalLink>.
  </footer>
</main>

<style>
  main { max-width: 100rem; margin: 0 auto; padding: 1.5rem 1.25rem; }
  h1 { font-size: clamp(1.7rem, 4vw, 2.4rem); margin: 0 0 0.4rem; }
  header p { max-width: 46rem; margin: 0 0 1rem; color: var(--muted); }
  footer { margin-top: 2rem; padding-top: 1rem; border-top: 1px solid var(--line); color: var(--muted); font-size: 0.9rem; }
  @media (max-width: 45rem) {
    main { padding-top: 1rem; }
    h1 { font-size: 1.5rem; }
    header p { margin-bottom: 0.4rem; font-size: 0.88rem; }
  }
</style>
