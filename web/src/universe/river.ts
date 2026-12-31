/** The Sacred Timeline: seven painted currents, each starting where its first teacher does, running down to today. */
import { BufferAttribute, BufferGeometry, DoubleSide, Group, MathUtils, Mesh, ShaderMaterial, Vector3 } from 'three';
import type { Dataset, Person } from '../lib/data';
import { placedAt, TICKS, TODAY, xOf } from '../lib/layout';
import { STREAMS, type StreamId } from '../lib/streams';
import { settle, type Arrangement } from './arrangement';
import { plate } from './cutout';
import { chance, clock, GOLD, HASH, INK, PAINT, PAPER } from './look';

/** Where the last ones stand; past it the river goes over the edge. */
export const LENGTH = 236;
const EDGE = LENGTH + 7;
const HALF = 14;
/** The camera's first and last stop. */
export const STOPS = [-9, LENGTH - 9] as const;

const UP = new Vector3(0, 1, 0);

function middle(s: number) {
  const over = Math.max(0, s - EDGE);
  return new Vector3(11 * Math.sin(s / 37), 14 - s * 0.15 + 0.9 * Math.sin(s / 15) - over * over * 0.12, 112 - s);
}

export function heading(s: number) {
  return middle(Math.min(s, EDGE) + 0.5).sub(middle(Math.min(s, EDGE) - 0.5)).normalize();
}

/** A point on the river: so far along, so far to the right of its middle. It is narrower near its springs. */
export function onRiver(s: number, across: number) {
  const right = heading(s).cross(UP).normalize();
  return middle(s).addScaledVector(right, across * MathUtils.lerp(0.62, 1, MathUtils.smoothstep(s, 0, LENGTH * 0.45)));
}

/** One stream's share of the river: a wider one for more people. */
interface Lane {
  mid: number;
  wide: number;
}

function share(counts: number[]): Lane[] {
  const roots = counts.map((n) => Math.sqrt(n) + 0.6);
  const all = roots.reduce((a, b) => a + b, 0);
  let left = -HALF;
  return roots.map((r) => {
    const wide = (r / all) * HALF * 2;
    left += wide;
    return { mid: left - wide / 2, wide };
  });
}

/** The currents sway a little, each in its own time. */
const sway = (i: number, s: number) => 0.34 * Math.sin(s / 9 + i * 2.1);

/** Turns years into distance and back. Time runs as on the map's timeline, and slower still where the crowd is. */
export class Ages {
  private marks: { year: number; s: number }[];

  constructor(people: Person[]) {
    const years = people.map(placedAt).sort((a, b) => a - b);
    const first = xOf(-500);
    const all = [...new Set([-500, ...TICKS.map((t) => t.year), ...years, 2026])].sort((a, b) => a - b);
    this.marks = all.map((year) => {
      const passed = years.filter((y) => y <= year).length / years.length;
      return { year, s: LENGTH * (0.42 * ((xOf(year) - first) / (TODAY - first)) + 0.58 * passed) };
    });
  }

  along(year: number) {
    return this.read(year, 'year', 's');
  }
  year(s: number) {
    return Math.round(this.read(s, 's', 'year'));
  }

  private read(value: number, from: 'year' | 's', to: 'year' | 's') {
    const { marks } = this;
    const i = MathUtils.clamp(marks.findIndex((m) => m[from] >= value), 1, marks.length - 1);
    const [a, b] = value > marks.at(-1)![from] ? [marks.at(-1)!, marks.at(-1)!] : [marks[i - 1], marks[i]];
    return b[from] === a[from] ? b[to] : a[to] + MathUtils.clamp((value - a[from]) / (b[from] - a[from]), 0, 1) * (b[to] - a[to]);
  }
}

export interface River extends Arrangement {
  ages: Ages;
  /** How far along everyone stands. */
  place: Map<string, { s: number; across: number }>;
}

