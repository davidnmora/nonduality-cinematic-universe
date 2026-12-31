<script lang="ts">
  /** What the crowd thinks. Nobody said this, so it does not look like speech. */
  let { text }: { text: string } = $props();
</script>

<p>{text}</p>
<svg aria-hidden="true"><path class="puffs" /></svg>

<style>
  p {
    box-sizing: border-box; width: max-content; max-width: 12.5rem; margin: 0; padding: 0.5rem 0.95rem; text-align: center; text-wrap: balance; line-height: 1.2; font-size: 1rem;
    color: #4a4058; background: #ece6fb; border: 2.5px dashed #4a4058; border-radius: 46% 54% 50% 50% / 58% 52% 48% 42%; animation: wobble 3.2s ease-in-out infinite, puff 0.5s;
  }
  svg { position: absolute; left: 0; top: 0; width: 1px; height: 1px; overflow: visible; pointer-events: none; }
  path { fill: #ece6fb; stroke: #4a4058; stroke-width: 2; }
  @keyframes wobble { 0%, 100% { transform: rotate(-1.2deg); border-radius: 46% 54% 50% 50% / 58% 52% 48% 42%; } 50% { transform: rotate(1.2deg); border-radius: 54% 46% 48% 52% / 46% 58% 42% 54%; } }
  @keyframes puff { from { opacity: 0; } }
  @media (max-width: 45rem) { p { max-width: 9.5rem; font-size: 0.92rem; } }
  @media (prefers-reduced-motion: reduce) { p { animation: none; } }
</style>
