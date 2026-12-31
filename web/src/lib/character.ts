/** Axes of the character plot, where people sit on them, and the hand corrections made in the browser. */
import { forceCollide, forceSimulation, forceX, forceY } from 'd3-force';
import type { Person, Score, ScoreAxis } from './data';
import { DISC, placedAt, scaleOf, shortName, TICKS, TODAY, xOf, type Point } from './layout';

export type AxisId = ScoreAxis | 'time';

export const AXES: { id: AxisId; low: string; high: string; about: string }[] = [
  { id: 'serious-playful', low: 'Serious', high: 'Playful', about: 'the tone they teach in' },
  { id: 'intellectual-visceral', low: 'Intellectual', high: 'Visceral', about: 'whether they speak to the mind, or to the body and feeling' },
  { id: 'structured-intuitive', low: 'Structured', high: 'Intuitive', about: 'how they guide people: step by step, or by feel' },
  { id: 'traditional-freeform', low: 'Traditional', high: 'Freeform', about: 'what they stand on: a tradition or framework, or little of either' },
  { id: 'time', low: 'Past', high: 'Present', about: 'when they began teaching, or midlife when that is not known' },
];

/** Every value by `person/axis`, from -1 to 1. */
export type Values = Map<string, number>;
export const keyOf = (person: string, axis: AxisId) => `${person}/${axis}`;

// Dated people fill most of the time axis; the living with no known start year share a lane at its end.
const UNDATED = 1;
const timeValue = (year: number) => -1 + (1.75 * (xOf(year) - xOf(-500))) / (TODAY - xOf(-500));
export const TIME_TICKS = [
  ...TICKS.map(({ year }) => ({ value: timeValue(year), label: year < 0 ? `${-year} BCE` : `${year}` })),
  { value: UNDATED, label: 'no start year' },
];

export function valueOf(p: Person, axis: AxisId, values: Values): number | undefined {
  if (axis !== 'time') return values.get(keyOf(p.id, axis));
  const year = placedAt(p);
  return year === null ? UNDATED : timeValue(year);
}

export const SIZE = { width: 1120, height: 860 };
const PAD = { x: 64, y: 56 };
const EDGE = 30; // kept clear of names, for the words at the four ends
const HALF = { x: SIZE.width / 2 - PAD.x, y: SIZE.height / 2 - PAD.y };
export const toX = (v: number) => SIZE.width / 2 + v * HALF.x;
export const toY = (v: number) => SIZE.height / 2 - v * HALF.y;
const clamp = (v: number) => Math.round(Math.min(1, Math.max(-1, v)) * 100) / 100;
export const fromPoint = (p: Point) => ({ x: clamp((p.x - SIZE.width / 2) / HALF.x), y: clamp((SIZE.height / 2 - p.y) / HALF.y) });

export const radius = (p: Person, face: boolean) => (face ? DISC : p.tier === 'full' ? 5.5 : 4) * scaleOf(p);

/** Where to draw everyone: their own spot, nudged only as far as it takes not to cover a neighbour. */
export function spread(people: Person[], x: AxisId, y: AxisId, values: Values, faces: Set<string>): Map<string, Point> {
  const nodes = people.flatMap((p) => {
    const [vx, vy] = [valueOf(p, x, values), valueOf(p, y, values)];
    if (vx === undefined || vy === undefined) return [];
    const [hx, hy] = [toX(vx), toY(vy)];
    return [{ id: p.id, x: hx, y: hy, hx, hy, r: radius(p, faces.has(p.id)) + 2 }];
  });
  type Node = (typeof nodes)[number];
  forceSimulation(nodes)
    .force('x', forceX<Node>((n) => n.hx).strength(0.2))
    .force('y', forceY<Node>((n) => n.hy).strength(0.2))
    .force('apart', forceCollide<Node>((n) => n.r).iterations(3))
    .stop()
    .tick(150);
  return new Map(nodes.map((n) => [n.id, { x: n.x, y: n.y }]));
}

type Box = [left: number, top: number, right: number, bottom: number];
const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

export interface Label {
  dx: number;
  dy: number;
  anchor: 'start' | 'middle' | 'end';
}

/** Names for as many people as fit without covering anyone. The widely known choose first, then the full-depth people;
 * the widely known always get a name, where it covers the least. */
