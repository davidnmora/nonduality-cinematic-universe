<script module lang="ts">
  import type { AxisId } from './lib/character';

  // Kept while the page is open, so a look at another tab does not reset the plot.
  const axes = $state<{ x: AxisId; y: AxisId }>({ x: 'traditional-freeform', y: 'serious-playful' });
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import {
    AXES, fromPoint, keyOf, labels, loadDrafts, overridesFile, radius, saveDrafts, SIZE, spread, TIME_TICKS, toX, toY, valueOf,
  } from './lib/character';
  import { curve } from './lib/curve';
  import { faceUrl, type Dataset } from './lib/data';
  import { DISC, inferred, placedAt, scaleOf, shortName, type Point } from './lib/layout';
  import { reveal } from './lib/reveal';
  import { drawn, groupOf, STREAMS, type StreamId } from './lib/streams';

  interface Props {
    data: Dataset;
    home: Map<string, StreamId>;
    selected: string | null;
    showFaces: boolean;
    shown: Set<string>;
    /** Who matches the search; everyone else fades. */
    matching: Set<string> | null;
    /** The person singled out in the search menu. */
    pointed: string | null;
  }
  let { data, home, selected, showFaces, shown, matching, pointed }: Props = $props();

  const IMAGE = 58; // as in the network, before scaling
  const STEP = 0.05;

  let editing = $state(false);
  let fullOnly = $state(false);
  // Read once: from here on this component owns the corrections.
  // svelte-ignore state_referenced_locally
  let drafts = $state.raw(loadDrafts(data.scores));
  let drag = $state.raw<{ id: string; at: Point; moved: boolean } | null>(null);
  let hovered = $state<string | null>(null);
  let svg: SVGSVGElement;
  let scroller: HTMLElement;
  // Where the drawing is wider than the screen, start in the middle, with the names of the axes in view.
  $effect(() => {
    scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2;
  });
  $effect(() => {
    const id = selected;
    const to = id && untrack(() => at.get(id));
    if (!to) return;
    const box = svg.getBoundingClientRect();
    const k = box.width / SIZE.width;
    reveal(scroller, box.left + to.x * k, box.top + to.y * k);
  });

  const xAxis = $derived(AXES.find((a) => a.id === axes.x)!);
  const yAxis = $derived(AXES.find((a) => a.id === axes.y)!);

  const values = $derived(new Map([...data.scores.map((s) => [keyOf(s.person, s.axis), s.value] as const), ...Object.entries(drafts)]));
  const faces = $derived(new Map(showFaces ? data.faces.map((f) => [f.person, f]) : []));
  const withFace = $derived(new Set(faces.keys()));
  const people = $derived(data.people.filter((p) => shown.has(p.id) && (!fullOnly || p.tier === 'full')));
  const at = $derived(spread(people, axes.x, axes.y, values, withFace));
  const usual = $derived(labels(people, at, withFace));
  // The widely known are drawn last, on top.
  const placed = $derived(people.filter((p) => at.has(p.id)).sort((a, b) => Number(a.major) - Number(b.major)));
  const missing = $derived(people.filter((p) => !at.has(p.id)));
  const focused = $derived(placed.find((p) => p.id === (drag?.id ?? hovered ?? pointed ?? (matching ? null : selected))));
  const focus = $derived(focused?.id ?? null);
  // Lines from the person in focus to those they are connected to, where both are drawn.
  const links = $derived(drawn(data.relations).filter((r) => (r.from === focus || r.to === focus) && at.has(r.from) && at.has(r.to)));
  const near = $derived(new Set(focus ? [focus, ...links.flatMap((r) => [r.from, r.to])] : []));
  // Every match and connection gets a name, placed as if the others were not there.
  const called = $derived(new Set([...(matching ?? []), ...near]));
  const named = $derived(labels(people.filter((p) => called.has(p.id)), at, withFace));
  const ABOVE = { dx: 0, dy: -DISC - 8, anchor: 'middle' } as const;
  const nameOf = (id: string) => (called.has(id) ? (named.get(id) ?? ABOVE) : usual.get(id));
  /** How far someone steps back: away from the person in focus and their connections, further when a search leaves them out. */
  const fade = (id: string) =>
    near.has(id) ? {} : matching ? { dim: !matching.has(id) } : { faded: focus !== null };
  const changes = $derived(Object.keys(drafts).length);

  const spot = (id: string) => (drag?.id === id && drag.moved ? drag.at : at.get(id)!);

  function pick(which: 'x' | 'y', id: AxisId) {
    // Choosing the axis already used on the other side swaps the two.
    const other = which === 'x' ? 'y' : 'x';
    if (axes[other] === id) axes[other] = axes[which];
    axes[which] = id;
  }

  function place(id: string, to: { x: number; y: number }) {
    const next = { ...drafts };
    if (axes.x !== 'time') next[keyOf(id, axes.x)] = to.x;
    if (axes.y !== 'time') next[keyOf(id, axes.y)] = to.y;
    drafts = next;
    saveDrafts(next);
  }

  /** The pointer's place in the drawing; a time axis cannot be dragged along. */
  function pointer(e: PointerEvent, id: string): Point {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
    const was = at.get(id)!;
    const inside = fromPoint(p);
    return { x: axes.x === 'time' ? was.x : toX(inside.x), y: axes.y === 'time' ? was.y : toY(inside.y) };
  }

  function grab(e: PointerEvent & { currentTarget: Element }, id: string) {
    if (!editing || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag = { id, at: at.get(id)!, moved: false };
  }
  function move(e: PointerEvent, id: string) {
    if (drag?.id !== id) return;
    const to = pointer(e, id);
    drag = { id, at: to, moved: drag.moved || Math.hypot(to.x - drag.at.x, to.y - drag.at.y) > 3 };
  }
  let justDragged = false;
  function drop() {
    if (drag?.moved) {
      place(drag.id, fromPoint(drag.at));
      justDragged = true;
      setTimeout(() => (justDragged = false)); // the click that ends a drag comes before this
    }
    drag = null;
  }
  function click(e: MouseEvent) {
    if (justDragged) e.preventDefault();
  }

  const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  function key(e: KeyboardEvent, id: string) {
    const step = ARROWS[e.key];
    if (!editing || !step) return;
    e.preventDefault();
    const p = data.people.find((x) => x.id === id)!;
    const next = (axis: AxisId, by: number) => Math.round(Math.min(1, Math.max(-1, valueOf(p, axis, values)! + by * STEP)) * 100) / 100;
    place(id, { x: next(axes.x, step[0]), y: next(axes.y, step[1]) });
  }

  function add(e: Event & { currentTarget: HTMLSelectElement }) {
    const id = e.currentTarget.value;
    e.currentTarget.value = '';
    if (id) place(id, { x: values.get(keyOf(id, axes.x)) ?? 0, y: values.get(keyOf(id, axes.y)) ?? 0 });
  }

  function download() {
    const url = URL.createObjectURL(new Blob([overridesFile(data.scores, drafts)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'scores.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function discard() {
    drafts = {};
    saveDrafts({});
  }

  /** In words, for screen readers. */
  function describe(id: string) {
    const p = data.people.find((x) => x.id === id)!;
    const say = (a: typeof xAxis) => {
      if (a.id === 'time') return `around ${placedAt(p)}`;
      const v = valueOf(p, a.id, values)!;
      if (Math.abs(v) < 0.15) return `between ${a.low.toLowerCase()} and ${a.high.toLowerCase()}`;
      return `${Math.abs(v) > 0.6 ? 'very' : 'fairly'} ${(v < 0 ? a.low : a.high).toLowerCase()}`;
    };
    return `${p.name}: ${say(xAxis)}, ${say(yAxis)}`;
  }
</script>

{#snippet chooser(which: 'x' | 'y', label: string)}
  <label>
    {label}
    <select bind:value={() => axes[which], (id) => pick(which, id)}>
      {#each AXES as a (a.id)}<option value={a.id}>{a.low} to {a.high.toLowerCase()}</option>{/each}
    </select>
  </label>
{/snippet}

<div class="controls">
  {@render chooser('x', 'Across')}
  {@render chooser('y', 'Up')}
  <label><input type="checkbox" bind:checked={fullOnly} /> Only people in full depth</label>
  <label><input type="checkbox" bind:checked={editing} /> Move people</label>
</div>

{#if editing}
  <div class="controls edit">
    <span>Drag anyone, or use the arrow keys. Changes stay in this browser until you export them.</span>
    {#if missing.length}
      <label>
        Add
        <select onchange={add}>
          <option value="">someone not placed yet</option>
          {#each missing as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
        </select>
      </label>
    {/if}
    <button onclick={download} disabled={!changes}>Export {changes} {changes === 1 ? 'correction' : 'corrections'}</button>
    <button onclick={discard} disabled={!changes}>Undo all</button>
  </div>
{/if}

<div class="scroll" bind:this={scroller}>
  <svg bind:this={svg} viewBox="0 0 {SIZE.width} {SIZE.height}" class={{ editing }} role="group" aria-label="People by vibes">
    {#if axes.x === 'time'}
      {#each TIME_TICKS as t (t.label)}
        <line class="tick" x1={toX(t.value)} x2={toX(t.value)} y1="34" y2={SIZE.height - 34} />
        <text class="year" x={toX(t.value)} y={SIZE.height - 20}>{t.label}</text>
      {/each}
    {:else}
      <line class="tick" x1={toX(0)} x2={toX(0)} y1="34" y2={SIZE.height - 34} />
    {/if}
    {#if axes.y === 'time'}
      {#each TIME_TICKS as t (t.label)}
        <line class="tick" x1="34" x2={SIZE.width - 34} y1={toY(t.value)} y2={toY(t.value)} />
        <text class="year" x="4" y={toY(t.value) - 4} style:text-anchor="start">{t.label}</text>
      {/each}
    {:else}
      <line class="tick" x1="34" x2={SIZE.width - 34} y1={toY(0)} y2={toY(0)} />
    {/if}
    <text class="pole" x={SIZE.width / 2} y="20">{yAxis.high}</text>
    <text class="pole" x={SIZE.width / 2} y={SIZE.height - 5}>{yAxis.low}</text>
    <text class="pole" transform="translate(16 {SIZE.height / 2}) rotate(-90)">{xAxis.low}</text>
    <text class="pole" transform="translate({SIZE.width - 16} {SIZE.height / 2}) rotate(90)">{xAxis.high}</text>

    <!-- Drawn afresh when the axes change, so they appear once people have arrived. -->
    {#key `${axes.x} ${axes.y}`}
      <g class="arrive" aria-hidden="true">
        {#each links as r (r.id)}
          <path class={['link', groupOf(r), { unverified: r.confidence === 'unverified' }]} d={curve(r, spot(r.from), spot(r.to))} />
        {/each}
      </g>
    {/key}

    {#each placed as p (p.id)}
      {const face = $derived(faces.get(p.id))}
      {const size = $derived(IMAGE * scaleOf(p))}
      {const guessed = $derived((axes.x === 'time' || axes.y === 'time') && inferred(p))}
      <a
        href="#vibes{p.id === selected ? '' : `/${p.id}`}"
        aria-label={describe(p.id)}
        draggable="false"
        class={['person', p.tier, { dragging: drag?.id === p.id }, fade(p.id)]}
        style:transform="translate({spot(p.id).x}px, {spot(p.id).y}px)"
        onclick={click}
        onkeydown={(e) => key(e, p.id)}
        ondragstart={(e) => e.preventDefault()}
        onpointerdown={(e) => grab(e, p.id)}
        onpointermove={(e) => move(e, p.id)}
        onpointerup={drop}
        onpointercancel={() => (drag = null)}
        onpointerenter={(e) => e.pointerType === 'mouse' && (hovered = p.id)}
        onpointerleave={() => (hovered = null)}
      >
        <circle class="reach" r={Math.max(12, radius(p, !!face))} />
        <circle r={radius(p, !!face)} style:--c="var(--{home.get(p.id)})" />
        {#if guessed}<circle class="inferred" r={radius(p, !!face) + 2} style:--c="var(--{home.get(p.id)})" />{/if}
        {#if face}<image href={faceUrl(face)} x={-size / 2} y={-size * 0.44} width={size} height={size} />{/if}
      </a>
    {/each}
    <!-- Names in a layer of their own, so that no face covers one. -->
    {#each placed as p (p.id)}
      {const name = $derived(nameOf(p.id))}
      {#if name && p.id !== focus}
        <g
          class={['name', p.tier, fade(p.id)]}
          style:font-size="{12 * scaleOf(p)}px"
          style:transform="translate({spot(p.id).x}px, {spot(p.id).y}px)"
          aria-hidden="true"
        >
          <text x={name.dx} y={name.dy} text-anchor={name.anchor}>{shortName(p)}</text>
        </g>
      {/if}
    {/each}

    {#if focused}
      {const point = $derived(spot(focused.id))}
      {const label = $derived(nameOf(focused.id) ?? ABOVE)}
      <text class="focus" x={point.x + label.dx} y={point.y + label.dy} text-anchor={label.anchor} style:font-size="{14 * scaleOf(focused)}px">{shortName(focused)}</text>
    {/if}
  </svg>
</div>

<ul class="legend" aria-label="Colours">
  {#each STREAMS as s (s.id)}<li><span style:background="var(--{s.id})"></span>{s.name}</li>{/each}
</ul>
<p class="note">
  {xAxis.low} to {xAxis.high.toLowerCase()} is {xAxis.about}. {yAxis.low} to {yAxis.high.toLowerCase()} is {yAxis.about}.
  {#if axes.x === 'time' || axes.y === 'time'}A dashed ring means the start year is inferred, for example from a first video or book.{/if}
  {#if missing.length}Not placed, for lack of material to go by: {missing.map((p) => p.name).join(', ')}.{/if}
</p>

<style>
  .controls { display: flex; flex-wrap: wrap; gap: 0.5rem 1.5rem; align-items: center; margin-bottom: 0.75rem; font-size: 0.9rem; }
  .edit { color: var(--muted); }
  label { display: flex; gap: 0.5rem; align-items: center; }
  select, button { padding: 0.3rem 0.6rem; font: inherit; color: var(--text); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; }
  button:disabled { color: var(--muted); }
  .scroll { overflow-x: auto; }
  svg { display: block; width: 100%; min-width: 62rem; height: auto; font-size: 12px; }
  .tick { stroke: var(--line); stroke-width: 1; }
  .year { fill: var(--muted); font-size: 11px; text-anchor: middle; }
  .pole { fill: var(--text); font: 17px Georgia, 'Times New Roman', serif; text-anchor: middle; }

  .person, .name { text-decoration: none; transition: transform 0.7s cubic-bezier(0.6, 0, 0.2, 1), opacity 0.15s; }
  .person.dragging { transition: none; }
  .link { fill: none; stroke: var(--accent); stroke-width: 1.5; opacity: 0.9; pointer-events: none; }
  .link:is(.teacher, .time) { fill: var(--accent); stroke: none; }
  .link.influence { stroke-dasharray: 5 3; }
  .link.lineage { stroke-dasharray: 1 3; }
  .link.unverified { opacity: 0.35; }
  .arrive { animation: arrive 0.3s 0.7s both; }
  @keyframes arrive { from { opacity: 0; } }
  .faded { opacity: 0.22; }
  .dim { opacity: 0.15; }
  .editing .person { cursor: grab; touch-action: none; }
  .editing .person.dragging { cursor: grabbing; }
  .person circle { fill: var(--c); stroke: var(--bg); stroke-width: 1.5; }
  .person circle.reach { fill: transparent; stroke: none; }
  .person circle.inferred { fill: none; stroke: var(--c); stroke-width: 1.3; stroke-dasharray: 2.5 2; }
  .person image { pointer-events: none; }
  .name text, .focus { fill: var(--text); paint-order: stroke; stroke: var(--bg); stroke-width: 3px; stroke-linejoin: round; pointer-events: none; }
  .name.full text { font-weight: 600; }
  .focus { fill: var(--accent); font-weight: 600; }

  .legend { display: flex; flex-wrap: wrap; gap: 0.25rem 1.25rem; margin: 0.75rem 0 0; padding: 0; list-style: none; font-size: 0.88rem; }
  .legend span { display: inline-block; width: 0.65rem; height: 0.65rem; margin-right: 0.4rem; border-radius: 50%; }
  .note { max-width: 60rem; color: var(--muted); font-size: 0.88rem; }
  @media (prefers-reduced-motion: reduce) {
    .person, .name { transition: none; }
    .arrive { animation: none; }
  }
</style>
