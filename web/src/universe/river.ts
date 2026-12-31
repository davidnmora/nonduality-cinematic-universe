/** The Sacred Timeline: seven painted currents, each starting where its first teacher does, running down to today. */
import { BufferAttribute, BufferGeometry, DoubleSide, Group, MathUtils, Mesh, ShaderMaterial, Vector3 } from 'three';
import type { Dataset } from '../lib/data';
import { placedAt } from '../lib/layout';
import { STREAMS, type StreamId } from '../lib/streams';
import { settle, type Arrangement } from './arrangement';
import { plate } from './cutout';
import { chance, clock, GOLD, HASH, INK, PAINT, PAPER } from './look';

export interface Era {
  name: string;
  from: number;
  to: number;
  /** Years from one line across the river to the next. */
  step: number;
  length: number;
  /** Where it starts and ends along the river. */
  start: number;
  end: number;
  /** What the narrator says in the break before it, line by line; none where only the scale changes. */
  gap: readonly string[] | null;
}

const BREAK = 11;

/** Every era has a scale of its own, more room for more people. Where nobody on the map lived, the river breaks off. */
export const ERAS: Era[] = (() => {
  let s = 0;
  return ([
    ['The Originals', -500, -310, 50, 10, null],
    ['Emptiness', 160, 210, 50, 6, ['No one on this map. No one minded.']],
    ['Caves and Mountains', 490, 1100, 100, 27, ['No one on this map. Emptiness, as promised.']],
    ['Poets and Dark Nights', 1190, 1590, 100, 25, ['No one on this map. A short sit.']],
    ['One Hand Clapping', 1695, 1745, 50, 6, ['No one on this map. Between lives.']],
    ['East Meets West', 1865, 1950, 10, 46, ['No one during this stretch of time.', 'Also, time is an illusion, so whatever...']],
    ['Everyone Goes to India', 1950, 1980, 10, 37, null],
    ['Now With Video', 1980, 2026, 10, 116, null],
  ] as const).map(([name, from, to, step, length, gap]) => {
    if (gap) s += BREAK;
    const start = s;
    s += length;
    return { name, from, to, step, length, start, end: s, gap };
  });
})();

/** Where the last ones stand; past it the river goes over the edge. */
export const LENGTH = ERAS.at(-1)!.end;
export const EDGE = LENGTH + 7;
const HALF = 14;
/** The camera's first and last stop: from before the Buddha to the very edge, past everyone. */
export const STOPS = [-9, EDGE + 9] as const;
/** From this stop on, only the future is ahead. */
export const FUTURE = EDGE + 1;

const UP = new Vector3(0, 1, 0);

function middle(s: number) {
  const over = Math.max(0, s - EDGE);
  return new Vector3(11 * Math.sin(s / 37), 14 - s * 0.15 + 0.9 * Math.sin(s / 15) - over * over * 0.12, 130 - s);
}

export function heading(s: number) {
  return middle(Math.min(s, EDGE) + 0.5).sub(middle(Math.min(s, EDGE) - 0.5)).normalize();
}

/** A point on the river: so far along, so far to the right of its middle. It is narrower near its springs. */
export function onRiver(s: number, across: number) {
  const right = heading(s).cross(UP).normalize();
  return middle(s).addScaledVector(right, across * MathUtils.lerp(0.62, 1, MathUtils.smoothstep(s, 0, LENGTH * 0.45)));
}

