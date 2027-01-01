<script lang="ts">
  import ExternalLink from '../ExternalLink.svelte';
  import type { Quote } from '../lib/data';
  import { QUESTIONS, type QuestionId } from './questions';

  /** The great questions. Those already answered are marked and stay, each with its artefact and with what went into it. */
  let { answered, insight, name, linked = null, onask }: {
    answered: QuestionId[];
    insight: Partial<Record<QuestionId, Quote[]>>;
    name: (person: string) => string;
    /** The one the address asks for. */
    linked?: QuestionId | null;
    onask: (question: QuestionId, again: boolean) => void;
  } = $props();
</script>

<ul class="cards">
  {#each QUESTIONS as q (q.id)}
    <li class={{ seen: answered.includes(q.id), linked: linked === q.id }}>
      <button class="ask" onclick={() => onask(q.id, false)}>
        <span>{q.text}</span>
        <b>{answered.includes(q.id) ? 'Combine their powers again' : 'Combine their powers'}</b>
      </button>
      {#if answered.includes(q.id)}
        <p><i>✓ Seen</i> <button class="open" onclick={() => onask(q.id, true)}>Open {q.artefact}</button></p>
        {#if insight[q.id]?.length}
          <details>
            <summary>What went into it</summary>
            <ul>{#each insight[q.id] as l (l.id)}<li>“{l.text}” {l.attribution === 'attributed' ? 'Attributed to ' : ''}{name(l.person)}, <ExternalLink href={l.source}>{l.work ?? 'source'}</ExternalLink></li>{/each}</ul>
          </details>
        {/if}
      {/if}
    </li>
  {/each}
</ul>

<style>
  .cards { display: flex; flex-wrap: wrap; justify-content: center; align-items: start; gap: 1.2rem; width: 100%; margin: 0; padding: 5px; box-sizing: border-box; list-style: none; }
  .cards > li {
    box-sizing: border-box; width: min(20.5rem, 100%); overflow: hidden; text-align: center; text-shadow: none; color: #1c1826; background: #f7efdd; pointer-events: auto; color-scheme: light;
    border: 3px solid #1c1826; box-shadow: 0 0 0 4px #f7efdd; border-radius: 16px 10px 18px 11px / 11px 17px 10px 15px;
  }
  .cards > .linked { box-shadow: 0 0 0 4px #ffcf6b, 0 0 50px #ffb84d90; }
  button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; }
  .ask { display: block; width: 100%; padding: 1.1rem 1rem 0.9rem; }
  .ask span { display: block; font: 900 1.6rem/1.02 'Londrina Solid', sans-serif; text-wrap: balance; }
  .ask b { display: block; margin-top: 0.6rem; font: 400 1.05rem/1 'Londrina Solid', sans-serif; letter-spacing: 0.04em; color: #8a4d10; }
  .ask:hover { background: #ffcf6b; }
  .seen .ask span { opacity: 0.62; }
  p { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.2rem 0.8rem; margin: 0; padding: 0.45rem 0.8rem; font-size: 1.02rem; line-height: 1.25; border-top: 1.5px dashed #1c1826; }
  i { font-style: normal; color: #6b6170; }
  .open { padding: 0; border-bottom: 1.5px solid #8a4d10; }
  .open:hover { color: #8a4d10; }
  details { padding: 0.45rem 0.8rem; font-size: 1rem; line-height: 1.25; border-top: 1.5px dashed #1c1826; }
  summary { cursor: pointer; }
  details ul { max-height: 24dvh; overflow: auto; margin: 0.4rem 0 0; padding: 0 0.3rem 0 1.1rem; text-align: left; font-size: 0.95rem; }
  details li { margin: 0.3rem 0; }
  details :global(a) { color: #8a4d10; }
  :focus-visible { outline: 3px solid #8a4d10; outline-offset: -4px; }
  @media (max-width: 45rem) {
    .cards { gap: 1rem; }
    .ask { padding: 0.75rem 0.8rem 0.65rem; }
    .ask span { font-size: 1.35rem; }
    .ask b { margin-top: 0.35rem; }
  }
</style>
