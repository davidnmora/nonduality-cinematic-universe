<script lang="ts">
  import { onMount } from 'svelte';
  import ExternalLink from '../ExternalLink.svelte';
  import type { Quote } from '../lib/data';
  import Clip from './Clip.svelte';
  import type { Phase } from './convergence';
  import { QUESTIONS, type Question, type QuestionId } from './questions';
  import { Score } from './score';

  /** The page's part of the Convergence: the great question, the narrator, the film and what is left afterwards. */
  let { question, phase, still, count, silent = $bindable(), answered, insight, name, film = $bindable(), onnext, onskip, onask, onleave }: {
    question: Question;
    phase: Phase;
    /** Reduced motion: a series of still cards, one at a time. */
    still: boolean;
    count: number;
    silent: boolean;
    answered: QuestionId[];
    insight: Quote[];
    name: (person: string) => string;
    film: HTMLElement | undefined;
    onnext: (phase?: Phase) => void;
    onskip: () => void;
    onask: (question: QuestionId, again: boolean) => void;
    onleave: () => void;
  } = $props();

  const left = $derived(QUESTIONS.filter((q) => q.id !== question.id && !answered.includes(q.id)));
  const before = $derived(!['ready', 'truth', 'after'].includes(phase));

  /** The narrator, by phase: what is said, and from when to when in seconds. */
  const lines = $derived<Partial<Record<Phase, [string, number, number?][]>>>({
    gathering: [[`Twenty-five centuries of insight. ${count} masters.`, 0, 3], ['What if they combined it all... into a single answer?', 3, 3.5]],
    offering: [['Kat van Oudheusden gives a piece of cake.', 1, 3.2], ['Ram Dass gives a bag of cookies. Reluctantly.', 4.2, 2.8], ['Douglas Harding gives a head. It was not in use.', 7, 3]],
    strain: still ? [['The beams meet. It is very bright.', 0]] : [],
    silence: still ? [['Then silence.', 0]] : [],
    descent: [[`${question.artefact}.`, 1.6]],
  });

  let score: Score | null = null;
  onMount(() => {
    score = new Score(question.id === 'self' ? 'self' : 'enlightenment');
    score.mute(silent);
    score.to(phase);
    return () => score?.dispose();
  });
  $effect(() => score?.to(phase));
  $effect(() => score?.mute(silent));
</script>

