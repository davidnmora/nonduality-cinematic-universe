/** How a link between two people is drawn. */
import type { Relation } from './data';
import type { Point } from './layout';
import { groupOf } from './streams';

// Links bow a little, so that two between the same people can both be seen.
export function curve(r: Relation, a: Point, b: Point) {
  const bow = { taught: 0.08, influence: 0.14, lineage: 0.02, company: -0.1 }[groupOf(r)] ?? 0;
  const [mx, my] = [(a.x + b.x) / 2 - (b.y - a.y) * bow, (a.y + b.y) / 2 + (b.x - a.x) * bow];
  if (groupOf(r) !== 'taught') return `M${a.x},${a.y}Q${mx},${my} ${b.x},${b.y}`;
  // Teaching is the closest tie, so it is a ribbon to be filled: wide at the teacher (b), narrow at the student (a).
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const [nx, ny] = [-(b.y - a.y) / long, (b.x - a.x) / long];
  const side = (p: Point, half: number) => `${p.x + nx * half},${p.y + ny * half}`;
  const m = { x: mx, y: my };
  return `M${side(a, 0.4)}Q${side(m, 1.4)} ${side(b, 2.8)}L${side(b, -2.8)}Q${side(m, -1.4)} ${side(a, -0.4)}Z`;
}