/** The same, but straight on into the air where the water falls. */
export function overRiver(s: number, across: number) {
  return onRiver(Math.min(s, EDGE), across).addScaledVector(heading(s), Math.max(0, s - EDGE));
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

/** Turns years into distance and back. Within an era time runs evenly; between eras the scale changes or the river breaks off. */
export class Ages {
  along(year: number) {
    const era = ERAS.find((e) => year <= e.to) ?? ERAS.at(-1)!;
    return era.start + (Math.max(0, year - era.from) / (era.to - era.from)) * era.length;
  }

  year(s: number) {
    const i = Math.max(0, ERAS.findLastIndex((e) => e.start <= s));
    const era = ERAS[i];
    if (s <= era.end) return Math.round(era.from + (Math.max(0, s - era.start) / era.length) * (era.to - era.from));
    const next = ERAS[i + 1] ?? era;
    return Math.round(MathUtils.lerp(era.to, next.from, MathUtils.clamp((s - era.end) / (next.start - era.end || 1), 0, 1)));
  }

  /** The era at a place on the river; null in a break. */
  era(s: number): Era | null {
    return ERAS.findLast((e) => e.start <= Math.max(0, s) && Math.max(0, s) <= e.end) ?? (s > LENGTH ? ERAS.at(-1)! : null);
  }
}

export interface River extends Arrangement {
  ages: Ages;
  /** How far along everyone stands. */
  place: Map<string, { s: number; across: number }>;
  /** Show the titles that belong to the traveller's stretch of the river, in front of them; none while they are with someone. */
  pass(s: number | null, side: number, dt: number): void;
}

export async function river(data: Dataset, home: Map<string, StreamId>, tight: boolean): Promise<River> {
  const ages = new Ages();
  const lanes = data.people.map((p) => STREAMS.findIndex((s) => s.id === home.get(p.id)));
  const shares = share(STREAMS.map((_, k) => lanes.filter((l) => l === k).length));
  const spots = data.people.map((p, i) => ({
    x: shares[lanes[i]].mid + (chance(p.id, 31) - 0.5) * shares[lanes[i]].wide * 0.8,
    z: ages.along(placedAt(p)),
    gap: p.major ? 2.7 : 2.3,
  }));
  const goal = spots.map((s) => s.z);
  const eras = goal.map((z) => ages.era(z)!);
  settle(spots, (s, i) => {
    const { mid, wide } = shares[lanes[i]];
    const reach = wide / 2 - 0.75;
    s.x = MathUtils.clamp(s.x, mid + sway(lanes[i], s.z) - reach, mid + sway(lanes[i], s.z) + reach);
    s.z = MathUtils.clamp(s.z + (goal[i] - s.z) * 0.02, eras[i].start + (eras[i].gap ? 1.4 : 0), eras[i].end - 0.8);
  });
  const place = new Map(data.people.map((p, i) => [p.id, { s: spots[i].z, across: spots[i].x }]));
  const at = new Map([...place].map(([id, { s, across }]) => [id, onRiver(s, across)]));

  const group = new Group();
  const drawn = { value: 0 };
  const first = STREAMS.map((_, i) => spots.map((x, k) => ({ z: x.z, era: eras[k] })).filter((_, k) => lanes[k] === i).sort((a, b) => a.z - b.z)[0]);
  group.add(water(first.map(({ z, era }) => (era.gap ? Math.max(era.start - 1, z - 4) : z - 4)), shares, drawn));

  /** `when`: the stops between which a title shows; it also keeps in front of the traveller. */
  const signs: { sign: Mesh; s: number; up: number; size: number; when: [number, number] | null; on: number }[] = [];
  let pen = 0;
  const dress = (x: (typeof signs)[number]) => x.sign.scale.setScalar(Math.max(0.001, x.size * x.on * MathUtils.clamp((pen - Math.min(x.s, EDGE)) / 8, 0, 1)));
  /** Hang a sign: so far along, across and above the water. Titles shrink to fit a narrow window. */
  const hang = async (text: string, s: number, across: number, up: number, high: number, far: [number, number] | undefined, color = PAPER, when: [number, number] | null = null) => {
    const size = !tight || across ? 1 : high > 1.2 ? 0.5 : 0.68;
    const sign = await plate(text, color, high, [9, 17], far);
    sign.position.copy(overRiver(s, across));
    sign.position.y += up;
    group.add(sign);
    signs.push({ sign, s, up, size, when, on: when ? 0 : 1 });
  };
  const bc = (year: number) => (year < 0 ? `${-year} BCE` : `${year}`);
  await Promise.all([
    ...ERAS.flatMap((e, i) => {
      const spacing = (e.length / (e.to - e.from)) * e.step;
      const every = e.step * Math.ceil(4.5 / spacing);
      const lines: number[] = [];
      for (let y = Math.ceil(e.from / e.step) * e.step; y < e.to; y += every) lines.push(y);
      // One title at a time: that of the next era, once the one before has been passed.
      const title: [number, number] = [Math.max(i ? ERAS[i - 1].start - 5 : -99, e.start - 44), e.start - 4.5];
      const all = [
        hang(e.name, e.start + 1, 0, 7.4, 1.8, undefined, GOLD, title),
        hang(`${bc(e.from)} to ${i === ERAS.length - 1 ? 'today' : bc(e.to)}. Each line is ${e.step} years`, e.start + 1, 0, 6, 0.85, undefined, PAPER, title),
        ...lines.map((y) => hang(bc(y), ages.along(y), -HALF - 2.6, 1.2, 1.5, [38, 48])),
      ];
      if (e.gap) {
        // From the last person before it to the first one after. There was no year 0.
        const span = data.people.map(placedAt);
        const [before, after] = [Math.max(...span.filter((y) => y <= ERAS[i - 1].to)), Math.min(...span.filter((y) => y >= e.from))];
        const years = Math.round((after - before - Number(before < 0 && after > 0)) / 10) * 10;
        const mid = e.start - BREAK / 2;
        const top = 0.2 + (e.gap.length - 1) * 0.8;
        all.push(hang(`${years} years`, mid, 0, top, 1.4, undefined, PAPER, [mid - 12, mid + 2]), ...e.gap.map((line, k) => hang(line, mid, 0, top - 1.05 - k * 0.8, 0.8, undefined, PAPER, [mid - 12, mid + 2])));
      }
      return all;
    }),
    hang('Today', EDGE + 1, 0, 7.6, 3.4, undefined, GOLD, [-99, EDGE - 2]),
    hang('There is no past and no future. Mind the edge.', EDGE + 1, 0, 5.2, 1.1, undefined, PAPER, [LENGTH - 45, EDGE - 2]),
    hang('The future', EDGE + 26, 0, 6.4, 3, undefined, GOLD, [FUTURE, 999]),
    hang('Closed. No one has ever been there.', EDGE + 26, 0, 4, 1.1, undefined, PAPER, [FUTURE, 999]),
  ]);
  return {
    at, ages, place,
    manner: new Map(),
    scenery: {
      group,
      show(t) {
        pen = drawn.value = t * (EDGE + 20);
        signs.forEach(dress);
      },
    },
    pass(s, side, dt) {
      for (const x of signs) {
        if (!x.when) continue;
        const goal = Number(s !== null && s >= x.when[0] && s <= x.when[1]);
        x.on += (goal - x.on) * (1 - Math.exp(-dt * 7));
        x.sign.position.copy(overRiver(x.s, side));
        x.sign.position.y += x.up;
        dress(x);
      }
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
  const scale: number[] = [];
  const index: number[] = [];
  starts.forEach((start, i) => {
    const color = PAINT[STREAMS[i].id].clone().lerp(PAPER, 0.3);
    const rows = Math.ceil(EDGE + 14 - start);
    for (let r = 0; r <= rows; r++) {
      const s = start + r;
      // The lines across the river, one every so many years, and how far the nearest break is.
      const era = ERAS.findLast((e) => e.start <= s) ?? ERAS[0];
      const next = ERAS[ERAS.indexOf(era) + 1];
      const pace = (era.to - era.from) / era.length;
      const line = (era.from + (s - era.start) * pace) / era.step;
      const shore = Math.min(era.gap ? s - era.start : 99, next?.gap ? era.end - s : 99);
      const half = (shares[i].wide - 0.35) * 0.5 * Math.sqrt(Math.min(1, r / 5));
      for (let k = 0; k <= 4; k++) {
        const v = k / 2 - 1;
        const p = onRiver(s, shares[i].mid + sway(i, s) + v * half);
        position.push(p.x, p.y - 0.04 - 0.05 * Math.sin(s / 6 + i), p.z);
        flow.push(s, v, half, i);
        paint.push(...color.toArray());
        scale.push(line, era.step / pace, shore);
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
  g.setAttribute('aScale', new BufferAttribute(new Float32Array(scale), 3));
  g.setIndex(index);
  const mesh = new Mesh(
    g,
    new ShaderMaterial({
      side: DoubleSide,
      uniforms: { ...clock, uDrawn: drawn, uEdge: { value: EDGE }, uInk: { value: INK }, uPaper: { value: PAPER } },
      vertexShader: /* glsl */ `
        attribute vec4 aFlow; attribute vec3 aPaint, aScale; varying vec4 vFlow; varying vec3 vPaint, vScale;
        void main() { vFlow = aFlow; vPaint = aPaint; vScale = aScale; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uBoil, uDrawn, uEdge; uniform vec3 uInk, uPaper; varying vec4 vFlow; varying vec3 vPaint, vScale; ${HASH}
        void main() {
          float s = vFlow.x, across = vFlow.y * vFlow.z;
          float shake = (noise(vec2(s * 1.4 + vFlow.w * 9., uBoil * 2.3)) - .5) * .07;
          if (s > uDrawn + noise(vec2(across * 3., vFlow.w)) * 5.) discard;
          float torn = vScale.z + (noise(vec2(across * 2.6, vFlow.w * 3. + floor(s / 9.))) - .5) * 1.5;
          if (torn < 0.) {
            // In a break only a dotted line goes on.
            if (torn > -.5 || abs(across) > .11 || fract(s * .9) > .45) discard;
            gl_FragColor = vec4(mix(vPaint, uPaper, .5), 1.);
            #include <colorspace_fragment>
            return;
          }
          float edge = min(vFlow.z - abs(across) + shake, torn);
          // Long strokes of the pen, carried along by the water.
          float bend = across * 2.1 + noise(vec2(s * .22 - uTime * .2, vFlow.w * 5.)) * 1.6;
          float row = floor(bend * 1.6);
          float run = s * .16 - uTime * (.22 + .12 * hash(vec2(row, vFlow.w))) + hash(vec2(row, vFlow.w + 3.)) * 7.;
          float fine = fwidth(bend * 1.6);
          float stroke = (1. - smoothstep(.06, .1 + fine, abs(fract(bend * 1.6) - .5))) * smoothstep(.5, .6, fract(run)) * (1. - smoothstep(.86, .94, fract(run)));
          float wash = noise(vec2(s * .5 - uTime * .5, across * 1.3 + vFlow.w * 4.));
          vec3 color = vPaint * (.62 + .26 * step(.45, wash) + .14 * step(.68, wash));
          color = mix(color, step(.5, hash(vec2(row, 8.))) > .5 ? uPaper : uInk, stroke * .75 * (1. - smoothstep(.3, .9, fine)));
          float off = abs(vScale.x - floor(vScale.x + .5)) * vScale.y + (noise(vec2(across * 1.5, vFlow.w)) - .5) * .12;
          float soft = fwidth(s);
          color = mix(color, uInk, 1. - smoothstep(.2, .2 + soft, off));
          color = mix(color, uPaper, 1. - smoothstep(.1, .1 + soft, off));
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
