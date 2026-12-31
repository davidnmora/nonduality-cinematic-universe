/** Positions for the two layouts of the network. Both are the same on every visit. */
import { forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationNodeDatum } from 'd3-force';
import type { Person, Relation } from './data';
import { drawn, groupOf, STREAMS, type StreamId } from './streams';

export interface Point {
  x: number;
  y: number;
}

export interface Band {
  id: StreamId;
  name: string;
  top: number;
  bottom: number;
  start: number;
}

export const WIDTH = 1120;
export const GUTTER = 118;
export const TODAY = 950;
const ROW = 18;
const FACE_ROW = 31;
/** Radius of the disc behind a face; the name starts just past it. */
export const DISC = 12;

type Faces = Set<string>;
/** The name as drawn on the timeline and the character plot: the widely known need no second name in brackets. */
export const shortName = (p: Person) => (p.major ? p.name.replace(/ \(.*\)$/, '') : p.name);

/** Room for the dot or face and the name to its right, at the label size the network uses. */
const labelWidth = (p: Person, faces: Faces, scale = 1, name = p.name) =>
  (name.length * (p.tier === 'full' ? 6.7 : 6.1) + (faces.has(p.id) ? DISC + 14 : 20)) * scale;

/** How much larger the widely known are drawn on the timeline and the character plot, to give the eye a way in. */
export const scaleOf = (p: Person) => (p.major ? 1.45 : 1);

// Time is stretched toward the present, where most of the people are.
const SCALE: [number, number][] = [
  [-500, GUTTER + 10],
  [700, 210],
  [1400, 290],
  [1850, 375],
  [1900, 445],
  [1950, 555],
  [1975, 665],
  [2000, 795],
  [2026, TODAY],
];
export const TICKS = [-500, 700, 1400, 1850, 1900, 1950, 1975, 2000].map((year) => ({ year, x: xOf(year) }));

export function xOf(year: number): number {
  const y = Math.min(2026, Math.max(-500, year));
  const i = Math.max(1, SCALE.findIndex(([end]) => y <= end));
  const [[y0, x0], [y1, x1]] = [SCALE[i - 1], SCALE[i]];
  return x0 + ((y - y0) / (y1 - y0)) * (x1 - x0);
}

/** Rough years for people whose only dates are in `dates_note` alone. */
const ROUGH: Record<string, number> = {
  bodhidharma: 500,
  gaudapada: 550,
  kabir: 1450,
  laozi: -500,
  padmasambhava: 780,
};

/** Whether someone's place rests on clues, such as a first video, rather than on a source that says when they began. */
export const inferred = (p: Person) => p.active_from === null && p.active_from_guess !== undefined;

/** When someone began teaching: on record, or inferred; else midlife, or a rough year. The build checks that everyone has one of these. */
export function placedAt(p: Person): number {
  if (p.active_from !== null) return p.active_from;
  if (p.active_from_guess) return p.active_from_guess.year;
  if (p.born !== null) return Math.min(p.born + 35, p.died ?? 2026);
  if (p.died !== null) return p.died - 20;
  return ROUGH[p.id] ?? 2026;
}

/** Only those in `shown` get a place, but each stream still begins where its first person of all does. */
export function timeline(people: Person[], home: Map<string, StreamId>, faces: Faces, shown: Set<string>) {
  const rowHeight = faces.size ? FACE_ROW : ROW;
  const at = new Map<string, Point>();
  const bands: Band[] = [];
  let top = 34;
  for (const stream of STREAMS) {
    const members = people
      .filter((p) => home.get(p.id) === stream.id)
      .map((p) => ({ p, year: placedAt(p), w: labelWidth(p, faces, scaleOf(p), shortName(p)), rows: p.major && faces.has(p.id) ? 2 : 1 }))
      .sort((a, b) => Number(b.p.major) - Number(a.p.major) || a.year - b.year || a.p.name.localeCompare(b.p.name));
    const rows: [number, number][][] = [[], []]; // taken spans; never less than two rows, for the band's name
    const start = Math.min(TODAY, ...members.map(({ year }) => xOf(year)));
    for (const { p, year, w, rows: span } of members) {
      if (!shown.has(p.id)) continue;
      const x = xOf(year);
      for (let row = 0; !at.has(p.id); row++) {
        const spanned = Array.from({ length: span }, (_, i) => (rows[row + i] ??= []));
        const left = 8 * scaleOf(p);
        if (!spanned.every((taken) => taken.every(([a, b]) => x + w < a || x - left > b))) continue;
        for (const taken of spanned) taken.push([x - left, x + w]);
        at.set(p.id, { x, y: top + 7 + (row + span / 2) * rowHeight });
      }
    }
    const bottom = top + rows.length * rowHeight + 14;
    bands.push({ id: stream.id, name: stream.name, top, bottom, start });
    top = bottom + 14;
  }
  return { at, bands, height: top + 6 };
}

