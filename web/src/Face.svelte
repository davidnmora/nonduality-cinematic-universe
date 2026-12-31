<script lang="ts">
  import { faceUrl, type Face } from './lib/data';

  /** `width` is the face's own width in px; the hair may reach past the box. */
  let { face, width = 30 }: { face: Face; width?: number } = $props();
</script>

<span class="face" style:--w="{width}px"><img src={faceUrl(face)} alt="" loading="lazy" /></span>

<style>
  /* In every picture the face is 30% wide, with its middle a little below the eye line. */
  .face { position: relative; display: inline-block; flex: none; width: calc(var(--w) * 1.5); height: calc(var(--w) * 1.75); }
  img { position: absolute; width: calc(var(--w) / 0.3); left: 50%; top: 52%; transform: translate(-50%, -44%); pointer-events: none; }
</style>
