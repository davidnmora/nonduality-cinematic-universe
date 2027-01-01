/** Vibe Tribes: everyone around the fires of their own kind, each fire on its own piece of torn paper, next to those most like it. */
import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, Group, IcosahedronGeometry, MathUtils, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import { keyOf, loadDrafts, valueOf } from '../lib/character';
import type { Dataset } from '../lib/data';
import { settle, type Arrangement } from './arrangement';
import { bonds } from './bonds';
import { cutout, plate, tint } from './cutout';
import { flip, picking, type Part } from './islands';
import { chance, clock, GOLD, HASH, INK, PAPER } from './look';
import { TRIBES, type TribeId } from './tribes';

/** Every tribe's paper. Neighbours are easy to tell apart. */
const PAINTS: Record<TribeId, Color> = {
  minds: new Color('#2b93cf'), direct: new Color('#7d6fe0'), who: new Color('#dd5f98'), lovers: new Color('#d1483b'), night: new Color('#5b4a9e'),
  maps: new Color('#2f9c8c'), nobody: new Color('#a59c94'), this: new Color('#8cc3dd'), inquiry: new Color('#e0822f'), tender: new Color('#f08a9c'),
  forest: new Color('#6f9c3f'), vajra: new Color('#a8501f'), jokers: new Color('#ecc04a'), zen: new Color('#4f8f97'),
};
const WOOD = new Color('#9a6238');
const STONE = new Color('#8b7a8e');

/** The ground slopes up toward the back, like the seats of a theatre. */
const SLOPE = 0.2;
/** And it is less deep than wide, so that more rows fit. */
const DEEP = 0.84;
/** The height of each row of tribes, from the back. On a phone the rows are the columns, turned. */
const WIDE = { z: [-14, -2, 10], y: [7.4, 1.6, -4.2] };
const TALL = { x: 11.1, rise: 3.2 };
/** From the middle of a tribe to its fire. */
const HEARTH = 0.6;

interface Camp {
  id: TribeId;
  name: string;
  people: string[];
  center: Vector3;
  radius: number;
}

interface Seat {
  id: string;
  x: number;
  z: number;
  gap: number;
}

export class Camps {
  readonly camps: Camp[];
  readonly arrangement: Arrangement;
  /** The tribe under a point on the screen, and the one whose name grows under the pointer. */
  readonly pick: ReturnType<typeof picking<TribeId>>['pick'];
  readonly point: ReturnType<typeof picking<TribeId>>['point'];

  private constructor(data: Dataset, narrow: boolean, parts: Part<TribeId>[], camps: Camp[]) {
    this.camps = camps;
    ({ pick: this.pick, point: this.point } = picking(parts));
    const at = new Map<string, Vector3>();
    const pulls = bonds(data);
    const major = new Set(data.people.filter((p) => p.major).map((p) => p.id));
    for (const camp of camps) {
      for (const { id, x, z } of seats(camp, major, pulls)) at.set(id, new Vector3(x, -z * SLOPE, z).add(camp.center));
    }
    const values = new Map([...data.scores.map((s) => [keyOf(s.person, s.axis), s.value] as const), ...Object.entries(loadDrafts(data.scores))]);
    // Playful people cannot keep still here either.
    const manner = new Map(data.people.map((p) => {
      const playful = valueOf(p, 'serious-playful', values) ?? 0;
      return [p.id, { hop: playful > 0.15 ? 0.15 + playful * 0.6 : 0 }];
    }));
    const group = new Group();
    const fires = flames(camps);
    group.add(...parts.map((p) => p.body), fires.mesh);
    this.arrangement = {
      at,
      manner,
      scenery: {
        group,
        show: (t) => {
          // The papers come up one after another; then the fires are lit.
          parts.forEach(({ body }, i) => {
            const e = 1 - (1 - MathUtils.clamp(t * 1.9 - i * 0.05, 0, 1)) ** 3;
            body.scale.setScalar(Math.max(0.001, e));
            body.position.copy(camps[i].center).y -= (1 - e) * 24;
          });
          fires.lit.value = MathUtils.smoothstep(t, 0.75, 1);
        },
      },
      view: narrow ? { target: new Vector3(0, -7, 1), wide: 19.8, high: 30, rise: 0.9 } : { target: new Vector3(0, -2.9, 0), wide: 33, high: 22.5, rise: 0.62 },
      bounds: narrow ? { low: new Vector3(-20, -10, -32), high: new Vector3(20, 14, 32), far: 150 } : { low: new Vector3(-34, -10, -24), high: new Vector3(34, 16, 24), far: 125 },
    };
  }

