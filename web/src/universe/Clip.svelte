<script lang="ts">
  import { untrack } from 'svelte';
  import ExternalLink from '../ExternalLink.svelte';

  /**
   * One part of one video, in YouTube's own player without its control bar, from one second to another, over our own progress bar.
   * Mounted before it is `playing`, it gets ready out of sight: it plays without sound until there is a picture, and waits at the start.
   */
  interface Props {
    video: string;
    title: string;
    from: number;
    to?: number;
    playing?: boolean;
    /** What to say when YouTube no longer has it, or will not play it here. */
    removed?: string;
    onend: () => void;
  }
  let { video, title, from, to, playing = true, removed = 'This film has been removed. So has the one who was watching.', onend }: Props = $props();

  const YOUTUBE = /^https:\/\/www\.youtube(-nocookie)?\.com$/;
  // Not 5: that also means a slow connection, and YouTube says so itself.
  const ERRORS = [2, 100, 101, 150, 153];

  const src = $derived.by(() => {
    const query = new URLSearchParams({ autoplay: '1', controls: '0', iv_load_policy: '3', enablejsapi: '1', playsinline: '1', rel: '0', start: `${Math.floor(from)}`, origin: location.origin });
    // Only how it begins: a clip that starts to play must not load again.
    if (!untrack(() => playing)) query.set('mute', '1');
    if (to !== undefined) query.set('end', `${Math.ceil(to)}`);
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video)}?${query}`;
  });
  /** The clip that would not play. Another clip gets another try. */
  let failed = $state<string | null>(null);
  /** Where the film is, and how long all of it is, in seconds. */
  let now = $state(0);
  let whole = $state(0);
  /** By the visitor, or by a browser that wants a click first. */
  let paused = $state(false);
  const length = $derived(Math.max(0, (to ?? whole) - from));
  const gone = $derived(Math.min(length, Math.max(0, now - from)));
  const left = $derived(Math.ceil(length - gone));
  /** The original, from where the film is now. */
  const original = $derived(`https://www.youtube.com/watch?v=${encodeURIComponent(video)}&t=${Math.floor(from + gone)}s`);
  const clock = (s: number) => `${Math.floor(s / 60)}:${`${s % 60}`.padStart(2, '0')}`;

  /** Starts the clip that is on the page, with sound. */
  let start = $state.raw<() => void>();
  let pause = $state.raw<() => void>();
  $effect(() => {
    if (playing) start?.();
  });

  /** Talk to the player for as long as this clip is on the page: it answers once it has been called. */
  function listen(frame: HTMLIFrameElement) {
    // Read here, so that another clip starts over.
    const clip = src;
    const early = !untrack(() => playing);
    let [heard, played, ended, primed] = [false, false, false, !early];
    now = whole = 0;
    paused = false;
    let calls = 0;
    let timer = 0;

    const send = (message: object) => frame.contentWindow?.postMessage(JSON.stringify({ ...message, id: 1, channel: 'widget' }), 'https://www.youtube-nocookie.com');
    const call = () => {
      send({ event: 'listening' });
      for (const name of ['onError', 'onStateChange']) send({ event: 'command', func: 'addEventListener', args: [name] });
      if (heard || ++calls > 40) clearInterval(timer);
    };
    const command = (func: string, ...args: unknown[]) => send({ event: 'command', func, args });
    const begin = () => {
      primed = true;
      command('unMute');
      command('playVideo');
    };
    const loaded = () => {
      clearInterval(timer);
      calls = 0;
      timer = window.setInterval(call, 250);
      call();
    };
    const end = () => {
      if (ended) return;
      ended = true;
      command('pauseVideo');
      onend();
    };
    const state = (s: unknown) => {
      if (s === undefined) return;
      if (!playing) {
        // There is a picture, so hold it at the start.
        if (s === 1 && !primed) command('seekTo', from, true);
        if (s === 1) command('pauseVideo');
        primed ||= s === 1;
        return;
      }
      paused = s === 2;
      if (s === 1) played = true;
      if (s === 0 && played) end();
    };
    const hear = (e: MessageEvent) => {
      if (e.source !== frame.contentWindow || !YOUTUBE.test(e.origin)) return;
      let said: { event?: string; info?: unknown };
      try {
        said = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      if (!said?.event) return;
      // Its turn came before the player could be told.
      if (!heard && early && playing) begin();
      heard = true;
      if (said.event === 'onError' && ERRORS.includes(Number(said.info))) failed = clip;
      else if (said.event === 'onStateChange') state(said.info);
      else if ((said.event === 'infoDelivery' || said.event === 'initialDelivery') && said.info) {
        const info = said.info as { playerState?: number; currentTime?: number; duration?: number };
        state(info.playerState);
        if (!playing) return;
        whole = info.duration || whole;
        now = info.currentTime ?? now;
        // YouTube's own `end` holds only for the first time through, so the clock decides.
        if (to !== undefined && (info.currentTime ?? 0) >= to) end();
      }
    };

    window.addEventListener('message', hear);
    frame.addEventListener('load', loaded);
    start = begin;
    pause = () => command('pauseVideo');
    return () => {
      start = pause = undefined;
      clearInterval(timer);
      window.removeEventListener('message', hear);
      frame.removeEventListener('load', loaded);
    };
  }
</script>

<!-- Whoever opens the original on YouTube leaves for another tab, and YouTube would play on here. -->
<svelte:document onvisibilitychange={() => document.hidden && playing && pause?.()} />

{#if failed === src}
  <div class="card">
    <p>{removed}</p>
    <ExternalLink href="https://www.youtube.com/watch?v={encodeURIComponent(video)}&t={Math.floor(from)}s">Watch it on YouTube</ExternalLink>
  </div>
{:else}
  <div class="clip">
    <iframe {src} {title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" {@attach listen}></iframe>
    <div class="foot">
      <div class="track" role="progressbar" aria-label="How far the film is" aria-valuemin="0" aria-valuemax={Math.round(length)} aria-valuenow={Math.round(gone)} aria-valuetext="{clock(left)} left">
        <div class="done" style:transform="scaleX({length ? gone / length : 0})"></div>
      </div>
      <span class={{ paused }}>{paused ? 'Paused' : length ? clock(left) : ''}</span>
      <ExternalLink href={original} aria-label="Watch on YouTube from here" onclick={() => pause?.()}>YouTube ↗</ExternalLink>
    </div>
  </div>
{/if}

<style>
  .clip { position: relative; display: flex; flex-direction: column; width: 100%; height: 100%; background: #05040f; }
  iframe { display: block; flex: 1; min-height: 0; width: 100%; border: 0; background: #1c1826; }
  .foot { display: flex; align-items: center; gap: 0.7rem; height: 2rem; padding: 0 0.7rem; color: #f7efdd; font: 400 1.2rem/1 'Londrina Solid', system-ui, sans-serif; }
  .track { flex: 1; height: 0.8rem; overflow: hidden; background: #f7efdd38; border-radius: 1rem; }
  /* YouTube tells the time a few times a second. */
  .done { height: 100%; background: #ffcf6b; border-radius: inherit; transform-origin: left; transition: transform 0.3s linear; }
  .foot span { min-width: 2.2rem; text-align: right; font-variant-numeric: tabular-nums; }
  .foot :global(a) { color: #f7efdd; white-space: nowrap; text-underline-offset: 0.15em; }
  .foot :global(a:hover) { color: #ffcf6b; }
  .foot :global(a:focus-visible) { outline: 3px solid #ffcf6b; outline-offset: 2px; border-radius: 3px; }
  /* Not at once: every clip that was waiting is paused for a moment. */
  .paused { animation: late 0.3s 0.8s backwards; }
  @keyframes late { from { opacity: 0; } }
  .card {
    box-sizing: border-box; display: grid; place-content: center; justify-items: center; gap: 0.7rem; width: 100%; height: 100%; padding: 1rem 1.4rem; overflow: auto; text-align: center;
    color: #1c1826; background: #f7efdd; border: 2.5px solid #1c1826; border-radius: 13px 9px 14px 10px / 10px 14px 9px 13px; font: 1.06rem/1.4 'Patrick Hand', system-ui, sans-serif;
  }
  p { max-width: 24ch; margin: 0; font: 400 clamp(1.15rem, 3vw, 1.9rem)/1.15 'Londrina Solid', system-ui, sans-serif; text-wrap: balance; }
  .card :global(a) { color: #8a4d10; }
</style>
