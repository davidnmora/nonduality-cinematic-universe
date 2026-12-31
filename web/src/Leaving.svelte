<script lang="ts">
  import ExternalLink from './ExternalLink.svelte';
  import type { Dataset, Path, Person } from './lib/data';
  import { families, STREAMS, stance, streamOf, traditionName } from './lib/streams';

  interface Props {
    data: Dataset;
    ties: Map<string, Path[]>;
    /** Who matches the search; everyone else fades. */
    matching: Set<string> | null;
    /** The person singled out in the search menu. */
    pointed: string | null;
  }
  let { data, ties, matching, pointed }: Props = $props();

  /** Classes for a name or entry about these people. */
  const mark = (...ids: string[]) => ({
    dim: matching && !ids.some((id) => matching.has(id) || id === pointed),
    pointed: pointed && ids.includes(pointed),
  });

  const of = (p: Person) => ties.get(p.id) ?? [];
  const byStance = $derived(Map.groupBy(data.people, (p) => stance(of(p))));
  const count = (s: 'left' | 'outside' | 'within' | 'unknown') => byStance.get(s)?.length ?? 0;

  /** What someone teaches from now, when a source says. */
  function now(p: Person) {
    const teach = p.died === null ? 'teaches' : 'taught';
    if (of(p).some((t) => t.tie === 'teaches_outside' && t.tradition === 'any')) return `, and ${teach} outside any tradition`;
    const within = of(p).filter((t) => t.tie === 'teaches_in' && !of(p).some((x) => x.tie === 'left' && x.tradition === t.tradition)).map((t) => traditionName(t.tradition));
    return within.length ? `, and ${teach} within ${within.join(' and ')}` : '';
  }

  const breaks = $derived(
    data.people
      .flatMap((p) => of(p).filter((t) => t.tie === 'left').map((t) => ({ p, t })))
      .sort((a, b) => (a.t.year ?? 9999) - (b.t.year ?? 9999) || a.p.name.localeCompare(b.p.name)),
  );

  const formed = (p: Person) =>
    new Set(of(p).filter((t) => t.tie === 'raised_in' || t.tie === 'trained_in' || t.tie === 'left').map((t) => t.tradition));
  const table = $derived(
    STREAMS.flatMap((s) => {
      const people = data.people.filter((p) => [...formed(p)].some((t) => t !== 'any' && streamOf(t) === s.id));
      if (!people.length) return [];
      const left = people.filter((p) => of(p).some((t) => t.tie === 'left' && streamOf(t.tradition) === s.id));
      const outside = people.filter((p) => !left.includes(p) && of(p).some((t) => t.tie === 'teaches_outside' && (t.tradition === 'any' || streamOf(t.tradition) === s.id)));
      const rest = people.filter((p) => !left.includes(p) && !outside.includes(p));
      return [{ id: s.id, name: s.id === 'open' ? 'Others, such as Theosophy' : s.name, groups: [left, outside, rest] }];
    }),
  );

  const pairs = $derived(families(data, ties));
  const share = (teacherOut: boolean) => {
    const mine = pairs.filter((x) => x.teacherOut === teacherOut);
    return { all: mine.length, out: mine.filter((x) => x.studentOut) };
  };
  const outTeachers = $derived(share(true));
  const inTeachers = $derived(share(false));
</script>

{#snippet who(people: Person[])}
  {#each people as p, i (p.id)}{i ? ', ' : ''}<a href="#leaving/{p.id}" class={mark(p.id)}>{p.name}</a>{:else}<span class="muted">none on record</span>{/each}
{/snippet}

<section>
  <h2>Leaving the tradition</h2>
  <p>
    Many people here were formed by a tradition and then stepped out of it. Of {data.people.length} people,
    <strong>{count('left')}</strong> have a break on record, another <strong>{count('outside')}</strong> say they teach outside
    their tradition or outside all of them, and <strong>{count('within')}</strong> teach within one. For the other {count('unknown')} no source says.
    A break is listed only when the person or a standard reference says so.
  </p>

  <h3>Who left, and what they teach from now</h3>
  <ul class="breaks">
    {#each breaks as { p, t } (t.id)}
      <li class={mark(p.id)}>
        <span class="year">{t.year ?? ''}</span>
        <div>
          <a href="#leaving/{p.id}">{p.name}</a> left {traditionName(t.tradition)}{now(p)}.
          <blockquote>{t.evidence} <ExternalLink quiet href={t.source}>source</ExternalLink></blockquote>
        </div>
      </li>
    {/each}
  </ul>

  <h3>Where people came from</h3>
  <div class="scroll">
    <table>
      <thead>
        <tr><th>Formed by</th><th>Left it</th><th>No break on record, but teach outside it</th><th>Others formed by it</th></tr>
      </thead>
      <tbody>
        {#each table as row (row.id)}
          <tr>
            <th><span class="dot" style:background="var(--{row.id})"></span>{row.name}</th>
            {#each row.groups as people, i (i)}<td>{@render who(people)}</td>{/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <h3>Does leaving run in families?</h3>
  <p>
    This compares {pairs.length} pairs of teacher and direct student where both sides are on record. “Stepped out” means a
    break, or teaching outside the tradition.
  </p>
  <ul>
    <li>
      When the teacher had stepped out, so did the student in <strong>{outTeachers.out.length} of {outTeachers.all}</strong> pairs{#if outTeachers.out.length}:
        {#each outTeachers.out as x, i (i)}{i ? '; ' : ' '}<span class={mark(x.teacher.id, x.student.id)}>{x.teacher.name} → {x.student.name}</span>{/each}{/if}.
    </li>
    <li>
      When the teacher taught within a tradition, the student stepped out in <strong>{inTeachers.out.length} of {inTeachers.all}</strong> pairs{#if inTeachers.out.length}:
        {#each inTeachers.out as x, i (i)}{i ? '; ' : ' '}<span class={mark(x.teacher.id, x.student.id)}>{x.teacher.name} → {x.student.name}</span>{/each}{/if}.
    </li>
  </ul>
  <p class="muted">These are few pairs, chosen by what this map covers, and someone with several teachers counts once for each. Read them as stories and not as a rate.</p>
</section>

<style>
  section { max-width: 60rem; }
  h2 { margin: 0 0 0.5rem; font-size: 1.8rem; }
  h3 { margin: 2rem 0 0.5rem; }
  .breaks { padding: 0; list-style: none; }
  .breaks li { display: grid; grid-template-columns: 3rem 1fr; margin: 0.8rem 0; }
  .year, .muted { color: var(--muted); }
  blockquote { margin: 0.1rem 0 0; color: var(--muted); font-size: 0.9rem; }
  .dim { opacity: 0.25; }
  a.pointed, span.pointed, li.pointed a:first-child { background: color-mix(in oklab, var(--accent) 22%, transparent); border-radius: 3px; }
  .scroll { overflow-x: auto; }
  table { border-collapse: collapse; min-width: 44rem; font-size: 0.92rem; }
  th, td { padding: 0.6rem 1rem 0.6rem 0; border-top: 1px solid var(--line); text-align: left; vertical-align: top; }
  thead th { border: 0; color: var(--muted); font-weight: 400; vertical-align: bottom; }
  tbody th { width: 11rem; }
  .dot { display: inline-block; width: 0.6rem; height: 0.6rem; margin-right: 0.5rem; border-radius: 50%; }
</style>
