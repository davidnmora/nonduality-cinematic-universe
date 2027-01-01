/** The origin story: the Buddha in the dark, then everyone in turn, and each island only once history has made it possible. */
import { CylinderGeometry, Group, MathUtils, Vector3, type Mesh } from 'three';
import type { Dataset } from '../lib/data';
import { placedAt } from '../lib/layout';
import type { StreamId } from '../lib/streams';
import { generations } from './bonds';
import { cutout, tint } from './cutout';
import type { Crowd } from './figures';
import { chance, PAINT, PAPER, type IslandId } from './look';
import type { Island } from './multiverse';
import { painted } from './threads';

const BUDDHA = 'buddha';
/** There before the story starts: the Buddha, and someone who was never in a hurry. */
const FROM_THE_START = [BUDDHA, 'laozi'];
/** He walks, and is last. */
const WALKER = 'thich-nhat-hanh';
/** Those who settle nowhere stand on scraps of their own until this year, when the Pathless path grows around them, just before Modern nonduality. */
const SETTLING = 1950;

/** What an island grows out of: the Buddha himself, or other islands. Advaita is older than the Buddha, and the Abrahamic one is a story of its own. */
const SOURCES: Partial<Record<StreamId, (StreamId | typeof BUDDHA)[]>> = {
  theravada: [BUDDHA],
  zen: [BUDDHA],
  tibetan: [BUDDHA],
  open: ['zen', 'tibetan', 'advaita'],
  modern: ['advaita'],
};

/** In seconds: the Buddha alone; how long an island takes to rise; how long before its first person lands it starts; how long its strand grows before that. */
const ALONE = 2.7;
const RISE = 1.8;
/** His first students come to him, long before anyone else on the map: their island waits for nobody. */
const FIRST = 2.2;
const BEFORE = 1.5;
const TRAVEL = 1.1;
/** A strand of light is gone this long after its island began to rise. */
const STAYS = 4;
/** The full picture stays a moment before the story is over. */
const REST = 1.6;

const clamp = (t: number) => MathUtils.clamp(t, 0, 1);
const ease = (t: number) => t * t * (3 - 2 * t);

/** When everything happens, in seconds from the start. */
export function schedule(data: Dataset, home: Map<string, StreamId>) {
  const year = new Map(data.people.map((p) => [p.id, placedAt(p)]));
  const due = new Map<string, number>();
  const rises = new Map<IslandId, number>([['source', -RISE], ['theravada', FIRST]]);
  const years: [number, number][] = [[0, year.get('laozi')!]];
  let t = ALONE;
  let latest = -Infinity;
  generations(data).filter((id) => ![...FROM_THE_START, WALKER].includes(id)).forEach((id, i) => {
    const stream = home.get(id)!;
    // The first few land one at a time, and the many of our own day close together.
    if (i) t += 0.07 + 0.5 * Math.exp(-i / 12);
    if (!rises.has(stream) && (stream !== 'open' || year.get(id)! >= SETTLING)) {
      t += 0.95;
      rises.set(stream, t - BEFORE);
    }
    due.set(id, t);
    // Students can have begun before their teachers; time on screen only goes forward.
    latest = Math.max(latest, year.get(id)!);
    years.push([t, latest]);
  });
  due.set(WALKER, t + 1.2);
  years.push([t + 0.8, new Date().getFullYear()]);
  return { due, rises, years, end: t + 1.2 + REST };
}

export class Origin {
  readonly group = new Group();
  readonly plan: ReturnType<typeof schedule>;
  private strands: { from: StreamId | typeof BUDDHA; to: StreamId }[];
  private light: ReturnType<typeof painted>;
  private scraps: { id: string; thing: Group; from: number }[];
  private centers: Map<IslandId, Vector3>;

