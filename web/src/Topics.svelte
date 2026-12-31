<script lang="ts">
  import { flip } from 'svelte/animate';
  import { cubicInOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import Face from './Face.svelte';
  import type { Dataset } from './lib/data';
  import { reveal } from './lib/reveal';
  import type { StreamId } from './lib/streams';
  import { ENOUGH, groups, share, table } from './lib/topics';

  interface Props {
    data: Dataset;
    home: Map<string, StreamId>;
    shown: Set<string>;
    /** Who matches the search; everyone else fades. */
    matching: Set<string> | null;
    /** The person singled out in the search menu. */
    pointed: string | null;
    person: string | null;
    /** The theme whose works the panel lists. */
    theme: string | null;
    /** The theme the rows are sorted by. */
    sorted: string | null;
  }
  let { data, home, shown, matching, pointed, person, theme, sorted }: Props = $props();

  const people = $derived(new Map(data.people.map((p) => [p.id, p])));
  const faces = $derived(new Map(data.faces.map((f) => [f.person, f])));
  const themes = $derived(new Map(data.themes.map((t) => [t.id, t])));
  const cols = $derived(groups(data.themes));
  const rows = $derived(
    table(data.media)
      .filter((r) => shown.has(r.person))
      .sort((a, b) => (sorted ? share(b, sorted) - share(a, sorted) : 0) || people.get(a.person)!.name.localeCompare(people.get(b.person)!.name)),
  );

  // The one singled out, or else the best match that has a row, is scrolled to.
  let body: HTMLElement;
  const target = $derived([pointed, ...(matching ?? [])].find((id) => rows.some((r) => r.person === id)) ?? null);
  $effect(() => {
    if (!target || !matching) return;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    body.querySelector(`[data-person="${target}"]`)?.scrollIntoView({ block: 'nearest', behavior });
  });

  // Where the whole table fits, it needs no sideways scroller, so its head can stay in view while the page scrolls.
  let scroller: HTMLElement;
  let fits = $state(false);
  $effect(() => {
    const measure = () => (fits = scroller.scrollWidth <= scroller.clientWidth);
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    observer.observe(body);
    return () => observer.disconnect();
  });

  // On a phone most themes are off to the side, so the chosen one is brought in. With the head always in view, the top rows are.
  $effect(() => {
    const head = theme && scroller.querySelector(`[data-theme="${theme}"]`)?.getBoundingClientRect();
    if (!head) return;
    if (scroller.scrollWidth > scroller.clientWidth) {
      reveal(scroller, head.left + head.width / 2, head.bottom, body.querySelector('th')?.clientWidth);
      return;
    }
    const above = scroller.getBoundingClientRect().top - (document.querySelector('.bar')?.clientHeight ?? 0);
    if (above < 0) window.scrollBy({ top: above, behavior: prefersReducedMotion.current ? 'auto' : 'smooth' });
  });

  /** The square or theme name under the cursor or keyboard focus, and where its tooltip goes. */
  let hot = $state<{ person: string | null; theme: string; x: number; y: number; below: boolean } | null>(null);
  const hotRow = $derived(hot?.person ? rows.find((r) => r.person === hot!.person) : undefined);

  function point(target: EventTarget | null) {
    const el = target instanceof Element ? target.closest<HTMLElement>('a[data-tip]') : null;
    if (!el) return (hot = null);
    const id = el.dataset.tip!;
    const who = el.closest<HTMLElement>('tr')!.dataset.person ?? null;
    if (hot?.theme === id && hot.person === who) return;
    const box = el.getBoundingClientRect();
    const HALF = 150; // half the tooltip's width, with a margin
    const below = box.top < 220;
    hot = {
      person: who,
      theme: id,
      x: Math.max(HALF, Math.min(document.documentElement.clientWidth - HALF, box.left + box.width / 2)),
      y: below ? box.bottom + 8 : box.top - 8,
      below,
    };
  }

  // Browsers also report a move when the page moves under a still cursor, as when the rows are sorted; only real moves count.
  let last = '';
  function move(e: PointerEvent) {
    const at = `${e.clientX},${e.clientY}`;
    if (e.pointerType === 'touch' || at === last) return;
    last = at;
    point(e.target);
  }
  function focus(e: FocusEvent) {
    if ((e.target as Element).matches(':focus-visible')) point(e.target);
  }

  const pct = (n: number) => `${Math.round(n * 100)}%`;
  // Half of someone's works on one theme is about the most there is, so the strongest colour stands for that or more.
  const depth = (n: number) => `${Math.round(12 + 88 * Math.min(1, n / 0.5))}%`;
</script>

<svelte:window onclick={() => (hot = null)} onscrollcapture={() => (hot = null)} onkeydown={(e) => e.key === 'Escape' && (hot = null)} />

<section>
  <h2>Who speaks to what</h2>
  <p>
    The stronger a square, the larger the part of someone's videos, books and posts on that theme. {sorted ? 'Those who dwell on the chosen theme most come first; those with nothing on it are grayed out.' : 'Choose a theme or a square to sort by that theme.'}
    Shown are the {rows.length} people with {ENOUGH} or more tagged works.
  </p>
  <p class="key" aria-hidden="true">
    {#each [0.05, 0.15, 0.25, 0.35, 0.5] as n (n)}<span><i style:--d={depth(n)}></i>{pct(n)}{n === 0.5 ? ' or more' : ''}</span>{/each}
  </p>
  <label class="jump">
    Theme
    <select value={sorted ?? ''} onchange={(e) => (location.hash = `topics/-/${e.currentTarget.value}`)}>
      <option value="" disabled hidden>Choose one</option>
      {#each cols as g (g.id)}
        <optgroup label={g.name}>{#each g.themes as t (t.id)}<option value={t.id}>{t.name}</option>{/each}</optgroup>
      {/each}
    </select>
  </label>
  <div class={['scroll', { fits }]} bind:this={scroller}>
    <!-- The handlers only show the tooltip; the links inside do the work. -->
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <table onpointermove={move} onpointerleave={() => (hot = null)} onfocusin={focus} onfocusout={() => (hot = null)}>
      <thead>
        <tr>
          <td></td>
          {#each cols as g (g.id)}<th colspan={g.themes.length} scope="colgroup" class="group"><span>{g.name}</span></th>{/each}
          <td class="lean"></td>
        </tr>
        <tr>
          <td></td>
          {#each cols as g (g.id)}
            {#each g.themes as t, i (t.id)}
              <th scope="col" data-theme={t.id} class={['theme', { first: i === 0, on: t.id === sorted, hot: t.id === hot?.theme }]}><a href="#topics/-/{t.id}" data-tip={t.id}>{t.name}</a></th>
            {/each}
          {/each}
          <td class="lean"></td>
        </tr>
      </thead>
      <tbody bind:this={body}>
        {#each rows as r (r.person)}
          <tr data-person={r.person} animate:flip={{ duration: prefersReducedMotion.current ? 0 : 700, easing: cubicInOut }} class={{ on: r.person === (pointed ?? person), none: sorted && !r.counts.has(sorted), dim: matching && r.person !== pointed && !matching.has(r.person) }}>
            {const p = $derived(people.get(r.person)!)}
            {const face = $derived(faces.get(r.person))}
            <th scope="row" class={{ hot: r.person === hot?.person }}>
              <a href="#topics/{p.id}" class={p.tier}>
                <span class="pic">{#if face}<Face {face} width={18} />{:else}<i style:background="var(--{home.get(p.id)})"></i>{/if}</span>
                {p.name}
              </a>
            </th>
            {#each cols as g (g.id)}
              {#each g.themes as t, i (t.id)}
                {const n = $derived(r.counts.get(t.id) ?? 0)}
                <td class={{ first: i === 0, on: t.id === sorted }}>
                  {#if n}
                    {const label = $derived(`${p.name} on ${t.name}: ${n} of ${r.works} works, ${pct(n / r.works)}`)}
                    <a href="#topics/{p.id}/{t.id}" class={['cell', { picked: r.person === person && t.id === theme }]} style:--d={depth(n / r.works)} data-tip={t.id} aria-label={label}></a>
                  {/if}
                </td>
              {/each}
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  {#if hot}
    {const t = $derived(themes.get(hot.theme)!)}
    <div class={['tip', { below: hot.below }]} style:left="{hot.x}px" style:top="{hot.y}px" aria-hidden="true">
      {#if hotRow}
        {const n = $derived(hotRow.counts.get(t.id) ?? 0)}
        <strong>{people.get(hotRow.person)!.name} on {t.name}</strong>
        <span>{pct(n / hotRow.works)} of their tagged works ({n} of {hotRow.works}).</span>
        <em>{t.id === sorted ? 'Click to list these works' : 'Click to sort by this theme and list these works'}</em>
      {:else}
        <strong>{t.name}</strong>
        <span>{t.description}</span>
        <em>{t.id !== sorted ? 'Click to sort by this theme' : t.id === theme && !person ? 'Sorted by this theme' : 'Click to list the works on this theme'}</em>
      {/if}
    </div>
  {/if}
</section>

<style>
  h2 { margin: 0 0 0.5rem; font-size: 1.8rem; }
  p { max-width: 46rem; margin: 0 0 0.8rem; }
  .key { display: flex; flex-wrap: wrap; gap: 0.3rem 1rem; color: var(--muted); font-size: 0.85rem; }
  .key span { display: flex; align-items: center; gap: 0.35rem; }
  .key i, .cell { background: color-mix(in oklab, var(--accent) var(--d), var(--bg)); border-radius: 3px; }
  .key i { width: 0.95rem; height: 0.95rem; }
  /* The names of the themes lean 32 degrees from upright; --rise is how high they reach and --lean how far to the right. */
  .scroll { --cell: 1.45rem; --rise: 10.2rem; --lean: calc(var(--rise) * tan(32deg)); overflow-x: auto; }
  .fits { overflow: visible; }
  .fits thead { position: sticky; z-index: 3; top: var(--bar); background: var(--bg); }
  /* Without this the browser scrolls along with a row that the sorting moves. */
  table { overflow-anchor: none; border-collapse: collapse; font-size: 0.85rem; }
  th { font-weight: 400; text-align: left; }
  a { color: inherit; text-decoration: none; }
  a:hover { color: var(--accent); }
  .group { padding: 0; vertical-align: bottom; }
  .group span {
    display: block; transform: translateX(var(--lean)); padding: 0 0.3rem 0.15rem 0; border-bottom: 2px solid var(--accent); margin-right: 0.5rem;
    font: 600 1.05rem/1.15 Georgia, 'Times New Roman', serif;
  }
  .lean { min-width: var(--lean); }
  /* A name leans over the cells to its right, which must not catch the pointer. */
  .theme { position: relative; height: var(--rise); padding: 0; pointer-events: none; }
  .theme a {
    pointer-events: auto; position: absolute; bottom: 0; left: calc(100% - var(--cell) / 2); padding: 0 0.35rem; font-size: 0.8rem; line-height: 1.4; white-space: nowrap;
    transform-origin: 0 50%; transform: rotate(-58deg); border-radius: 4px;
  }
  .theme.first::before {
    content: ''; position: absolute; bottom: 0; left: 0; height: calc(var(--rise) / cos(32deg)); border-left: 1px solid var(--line);
    transform-origin: 0 100%; transform: rotate(32deg);
  }
  .theme.on a { color: var(--accent); font-weight: 600; }
  .hot a { color: var(--accent); background: color-mix(in oklab, var(--accent) 20%, var(--bg)); }
  tbody th { position: sticky; left: 0; z-index: 1; padding: 0 0.4rem 0 0; white-space: nowrap; background: var(--bg); }
  tbody th a { display: flex; align-items: center; gap: 0.4rem; padding-right: 0.4rem; border-radius: 4px; }
  .pic { display: grid; flex: none; place-items: center; width: 27px; height: 1.95rem; }
  .pic i { width: 0.6rem; height: 0.6rem; border-radius: 50%; }
  .full { font-weight: 600; }
  tbody tr { scroll-margin: calc(var(--bar) + 4rem) 0 2rem; }
  .fits tbody tr { scroll-margin-top: calc(var(--bar) + var(--rise) + 4rem); }
  /* Nothing on the theme the table is sorted by. */
  .none a { opacity: 0.4; filter: grayscale(1); }
  .none a:hover { opacity: 1; filter: none; }
  .dim a { opacity: 0.2; }
  tr.on th a { color: var(--accent); filter: none; }
  tbody td { width: var(--cell); min-width: var(--cell); height: 2rem; padding: 0 1px; }
  tbody .first { padding-left: calc(0.45rem + 1px); border-left: 1px solid var(--line); }
  .cell { display: block; height: calc(var(--cell) - 2px); }
  .cell:hover, .picked { outline: 2px solid var(--text); outline-offset: 0; }
  .tip {
    position: fixed; z-index: 20; box-sizing: border-box; width: max-content; max-width: 17.5rem; padding: 0.5rem 0.7rem; transform: translate(-50%, -100%);
    font-size: 0.85rem; line-height: 1.35; background: var(--bg); border: 1px solid var(--line); border-radius: 6px; box-shadow: 0 4px 16px rgb(0 0 0 / 0.2);
    pointer-events: none;
  }
  .tip.below { transform: translate(-50%, 0); }
  .tip > * { display: block; }
  .tip span { margin: 0.15rem 0 0.3rem; }
  .tip em { color: var(--muted); font-style: normal; font-size: 0.8rem; }
  .jump { display: none; }
  @media (max-width: 45rem) {
    .scroll { --cell: 1.9rem; }
    .jump { display: flex; gap: 0.6rem; align-items: center; margin-bottom: 0.8rem; }
    select { flex: 1; min-width: 0; padding: 0.45rem 0.6rem; font: inherit; color: var(--text); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; }
    tbody th { width: 7.8rem; min-width: 7.8rem; padding-right: 0.3rem; font-size: 0.8rem; line-height: 1.15; white-space: normal; }
    tbody th a { gap: 0.25rem; padding-right: 0; }
  }
</style>
