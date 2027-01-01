<script lang="ts">
  /** The sign before the deepest truths. */
  let { onproceed, onleave }: { onproceed: () => void; onleave: () => void } = $props();
</script>

<div class="sign" role="alertdialog" aria-modal="true" aria-labelledby="wait" aria-describedby="risk" tabindex="-1" {@attach (el) => el.focus()}>
  <div class="inside">
    <svg viewBox="0 0 100 90" aria-hidden="true">
      <path d="M50 6 95 84H5Z" />
      <!-- Someone, as an outline only. -->
      <g><circle cx="50" cy="42" r="7.5" /><path d="M35 74c0-13 6-20 15-20s15 7 15 20" /></g>
    </svg>
    <h2 id="wait">Wait!</h2>
    <div id="risk">
      <p>The truths you are about to uncover are only possible by combining the spiritual power of everyone in this room.</p>
      <p>There’s no telling what will emerge, but it may lead to <b>spontaneous loss of self</b>.</p>
      <p>Are you sure you want to proceed?</p>
    </div>
    <div class="ways">
      <button class="on" onclick={onproceed}>Proceed</button>
      <button onclick={onleave}>Keep my self</button>
    </div>
  </div>
</div>

<style>
  .sign {
    box-sizing: border-box; width: min(35rem, 100%); padding: 1.1rem; color: #1c1826; text-shadow: none; outline: none; transform: rotate(-1deg); color-scheme: light;
    background: repeating-linear-gradient(-45deg, #1c1826 0 1.3rem, #ffcf6b 1.3rem 2.6rem); border: 3px solid #1c1826; border-radius: 16px 10px 18px 11px / 11px 17px 10px 15px;
    box-shadow: 0 0 0 4px #ffcf6b, 0 0 90px #ff9c3a70; animation: drop 0.5s cubic-bezier(0.2, 1.4, 0.4, 1) backwards;
  }
  @keyframes drop { from { opacity: 0; transform: translateY(-4rem) rotate(4deg); } }
  .inside { display: grid; justify-items: center; gap: 0.7rem; padding: 1.3rem 1.6rem 1.6rem; background: #f7efdd; border: 3px solid #1c1826; border-radius: 9px 13px 8px 12px / 12px 8px 13px 9px; }
  svg { width: 6.2rem; fill: #ffcf6b; stroke: #1c1826; stroke-width: 5; stroke-linejoin: round; stroke-linecap: round; }
  g { fill: none; stroke-width: 3.5; stroke-dasharray: 0.1 6; animation: fade 3.2s ease-in-out infinite; }
  @keyframes fade { 0%, 25% { opacity: 1; } 65%, 80% { opacity: 0; } }
  h2 { margin: 0; font: 900 clamp(3rem, 9vw, 4.6rem)/0.9 'Londrina Solid', sans-serif; text-transform: uppercase; }
  p { margin: 0 0 0.6rem; font-size: 1.25rem; line-height: 1.35; text-wrap: balance; }
  b { font-weight: 400; background: linear-gradient(transparent 55%, #ffcf6b 55%); }
  .ways { display: flex; flex-wrap: wrap; justify-content: center; gap: 1rem; }
  button { padding: 0.65rem 1.3rem 0.75rem; font: 400 1.25rem/1 'Londrina Solid', sans-serif; letter-spacing: 0.03em; color: #1c1826; background: none; border: 2.5px solid #1c1826; border-radius: 9px 12px 8px 13px / 12px 8px 13px 9px; cursor: pointer; }
  button:hover { background: #ffcf6b; }
  .on { color: #f7efdd; background: #1c1826; }
  .on:hover { color: #1c1826; }
  button:focus-visible { outline: 3px solid #8a4d10; outline-offset: 3px; }
  @media (max-width: 45rem) { .sign { padding: 0.7rem; } .inside { padding: 1rem; } svg { width: 4.6rem; } p { font-size: 1.12rem; } }
  @media (prefers-reduced-motion: reduce) { .sign, g { animation: none; } }
</style>
