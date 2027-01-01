<script lang="ts">
  import ExternalLink from '../ExternalLink.svelte';
  import Clip from './Clip.svelte';
  import { BORING, CAKE, NOTHING, PUPPETS, type Film } from './films';

  /** Why explore nonduality? A trailer, with people who did. */
  let { onleave }: { onleave: () => void } = $props();

  /** Words, each for some milliseconds, and films. */
  const SCENES: ([string, number] | Film)[] = [
    ['Years of practice.', 2700], ['Total dedication.', 2700], ['And at the end of it all...', 2700], BORING,
    ['But you won’t be bored alone.', 3000], ['Meet teachers finding brilliant ways to convey the Ultimate Truth.', 4400], PUPPETS,
    ['Learn powerful methods for taking action in your life.', 4000], NOTHING,
    ['With teachers who have made sense of their own awakening process, and love to share it.', 5600],
    ['Like here, when Kat was directly asked to share it:', 3800], CAKE,
  ];
  const films = SCENES.flatMap((s, i) => (Array.isArray(s) ? [] : [i]));
  let step = $state(0);
  /** Gets ready while the words before it are up. */
  const upcoming = $derived(films.find((i) => i > step));
  const scene = $derived(SCENES[step]);
  const next = () => step++;
  /** On to the next film, or past the one that is on. */
  const skip = () => (step = Array.isArray(scene) ? films.find((i) => i > step)! : step + 1);
  $effect(() => {
    if (!Array.isArray(scene)) return;
    const timer = setTimeout(next, scene[1]);
    return () => clearTimeout(timer);
  });
</script>

<div class="advert">
  <div class="bar"></div>
  <div class="bar low"></div>
  {#key step}
    {#if Array.isArray(scene)}
      <p class="card" role="status" style:--hold="{scene[1]}ms">{scene[0]}</p>
    {/if}
  {/key}
  {#each SCENES as film, i (i)}
    {#if !Array.isArray(film) && (i === step || i === upcoming)}
      <div class={['frame', { waiting: i !== step }]} inert={i !== step}><Clip {...film} playing={i === step} onend={next} /></div>
    {/if}
  {/each}
  {#if scene}
    <div class="corner"><button onclick={skip}>Skip</button><button onclick={onleave}>Exit</button></div>
  {:else}
    <div class="stamp" role="status">
      <p>Nonduality</p>
      <p>All the cool things aren’t here. Do nothing. Make sense of nothing. But possibly eat cake.</p>
    </div>
    <div class="buttons">
      <button class="gold" onclick={onleave}>Explore it anyway</button>
      <ExternalLink href="https://www.instagram.com/reels/">Get me out of here!</ExternalLink>
    </div>
  {/if}
</div>

<style>
  .advert { position: absolute; z-index: 2; inset: 0; display: grid; place-content: center; justify-items: center; gap: 1.6rem; padding: 0 1rem; text-align: center; background: #05040f55; }
  .bar { position: absolute; inset: 0 0 auto; height: clamp(6.5dvh, calc((100dvh - 100vw / 2.39) / 2), 17dvh); background: #000; animation: close 1s backwards; }
  .low { inset: auto 0 0; }
  @keyframes close { from { height: 0; } }
  .card { margin: 0; font: 900 clamp(2.2rem, 6.4vw, 5.6rem)/1 'Londrina Solid', sans-serif; letter-spacing: 0.05em; text-transform: uppercase; text-wrap: balance; text-shadow: 0 0 50px #ffb84d90, 0 0 10px #05040f; animation: card var(--hold) both; }
  @keyframes card { from { opacity: 0; transform: scale(0.94); } 18%, 82% { opacity: 1; } to { opacity: 0; transform: scale(1.05); } }
  .frame { width: min(56rem, 94vw, 112dvh); aspect-ratio: 16 / 9; background: #000; box-shadow: 0 0 0 5px #f7efdd, 0 20px 80px #000; }
  .waiting { position: absolute; top: 0; left: 0; opacity: 0; pointer-events: none; }
  .stamp { padding: 1.2rem 2rem 1.3rem; color: #ffcf6b; background: #1c1826e6; border: 5px solid #ffcf6b; border-radius: 12px 18px 10px 16px; transform: rotate(-4deg); animation: stamp 0.35s cubic-bezier(0.3, 1.6, 0.5, 1); }
  @keyframes stamp { from { opacity: 0; transform: rotate(3deg) scale(2.4); } }
  .stamp p { max-width: 34ch; margin: 0 auto; text-wrap: balance; font-size: clamp(1.2rem, 2.4vw, 1.8rem); }
  .stamp p:first-child { max-width: none; font: 900 clamp(3.2rem, 9vw, 7.5rem)/0.95 'Londrina Solid', sans-serif; text-transform: uppercase; }
  .buttons { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.9rem; margin-top: 0.8rem; }
  button, .buttons :global(a) {
    padding: 0.55rem 1rem 0.6rem; font: 400 1.12rem/1 'Londrina Solid', sans-serif; letter-spacing: 0.03em; color: #1c1826; background: #f7efdd; cursor: pointer;
    border: 2.5px solid #1c1826; box-shadow: 0 0 0 3px #f7efdd; border-radius: 9px 12px 8px 13px / 12px 8px 13px 9px;
  }
  .buttons :global(a) { text-decoration: none; }
  button:hover, .buttons :global(a:hover), .gold { background: #ffcf6b; }
  .corner { position: absolute; right: 1.4rem; bottom: 2dvh; display: flex; gap: 0.7rem; }
  .corner button { color: #f7efdd; background: #1c1826; border-color: #f7efdd; box-shadow: none; }
  .corner button:hover { color: #1c1826; }
  :focus-visible { outline: 3px solid #ffcf6b; outline-offset: 5px; }
  @media (prefers-reduced-motion: reduce) { .bar, .card, .stamp { animation: none; } }
</style>