  static async build(data: Dataset, narrow: boolean) {
    const camps = pitch(data, narrow);
    const parts = await Promise.all(camps.map(async (camp): Promise<Part<TribeId>> => {
      const signs = await sign(camp, narrow);
      return { id: camp.id, body: new Group().add(ground(camp), ...signs.map((s) => s.mesh)), signs };
    }));
    return new Camps(data, narrow, parts, camps);
  }
}

/** Who is in which tribe, how much room it takes, and where it lies. */
function pitch(data: Dataset, narrow: boolean): Camp[] {
  const here = new Set(data.people.map((p) => p.id));
  const camps = TRIBES.map(({ id, name, people }) => ({ id, name, people: people.filter((p) => here.delete(p)), center: new Vector3(), radius: 0 }));
  if (here.size) {
    if (import.meta.env.DEV) console.error('In no tribe yet, see tribes.ts:', ...here);
    // Until someone decides, they are with the unaffiliated.
    camps.find((c) => c.id === 'this')!.people.push(...here);
  }
  for (const camp of camps) camp.radius = 1.7 + 1.22 * Math.sqrt(camp.people.length);
  for (const row of [0, 1, 2]) {
    const line = TRIBES.flatMap((t, i) => (t.spot[1] === row ? [{ camp: camps[i], spot: t.spot[0] }] : [])).sort((a, b) => a.spot - b.spot).map((t) => t.camp);
    const space = narrow ? 3 : 0.9;
    // On a phone the next ones stand in front of a second line of the name.
    const size = (c: Camp) => (narrow ? c.radius * 2 * DEEP + (linesOf(c, narrow).length - 1) * 2.4 : c.radius * 2);
    const whole = line.reduce((sum, c) => sum + size(c) + space, -space);
    let along = -whole / 2;
    for (const camp of line) {
      const middle = along + size(camp) / 2;
      if (narrow) camp.center.set((row - 1) * TALL.x, (-middle / 11) * TALL.rise, middle);
      else camp.center.set(middle, WIDE.y[row], WIDE.z[row]);
      along += size(camp) + space;
    }
  }
  return camps;
}

/** In one arc around the fire, or two if there are many; open at the front, with those who are tied to each other side by side. */
function seats({ people, radius }: Camp, major: Set<string>, pulls: ReturnType<typeof bonds>): Seat[] {
  const n = people.length;
  const outer = radius - 1.35;
  const single = n <= Math.floor((4.3 * outer) / 2.35) + 1;
  const inner = single ? 0 : Math.max(3, Math.round(n * 0.36));
  const arc = (count: number, r: number, half: number) =>
    Array.from({ length: count }, (_, i) => {
      const angle = count > 1 ? half * ((2 * i) / (count - 1) - 1) : 0;
      return { x: Math.sin(angle) * r, z: HEARTH - Math.cos(angle) * r * DEEP };
    });
  const spots = [...arc(n - inner, outer, 2.1), ...arc(inner, Math.max(2.4, outer - 2.2), 1.75)];
  const all = people.map((id, i): Seat => ({ id, ...spots[i], gap: major.has(id) ? 2.55 : 2.1 }));
  const ties = pulls.filter((b) => people.includes(b.a) && people.includes(b.b));
  const strain = () => {
    const by = new Map(all.map((s) => [s.id, s]));
    return ties.reduce((sum, { a, b, pull }) => sum + pull * Math.hypot(by.get(a)!.x - by.get(b)!.x, by.get(a)!.z - by.get(b)!.z), 0);
  };
  /** Any two change places when that brings people closer to their own. */
  const swap = (a: Seat, b: Seat) => ([a.id, b.id, a.gap, b.gap] = [b.id, a.id, b.gap, a.gap]);
  let best = strain();
  for (let round = 0; round < 6; round++) {
    for (const [i, a] of all.entries()) {
      for (const b of all.slice(i + 1)) {
        swap(a, b);
        const now = strain();
        if (now < best - 0.01) best = now;
        else swap(a, b);
      }
    }
  }
  settle(all, (s) => {
    // On the paper, out of the fire, and out of its light at the front.
    const k = (radius - 1.1) / Math.hypot(s.x, s.z / DEEP);
    if (k < 1) [s.x, s.z] = [s.x * k, s.z * k];
    const off = 2 / (Math.hypot(s.x, s.z - HEARTH) || 0.01);
    if (off > 1) [s.x, s.z] = [s.x * off, HEARTH + (s.z - HEARTH) * off];
    if (s.z > HEARTH && Math.abs(s.x) < 2) s.x = s.x < 0 ? -2 : 2;
    s.z = Math.min(s.z, radius * 0.5);
  }, 200);
  return all;
}

