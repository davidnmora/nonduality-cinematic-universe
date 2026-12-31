<script lang="ts">
  import { untrack } from 'svelte';
  import { curve } from './lib/curve';
  import { faceUrl, type Dataset, type Path, type Relation } from './lib/data';
  import { constellation, DISC, GUTTER, inferred, scaleOf, shortName, TICKS, timeline, WIDTH } from './lib/layout';
  import { reveal } from './lib/reveal';
  import { crossings, drawn, groupOf, type StreamId } from './lib/streams';

  interface Props {
    data: Dataset;
    ties: Map<string, Path[]>;
    home: Map<string, StreamId>;
    view: 'constellation' | 'timeline';
    selected: string | null;
    groups: string[];
    showFaces: boolean;
    shown: Set<string>;
    /** Who is highlighted, by the search or the legend; everyone else fades. */
    matching: Set<string> | null;
    /** A search sets the selected person aside; a highlight from the legend does not. */
    searching: boolean;
    /** The person singled out in the search menu. */
    pointed: string | null;
  }
  let { data, ties, home, view, selected, groups, showFaces, shown, matching, searching, pointed }: Props = $props();

  const faces = $derived(new Map(showFaces ? data.faces.map((f) => [f.person, f]) : []));
  const withFace = $derived(new Set(faces.keys()));
  const IMAGE = 58; // px across the whole picture; the face itself is 30% of that

  const free = $derived(constellation(data.people, data.relations, home, withFace));
  const line = $derived(timeline(data.people, home, withFace, shown));
  const layout = $derived(view === 'timeline' ? line : free);

  let hovered = $state<string | null>(null);
  const focus = $derived(hovered ?? [pointed, searching ? null : selected].find((id) => id && shown.has(id)) ?? null);

  const links = $derived(drawn(data.relations).filter((r) => groups.includes(groupOf(r)) && shown.has(r.from) && shown.has(r.to)));
  // When some are hidden, the timeline closes up and the constellation keeps everyone in place.
  const people = $derived(data.people.filter((p) => shown.has(p.id)));
  const near = $derived(
    new Set([focus, ...links.filter((r) => r.from === focus || r.to === focus).flatMap((r) => [r.from, r.to])]),
  );
  const touches = (r: Relation) => r.from === focus || r.to === focus;

  const joins = (r: Relation) => matching !== null && matching.has(r.from) && matching.has(r.to);

  const place = (id: string) => `translate(${layout.at.get(id)!.x}px, ${layout.at.get(id)!.y}px)`;

  // The way out of a stream: along its near edge, then across to where the person is now.
  const steps = $derived(
    people.flatMap((p) =>
      crossings(ties.get(p.id) ?? [], home.get(p.id)!).map((c) => {
        const to = line.at.get(p.id)!;
        const k = scaleOf(p);
        const band = line.bands.find((b) => b.id === c.from)!;
        const below = to.y > band.top;
        const x = Math.max(GUTTER + 4, to.x - 64 * k);
        const y = below ? band.bottom - 5 : band.top + 5;
        return { ...c, id: p.id, d: `M${x - 22},${y}H${x}C${x + 40},${y} ${to.x - 34 * k},${to.y} ${to.x - 6 * k},${to.y}` };
      }),
    ),
  );

  let scroller: HTMLElement;
  $effect(() => {
    const [id] = [selected, view];
    const to = id && untrack(() => (shown.has(id) ? layout.at.get(id) : null));
    if (!to) return;
    const box = scroller.firstElementChild!.getBoundingClientRect();
    const k = box.width / WIDTH;
    reveal(scroller, box.left + to.x * k, box.top + to.y * k);
  });

  function river(b: { top: number; bottom: number; start: number }) {
    const [x, mid] = [Math.max(GUTTER - 8, b.start - 46), (b.top + b.bottom) / 2];
    return `M${x},${mid}C${x + 14},${b.top} ${x + 26},${b.top} ${x + 46},${b.top}H${WIDTH}V${b.bottom}H${x + 46}C${x + 26},${b.bottom} ${x + 14},${b.bottom} ${x},${mid}Z`;
  }
</script>

