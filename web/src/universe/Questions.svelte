<script lang="ts">
  import ExternalLink from '../ExternalLink.svelte';
  import type { Quote } from '../lib/data';
  import { QUESTIONS, type QuestionId } from './questions';

  /** The great questions, as three doors with light behind them. Behind those already answered the artefact still lies, with what went into it. */
  let { answered, insight, name, linked = null, low = false, onask }: {
    answered: QuestionId[];
    insight: Partial<Record<QuestionId, Quote[]>>;
    name: (person: string) => string;
    /** The one the address asks for. */
    linked?: QuestionId | null;
    /** There is little height to spare. */
    low?: boolean;
    onask: (question: QuestionId, again: boolean) => void;
  } = $props();
</script>

<ul class={['doors', { low }]}>
  {#each QUESTIONS as q, i (q.id)}
    <li class={[q.id, { seen: answered.includes(q.id), linked: linked === q.id }]} style:--i={i}>
      <button class="door" onclick={() => onask(q.id, false)}>
        <svg viewBox="-50 -50 100 100" aria-hidden="true">
          {#if q.id === 'enlightenment'}
            <!-- An eye with a keyhole for a pupil. -->
            {#each { length: 24 } as _, r (r)}<path class="ray" d="M0 {r % 2 ? -39 : -36}V-47" transform="rotate({r * 15})" />{/each}
            <path d="M-30 0Q0-27 30 0Q0 27-30 0Z" />
            <circle r="11.5" />
            <path class="full" d="M0-6.5a4 4 0 0 1 2 7.4L3.6 7h-7.2L-2 .9A4 4 0 0 1 0-6.5Z" />
          {:else if q.id === 'self'}
            <!-- Someone, with ever less in the middle. -->
            {#each [46, 37, 28.5, 20.5, 13] as r, k (r)}<circle {r} stroke-dasharray={k % 2 ? '1 4.5' : undefined} />{/each}
            <circle class="full" r="2.2" />
          {:else}
            <!-- A moon that sleeps, and the one star that is up. -->
            <path d="M14-42A43 43 0 1 0 42 14A35 35 0 0 1 14-42Z" />
            <path d="M-26 6q6 6 12 0M-3 19q6 6 12 0" />
            <path class="full" d="M29-32l2.6 8.4L40-21l-8.4 2.6L29-10l-2.6-8.4L18-21l8.4-2.6Z" />
          {/if}
        </svg>
        <span>{q.text}</span>
      </button>
      {#if answered.includes(q.id)}
        <div class="left">
          <button onclick={() => onask(q.id, true)}>Open {q.artefact} again</button>
          {#if insight[q.id]?.length}
            <details>
              <summary>What went into it</summary>
              <ul>{#each insight[q.id] as l (l.id)}<li>“{l.text}” {l.attribution === 'attributed' ? 'Attributed to ' : ''}{name(l.person)}, <ExternalLink href={l.source}>{l.work ?? 'source'}</ExternalLink></li>{/each}</ul>
            </details>
          {/if}
        </div>
      {/if}
    </li>
  {/each}
</ul>

<style>
  .doors { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: start; gap: clamp(1rem, 2.6vw, 2.6rem); width: min(76rem, 100%); margin: 0 auto; padding: 0.5rem; box-sizing: border-box; list-style: none; text-align: center; }
  .doors > li { --light: #ffb84d; animation: open 1.1s calc(var(--i) * 0.28s) backwards; transition: filter 0.4s; }
  .doors > .self { --light: #7fd8e8; }
  .doors > .awake { --light: #b79bff; }
  @keyframes open { from { opacity: 0; transform: translateY(2.5rem); } }
  button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; pointer-events: auto; }
  .door {
    display: grid; grid-template-rows: auto 1fr; justify-items: center; align-items: center; gap: 1.2rem; box-sizing: border-box; width: 100%; height: min(66dvh, 35rem); padding: 2.6rem clamp(0.8rem, 1.8vw, 1.8rem) 2rem; color: #f7efdd;
    background: radial-gradient(ellipse 75% 42% at 50% 27%, color-mix(in oklab, var(--light) 34%, transparent), transparent), linear-gradient(#0d0b1e, #05040f);
    border: 2px solid color-mix(in oklab, var(--light) 55%, #05040f); border-radius: 50% 50% 10px 10px / 30% 30% 10px 10px;
    box-shadow: 0 0 0 7px #05040f, 0 0 0 8.5px color-mix(in oklab, var(--light) 32%, #05040f), 0 0 50px color-mix(in oklab, var(--light) 16%, transparent); transition: box-shadow 0.5s, transform 0.5s, border-color 0.5s;
  }
  svg { width: min(11rem, 23dvh, 75%); overflow: visible; fill: none; stroke: var(--light); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 7px var(--light)); animation: breathe 6s calc(var(--i) * -2s) ease-in-out infinite; }
  .full { fill: var(--light); stroke: none; }
  @keyframes breathe { 50% { opacity: 0.62; transform: scale(0.96); } }
  .door span { font: 900 clamp(1.6rem, min(2.75vw, 5dvh), 2.7rem)/1.02 'Londrina Solid', sans-serif; letter-spacing: 0.015em; text-transform: uppercase; text-wrap: balance; text-shadow: 0 0 26px color-mix(in oklab, var(--light) 70%, transparent); }
  /* The one that is looked at opens a little, and the others wait in the dark. */
  .door:focus-visible, .linked .door { border-color: var(--light); box-shadow: 0 0 0 7px #05040f, 0 0 0 9.5px var(--light), 0 0 110px color-mix(in oklab, var(--light) 50%, transparent); outline: none; }
  @media (hover: hover) {
    .door:hover { transform: translateY(-0.5rem); border-color: var(--light); box-shadow: 0 0 0 7px #05040f, 0 0 0 9.5px var(--light), 0 0 110px color-mix(in oklab, var(--light) 50%, transparent); }
    .doors:has(.door:hover) > li:not(:hover) { filter: brightness(0.4); }
  }
  .seen .door span { color: color-mix(in oklab, var(--light) 45%, #6b6780); text-shadow: none; }
  .left { display: grid; justify-items: center; gap: 0.3rem; margin-top: 1.1rem; font-size: 1.05rem; line-height: 1.3; color: #f7efdd; pointer-events: auto; }
  .left button { padding: 0; border-bottom: 1.5px solid var(--light); }
  .left button:hover { color: var(--light); }
  summary { cursor: pointer; color: #b9b2c4; }
  details ul { max-height: 22dvh; overflow: auto; margin: 0.4rem 0 0; padding: 0 0.3rem 0 1.1rem; text-align: left; font-size: 0.98rem; }
  details li { margin: 0.3rem 0; }
  details :global(a) { color: var(--light); }
  .left :focus-visible { outline: 3px solid var(--light); outline-offset: 3px; }
  .low .door { height: min(31dvh, 19vw); min-height: 13rem; gap: 0.3rem; padding-block: 1.1rem 0.7rem; }
  .low svg { width: min(6rem, 11dvh); }
  .low .door span { font-size: clamp(1.3rem, min(2.1vw, 3.6dvh), 2rem); }
  @media (max-width: 45rem) {
    /* One above the other, each on its side: the light on the left, the question beside it. */
    .doors { grid-template-columns: 1fr; gap: 1.5rem; }
    .door, .low .door {
      grid-template: auto / 5.2rem 1fr; gap: 1rem; height: auto; min-height: min(20dvh, 10rem); padding: 1rem 1.2rem 1rem 1.5rem; text-align: left; border-radius: 5rem 12px 12px 5rem;
      background: radial-gradient(ellipse 45% 90% at 20% 50%, color-mix(in oklab, var(--light) 34%, transparent), transparent), linear-gradient(#0d0b1e, #05040f);
    }
    .low .door { min-height: 0; }
    svg, .low svg { width: 100%; }
    .door span, .low .door span { justify-self: start; font-size: clamp(1.35rem, 6.4vw, 1.75rem); }
    .left { margin-top: 0.8rem; }
  }
  @media (prefers-reduced-motion: reduce) { .doors > li, svg { animation: none; } .door { transition: none; } }
</style>
