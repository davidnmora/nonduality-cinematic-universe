/** How a link between two people is drawn. */
import type { Point } from './layout';
import { groupOf, type Tie } from './streams';

// Links bow a little, so that two between the same people can both be seen.
export function curve(r: Tie, a: Point, b: Point) {
  const bow = { teacher: 0.08, time: 0.08, influence: 0.14, lineage: 0.02, company: -0.1 }[groupOf(r)] ?? 0;
  const [mx, my] = [(a.x + b.x) / 2 - (b.y - a.y) * bow, (a.y + b.y) / 2 + (b.x - a.x) * bow];
  const group = groupOf(r);
  if (group !== 'teacher' && group !== 'time') return `M${a.x},${a.y}Q${mx},${my} ${b.x},${b.y}`;
  // A ribbon to be filled, pointing from teacher (b, thin) to student (a, thick), and much wider for someone's own teacher than for time spent.
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const [nx, ny] = [-(b.y - a.y) / long, (b.x - a.x) / long];
  const side = (p: Point, half: number) => `${p.x + nx * half},${p.y + ny * half}`;
  const m = { x: mx, y: my };
  const [thin, mid, wide] = group === 'teacher' ? [0.5, 2, 4.2] : [0.3, 0.7, 1.3];
  const ribbon = `M${side(a, wide)}Q${side(m, mid)} ${side(b, thin)}L${side(b, -thin)}Q${side(m, -mid)} ${side(a, -wide)}Z`;
  if (!r.asked) return ribbon;
  // Asked to teach: a diamond halfway, wound the same way as the ribbon so that the two fill as one.
  const c = { x: (a.x + 2 * m.x + b.x) / 4, y: (a.y + 2 * m.y + b.y) / 4 };
  const along = (d: number) => `${c.x + ny * d},${c.y - nx * d}`;
  return `${ribbon}M${along(-7)}L${side(c, 5)}L${along(7)}L${side(c, -5)}Z`;
}
