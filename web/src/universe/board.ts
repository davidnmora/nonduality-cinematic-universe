/** Power Levels: a great sheet of blue paper with two axes ruled on it. */
import { BoxGeometry, Group, MathUtils, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import { AXES, keyOf, loadDrafts, valueOf, type AxisId } from '../lib/character';
import type { Dataset } from '../lib/data';
import { settle, type Arrangement } from './arrangement';
import { cutout, discard, plate, tint } from './cutout';
import { clock, GOLD, HASH, PAPER } from './look';

export interface Axes {
  x: AxisId;
  y: AxisId;
}

const HALF = { x: 28, z: 20 };
const LOW = -4;

export class Board {
  private group = new Group();
  private changing = new Group();
  private values: Map<string, number>;

  constructor(private data: Dataset) {
    this.values = new Map([...data.scores.map((s) => [keyOf(s.person, s.axis), s.value] as const), ...Object.entries(loadDrafts(data.scores))]);
    this.group.add(sheet(), this.changing);
  }

  arrange(axes: Axes): Arrangement {
    const { people } = this.data;
    const value = (i: number, axis: AxisId) => valueOf(people[i], axis, this.values) ?? 0;
    const room = { x: HALF.x - 2.5, z: HALF.z - 2.5 };
    const goal = people.map((_, i) => ({ x: value(i, axes.x) * room.x, z: -value(i, axes.y) * room.z }));
    const spots = people.map((p, i) => ({ x: goal[i].x + i * 1e-3, z: goal[i].z, gap: p.major ? 2.7 : 2.15 }));
    settle(spots, (s, i) => {
      s.x = MathUtils.clamp(s.x + (goal[i].x - s.x) * 0.02, -room.x, room.x);
      s.z = MathUtils.clamp(s.z + (goal[i].z - s.z) * 0.02, -room.z, room.z);
    });
    const at = new Map(people.map((p, i) => [p.id, new Vector3(spots[i].x, LOW, spots[i].z)]));
    // Playful people cannot keep still.
    const manner = new Map(people.map((p, i) => {
      const playful = value(i, 'serious-playful');
      return [p.id, { hop: playful > 0.15 ? 0.25 + playful * 1.05 : 0 }];
    }));
    this.furnish(axes);
    const { group } = this;
    return {
      at,
      manner,
      scenery: {
        group,
        show: (t) => {
          // The sheet unrolls from the middle.
          const wide = MathUtils.smoothstep(t, 0, 0.7);
          group.children[0].scale.set(Math.max(0.001, wide), 1, Math.max(0.001, MathUtils.smoothstep(t, 0.15, 0.85)));
        },
      },
      view: { target: new Vector3(0, -6.5, 0), wide: 40, high: 20, rise: 0.62 },
      bounds: { low: new Vector3(-34, -10, -26), high: new Vector3(34, 14, 28), far: 125 },
    };
  }

  private round = 0;

  private furnish(axes: Axes) {
    for (const old of [...this.changing.children]) discard(old);
    const round = ++this.round;
    const axis = (id: AxisId) => AXES.find((a) => a.id === id)!;
    const signs: [string, Vector3][] = [
      [axis(axes.x).low, new Vector3(-HALF.x - 4.5, LOW + 1, -1)],
      [axis(axes.x).high, new Vector3(HALF.x + 4.5, LOW + 1, -1)],
      [axis(axes.y).high, new Vector3(0, LOW + 4.6, -HALF.z - 2)],
      [axis(axes.y).low, new Vector3(6, LOW - 0.9, HALF.z + 1.5)],
    ];
    signs.forEach(async ([text, spot]) => {
      const sign = await plate(text, PAPER, 2.3, [14, 24]);
      if (round !== this.round) return discard(sign);
      sign.position.copy(spot);
      this.changing.add(sign);
    });
  }
}

/** Dark blue paper with a hand-ruled grid, cream where the scissors went. */
function sheet() {
  const [w, d] = [HALF.x * 2, HALF.z * 2];
  const group = new Group();
  const top = new Mesh(
    new PlaneGeometry(w, d).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      uniforms: { ...clock, uSize: { value: [w, d] }, uPaper: { value: PAPER }, uGold: { value: GOLD } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */ `
        uniform vec2 uSize; uniform vec3 uPaper, uGold; uniform float uBoil; varying vec2 vUv; ${HASH}
        float rule(float x, float width) { float f = fwidth(x); return (1. - smoothstep(width, width + f * 1.5, abs(x))) * min(1., width / f + .25); }
        void main() {
          vec2 p = (vUv - .5) * uSize;
          vec2 q = p + (vec2(noise(p.yx * .35 + uBoil * .7), noise(p * .35 + 40. + uBoil * .7)) - .5) * .16;
          vec3 color = vec3(.02, .03, .11) * (.8 + .4 * noise(p * .4)) + vec3(.02) * noise(p * 6.);
          vec2 cell = fract(q / 4.) - .5;
          float grid = max(rule((abs(cell.x) - .5) * 4., .03), rule((abs(cell.y) - .5) * 4., .03));
          color = mix(color, vec3(.25, .4, .85), grid * .38);
          // The axes are drawn twice, as one does, with an arrow at the far ends.
          vec2 a = abs(q);
          float axes = max(rule(q.x, .07) * step(a.y, uSize.y * .5 - 1.4), rule(q.y, .07) * step(a.x, uSize.x * .5 - 1.4));
          axes = max(axes, .5 * max(rule(q.x + .16 + .004 * p.y, .03), rule(q.y - .15 + .003 * p.x, .03)));
          vec2 tip = uSize * .5 - 1.3;
          float head = max(rule(abs(q.x) + (a.y - tip.y) , .09) * step(tip.y - 1.3, a.y), rule(abs(q.y) + (a.x - tip.x), .09) * step(tip.x - 1.3, a.x));
          color = mix(color, uPaper, max(axes, head) * .85);
          vec2 rim = uSize * .5 - abs(p);
          float edge = min(rim.x, rim.y) + (noise(p * .8) - .5) * .12;
          color = mix(uPaper, color, smoothstep(.28, .32, edge));
          gl_FragColor = vec4(color, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  top.position.y = LOW - 0.02;
  const slab = cutout([tint(new BoxGeometry(w - 0.1, 0.7, d - 0.1).translate(0, LOW - 0.42, 0), GOLD.clone().multiplyScalar(0.55))]);
  group.add(top, slab);
  return group;
}
