<script lang="ts">
  import { loadDataset } from './lib/data';
  import Suzanne from './Suzanne.svelte';

  const dataset = loadDataset();
</script>

<main>
  <p><a href="../universe/#multiverse/suzanne-chang">Back to the universe</a></p>
  {#await dataset}
    <p>Loading…</p>
  {:then data}
    <Suzanne {data} />
  {:catch error}
    <p role="alert">The data did not load ({error.message}). Reload the page to try again.</p>
  {/await}
</main>

<style>
  main { max-width: 62rem; margin: 0 auto; padding: 1.5rem 1.25rem; }
</style>
