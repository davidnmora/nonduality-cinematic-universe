<script lang="ts">
  import { onMount } from 'svelte';
  import ExternalLink from '../ExternalLink.svelte';
  import Clip from './Clip.svelte';
  import { GIGGLES } from './films';

  /** A film for everyone: they find their seats, the curtains open, and it plays on the cinema's screen. */
  let { still, film = $bindable(), pin, onopen, onleave }: {
    still: boolean;
    film: HTMLElement | undefined;
    /** Keeps an element on the cinema's screen. */
    pin: (el: HTMLElement) => () => void;
    onopen: () => void;
    onleave: () => void;
  } = $props();

  let playing = $state(false);
  const hold = (el: HTMLElement) => {
    film = el;
    return () => void (film = undefined);
  };
  onMount(() => {
    const seated = setTimeout(onopen, still ? 0 : 4300);
    const near = setTimeout(() => (playing = true), still ? 0 : 7000);
    return () => [seated, near].forEach(clearTimeout);
  });
</script>

<div class={['screen', { waiting: !playing }]} inert={!playing} {@attach playing && hold} {@attach playing && pin}><Clip {...GIGGLES} {playing} onend={onleave} /></div>
<div class="foot">
  <p>Christina Guimond tells Angelo an awakening story. It touches on thoughts of death. From <ExternalLink href="https://www.youtube.com/watch?v={GIGGLES.video}&t={GIGGLES.from}s">Simply Always Awake on YouTube</ExternalLink>.</p>
  <button onclick={onleave}>Compose yourself</button>
</div>

<style>
  .screen { position: absolute; z-index: 1; background: #05040f; animation: lit 1s backwards; }
  .waiting { inset: 0; opacity: 0; pointer-events: none; animation: none; }
  @keyframes lit { from { opacity: 0; } }
  .foot { position: absolute; z-index: 2; inset: auto 1rem max(1.2rem, env(safe-area-inset-bottom)); display: grid; justify-items: center; gap: 0.7rem; text-align: center; pointer-events: none; }
  .foot > :global(*) { pointer-events: auto; }
  p { margin: 0; max-width: 46rem; padding: 0.2em 0.8em; background: #0b0a18c0; border-radius: 0.5em; text-wrap: balance; }
  p :global(a) { color: #ffcf6b; }
  button {
    padding: 0.55rem 1rem 0.6rem; font: 400 1.12rem/1 'Londrina Solid', sans-serif; letter-spacing: 0.03em; color: #1c1826; background: #f7efdd; cursor: pointer;
    border: 2.5px solid #1c1826; box-shadow: 0 0 0 3px #f7efdd; border-radius: 9px 12px 8px 13px / 12px 8px 13px 9px;
  }
  button:hover { background: #ffcf6b; }
  :focus-visible { outline: 3px solid #ffcf6b; outline-offset: 5px; }
  @media (prefers-reduced-motion: reduce) { .screen { animation: none; } }
</style>