/** Part of a torn sheet, from one share of its radius to another; or, if `thick`, its side and what is under it. */
function torn(camp: Camp, size: number, from: number, to: number, low: number, thick = 0) {
  const [rings, around] = [thick ? 2 : Math.ceil((to - from) * 9), 84];
  const g = new PlaneGeometry(1, 1, around, rings);
  const p = g.attributes.position;
  const salt = Math.round(size * 100);
  const turn = chance(camp.id, salt) * 9;
  for (let i = 0; i < p.count; i++) {
    const step = i % (around + 1);
    const a = (step / around) * Math.PI * 2;
    const t = Math.floor(i / (around + 1)) / rings;
    const rip = (chance(`${camp.id}${step % around}`, salt) - 0.5) * 0.022;
    const rim = camp.radius * size * (1 + 0.035 * Math.sin(a * 3 + turn) + 0.025 * Math.sin(a * 5 - turn) + rip);
    const r = rim * (thick ? [1, 0.95, 0.2][t * 2] : MathUtils.lerp(from, to, t));
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r * DEEP];
    p.setXYZ(i, x, -z * SLOPE - low - Math.min(1, t * 2) * thick, z);
  }
  return flip(g);
}

/** Two sheets of torn paper, one on the other, with the wood and the stones of a fire. */
function ground(camp: Camp) {
  const color = PAINTS[camp.id];
  const pale = color.clone().lerp(PAPER, 0.34);
  const glow = GOLD.clone().lerp(PAPER, 0.3);
  const deep = color.clone().multiplyScalar(0.72);
  const sheets = [
    tint(torn(camp, 1, 0, 0.95, 0), (v) => pale.clone().lerp(glow, 0.75 * (1 - MathUtils.smoothstep(Math.hypot(v.x, v.z - HEARTH), 0.6, 3.2))), 0),
    // White where it was torn.
    tint(torn(camp, 1, 0.95, 1, 0), PAPER, 0),
    tint(torn(camp, 1, 1, 1, 0, 0.45), color, 0),
    tint(torn(camp, 1.09, 0.8, 1, 0.45), color, 0),
    tint(torn(camp, 1.09, 1, 1, 0.45, 0.9), deep, 1),
  ];
  const logs = [0.3, 1.35, 2.4].map((turn) => tint(new CylinderGeometry(0.15, 0.17, 1.9, 7).rotateZ(Math.PI / 2 - 0.12).rotateY(turn).translate(0, 0.2 - HEARTH * SLOPE, HEARTH), WOOD));
  const stones = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    const z = HEARTH + Math.sin(a) * 1.15;
    return tint(new IcosahedronGeometry(0.2 + 0.09 * chance(camp.id, i), 0).translate(Math.cos(a) * 1.15, 0.08 - z * SLOPE, z), STONE);
  });
  return cutout([...sheets, ...logs, ...stones]);
}

const signHigh = (narrow: boolean) => (narrow ? 2.7 : 2.25);

