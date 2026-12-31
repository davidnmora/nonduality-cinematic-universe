/** How a link between two people is drawn. */
import type { Relation } from './data';
import type { Point } from './layout';
import { groupOf } from './streams';

// Links bow a little, so that two between the same people can both be seen.
export function curve(r: Relation, a: Point, b: Point) {
  const bow = { taught: 0.08, influence: 0.14, lineage: 0.02, company: -0.1 }[groupOf(r)] ?? 0;
  const [mx, my] = [(a.x + b.x) / 2 - (b.y - a.y) * bow, (a.y + b.y) / 2 + (b.x - a.x) * bow];
  return `M${a.x},${a.y}Q${mx},${my} ${b.x},${b.y}`;
}
