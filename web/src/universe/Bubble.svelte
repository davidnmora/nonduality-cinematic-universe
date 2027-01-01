<script lang="ts">
  import ExternalLink from '../ExternalLink.svelte';
  import type { Line, Turn } from './voices';

  /** One line of someone's own, over their head; the chosen person's can be leafed through. The world sets its place and draws its tail. */
  let { turn, name, onleaf, ondismiss }: { turn: Turn; name: string; onleaf: (by: number) => void; ondismiss: () => void } = $props();
  const deck = $derived(turn.deck && turn.deck.lines.length > 1 ? turn.deck : null);
</script>

{#snippet words(line: Line, at: number)}
  <blockquote>
    {#if line.context}<p class="context">{line.context}</p>{/if}
    <p>{line.text}</p>
    <footer>
      {#if line.attribution === 'attributed'}Attributed to{' '}{/if}<b>{name}</b> · <ExternalLink href={line.source}>{line.work ?? 'Source'}</ExternalLink>
    </footer>
    {#if deck}
      <div class="leaf">
        <button aria-label="Previous quote" onclick={() => onleaf(-1)}>‹</button>
        <span>{at + 1} of {deck.lines.length}</span>
        <button aria-label="Next quote" onclick={() => onleaf(1)}>›</button>
      </div>
    {/if}
  </blockquote>
{/snippet}

<div class={['bubble', { deck }]}>
  <div class="paper" aria-hidden="true"><i></i><svg><path class="tail" /></svg></div>
  {@render words(turn.line, deck?.at ?? 0)}
  {#if deck}
    <!-- Never seen: as tall as the tallest of their quotes, so that the world can find a place that suits them all. -->
    <div class="tallest" aria-hidden="true" inert>{#each deck.lines as line, i (line.id)}{@render words(line, i)}{/each}</div>
  {/if}
  <button class="close" aria-label="Dismiss this quote" onclick={ondismiss}>×</button>
</div>

<style>
  .bubble { position: relative; animation: pop 0.3s cubic-bezier(0.2, 1.5, 0.4, 1); }
  .paper { position: absolute; inset: 0; }
  i { position: absolute; inset: 0; background: #fffaf0; border: 2px solid #1c1826; border-radius: 16px 12px 17px 11px / 12px 16px 11px 15px; }
  blockquote { position: relative; box-sizing: border-box; width: max-content; max-width: min(15.5rem, 70vw); margin: 0; padding: 0.4rem 1.5rem 0.4rem 0.65rem; font-size: 0.98rem; color: #1c1826; }
  p { margin: 0; line-height: 1.18; text-wrap: pretty; }
  .context { margin-bottom: 0.15rem; font-size: 0.85rem; color: #574e5e; }
  footer { margin-top: 0.2rem; font-size: 0.8rem; line-height: 1.15; color: #574e5e; }
  footer :global(a) { color: #7a420b; }
  b { font: 400 0.88rem 'Londrina Solid', sans-serif; letter-spacing: 0.03em; color: #1c1826; }
  /* As wide for every quote, and the arrows at the bottom, so that they stay under the finger. */
  .deck blockquote { width: min(15.5rem, 70vw); }
  .tallest { position: absolute; top: 0; left: 0; display: grid; visibility: hidden; pointer-events: none; }
  .tallest > * { grid-area: 1 / 1; align-self: start; }
  @media (max-width: 45rem) { .deck blockquote { width: 86vw; max-width: none; } }
  .leaf { display: flex; align-items: center; justify-content: space-between; margin: 0.3rem -1rem 0 -0.2rem; padding-top: 0.25rem; border-top: 1.5px dashed #1c182655; font-size: 0.85rem; color: #574e5e; }
  .leaf button { width: 2.4rem; height: 1.9rem; padding: 0 0 0.2rem; font: 1.5rem/1 system-ui; color: #1c1826; background: #ffcf6b; border: 1.5px solid #1c1826; border-radius: 9px 12px 8px 13px / 12px 8px 13px 9px; cursor: pointer; }
  .leaf button:hover { color: #1c1826; background: #ffe0a0; }
  .close { position: absolute; top: 0; right: 0; width: 1.6rem; height: 1.6rem; padding: 0; font: 1.15rem/1 system-ui; color: #1c1826; background: none; border: 0; cursor: pointer; }
  button:hover { color: #8a4d10; }
  button:focus-visible { outline: 3px solid #8a4d10; outline-offset: -3px; border-radius: 8px; }
  svg { position: absolute; left: 0; top: 0; width: 1px; height: 1px; overflow: visible; pointer-events: none; }
  path { fill: #fffaf0; stroke: #1c1826; stroke-width: 2; stroke-linejoin: round; }
  @keyframes pop { from { opacity: 0; transform: scale(0.7); } }
  @media (max-width: 45rem) { blockquote { max-width: min(14rem, 70vw); font-size: 0.94rem; } button { width: 2rem; height: 2rem; } blockquote { padding-right: 1.8rem; } }
  @media (prefers-reduced-motion: reduce) { .bubble { animation: none; } }
</style>