/** A tribe's name, in two lines if one would be too small. */
function linesOf({ name, radius }: Camp, narrow: boolean) {
  const words = name.split(' ');
  // A letter is about a third as wide as the sign is high.
  const wide = (text: string) => text.length * 0.35 * signHigh(narrow);
  const halves = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  return wide(name) * (narrow ? 0.7 : 0.82) < radius * 2.1 ? [name] : halves.sort((a, b) => Math.max(...a.map(wide)) - Math.max(...b.map(wide)))[0];
}

/** The name hangs at the front, turned up a little, where nobody stands. */
async function sign(camp: Camp, narrow: boolean) {
  const { id, radius } = camp;
  const high = signHigh(narrow);
  const room = radius * 2.1;
  const color = PAINTS[id].clone().lerp(PAPER, 0.72);
  const meshes = await Promise.all(linesOf(camp, narrow).map((text) => plate(text, color, high, [5, 9], [900, 901], true)));
  for (const mesh of meshes) mesh.geometry.computeBoundingBox();
  const fit = Math.min(1, ...meshes.map((m) => room / 2 / m.geometry.boundingBox!.max.x));
  return meshes.map((mesh, i) => {
    const down = i * high * fit * 0.66;
    mesh.position.set(0, -radius * DEEP * SLOPE - 0.75 - down * 0.9, radius * DEEP * 1.19 + down * 0.35);
    mesh.rotation.x = -0.4;
    mesh.userData.fit = fit;
    mesh.scale.setScalar(fit);
    return { mesh, half: { x: mesh.geometry.boundingBox!.max.x * fit, y: high * fit * 0.36 } };
  });
}

/** All the fires, as one thing to draw: tongues cut from paper, one inside the other, that turn to the camera. */
function flames(camps: Camp[]) {
  const lit = { value: 0 };
  const corners = [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]];
  const all = <T>(f: (c: Camp, corner: number[], i: number) => T[]) => new Float32Array(camps.flatMap((c, i) => corners.flatMap((k) => f(c, k, i) as number[])));
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(all(({ center }) => [center.x, center.y + 0.15 - HEARTH * SLOPE, center.z + HEARTH]), 3));
  g.setAttribute('corner', new BufferAttribute(all((_, k) => k), 2));
  g.setAttribute('seed', new BufferAttribute(all((_, __, i) => [i * 7.3]), 1));
  const mesh = new Mesh(g, new ShaderMaterial({
    uniforms: { ...clock, uLit: lit, uInk: { value: INK }, uPaper: { value: PAPER }, uGold: { value: GOLD } },
    vertexShader: /* glsl */ `
      attribute vec2 corner; attribute float seed; uniform float uLit; varying vec2 vAt; varying float vSeed;
      void main() {
        vAt = corner; vSeed = seed;
        vec4 v = viewMatrix * modelMatrix * vec4(position, 1.);
        v.xyz += (viewMatrix * vec4(0., corner.y * 2.5 * uLit, 0., 0.)).xyz + vec3(corner.x * 1.1 * uLit, 0., .3);
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uBoil; uniform vec3 uInk, uPaper, uGold; varying vec2 vAt; varying float vSeed; ${HASH}
      float tongue(vec2 p, float x, float high, float wide) {
        float h = p.y / high;
        float lean = (noise(vec2(h * 1.6 - uTime * 1.7, vSeed + x * 9.)) - .5) * .75 * h;
        return h < 0. || h > 1. ? -1. : sqrt(h) * (1. - h) * 2.6 * wide - abs(p.x - x * (1. - h * .3) - lean);
      }
      float fire(float size) {
        vec2 p = vec2(vAt.x, vAt.y - .03) / size;
        float flicker = .9 + .1 * noise(vec2(uBoil * 2.3, vSeed));
        return max(tongue(p, 0., .95 * flicker, .42), max(tongue(p, -.36, .6, .27), tongue(p, .38, .66 * flicker, .26)));
      }
      void main() {
        if (fire(1.) < -.09) discard;
        vec3 color = fire(1.) < -.03 ? uPaper : fire(1.) < .03 ? uInk : vec3(.86, .13, .03);
        if (fire(.78) > 0.) color = vec3(1., .42, .04);
        if (fire(.55) > 0.) color = uGold * 1.15;
        if (fire(.32) > 0.) color = vec3(1.2, 1.15, .9);
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  return { mesh, lit };
}
