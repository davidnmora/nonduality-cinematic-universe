<script lang="ts">
  import { onMount } from 'svelte';
  import type { Quote } from '../lib/data';
  import Clip from './Clip.svelte';
  import type { Phase } from './convergence';
  import { GIFT, GIFTS, NARROW, programme } from './letterbox';
  import Questions from './Questions.svelte';
  import { QUESTIONS, type Question, type QuestionId } from './questions';
  import { Score } from './score';

  /** The page's part of the Convergence: the great question, the narrator, the film and what is left afterwards. */
  let { question, phase, still, count, silent = $bindable(), answered, insight, name, film = $bindable(), pin, onnext, onskip, onask, onleave }: {
    question: Question;
    phase: Phase;
    /** Reduced motion: a series of still cards, one at a time. */
    still: boolean;
    count: number;
    silent: boolean;
    answered: QuestionId[];
    insight: Partial<Record<QuestionId, Quote[]>>;
    name: (person: string) => string;
    film: HTMLElement | undefined;
    /** Keeps an element on the cinema's screen. */
    pin: (el: HTMLElement) => () => void;
    onnext: (phase?: Phase) => void;
    onskip: () => void;
    onask: (question: QuestionId, again: boolean) => void;
    onleave: () => void;
  } = $props();

  const left = $derived(QUESTIONS.filter((q) => q.id !== question.id && !answered.includes(q.id)));
  /** What rises when, in this window. */
  const plan = programme(innerWidth < NARROW);
  const before = $derived(!['ready', 'theatre', 'screening', 'truth', 'after'].includes(phase));

  /** The film gets ready out of sight while the artefact comes down. */
  const showing = $derived(phase === 'truth');
  const loading = $derived(['descent', 'ready', 'theatre', 'screening'].includes(phase));
  const hold = (el: HTMLElement) => {
    film = el;
    return () => void (film = undefined);
  };

  /** The narrator, by phase: what is said, and from when to when in seconds. */
  const lines = $derived<Partial<Record<Phase, [string, number, number?][]>>>({
    gathering: [[`Twenty-five centuries of insight. ${count} masters.`, 0, 3], ['What if they combined it all... into a single answer?', 3, 3.5]],
    offering: still ? GIFTS.map(({ text }) => [text, 0]) : [],
    strain: still ? [['The beams meet. It is very bright.', 0]] : [],
    silence: still ? [['Then silence.', 0]] : [],
    descent: [[`${question.artefact}.`, 1.6]],
    theatre: [['Please take your seats. No one is sitting in them.', 0.8, 3.4]],
  });

  let score: Score | null = null;
  onMount(() => {
    score = new Score(question.id === 'self' ? 'self' : 'enlightenment', plan);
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
  {:else if phase !== 'after'}
    <p class="asked">{question.text}</p>
  {/if}

  <div class={['narrator', { low: still && phase === 'offering' }]} role="status">
    {#key phase}
      {#each lines[phase] ?? [] as [text, at, lasts] (text)}
        <p class={{ stays: !lasts }} style:--at="{at}s" style:--lasts="{lasts ?? 1}s"><span>{text}</span></p>
      {/each}
    {/key}
  </div>

  {#if phase === 'offering' && !still}
    {#each GIFTS as { person, text }, i (person)}
      <p class="gift" role="status" style:--at="{plan.gifts[i] + 0.8}s" style:--lasts="{GIFT - 1.8}s"><span>{text}</span></p>
    {/each}
  {/if}

  {#if phase === 'ready'}
    <div class="ready">
      <button class="touch" onclick={() => onnext('theatre')}>Touch it, if you are ready</button>
    </div>
  {/if}
  {#if loading || showing}
    <div class={['film', { waiting: !showing }]} inert={!showing}>
      <div class="screen" {@attach showing && pin}><div class={['frame', { tall: question.clip.tall }]} {@attach showing && hold}>
        <Clip video={question.clip.video} title={question.clip.title} from={question.clip.from} to={question.clip.to} playing={showing} removed="The secret has been removed. This is also the secret." onend={() => onnext('after')} />
      </div></div>
      <button onclick={() => onnext('after')}>I have seen the truth</button>
    </div>
  {/if}
  {#if phase === 'after'}
    <div class="after">
      <p style:--at="1.2s">Everyone goes home changed.</p>
      <p style:--at="3s">Nothing has changed.</p>
      <p class="remains" style:--at="4.8s">{left.length > 1 ? 'Two questions remain.' : left.length ? 'One question remains.' : 'No questions remain. Nor does anyone who was asking.'}</p>
      <div class="cards" style:--at="5.4s"><Questions {answered} {insight} {name} {onask} low /></div>
      <div class="ways" style:--at="5.4s">{@render sound()}<button onclick={onleave}>I’ve seen enough</button></div>
    </div>
  {/if}

  {#snippet sound()}<button class="minor" aria-pressed={silent} onclick={() => (silent = !silent)}>{silent ? 'Sound is off' : 'Sound is on'}</button>{/snippet}
  {#if phase !== 'after'}<div class="corner">
    {@render sound()}
    {#if before}
      {#if still}<button onclick={() => onnext()}>Next</button>{/if}
      <button class="minor" onclick={onskip}>Skip the ritual</button>
    {/if}
    <button class="minor" onclick={onleave}>Exit</button>
  </div>{/if}
</div>

<style>
  .ritual {
    /* The widest of cinema formats, 2.39 to 1. letterbox.ts has the same for the world. */
    --bar: clamp(6.5dvh, calc((100dvh - 100vw / 2.39) / 2), 17dvh);
    position: absolute; z-index: 2; inset: 0; pointer-events: none; text-align: center; text-shadow: 0 0 14px #05040f, 0 0 4px #05040f;
  }
  button { pointer-events: auto; }
  .bar { position: absolute; inset: 0 0 auto; height: var(--bar); background: #000; animation: close 1.2s backwards; }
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
  /* The question stays in the upper bar to the end. The narrator speaks in the middle of the picture, where people look, and right under an artefact once there is one. */
  .asked {
    position: absolute; inset: 0 0 auto; height: var(--bar); display: grid; place-content: center; margin: 0; padding: 0 1rem; font: 900 clamp(1.3rem, min(3.6vw, 5.6dvh), 3.2rem)/1 'Londrina Solid', sans-serif;
    letter-spacing: 0.03em; text-transform: uppercase; text-wrap: balance; color: #ffcf6b; animation: arise 0.9s backwards;
  }
  .narrator { position: absolute; inset: var(--bar) 0; display: grid; align-content: center; font-size: clamp(1.6rem, min(3.4vw, 5.6dvh), 2.8rem); line-height: 1.2; }
  .narrator.low { top: auto; bottom: 0; height: var(--bar); font-size: clamp(1rem, 2.2dvh, 1.3rem); }
  .in-descent .narrator, .in-theatre .narrator, .ready { --under: calc(var(--bar) + 0.84 * (100dvh - 2 * var(--bar))); top: var(--under); bottom: auto; }
  .narrator p { grid-area: 1 / 1; margin: 0; padding: 0 1.2rem; text-wrap: balance; animation: say var(--lasts) var(--at) both; }
  /* Right under the gift, which convergence.ts draws: its lower edge is this far down the picture, in every window. */
  .gift { position: absolute; left: 0; right: 0; top: calc(var(--bar) + 0.775 * (100dvh - 2 * var(--bar)) + 0.5rem); margin: 0; padding: 0 1rem; font-size: clamp(1.25rem, min(2.4vw, 4dvh), 1.9rem); line-height: 1.2; text-wrap: balance; animation: say var(--lasts) var(--at) both; }
  .gift span, .narrator span { padding: 0.1em 0.6em; background: #0b0a18c0; border-radius: 0.5em; box-decoration-break: clone; }
  .narrator .stays { animation: arise 0.8s var(--at) both; }
  .in-descent .narrator p { font: 900 clamp(2rem, 4.6vw, 3.6rem)/1 'Londrina Solid', sans-serif; text-transform: uppercase; color: #ffcf6b; }
  @keyframes say { 0%, 100% { opacity: 0; } 12%, 88% { opacity: 1; } }
  @keyframes arise { from { opacity: 0; } }
  .ready { position: absolute; left: 0; right: 0; display: grid; place-content: center; animation: arise 0.8s backwards; }
  button {
    padding: 0.55rem 1rem 0.6rem; font: 400 1.12rem/1 'Londrina Solid', sans-serif; letter-spacing: 0.03em; color: #1c1826; background: #f7efdd; cursor: pointer;
    border: 2.5px solid #1c1826; box-shadow: 0 0 0 3px #f7efdd; border-radius: 9px 12px 8px 13px / 12px 8px 13px 9px;
  }
  button:hover { background: #ffcf6b; }
  .touch { font-size: 1.5rem; padding: 0.7rem 1.4rem 0.8rem; background: #ffcf6b; animation: glow 2.4s ease-in-out infinite; }
  @keyframes glow { 0%, 100% { box-shadow: 0 0 0 3px #f7efdd, 0 0 14px #ffb84d80; } 50% { box-shadow: 0 0 0 3px #f7efdd, 0 0 46px #ffb84d; } }
  .minor { color: #f7efdd; background: #1c1826cc; border-color: #f7efdd; box-shadow: none; }
  .minor:hover { color: #1c1826; }
  .corner { position: absolute; right: 1.4rem; bottom: 0; height: var(--bar); align-items: center; display: flex; gap: 0.7rem; }
  .film { position: absolute; inset: 0; }
  /* Lies over the screen in the world, which says where that is. It begins as white as the artefact left it. */
  .screen { position: absolute; display: grid; place-content: center; background: #05040f; pointer-events: auto; animation: lit 1.2s backwards; }
  .waiting { opacity: 0; }
  .waiting * { pointer-events: none; animation: none; }
  .waiting .screen { inset: 0; }
  @keyframes lit { from { background: #fffaf0; } }
  .film button { position: absolute; left: 50%; bottom: calc(var(--bar) / 2); transform: translate(-50%, 50%); }
  .frame { position: absolute; inset: 0; margin: auto; animation: arise 0.7s 0.5s backwards; }
  .tall { width: auto; height: 100%; aspect-ratio: 9 / 16; }
  .after { background: radial-gradient(ellipse at 50% 50%, #05040ff2 35%, #05040fc0 80%, #05040f80); position: absolute; inset: var(--bar) 0; display: grid; align-content: safe center; justify-items: center; gap: 0.35rem; padding: 0.6rem 1rem; overflow: auto; pointer-events: auto; font-size: 1.4rem; }
  .after > * { margin: 0; animation: arise 0.9s var(--at) backwards; }
  .remains { font: 900 clamp(1.8rem, 4.4vw, 3.4rem)/1 'Londrina Solid', sans-serif; text-transform: uppercase; color: #ffcf6b; text-wrap: balance; }
  .ways { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.9rem; padding: 0.9rem 0 0.4rem; }
  .ways button:not(.minor) { background: #ffcf6b; }
  .cards { width: 100%; margin-top: 0.8rem; font-size: 1.06rem; }
  :focus-visible { outline: 3px solid #ffcf6b; outline-offset: 5px; }
  .still, .still * { animation: none !important; }
  .still .narrator { grid-auto-flow: row; gap: 0.4rem; }
  .still .narrator p { grid-area: auto; }
  @media (max-width: 45rem) {
    /* On a phone the bars are slivers, so the words go inside the picture. */
    .ritual { --bar: 6.5dvh; }
    .asked { top: calc(var(--bar) + 0.8rem); height: auto; }
    .narrator.low { bottom: calc(var(--bar) + 4.2rem); height: auto; }
    .in-descent .narrator, .in-theatre .narrator, .ready { --under: calc(var(--bar) + 0.74 * (100dvh - 2 * var(--bar))); }
    .after { font-size: 1.2rem; }
    .corner { left: 1rem; right: 1rem; bottom: calc(var(--bar) + 0.8rem); height: auto; flex-wrap: wrap; justify-content: center; }
    .film button { bottom: calc(var(--bar) + 5.6rem); }
  }
</style>
