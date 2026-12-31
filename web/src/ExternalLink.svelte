<script lang="ts">
  import type { HTMLAnchorAttributes } from 'svelte/elements';

  /** Every link that leaves the site: it opens in a new tab. `quiet` is for sources, set small and grey beside the text. */
  let { quiet = false, children, ...rest }: HTMLAnchorAttributes & { href: string; quiet?: boolean } = $props();
</script>

<a {...rest} class={{ quiet }} target="_blank" rel="noopener">{@render children?.()}</a>

<style>
  .quiet { color: var(--muted); font-size: 0.82rem; }
</style>
