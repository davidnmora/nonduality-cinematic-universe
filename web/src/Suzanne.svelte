<script lang="ts">
  import ExternalLink from './ExternalLink.svelte';
  import { tick } from 'svelte';
  import type { Dataset, Media } from './lib/data';

  let { data }: { data: Dataset } = $props();

  /** Themes named in fewer titles than this are left out of the chart, though not out of the list. */
  const ENOUGH = 6;
  const W = 600, H = 26;
  /** With fewer videos than this in a quarter, a share means nothing. */
  const FEW = 4;

  const videos = $derived(
    data.media
      .filter((m) => m.publisher === 'Suzanne Chang' && m.date !== null)
      .sort((a, b) => a.date!.localeCompare(b.date!)),
  );
  const quotes = $derived(data.quotes.filter((q) => q.person === 'suzanne-chang'));
  const themes = $derived(new Map(data.themes.map((t) => [t.id, t.name])));

  /** Quarters counted from year 0, so that they can be stepped through. */
  const quarter = (m: Media) => Number(m.date!.slice(0, 4)) * 4 + Math.floor((Number(m.date!.slice(5, 7)) - 1) / 3);
  const quarterName = (q: number) => `${['January to March', 'April to June', 'July to September', 'October to December'][q % 4]} ${Math.floor(q / 4)}`;
  const quarterShort = (q: number) => `${['Jan–Mar', 'Apr–Jun', 'Jul–Sep', 'Oct–Dec'][q % 4]} ${Math.floor(q / 4)}`;
  const first = $derived(quarter(videos[0]!));
  const span = $derived(quarter(videos.at(-1)!) - first + 1);
  const quarters = $derived(Array.from({ length: span }, (_, i) => first + i));
  const byQuarter = $derived(Map.groupBy(videos, quarter));
  const years = $derived(quarters.filter((q) => q % 4 === 0));
  const step = $derived(W / span);

  const has = (m: Media, theme: string) => m.themes.some((t) => t.theme === theme);
  const rows = $derived(
    [...themes]
      .map(([id, name]) => {
        const on = videos.filter((m) => has(m, id));
        const bars = quarters.map((q) => {
          const all = byQuarter.get(q) ?? [];
          const n = all.filter((m) => has(m, id)).length;
          return { q, n, of: all.length, share: all.length >= FEW ? n / all.length : 0 };
        });
        return { id, name, count: on.length, bars, middle: on[Math.floor(on.length / 2)]?.date ?? '' };
      })
      .filter((r) => r.count >= ENOUGH)
      .sort((a, b) => a.middle.localeCompare(b.middle)),
  );
  const top = $derived(Math.max(...rows.flatMap((r) => r.bars.map((b) => b.share))));
  const most = $derived(Math.max(...quarters.map((q) => byQuarter.get(q)?.length ?? 0)));

  let theme = $state<string | null>(null);
  let when = $state<number | null>(null);
  let over = $state<{ q: number; row: string } | null>(null);

  function choose(t: string | null, q: number | null) {
    const same = theme === t && when === q;
    theme = same ? null : t;
    when = same ? null : q;
    if (!same) tick().then(() => heading?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }
  let heading = $state<HTMLElement>();
  const listed = $derived(videos.filter((m) => (!theme || has(m, theme)) && (when === null || quarter(m) === when)));
  const byYear = $derived([...Map.groupBy(listed, (m) => m.date!.slice(0, 4))]);

  const day = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString('en', { day: 'numeric', month: 'short' });
</script>

{#snippet strip(id: string | null, name: string, bars: { q: number; height: number; label: string; note: string }[])}
  <div class={['strip', { on: theme === id && (id !== null || when !== null) }]}>
    <button class="name" onclick={() => choose(id, null)} aria-pressed={theme === id && when === null}>{name}</button>
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="none" role="group" aria-label="{name}, by quarter" onpointerleave={() => (over = null)}>
      {#each years as y (y)}<line x1={(y - first) * step} x2={(y - first) * step} y1="0" y2={H} />{/each}
      {#each bars as b, i (b.q)}
        <g
          role="button" tabindex={b.height ? 0 : -1} aria-label={b.label}
          onclick={() => b.height && choose(id, b.q)}
          onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), choose(id, b.q))}
          onpointerenter={() => (over = { q: b.q, row: name })} onfocus={() => (over = { q: b.q, row: name })} onblur={() => (over = null)}
        >
          <rect class="hit" x={i * step} width={step} y="0" height={H} />
          <rect class={['bar', { all: id === null, dim: when !== null && !(when === b.q && theme === id) }]} x={i * step + 1} width={step - 2} y={H - b.height * (H - 2)} height={b.height * (H - 2)} />
        </g>
      {/each}
    </svg>
    <span class="tip" aria-hidden="true">{over?.row === name ? bars.find((b) => b.q === over!.q)?.note : ''}</span>
  </div>
{/snippet}

<section>
  <h2>Suzanne Chang over time</h2>
  <p>
    {videos.length} videos since {videos[0]!.date!.slice(0, 4)}. Each bar is one quarter of a year, and its height is the part of
    that quarter's videos with the theme in their title. Themes that came up earlier are higher in the list, and quarters with fewer than {FEW} videos show no themes. Choose a theme or a bar to list its videos.
  </p>

  <div class="chart">
    {@render strip(null, 'All videos', quarters.map((q) => {
      const n = byQuarter.get(q)?.length ?? 0;
      return { q, height: n / most, label: `${n} videos, ${quarterName(q)}`, note: `${n} videos, ${quarterShort(q)}` };
    }))}
    {#each rows as r (r.id)}
      {@render strip(r.id, r.name, r.bars.map((b) => ({
        q: b.q, height: b.share / top, label: `${r.name}: ${b.n} of ${b.of} videos, ${quarterName(b.q)}`, note: `${b.n} of ${b.of}, ${quarterShort(b.q)}`,
      })))}
    {/each}
    <div class="strip axis" aria-hidden="true">
      <span></span>
      <div class="years">{#each years as y (y)}<span style:left="{((y - first) / span) * 100}%">{y / 4}</span>{/each}</div>
      <span></span>
    </div>
  </div>

  <h3 bind:this={heading}>
    {theme || when !== null ? `${theme ? themes.get(theme) : 'All videos'}${when !== null ? `, ${quarterName(when)}` : ''}: ${listed.length}` : 'Every video, in order'}
    {#if theme || when !== null}<button class="clear" onclick={() => ((theme = null), (when = null))}>Show all</button>{/if}
  </h3>
  {#each byYear as [year, items] (year)}
    <details open={theme !== null || when !== null}>
      <summary>{year} <span class="muted">{items.length} {items.length === 1 ? 'video' : 'videos'}</span></summary>
      <ol>
        {#each items as m (m.id)}
          <li>
            <span class="muted">{day(m.date!)}</span>
            <div><ExternalLink href={m.url}>{m.title}</ExternalLink><span class="muted tags">{m.themes.map((t) => themes.get(t.theme)).join(', ')}</span></div>
          </li>
        {/each}
      </ol>
    </details>
  {/each}

  {#if quotes.length}
    <h3>In Suzanne's words</h3>
    {#each quotes as q (q.id)}
      <blockquote>{q.text} <footer>{q.work ?? ''}{q.date ? `, ${q.date.slice(0, 4)}` : ''} <ExternalLink href={q.source}>source</ExternalLink></footer></blockquote>
    {/each}
  {/if}
</section>

<style>
  section { max-width: 62rem; }
  h2 { margin: 0 0 0.5rem; font-size: 1.8rem; }
  h3 { margin: 2rem 0 0.5rem; scroll-margin-bottom: 14rem; }
  section > p { max-width: 46rem; margin: 0 0 1rem; }
  .strip { display: grid; grid-template-columns: 12.5rem minmax(0, 1fr) 13rem; gap: 0.8rem; align-items: end; padding-top: 0.25rem; }
  button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
  .name { text-align: right; font-size: 0.88rem; line-height: 1.2; }
  .name:hover, .on .name { color: var(--accent); }
  .on .name { font-weight: 600; }
  svg { display: block; width: 100%; height: 26px; border-bottom: 1px solid var(--line); overflow: visible; }
  line { stroke: var(--line); vector-effect: non-scaling-stroke; }
  .hit { fill: transparent; }
  .bar { fill: var(--accent); }
  .bar.all { fill: var(--muted); }
  .bar.dim { opacity: 0.35; }
  g { cursor: pointer; }
  g:hover .hit { fill: var(--line); }
  g:focus-visible { outline: none; }
  g:focus-visible .hit { fill: var(--line); stroke: var(--accent); vector-effect: non-scaling-stroke; }
  .tip { color: var(--muted); font-size: 0.8rem; white-space: nowrap; }
  .years { position: relative; height: 1.4rem; color: var(--muted); font-size: 0.82rem; }
  .years span { position: absolute; }
  blockquote { max-width: 46rem; margin: 0.5rem 0 0.9rem; font: 1.08rem/1.45 Georgia, 'Times New Roman', serif; }
  blockquote footer { font: 0.82rem/1.4 system-ui, sans-serif; color: var(--muted); }
  .clear { margin-left: 0.8rem; color: var(--accent); text-decoration: underline; font-weight: 400; font-size: 0.88rem; }
  summary { padding: 0.35rem 0; cursor: pointer; }
  ol { margin: 0 0 1rem; padding: 0; list-style: none; }
  li { display: grid; grid-template-columns: 4rem 1fr; margin: 0.45rem 0; }
  .muted { color: var(--muted); font-size: 0.85rem; }
  .tags { display: block; }
  @media (max-width: 45rem) {
    .strip { grid-template-columns: 7rem minmax(0, 1fr); }
    .tip { display: none; }
  }
</style>
