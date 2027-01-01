/** What the Buddhist islands owe the Buddha: a strand from him to each as a whole, since no tie between people on record leads back to him from all of them. */
import { MathUtils, Vector3, type Mesh } from 'three';
import type { StreamId } from '../lib/streams';
import type { Crowd } from './figures';
import { chance, PAINT } from './look';
import { groundAt, type Island } from './multiverse';
import { painted } from './threads';

const BUDDHA = 'buddha';
/** The islands that grew out of his teaching, and how high the strand to each rises: the one to the Tibetan island clears the stupa. */
const HEIRS: [StreamId, number][] = [['theravada', 5], ['tibetan', 17], ['zen', 5]];

export class Descent {
  readonly mesh: Mesh;
  /** Only among the islands, and not while the origin story draws strands of its own. */
  shown = false;
  private light = painted(HEIRS.length);
  private ends: Vector3[];
  private glow = HEIRS.map(() => 0);
  private grown = 0;

  constructor(private home: Map<string, StreamId>, islands: Island[]) {
    this.mesh = this.light.mesh;
    const source = islands.find((i) => i.id === 'source')!.center;
    this.ends = HEIRS.map(([id], i) => {
      PAINT[id].toArray(this.light.geometry.attributes.iPaint.array, i * 3);
      const island = islands.find((o) => o.id === id)!;
      // It comes down on the side that faces him, short of the people in the middle.
      const end = source.clone().sub(island.center).setY(0).setLength(island.radius * 0.72).add(island.center);
      return end.setY(island.center.y + groundAt(island, end.x, end.z));
    });
  }

  private heir(person: string, id: StreamId) {
    return person === BUDDHA || this.home.get(person) === id;
  }

  /** Whoever else belongs in someone's circle because of a strand. */
  around(person: string) {
    return this.shown && HEIRS.some(([id]) => this.heir(person, id)) ? [BUDDHA] : [];
  }

  update(dt: number, crowd: Crowd, who: string | null, hidden: boolean) {
    const buddha = crowd.figures[crowd.index.get(BUDDHA)!];
    const on = this.shown && !hidden;
    this.grown = MathUtils.clamp(this.grown + (on && !buddha.trip ? dt / 1.2 : -dt * 4), 0, 1);
    const { iA, iB, iC, iGlow, iGrown } = this.light.geometry.attributes;
    const a = buddha.at.clone().setY(buddha.at.y + 1.1 * buddha.scale);
    HEIRS.forEach(([id, high], i) => {
      const goal = !on ? 0 : !who ? 0.9 : this.heir(who, id) ? 1 : 0;
      this.glow[i] += (goal - this.glow[i]) * (1 - Math.exp(-dt * 5));
      const b = a.clone().lerp(this.ends[i], 0.5);
      b.y += high;
      a.toArray(iA.array, i * 3);
      b.toArray(iB.array, i * 3);
      this.ends[i].toArray(iC.array, i * 3);
      iGlow.array.set([this.glow[i], chance(id, 41), 1.6, 1], i * 4);
      iGrown.array[i] = this.grown * this.grown * (3 - 2 * this.grown);
    });
    for (const x of [iA, iB, iC, iGlow, iGrown]) x.needsUpdate = true;
  }
}