export async function river(data: Dataset, home: Map<string, StreamId>): Promise<River> {
  const ages = new Ages(data.people);
  const lanes = data.people.map((p) => STREAMS.findIndex((s) => s.id === home.get(p.id)));
  const shares = share(STREAMS.map((_, k) => lanes.filter((l) => l === k).length));
  const spots = data.people.map((p, i) => ({
    x: shares[lanes[i]].mid + (chance(p.id, 31) - 0.5) * shares[lanes[i]].wide * 0.8,
    z: ages.along(placedAt(p)),
    gap: p.major ? 2.7 : 2.3,
  }));
  const goal = spots.map((s) => s.z);
  settle(spots, (s, i) => {
    const { mid, wide } = shares[lanes[i]];
    const reach = wide / 2 - 0.75;
    s.x = MathUtils.clamp(s.x, mid + sway(lanes[i], s.z) - reach, mid + sway(lanes[i], s.z) + reach);
    s.z = MathUtils.clamp(s.z + (goal[i] - s.z) * 0.02, 0, LENGTH);
  });
  const place = new Map(data.people.map((p, i) => [p.id, { s: spots[i].z, across: spots[i].x }]));
  const at = new Map([...place].map(([id, { s, across }]) => [id, onRiver(s, across)]));

  const group = new Group();
  const drawn = { value: 0 };
  group.add(water(STREAMS.map((s, i) => Math.min(...spots.filter((_, k) => lanes[k] === i).map((x) => x.z)) - 4), shares, drawn));
  const years: [string, number][] = TICKS.map(({ year }) => [year < 0 ? `${-year} BCE` : `${year}`, year]);
  const signs = await Promise.all(
    [...years, ['Today', 2026] as [string, number]].map(async ([text, year], i, all) => {
      const last = i === all.length - 1;
      const sign = await plate(text, last ? GOLD : PAPER, last ? 3.6 : 2.5, [9, 17]);
      const s = last ? EDGE + 1 : ages.along(year);
      sign.position.copy(onRiver(s, last ? 0 : (i % 2 ? -1 : 1) * (HALF + 3.2)));
      sign.position.y += last ? 6.5 : 1.6;
      group.add(sign);
      return { sign, s };
    }),
  );
  return {
    at, ages, place,
    manner: new Map(),
    scenery: {
      group,
      show(t) {
        drawn.value = t * (EDGE + 20);
        for (const { sign, s } of signs) sign.scale.setScalar(MathUtils.clamp((drawn.value - s) / 8, 0.001, 1));
      },
    },
    view: { target: middle(0), wide: 14, high: 9, rise: 0.4 },
    bounds: { low: new Vector3(-45, -45, -150), high: new Vector3(45, 40, 130), far: 90 },
  };
}

/** All currents as one sheet of strips, drawn by the pen from the springs to the edge. */
function water(starts: number[], shares: Lane[], drawn: { value: number }) {
  const position: number[] = [];
  const flow: number[] = [];
  const paint: number[] = [];
  const index: number[] = [];
  starts.forEach((start, i) => {
    const color = PAINT[STREAMS[i].id].clone().lerp(PAPER, 0.3);
    const rows = Math.ceil(EDGE + 14 - start);
    for (let r = 0; r <= rows; r++) {
      const s = start + r;
      const half = (shares[i].wide - 0.35) * 0.5 * Math.sqrt(Math.min(1, r / 5));
      for (let k = 0; k <= 4; k++) {
        const v = k / 2 - 1;
        const p = onRiver(s, shares[i].mid + sway(i, s) + v * half);
        position.push(p.x, p.y - 0.04 - 0.05 * Math.sin(s / 6 + i), p.z);
        flow.push(s, v, half, i);
        paint.push(...color.toArray());
        if (r < rows && k < 4) {
          const a = position.length / 3 - 1;
          index.push(a, a + 5, a + 1, a + 1, a + 5, a + 6);
        }
      }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('aFlow', new BufferAttribute(new Float32Array(flow), 4));
  g.setAttribute('aPaint', new BufferAttribute(new Float32Array(paint), 3));
  g.setIndex(index);
  const mesh = new Mesh(
    g,
    new ShaderMaterial({
      side: DoubleSide,
      uniforms: { ...clock, uDrawn: drawn, uEdge: { value: EDGE }, uInk: { value: INK }, uPaper: { value: PAPER } },
      vertexShader: /* glsl */ `
        attribute vec4 aFlow; attribute vec3 aPaint; varying vec4 vFlow; varying vec3 vPaint;
        void main() { vFlow = aFlow; vPaint = aPaint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uBoil, uDrawn, uEdge; uniform vec3 uInk, uPaper; varying vec4 vFlow; varying vec3 vPaint; ${HASH}
        void main() {
          float s = vFlow.x, across = vFlow.y * vFlow.z;
          float shake = (noise(vec2(s * 1.4 + vFlow.w * 9., uBoil * 2.3)) - .5) * .07;
          if (s > uDrawn + noise(vec2(across * 3., vFlow.w)) * 5.) discard;
          float edge = vFlow.z - abs(across) + shake;
          // Long strokes of the pen, carried along by the water.
          float bend = across * 2.1 + noise(vec2(s * .22 - uTime * .2, vFlow.w * 5.)) * 1.6;
          float row = floor(bend * 1.6);
          float run = s * .16 - uTime * (.22 + .12 * hash(vec2(row, vFlow.w))) + hash(vec2(row, vFlow.w + 3.)) * 7.;
          float fine = fwidth(bend * 1.6);
          float stroke = (1. - smoothstep(.06, .1 + fine, abs(fract(bend * 1.6) - .5))) * smoothstep(.5, .6, fract(run)) * (1. - smoothstep(.86, .94, fract(run)));
          float wash = noise(vec2(s * .5 - uTime * .5, across * 1.3 + vFlow.w * 4.));
          vec3 color = vPaint * (.62 + .26 * step(.45, wash) + .14 * step(.68, wash));
          color = mix(color, step(.5, hash(vec2(row, 8.))) > .5 ? uPaper : uInk, stroke * .75 * (1. - smoothstep(.3, .9, fine)));
          color = mix(uInk, color, smoothstep(.2, .23, edge));
          color = mix(uPaper, color, smoothstep(.1, .13, edge));
          float over = smoothstep(uEdge, uEdge + 13., s);
          if (over > .25 + .7 * noise(vec2(across * 4., s * .5 - uTime * 3.))) discard;
          gl_FragColor = vec4(color, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}
