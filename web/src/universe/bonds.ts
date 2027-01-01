/** How strongly people are tied to each other: what decides who stands beside whom. */
import type { Dataset } from '../lib/data';
import { placedAt } from '../lib/layout';
import { drawn, groupOf } from '../lib/streams';

/** The ties that make a lineage: teachers, time spent with them, and descent where those in between are not here. */
export const TAUGHT = ['teacher', 'time', 'lineage'];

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

/** Everyone from the oldest to the newest, and nobody before their own teachers. */
export function generations(data: Dataset): string[] {
  const teachers = Map.groupBy(drawn(data.relations).filter((r) => TAUGHT.includes(groupOf(r))), (r) => r.from);
  const year = new Map(data.people.map((p) => [p.id, placedAt(p)]));
  const order = new Set<string>();
  const waiting = new Set<string>(); // should two ever be each other's teacher
  const add = (id: string) => {
    if (order.has(id) || waiting.has(id)) return;
    waiting.add(id);
    for (const t of (teachers.get(id) ?? []).toSorted((a, b) => year.get(a.to)! - year.get(b.to)!)) add(t.to);
    order.add(id);
  };
  for (const p of data.people.toSorted((a, b) => year.get(a.id)! - year.get(b.id)! || a.id.localeCompare(b.id))) add(p.id);
  return [...order];
}