export function labels(people: Person[], at: Map<string, Point>, faces: Set<string>): Map<string, Label> {
  const shown = people.filter((p) => at.has(p.id));
  const taken: { id: string; box: Box; weight: number }[] = shown.map((p) => {
    const { x, y } = at.get(p.id)!;
    const r = radius(p, faces.has(p.id)) + 1;
    return { id: p.id, box: [x - r, y - r, x + r, y + r], weight: p.major ? 20 : 1 };
  });
  const found = new Map<string, Label>();
  for (const p of shown.toSorted((a, b) => Number(b.major) - Number(a.major) || Number(b.tier === 'full') - Number(a.tier === 'full'))) {
    const { x, y } = at.get(p.id)!;
    const r = radius(p, faces.has(p.id));
    const k = scaleOf(p);
    const w = shortName(p).length * (p.tier === 'full' ? 6.7 : 6.1) * k;
    const options: [Label, Box][] = [
      [{ dx: r + 5, dy: 4 * k, anchor: 'start' }, [x + r + 2, y - 8 * k, x + r + 10 + w, y + 8 * k]],
      [{ dx: -r - 5, dy: 4 * k, anchor: 'end' }, [x - r - 10 - w, y - 8 * k, x - r - 2, y + 8 * k]],
      [{ dx: 0, dy: r + 2 + 11 * k, anchor: 'middle' }, [x - w / 2 - 4, y + r + 2, x + w / 2 + 4, y + r + 2 + 15 * k]],
      [{ dx: 0, dy: -r - 6, anchor: 'middle' }, [x - w / 2 - 4, y - r - 3 - 15 * k, x + w / 2 + 4, y - r - 2]],
    ];
    if (p.major) {
      // Corners as well: above or below, running out to one side.
      for (const [dy, top] of [[-r - 6, y - r - 3 - 15 * k], [r + 2 + 11 * k, y + r + 2]]) {
        options.push([{ dx: -r, dy, anchor: 'start' }, [x - r - 4, top, x - r + w + 4, top + 15 * k]]);
        options.push([{ dx: r, dy, anchor: 'end' }, [x + r - w - 4, top, x + r + 4, top + 15 * k]]);
      }
    }
    const costs = options
      .filter(([, b]) => b[0] > EDGE && b[2] < SIZE.width - EDGE && b[1] > EDGE && b[3] < SIZE.height - EDGE)
      .map((option) => ({ option, covers: taken.reduce((sum, o) => sum + (o.id === p.id ? 0 : overlap(option[1], o.box) * o.weight), 0) }));
    const best = costs.reduce<(typeof costs)[number] | null>((a, b) => (a && a.covers <= b.covers ? a : b), null);
    if (!best || (best.covers > 0 && !p.major)) continue;
    const fit = best.option;
    found.set(p.id, fit[0]);
    taken.push({ id: `${p.id}/name`, box: fit[1], weight: 5 });
  }
  return found;
}

const STORE = 'score-corrections';

/** Corrections saved in this browser, less any that the published data has since caught up with. */
export function loadDrafts(scores: Score[]): Record<string, number> {
  const published = new Map(scores.filter((s) => s.set_by === 'corrected').map((s) => [keyOf(s.person, s.axis), s.value]));
  try {
    const saved: Record<string, number> = JSON.parse(localStorage.getItem(STORE) ?? '{}');
    return Object.fromEntries(Object.entries(saved).filter(([k, v]) => published.get(k) !== v));
  } catch {
    return {};
  }
}
export const saveDrafts = (drafts: Record<string, number>) => localStorage.setItem(STORE, JSON.stringify(drafts));

/** The whole of data/overrides/scores.json: corrections already published, then the new ones on top. */
export function overridesFile(scores: Score[], drafts: Record<string, number>): string {
  const all = { ...Object.fromEntries(scores.filter((s) => s.set_by === 'corrected').map((s) => [keyOf(s.person, s.axis), s.value])), ...drafts };
  const rows = Object.keys(all).sort().map((k) => {
    const [person, axis] = k.split('/');
    return [k, { person, axis, value: all[k], set_by: 'corrected' }];
  });
  return JSON.stringify(Object.fromEntries(rows), null, 1) + '\n';
}