  constructor(data: Dataset, home: Map<string, StreamId>, private at: Map<string, Vector3>, private islands: Island[]) {
    this.plan = schedule(data, home);
    const { due, rises } = this.plan;
    this.centers = new Map(islands.map((i) => [i.id, i.center]));
    this.strands = Object.entries(SOURCES).flatMap(([to, sources]) => sources.map((from) => ({ from, to: to as StreamId })));
    this.light = painted(this.strands.length);
    this.strands.forEach(({ to }, i) => PAINT[to].toArray(this.light.geometry.attributes.iPaint.array, i * 3));
    this.scraps = data.people.filter((p) => home.get(p.id) === 'open' && (due.get(p.id) ?? -1) < rises.get('open')! + BEFORE).map(({ id }) => {
      const wide = 1.15 + chance(id, 31) * 0.3;
      const thing = cutout([
        tint(new CylinderGeometry(wide, wide * 0.92, 0.22, 11).translate(0, -0.11, 0), PAINT.open.clone().lerp(PAPER, 0.12)),
        tint(new CylinderGeometry(wide * 0.86, 0.12, 1.3, 7, 3).translate(0, -0.87, 0), PAINT.open.clone().multiplyScalar(0.7)),
      ]);
      this.group.add(thing);
      return { id, thing, from: (due.get(id) ?? -9) - 1 };
    });
    this.group.add(this.light.mesh as Mesh);
    this.group.visible = false;
  }

  /** How far an island has risen, from 0 to 1. */
  risen(id: IslandId, t: number) {
    return clamp((t - this.plan.rises.get(id)!) / RISE);
  }

  year(t: number) {
    const { years } = this.plan;
    const next = years.findIndex(([at]) => at > t);
    if (next < 0) return years.at(-1)![1];
    const [[a, from], [b, to]] = [years[next - 1], years[next]];
    return Math.round(MathUtils.lerp(from, to, (t - a) / (b - a)));
  }

  /** The island that came last. */
  newest(t: number) {
    const [id] = [...this.plan.rises].filter(([, at]) => at <= t).sort((a, b) => b[1] - a[1])[0];
    return this.islands.find((i) => i.id === id)!;
  }

  update(t: number, crowd: Crowd) {
    this.group.visible = true;
    const ground = this.risen('open', t);
    for (const { id, thing, from } of this.scraps) {
      const home = this.at.get(id)!;
      const size = ease(clamp(t - from));
      // Adrift, until there is ground to come down to.
      const drift = Math.sin(t * 0.9 + chance(id, 32) * 6) * 0.35 * (1 - ease(ground)) * clamp((t - from - 1.8) / 2);
      thing.visible = size > 0 && ground < 1;
      thing.scale.setScalar(Math.max(0.001, size));
      thing.position.copy(home).y += drift;
      const f = crowd.figures[crowd.index.get(id)!];
      if (!f.trip) f.at.y = home.y + drift;
    }
    const { iA, iB, iC, iGlow, iGrown } = this.light.geometry.attributes;
    this.strands.forEach(({ from, to }, i) => {
      const begun = t - this.plan.rises.get(to)! + TRAVEL;
      const a = (from === BUDDHA ? this.at.get(BUDDHA)! : this.centers.get(from)!).clone();
      a.y += 1.5;
      const c = this.centers.get(to)!.clone();
      const b = a.clone().lerp(c, 0.5);
      b.y += 1 + Math.min(20, a.distanceTo(c) * 0.36);
      a.toArray(iA.array, i * 3);
      b.toArray(iB.array, i * 3);
      c.toArray(iC.array, i * 3);
      iGrown.array[i] = ease(clamp(begun / (TRAVEL + 0.4)));
      iGlow.array.set([begun < 0 ? 0 : clamp(TRAVEL + STAYS - begun), chance(to + from), 2.2, 1], i * 4);
    });
    for (const x of [iA, iB, iC, iGlow, iGrown]) x.needsUpdate = true;
  }

  hide() {
    this.group.visible = false;
  }
}
