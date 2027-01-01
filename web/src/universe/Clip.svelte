<script lang="ts">
  import ExternalLink from '../ExternalLink.svelte';

  /** One part of one video, in YouTube's own player, from one second to another. */
  interface Props {
    video: string;
    title: string;
    from: number;
    to?: number;
    /** What to say when YouTube no longer has it, or will not play it here. */
    removed?: string;
    onend: () => void;
  }
  let { video, title, from, to, removed = 'This film has been removed. So has the one who was watching.', onend }: Props = $props();

  const YOUTUBE = /^https:\/\/www\.youtube(-nocookie)?\.com$/;
  // Not 5: that also means a slow connection, and YouTube says so itself.
  const ERRORS = [2, 100, 101, 150, 153];

  const src = $derived.by(() => {
    const query = new URLSearchParams({ autoplay: '1', enablejsapi: '1', playsinline: '1', rel: '0', start: `${Math.floor(from)}`, origin: location.origin });
    if (to !== undefined) query.set('end', `${Math.ceil(to)}`);
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video)}?${query}`;
  });
  /** The clip that would not play. Another clip gets another try. */
  let failed = $state<string | null>(null);

  /** Talk to the player for as long as this clip is on the page: it answers once it has been called. */
  function listen(frame: HTMLIFrameElement) {
    // Read here, so that another clip starts over.
    const clip = src;
    let [heard, played, ended] = [false, false, false];
    let calls = 0;
    let timer = 0;

    const send = (message: object) => frame.contentWindow?.postMessage(JSON.stringify({ ...message, id: 1, channel: 'widget' }), 'https://www.youtube-nocookie.com');
    const call = () => {
      send({ event: 'listening' });
      for (const name of ['onError', 'onStateChange']) send({ event: 'command', func: 'addEventListener', args: [name] });
      if (heard || ++calls > 40) clearInterval(timer);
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
      send({ event: 'command', func: 'pauseVideo', args: [] });
      onend();
    };
    const state = (s: unknown) => {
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
      heard = true;
      if (said.event === 'onError' && ERRORS.includes(Number(said.info))) failed = clip;
      else if (said.event === 'onStateChange') state(said.info);
      else if ((said.event === 'infoDelivery' || said.event === 'initialDelivery') && said.info) {
        const info = said.info as { playerState?: number; currentTime?: number };
        state(info.playerState);
        // YouTube's own `end` holds only for the first time through, so the clock decides.
        if (to !== undefined && (info.currentTime ?? 0) >= to) end();
      }
    };

    window.addEventListener('message', hear);
    frame.addEventListener('load', loaded);
    return () => {
      clearInterval(timer);
      window.removeEventListener('message', hear);
      frame.removeEventListener('load', loaded);
    };
  }
</script>

{#if failed === src}
  <div class="card">
    <p>{removed}</p>
    <ExternalLink href="https://www.youtube.com/watch?v={encodeURIComponent(video)}&t={Math.floor(from)}s">Watch it on YouTube</ExternalLink>
  </div>
{:else}
  <iframe {src} {title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" {@attach listen}></iframe>
{/if}

<style>
  iframe { display: block; width: 100%; height: 100%; border: 0; background: #1c1826; }
  .card {
    box-sizing: border-box; display: grid; place-content: center; justify-items: center; gap: 0.7rem; width: 100%; height: 100%; padding: 1rem 1.4rem; overflow: auto; text-align: center;
    color: #1c1826; background: #f7efdd; border: 2.5px solid #1c1826; border-radius: 13px 9px 14px 10px / 10px 14px 9px 13px; font: 1.06rem/1.4 'Patrick Hand', system-ui, sans-serif;
  }
  p { max-width: 24ch; margin: 0; font: 400 clamp(1.15rem, 3vw, 1.9rem)/1.15 'Londrina Solid', system-ui, sans-serif; text-wrap: balance; }
  .card :global(a) { color: #8a4d10; }
</style>
