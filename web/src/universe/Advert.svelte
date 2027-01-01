<script lang="ts">
  import { onMount } from 'svelte';
  import Clip from './Clip.svelte';
  import { ADVERT } from './films';

  /** Why explore nonduality? A trailer, and then somebody who did. */
  let { oncinema, onleave }: { oncinema: () => void; onleave: () => void } = $props();

  const CARDS = ['Years of practice.', 'Total dedication.', 'And at the end of it all...'];
  const HOLD = 2700;
  let step = $state(0);
  onMount(() => {
    const timer = setInterval(() => (step < CARDS.length ? step++ : clearInterval(timer)), HOLD);
    return () => clearInterval(timer);
  });
</script>

<div class="advert">
  <div class="bar"></div>
  <div class="bar low"></div>
  {#if step < CARDS.length}
    {#key step}<p class="card" role="status">{CARDS[step]}</p>{/key}
  {:else if step === CARDS.length}
    <div class="frame"><Clip {...ADVERT} onend={() => (step = CARDS.length + 1)} /></div>
  {:else}
    <div class="stamp" role="status">
      <p>Nonduality</p>
      <p>All the cool things you expected aren’t here.</p>
    </div>
    <div class="buttons">
      <button class="gold" onclick={onleave}>Explore it anyway</button>
      <button onclick={oncinema}>See the rest at the cinema</button>
      <button onclick={() => (step = CARDS.length)}>Say that again</button>
    </div>
  {/if}
  {#if step <= CARDS.length}<button class="skip" onclick={() => (step < CARDS.length ? (step = CARDS.length) : (step = CARDS.length + 1))}>Skip</button>{/if}
</div>

<style>
  .advert { position: absolute; z-index: 2; inset: 0; display: grid; place-content: center; justify-items: center; gap: 1.6rem; padding: 0 1rem; text-align: center; background: #05040f55; }
  .bar { position: absolute; inset: 0 0 auto; height: clamp(6.5dvh, calc((100dvh - 100vw / 2.39) / 2), 17dvh); background: #000; animation: close 1s backwards; }
  .low { inset: auto 0 0; }
  @keyframes close { from { height: 0; } }
  .card { margin: 0; font: 900 clamp(2.2rem, 6.4vw, 5.6rem)/1 'Londrina Solid', sans-serif; letter-spacing: 0.05em; text-transform: uppercase; text-wrap: balance; text-shadow: 0 0 50px #ffb84d90, 0 0 10px #05040f; animation: card 2.7s both; }
  @keyframes card { from { opacity: 0; transform: scale(0.94); } 18%, 82% { opacity: 1; } to { opacity: 0; transform: scale(1.05); } }
  .frame { width: min(56rem, 94vw, 112dvh); aspect-ratio: 16 / 9; background: #000; box-shadow: 0 0 0 5px #f7efdd, 0 20px 80px #000; }
  .stamp { padding: 1.2rem 2rem 1.3rem; color: #ffcf6b; background: #1c1826e6; border: 5px solid #ffcf6b; border-radius: 12px 18px 10px 16px; transform: rotate(-4deg); animation: stamp 0.35s cubic-bezier(0.3, 1.6, 0.5, 1); }
  @keyframes stamp { from { opacity: 0; transform: rotate(3deg) scale(2.4); } }
  .stamp p { margin: 0; font-size: clamp(1.2rem, 2.4vw, 1.8rem); }
  .stamp p:first-child { font: 900 clamp(3.2rem, 9vw, 7.5rem)/0.95 'Londrina Solid', sans-serif; text-transform: uppercase; }
  .buttons { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.9rem; margin-top: 0.8rem; }
  button {
    padding: 0.55rem 1rem 0.6rem; font: 400 1.12rem/1 'Londrina Solid', sans-serif; letter-spacing: 0.03em; color: #1c1826; background: #f7efdd; cursor: pointer;
    border: 2.5px solid #1c1826; box-shadow: 0 0 0 3px #f7efdd; border-radius: 9px 12px 8px 13px / 12px 8px 13px 9px;
  }
  button:hover, .gold { background: #ffcf6b; }
  .skip { position: absolute; right: 1.4rem; bottom: 2dvh; color: #f7efdd; background: #1c1826; border-color: #f7efdd; box-shadow: none; }
  .skip:hover { color: #1c1826; }
  :focus-visible { outline: 3px solid #ffcf6b; outline-offset: 5px; }
  @media (prefers-reduced-motion: reduce) { .bar, .card, .stamp { animation: none; } }
</style>
