/** How strongly people are tied to each other: what decides who stands beside whom. */
import type { Dataset } from '../lib/data';
import { drawn, groupOf } from '../lib/streams';

export interface Bond {
  a: string;
  b: string;
  /** From 0 to 1; a teacher and their student have the strongest. */
  pull: number;
}

/** Works two people are credited on together, by their ids in order: the same rule as `appearances` in pipeline/build.py. */
export function sharedWorks(data: Dataset) {
  const count = new Map<string, number>();
  for (const m of data.media) {
    const ids = [...new Set(m.people.filter((c) => ['speaker', 'host', 'guest'].includes(c.role)).map((c) => c.person))].sort();
    ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => count.set(`${a} ${b}`, (count.get(`${a} ${b}`) ?? 0) + 1)));
  }
  return (a: string, b: string) => count.get([a, b].sort().join(' ')) ?? 0;
}

export function bonds(data: Dataset): Bond[] {
  const shared = sharedWorks(data);
  return drawn(data.relations).map((r) => {
    const group = groupOf(r);
    const pull =
      group === 'teacher' ? 1
      : group === 'time' ? 0.6
      : r.type === 'close_friend' ? 0.5
      : group === 'company' ? Math.min(0.6, 0.15 + 0.15 * Math.log2(Math.max(1, shared(r.from, r.to))))
      : 0.2;
    return { a: r.from, b: r.to, pull };
  });
}
