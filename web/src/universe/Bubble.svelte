<script lang="ts">
  import ExternalLink from '../ExternalLink.svelte';
  import type { Line } from './voices';

  /** One line of someone's own, over their head. The world sets its place and draws its tail. */
  let { line, name }: { line: Line; name: string } = $props();
</script>

<blockquote>
  {#if line.context}<p class="context">{line.context}</p>{/if}
  <p>{line.text}</p>
  <footer>
    {#if line.attribution === 'attributed'}Attributed to{' '}{/if}<b>{name}</b> · <ExternalLink href={line.source}>{line.work ?? 'Source'}</ExternalLink>
  </footer>
</blockquote>
<svg aria-hidden="true"><path class="tail" /></svg>

<style>
  blockquote {
    box-sizing: border-box; width: max-content; max-width: min(19.5rem, 78vw); margin: 0; padding: 0.6rem 0.9rem 0.55rem; color: #1c1826; background: #fffaf0;
    border: 2.5px solid #1c1826; box-shadow: 0 0 0 3px #fffaf0, 0 10px 30px #05040f80; border-radius: 22px 17px 24px 16px / 17px 23px 16px 22px;
    animation: pop 0.3s cubic-bezier(0.2, 1.5, 0.4, 1);
  }
  p { margin: 0; line-height: 1.28; text-wrap: pretty; }
  .context { margin-bottom: 0.25rem; font-size: 0.9rem; color: #6b6170; }
  footer { margin-top: 0.3rem; font-size: 0.88rem; line-height: 1.2; color: #6b6170; }
  footer :global(a) { color: #8a4d10; }
  b { font: 400 0.95rem 'Londrina Solid', sans-serif; letter-spacing: 0.03em; color: #1c1826; }
  svg { position: absolute; left: 0; top: 0; width: 1px; height: 1px; overflow: visible; pointer-events: none; }
  path { fill: #fffaf0; stroke: #1c1826; stroke-width: 2.5; stroke-linejoin: round; }
  @keyframes pop { from { opacity: 0; transform: scale(0.7); } }
  @media (max-width: 45rem) { blockquote { max-width: min(17rem, 78vw); font-size: 0.98rem; } }
  @media (prefers-reduced-motion: reduce) { blockquote { animation: none; } }
</style>
