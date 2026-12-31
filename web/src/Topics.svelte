<script lang="ts">
  import type { Dataset } from './lib/data';
  import { reveal } from './lib/reveal';
  import { ENOUGH, groups, share, table } from './lib/topics';

  interface Props {
    data: Dataset;
    shown: Set<string>;
    /** Who matches the search; everyone else fades. */
    matching: Set<string> | null;
    /** The person singled out in the search menu. */
    pointed: string | null;
    person: string | null;
    theme: string | null;
  }
  let { data, shown, matching, pointed, person, theme }: Props = $props();

  const people = $derived(new Map(data.people.map((p) => [p.id, p])));
  const cols = $derived(groups(data.themes));
  const rows = $derived(
    table(data.media)
      .filter((r) => shown.has(r.person))
      .sort((a, b) => (theme ? share(b, theme) - share(a, theme) : 0) || people.get(a.person)!.name.localeCompare(people.get(b.person)!.name)),
  );

  // The one singled out, or else the best match that has a row, is scrolled to.
  let body: HTMLElement;
  const target = $derived([pointed, ...(matching ?? [])].find((id) => rows.some((r) => r.person === id)) ?? null);
  $effect(() => {
    if (!target || !matching) return;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    body.querySelector(`[data-person="${target}"]`)?.scrollIntoView({ block: 'nearest', behavior });
  });

  // On a phone most themes are off to the side, so the chosen one is brought in.
  let scroller: HTMLElement;
  $effect(() => {
    const head = theme && scroller.querySelector(`[data-theme="${theme}"]`)?.getBoundingClientRect();
    if (head) reveal(scroller, head.left + head.width / 2, head.bottom, body.querySelector('th')?.clientWidth);
  });

  const pct = (n: number) => `${Math.round(n * 100)}%`;
  // Half of someone's works on one theme is about the most there is, so the strongest colour stands for that or more.
  const depth = (n: number) => `${Math.round(12 + 88 * Math.min(1, n / 0.5))}%`;
</script>

<section>
  <h2>Who speaks to what</h2>
  <p>
    The stronger a square, the larger the part of someone's videos, books and posts on that theme. {theme ? 'Those who dwell on the chosen theme most come first.' : ''}
    Shown are the {rows.length} people with {ENOUGH} or more tagged works.
  </p>
  <p class="key" aria-hidden="true">
    {#each [0.05, 0.15, 0.25, 0.35, 0.5] as n (n)}<span><i style:--d={depth(n)}></i>{pct(n)}{n === 0.5 ? ' or more' : ''}</span>{/each}
  </p>
  <label class="jump">
    Theme
    <select value={theme ?? ''} onchange={(e) => (location.hash = e.currentTarget.value ? `topics/-/${e.currentTarget.value}` : 'topics')}>
      <option value="">All of them</option>
      {#each cols as g (g.id)}
        <optgroup label={g.name}>{#each g.themes as t (t.id)}<option value={t.id}>{t.name}</option>{/each}</optgroup>
      {/each}
    </select>
  </label>
  <div class="scroll" bind:this={scroller}>
    <table>
      <thead>
        <tr>
          <td></td>
          {#each cols as g (g.id)}<th colspan={g.themes.length} scope="colgroup" class="group">{g.name}</th>{/each}
        </tr>
        <tr>
          <td></td>
          {#each cols as g (g.id)}
            {#each g.themes as t, i (t.id)}
              <th scope="col" data-theme={t.id} class={['theme', { first: i === 0, on: t.id === theme }]}><a href="#topics/-/{t.id}" title={t.description}>{t.name}</a></th>
            {/each}
          {/each}
        </tr>
      </thead>
      <tbody bind:this={body}>
        {#each rows as r (r.person)}
          {const p = $derived(people.get(r.person)!)}
          <tr data-person={r.person} class={{ on: r.person === (pointed ?? person), dim: matching && r.person !== pointed && !matching.has(r.person) }}>
            <th scope="row"><a href="#topics/{p.id}" class={p.tier}>{p.name}</a></th>
            {#each cols as g (g.id)}
              {#each g.themes as t, i (t.id)}
                {const n = $derived(r.counts.get(t.id) ?? 0)}
                <td class={{ first: i === 0, on: t.id === theme }}>
                  {#if n}
                    {const label = $derived(`${p.name} on ${t.name}: ${n} of ${r.works} works, ${pct(n / r.works)}`)}
                    <a href="#topics/{p.id}/{t.id}" class={['cell', { picked: r.person === person && t.id === theme }]} style:--d={depth(n / r.works)} title={label} aria-label={label}></a>
                  {/if}
                </td>
              {/each}
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</section>

<style>
  h2 { margin: 0 0 0.5rem; font-size: 1.8rem; }
  p { max-width: 46rem; margin: 0 0 0.8rem; }
  .key { display: flex; flex-wrap: wrap; gap: 0.3rem 1rem; color: var(--muted); font-size: 0.85rem; }
  .key span { display: flex; align-items: center; gap: 0.35rem; }
  .key i, .cell { background: color-mix(in oklab, var(--accent) var(--d), var(--bg)); border-radius: 3px; }
  .key i { width: 0.95rem; height: 0.95rem; }
  .scroll { overflow-x: auto; }
  table { border-collapse: collapse; font-size: 0.85rem; }
  th { font-weight: 400; text-align: left; }
  a { color: inherit; text-decoration: none; }
  a:hover { color: var(--accent); }
  .group { padding: 0 0.3rem 0.3rem 0.6rem; color: var(--muted); font-size: 0.78rem; vertical-align: bottom; }
  .theme { height: 11.5rem; vertical-align: bottom; padding: 0; }
  .theme a { display: block; writing-mode: vertical-rl; transform: rotate(180deg); margin: 0 auto; padding: 0.4rem 0.1rem; white-space: nowrap; }
  .theme.on a { color: var(--accent); font-weight: 600; }
  tbody th { position: sticky; left: 0; z-index: 1; padding-right: 0.8rem; white-space: nowrap; background: var(--bg); }
  .full { font-weight: 600; }
  tbody tr { scroll-margin: calc(var(--bar) + 4rem) 0 2rem; }
  .dim a { opacity: 0.2; }
  tr.on th a { color: var(--accent); }
  tbody td { width: 1.6rem; min-width: 1.6rem; height: 1.6rem; padding: 1px; }
  .first { padding-left: 0.6rem; }
  .theme.first a { margin-right: 0; }
  .cell { display: block; height: 100%; }
  .cell:hover, .picked { outline: 2px solid var(--text); outline-offset: 0; }
  .jump { display: none; }
  @media (max-width: 45rem) {
    .jump { display: flex; gap: 0.6rem; align-items: center; margin-bottom: 0.8rem; }
    select { flex: 1; min-width: 0; padding: 0.45rem 0.6rem; font: inherit; color: var(--text); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; }
    tbody th { width: 6.5rem; min-width: 6.5rem; padding-right: 0.4rem; font-size: 0.8rem; line-height: 1.15; white-space: normal; }
    tbody td { width: 1.9rem; min-width: 1.9rem; height: 1.9rem; }
  }
</style>