<div class="scroll" bind:this={scroller}>
  <svg viewBox="0 0 {WIDTH} {layout.height}" class={{ focused: focus !== null || matching }} aria-label="Network of people, {view} layout">
    {#key view}
      <g class="arrive">
        {#if view === 'timeline'}
          {#each line.bands as b (b.id)}
            {#if b.id !== 'open'}<path class="river" d={river(b)} style:fill="var(--{b.id})" />{/if}
          {/each}
          {#each TICKS as t (t.year)}
            <line class="tick" x1={t.x} x2={t.x} y1="20" y2={line.height} />
            <text class="year" x={t.x} y="13">{t.year < 0 ? `${-t.year} BCE` : t.year}</text>
          {/each}
          {#each line.bands as b (b.id)}
            <foreignObject x="0" y={b.top} width={GUTTER - 14} height={b.bottom - b.top}>
              <div class="band">{b.name}</div>
            </foreignObject>
          {/each}
          {#each steps as s (`${s.id}/${s.from}`)}
            <path
              class={['step', { left: s.left, quiet: !s.left && home.get(s.id) !== 'open', lit: s.id === focus, kept: matching?.has(s.id) }]}
              d={s.d}
              style:stroke="var(--{s.from})"
            />
          {/each}
        {/if}
        {#each links as r (r.id)}
          <path class={['link', groupOf(r), view, { lit: touches(r), kept: joins(r), unverified: r.confidence === 'unverified' }]} d={curve(r, layout.at.get(r.from)!, layout.at.get(r.to)!)} style:--c="var(--{home.get(r.to)})" />
        {/each}
      </g>
    {/key}
    {#each people as p (p.id)}
      {const face = $derived(faces.get(p.id))}
      {const name = $derived(view === 'timeline' ? shortName(p) : p.name)}
      {const k = $derived(view === 'timeline' ? scaleOf(p) : 1)}
      {const r = $derived(face ? DISC : p.tier === 'full' ? 5.5 : 4)}
      <a
        href="#{view}{p.id === selected ? '' : `/${p.id}`}"
        onclick={() => (hovered = null)}
        class={['person', p.tier, { near: near.has(p.id) || matching?.has(p.id), selected: p.id === selected, pointed: p.id === pointed }]}
        style:transform={place(p.id)}
        onpointerenter={(e) => e.pointerType === 'mouse' && (hovered = p.id)}
        onpointerleave={() => (hovered = null)}
      >
        <g transform="scale({k})">
          <rect x="-9" y={face ? -DISC : -9} width={name.length * 6.4 + (face ? DISC + 14 : 20)} height={face ? DISC * 2 : 18} />
          <circle {r} style:--c="var(--{home.get(p.id)})" />
          {#if view === 'timeline' && inferred(p)}<circle class="inferred" r={r + 2} style:--c="var(--{home.get(p.id)})" />{/if}
          {#if face}<image href={faceUrl(face)} x={-IMAGE / 2} y={-IMAGE * 0.44} width={IMAGE} height={IMAGE} />{/if}
          <text x={face ? DISC + 5 : 10} y="4">{name}</text>
        </g>
      </a>
    {/each}
    {#if view === 'constellation'}
      {#each free.names as n (n.id)}<text class="cloud arrive" x={n.x} y={n.y}>{n.name}</text>{/each}
    {/if}
  </svg>
</div>

<style>
  .scroll { overflow-x: auto; }
  svg { display: block; width: 100%; min-width: 62rem; height: auto; font-size: 12px; }
  .arrive { animation: arrive 0.5s 0.45s both; }
  @keyframes arrive { from { opacity: 0; } }

  .river { opacity: 0.13; }
  .tick { stroke: var(--line); stroke-width: 1; }
  .year { fill: var(--muted); font-size: 11px; text-anchor: middle; }
  .band {
    display: flex; align-items: center; justify-content: flex-end; height: 100%; text-align: right;
    font: 14px/1.15 Georgia, 'Times New Roman', serif; color: var(--text);
  }
  .cloud { fill: var(--muted); font: italic 16px Georgia, 'Times New Roman', serif; text-anchor: middle; pointer-events: none; }

  .link { fill: none; stroke: var(--muted); stroke-width: 1; opacity: 0.4; }
  .link.timeline { opacity: 0.13; }
  .link.influence { stroke-dasharray: 5 3; }
  .link.lineage { stroke-dasharray: 1 3; }
  .link.company { stroke-width: 0.6; }
  .link:is(.teacher, .time) { fill: var(--c); stroke: none; opacity: 0.8; }
  .link:is(.teacher, .time):where(.timeline) { opacity: 0.45; }
  .link.unverified { opacity: 0.12; }
  .step { fill: none; stroke-width: 1.4; stroke-dasharray: 2 4; opacity: 0.75; }
  .step.left { stroke-width: 2.6; stroke-dasharray: none; opacity: 1; }
  .step.quiet { opacity: 0; }
  .focused .link, .focused .step:not(.quiet) { opacity: 0.06; }
  .focused .link.kept { opacity: 0.6; }
  .focused .step.kept:not(.quiet) { opacity: 0.9; }
  .focused .link.lit { opacity: 0.9; stroke: var(--accent); stroke-width: 1.5; }
  .focused .link:is(.teacher, .time).lit { fill: var(--accent); stroke: none; }
  .focused .step.lit { opacity: 1; }

  .person { transition: transform 0.9s cubic-bezier(0.6, 0, 0.2, 1), opacity 0.15s; text-decoration: none; }
  .person rect { fill: transparent; }
  .person text { fill: var(--text); paint-order: stroke; stroke: var(--bg); stroke-width: 3px; stroke-linejoin: round; }
  .person circle { fill: var(--c); stroke: var(--bg); stroke-width: 1.5; }
  .person circle.inferred { fill: none; stroke: var(--c); stroke-width: 1.3; stroke-dasharray: 2.5 2; }
  .person image { pointer-events: none; }
  .person.full text { font-weight: 600; }
  .focused .person { opacity: 0.22; }
  .focused .person.near { opacity: 1; }
  .person.selected text, .person.pointed text, .person:hover text { fill: var(--accent); }
  @media (prefers-reduced-motion: reduce) {
    .person { transition: none; }
    .arrive { animation: none; }
  }
</style>