const HEIGHT = 860;
const CENTERS: Record<StreamId, Point> = {
  theravada: { x: 170, y: 170 },
  tibetan: { x: 540, y: 110 },
  mystics: { x: 960, y: 130 },
  zen: { x: 170, y: 470 },
  open: { x: 620, y: 430 },
  modern: { x: 980, y: 580 },
  advaita: { x: 440, y: 760 },
};

interface Node extends SimulationNodeDatum {
  id: string;
  w: number;
  h: number;
  stream: StreamId;
}

/** How hard a link draws two people together: someone and their own teacher by far the most, even across streams. */
function pull(r: Relation) {
  if (r.type === 'appeared_with' || r.confidence === 'unverified') return { distance: 70, strength: 0.02 };
  if (groupOf(r) === 'teacher') return { distance: 45, strength: 0.6 };
  if (groupOf(r) === 'time') return { distance: 60, strength: 0.2 };
  return { distance: 70, strength: 0.08 };
}

export function constellation(people: Person[], relations: Relation[], home: Map<string, StreamId>, faces: Faces) {
  const grow = faces.size ? 1.25 : 1; // faces need more room
  const height = HEIGHT * grow;
  const nodes: Node[] = people.map((p, i) => {
    const stream = home.get(p.id)!;
    const c = CENTERS[stream];
    const h = faces.has(p.id) ? FACE_ROW : ROW;
    return { id: p.id, w: labelWidth(p, faces), h, stream, x: c.x + 90 * Math.cos(i * 2.4), y: c.y * grow + 90 * Math.sin(i * 2.4) };
  });
  const links = drawn(relations).map((r) => ({ source: r.from, target: r.to, ...pull(r) }));
  forceSimulation(nodes)
    .force('link', forceLink<Node, (typeof links)[number]>(links).id((n) => n.id).distance((l) => l.distance).strength((l) => l.strength))
    .force('charge', forceManyBody().strength(-150).distanceMax(260))
    .force('x', forceX<Node>((n) => CENTERS[n.stream].x - n.w / 2).strength((n) => (n.stream === 'open' ? 0.05 : 0.12)))
    .force('y', forceY<Node>((n) => CENTERS[n.stream].y * grow).strength(0.16))
    .force('labels', () => separate(nodes, height))
    .stop()
    .tick(320);
  for (let i = 0; i < 200; i++) separate(nodes, height);
  const at = new Map(nodes.map((n) => [n.id, { x: n.x!, y: n.y! }]));
  // What each person covers: a face reaches higher than its disc.
  const taken = nodes.map((n) => {
    const face = n.h > ROW;
    return { left: n.x! - (face ? 18 : 6), right: n.x! + n.w, top: n.y! - (face ? 24 : 8), bottom: n.y! + (face ? 16 : 8) };
  });
  const names = STREAMS.map((s) => {
    const mine = nodes.filter((n) => n.stream === s.id);
    const xs = mine.map((n) => n.x! + n.w / 2);
    return { id: s.id, name: s.name, x: xs.reduce((a, b) => a + b, 0) / (xs.length || 1), y: Math.min(...mine.map((n) => n.y! - n.h / 2)) - 7 };
  })
    .filter((s) => Number.isFinite(s.y))
    .map((s) => {
      // The nearest spot above the stream, or to the side, where the name covers nobody.
      const half = s.name.length * 4;
      const spots = [0, -8, -16, -24, -32, 8].flatMap((dy) => Array.from({ length: 25 }, (_, i) => ({ x: s.x + (i - 12) * 15, y: s.y + dy })));
      const free = spots
        .filter(({ x, y }) => y > 14 && x > half && x < WIDTH - half)
        .filter(({ x, y }) => taken.every((t) => x + half < t.left || x - half > t.right || y + 5 < t.top || y - 13 > t.bottom))
        .sort((a, b) => Math.abs(a.x - s.x) + 2 * Math.abs(a.y - s.y) - Math.abs(b.x - s.x) - 2 * Math.abs(b.y - s.y));
      return { ...s, ...free[0] };
    });
  return { at, names, height };
}

/** Push overlapping dot-and-name boxes apart along the shorter way out, and keep them on the page. */
function separate(nodes: Node[], height: number) {
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const [a, b] = [nodes[i], nodes[j]];
      const dx = b.x! + b.w / 2 - (a.x! + a.w / 2);
      const dy = b.y! - a.y!;
      const ox = (a.w + b.w) / 2 + 6 - Math.abs(dx);
      const oy = (a.h + b.h) / 2 - Math.abs(dy);
      if (ox <= 0 || oy <= 0) continue;
      if (oy * 2.2 < ox) {
        const push = (oy / 2) * (dy < 0 ? -1 : 1);
        a.y! -= push;
        b.y! += push;
      } else {
        const push = (ox / 2) * (dx < 0 ? -1 : 1);
        a.x! -= push;
        b.x! += push;
      }
    }
  }
  for (const n of nodes) {
    n.x = Math.min(WIDTH - n.w, Math.max(n.h / 2 + 2, n.x!));
    n.y = Math.min(height - 16, Math.max(34, n.y!));
  }
}