<div class={['ritual', `in-${phase}`, { still }]}>
  <div class="bar"></div>
  <div class="bar low"></div>
  {#if !still}<div class="white"></div>{/if}

  {#if phase === 'question'}
    <h2>{question.text}</h2>
  {:else if before}
    <p class="asked">{question.text}</p>
  {/if}

  <div class="narrator" role="status">
    {#key phase}
      {#each lines[phase] ?? [] as [text, at, lasts] (text)}
        <p class={{ stays: !lasts }} style:--at="{at}s" style:--lasts="{lasts ?? 1}s">{text}</p>
      {/each}
    {/key}
  </div>

  {#if phase === 'ready'}
    <div class="ready">
      <button class="touch" onclick={() => onnext('truth')}>Touch it, if you are ready</button>
    </div>
  {:else if phase === 'truth'}
    <div class="film">
      <div class={['frame', { tall: question.clip.tall }]} bind:this={film}>
        <Clip video={question.clip.video} title={question.clip.title} from={question.clip.from} to={question.clip.to} removed="The secret has been removed. This is also the secret." onend={() => onnext('after')} />
      </div>
      <button onclick={() => onnext('after')}>I have seen enough</button>
    </div>
  {:else if phase === 'after'}
    <div class="after">
      <p style:--at="1.2s">Everyone goes home changed.</p>
      <p style:--at="3s">Nothing has changed.</p>
      <p class="remains" style:--at="4.8s">{left.length > 1 ? 'Two questions remain.' : left.length ? 'One question remains.' : 'No questions remain. Nor does anyone who was asking.'}</p>
      <div class="buttons" style:--at="5.4s">
        {#each left as q (q.id)}<button class="gold" onclick={() => onask(q.id, false)}>{q.text}</button>{/each}
        <button onclick={onleave}>Fly home</button>
      </div>
      {#if insight.length}
        <details style:--at="5.4s">
          <summary>What went into it</summary>
          <ul>{#each insight as q (q.id)}<li>“{q.text}” {q.attribution === 'attributed' ? 'Attributed to ' : ''}{name(q.person)}, <ExternalLink href={q.source}>{q.work ?? 'source'}</ExternalLink></li>{/each}</ul>
        </details>
      {/if}
    </div>
  {/if}

  <div class="corner">
    <button class="minor" aria-pressed={silent} onclick={() => (silent = !silent)}>{silent ? 'Sound is off' : 'Sound is on'}</button>
    {#if before}
      {#if still}<button onclick={() => onnext()}>Next</button>{/if}
      <button class="minor" onclick={onskip}>Skip the ritual</button>
    {:else if phase !== 'after'}
      <button class="minor" onclick={onleave}>Leave</button>
    {/if}
  </div>
</div>

<style>
  .ritual { position: absolute; z-index: 2; inset: 0; pointer-events: none; text-align: center; text-shadow: 0 0 14px #05040f, 0 0 4px #05040f; }
  button { pointer-events: auto; }
  .bar { position: absolute; inset: 0 0 auto; height: 6.5dvh; background: #000; animation: close 1.2s backwards; }
  .low { inset: auto 0 0; }
  @keyframes close { from { height: 0; } }
  .white { position: absolute; inset: 0; background: #fffaf0; opacity: 0; }
  .in-strain .white { animation: whiten 5.5s linear forwards; }
  .in-silence .white { opacity: 0; animation: clear 2.3s ease-in; }
  @keyframes whiten { 0%, 62% { opacity: 0; } 85% { opacity: 0.25; } 100% { opacity: 1; } }
  @keyframes clear { 0%, 35% { opacity: 1; } 100% { opacity: 0; } }
  h2 {
    position: absolute; inset: 0; display: grid; place-content: center; margin: 0; padding: 0 6vw; font: 900 clamp(2.6rem, 7.6vw, 7.4rem)/0.95 'Londrina Solid', sans-serif; text-transform: uppercase; text-wrap: balance;
    color: #ffcf6b; text-shadow: 0 0 60px #ff9c3a80, 0 0 8px #05040f; animation: hang 4s both;
  }
  @keyframes hang { from { opacity: 0; transform: scale(1.18); letter-spacing: 0.08em; } 22% { opacity: 1; } 86% { opacity: 1; } to { opacity: 0; transform: scale(1); } }
  .asked { position: absolute; top: calc(6.5dvh + 0.9rem); left: 0; right: 0; margin: 0; padding: 0 1rem; font: 400 1.25rem/1.1 'Londrina Solid', sans-serif; letter-spacing: 0.06em; color: #ffcf6b; opacity: 0.85; }
  .narrator { position: absolute; left: 0; right: 0; bottom: calc(6.5dvh + 4.2rem); display: grid; font-size: clamp(1.3rem, 2.4vw, 1.9rem); line-height: 1.2; }
  .narrator p { grid-area: 1 / 1; margin: 0; padding: 0 1.2rem; text-wrap: balance; align-self: end; animation: say var(--lasts) var(--at) both; }
  .narrator .stays { animation: arise 0.8s var(--at) both; }
  .in-descent .narrator p { font: 900 clamp(2rem, 4.6vw, 3.6rem)/1 'Londrina Solid', sans-serif; text-transform: uppercase; color: #ffcf6b; }
  @keyframes say { 0%, 100% { opacity: 0; } 12%, 88% { opacity: 1; } }
  @keyframes arise { from { opacity: 0; } }
  .ready { position: absolute; left: 0; right: 0; bottom: calc(6.5dvh + 4.4rem); animation: arise 0.8s backwards; }
  button {
    padding: 0.55rem 1rem 0.6rem; font: 400 1.12rem/1 'Londrina Solid', sans-serif; letter-spacing: 0.03em; color: #1c1826; background: #f7efdd; cursor: pointer;
    border: 2.5px solid #1c1826; box-shadow: 0 0 0 3px #f7efdd; border-radius: 9px 12px 8px 13px / 12px 8px 13px 9px;
  }
  button:hover, .gold { background: #ffcf6b; }
  .touch { font-size: 1.5rem; padding: 0.7rem 1.4rem 0.8rem; background: #ffcf6b; animation: glow 2.4s ease-in-out infinite; }
  @keyframes glow { 0%, 100% { box-shadow: 0 0 0 3px #f7efdd, 0 0 14px #ffb84d80; } 50% { box-shadow: 0 0 0 3px #f7efdd, 0 0 46px #ffb84d; } }
  .minor { color: #f7efdd; background: #1c1826cc; border-color: #f7efdd; box-shadow: none; }
  .minor:hover { color: #1c1826; }
  .corner { position: absolute; right: 1.4rem; bottom: calc(6.5dvh + 0.8rem); display: flex; gap: 0.7rem; }
  .film { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 1.2rem; animation: arise 0.8s 1.3s backwards; }
  .frame { width: min(46rem, 92vw, 105dvh); aspect-ratio: 16 / 9; background: #000; border: 3px solid #1c1826; box-shadow: 0 0 0 5px #ffcf6b, 0 0 90px #ffb84d90; pointer-events: auto; }
  .tall { width: min(80vw, 40dvh); aspect-ratio: 9 / 16; }
  .after { background: radial-gradient(ellipse at 50% 50%, #05040fc0, transparent 65%); position: absolute; inset: 6.5dvh 0; display: grid; align-content: center; justify-items: center; gap: 0.7rem; padding: 0 1rem; font-size: 1.5rem; }
  .after > * { margin: 0; animation: arise 0.9s var(--at) backwards; }
  .remains { font: 900 clamp(1.8rem, 4.4vw, 3.4rem)/1 'Londrina Solid', sans-serif; text-transform: uppercase; color: #ffcf6b; text-wrap: balance; }
  .buttons { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.9rem; margin-top: 0.6rem; }
  details { pointer-events: auto; max-width: min(40rem, 100%); font-size: 1rem; }
  summary { cursor: pointer; }
  ul { max-height: 28dvh; overflow: auto; margin: 0.6rem 0 0; padding: 0.8rem 1rem 0.8rem 2rem; text-align: left; text-shadow: none; color: #1c1826; background: #f7efdd; border-radius: 10px; }
  li { margin: 0.25rem 0; }
  ul :global(a) { color: #8a4d10; }
  :focus-visible { outline: 3px solid #ffcf6b; outline-offset: 5px; }
  .still, .still * { animation: none !important; }
  .still .narrator { grid-auto-flow: row; gap: 0.4rem; }
  .still .narrator p { grid-area: auto; }
  @media (max-width: 45rem) {
    .film { align-content: start; padding-top: 14dvh; }
    .corner { left: 1rem; right: 1rem; justify-content: center; }
    .asked { font-size: 1.05rem; }
  }
</style>
