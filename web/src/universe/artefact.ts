/** The artefacts: the Final Scripture, bound in chains; the Unstruck Song, which hums; and the Borrowed Glasses. */
import {
  AdditiveBlending, BoxGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3, type BufferGeometry,
} from 'three';
import { cutout, tint } from './cutout';
import { clock, GOLD, PAPER } from './look';
import type { QuestionId } from './questions';

export interface Artefact {
  group: Group;
  /** 0 sealed, 1 open. */
  open(t: number): void;
  /** How bright it is, from 0 to 1. */
  glow(t: number): void;
}

const LEATHER = new Color('#7a2333');
const SPINE = new Color('#55162a');
const IRON = new Color('#8d8aa0');
const BRASS = new Color('#e0a23a');

export const artefact = (id: QuestionId): Artefact => ({ enlightenment: scripture, self: song, awake: glasses })[id]();

/** Light with nothing to hold it: a soft round glow, and rings that widen like a struck bell for the one nobody struck. */
function halo(size: number, rings: number) {
  const strength = { value: 0 };
  const mesh = new Mesh(
    new PlaneGeometry(size, size),
    new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
      uniforms: { ...clock, uStrength: strength, uRings: { value: rings } },
      vertexShader: /* glsl */ `
        varying vec2 vAt;
        void main() {
          vAt = position.xy / ${(size / 2).toFixed(2)};
          vec4 view = modelViewMatrix * vec4(0., 0., 0., 1.);
          view.xy += position.xy * length(modelMatrix[0].xyz);
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt; uniform float uTime, uStrength, uRings;
        void main() {
          float r = length(vAt);
          float edge = 1. - smoothstep(.55, 1., r);
          float glow = .05 / (r * r + .07) * edge;
          float wave = abs(fract(r * 3.2 - uTime * .55) - .5) * 2.;
          float ring = smoothstep(.84, .95, wave) * edge * smoothstep(.25, .4, r) * uRings;
          gl_FragColor = vec4(vec3(1., .74, .36) * (glow + ring * .55) * uStrength, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.renderOrder = 2;
  return { mesh, strength };
}

function scripture(): Artefact {
  const group = new Group();
  const [w, h, d] = [3.6, 4.7, 1.15];
  const box = (x: number, y: number, z: number, wide: number, high: number, deep: number) => new BoxGeometry(wide, high, deep).translate(x, y, z);
  /** Brass on the corners and a circle in the middle that does not quite close. `side` is where the cover faces. */
  const brass = (side: number, z: number): BufferGeometry[] => [
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => tint(box(x * (w / 2 - 0.36), y * (h / 2 - 0.36), z, 0.8, 0.8, 0.12), BRASS, 0.4)),
    tint(new TorusGeometry(0.98, 0.13, 8, 40, Math.PI * 1.78).rotateZ(1.9).translate(0, 0, z + side * 0.04), GOLD, 0.2),
  ];
  const body = cutout([
    tint(box(0, 0, -d / 2 + 0.1, w, h, 0.2), LEATHER, 0.6),
    tint(box(-w / 2 + 0.02, 0, 0, 0.24, h, d), SPINE, 0.6),
    tint(box(0.02, 0, 0, w - 0.36, h - 0.4, d - 0.42), PAPER, 0.8),
    ...[-1.5, -0.5, 0.5, 1.5].map((y) => tint(box(-w / 2 - 0.1, y, 0, 0.12, 0.2, d + 0.06), BRASS, 0.3)),
    ...brass(-1, -d / 2),
  ]);
  const cover = new Group();
  const front = cutout([tint(box(0, 0, 0, w, h, 0.2), LEATHER, 0.6), ...brass(1, 0.1)]);
  front.position.set(w / 2, 0, 0);
  cover.position.set(-w / 2, 0, d / 2 - 0.1);
  cover.add(front);

  // Two chains, once round the middle each way, every other link on its side.
  const links = (round: (a: number) => Vector3, count: number, upright: boolean) =>
    Array.from({ length: count }, (_, i) => {
      const at = round(i / count);
      const next = round((i + 1) / count).sub(at).normalize();
      const link = new TorusGeometry(0.2, 0.075, 6, 12).scale(1.5, 1, 1);
      if (i % 2) link.rotateX(Math.PI / 2);
      if (upright) link.rotateZ(Math.PI / 2).rotateX(-Math.atan2(next.z, next.y));
      else link.rotateY(-Math.atan2(next.z, next.x));
      return tint(link.translate(at.x, at.y, at.z), IRON, 0.3);
    });
  /** Along the edge of a box, by its two half sizes. */
  const around = (a: number, b: number) => (t: number): [number, number] => {
    const whole = 4 * (a + b);
    let s = t * whole;
    if (s < 2 * a) return [-a + s, b];
    if ((s -= 2 * a) < 2 * b) return [a, b - s];
    if ((s -= 2 * b) < 2 * a) return [a - s, -b];
    return [-a, -b + (s - 2 * a)];
  };
  const across = around(w / 2 + 0.28, d / 2 + 0.2);
  const upward = around(h / 2 + 0.26, d / 2 + 0.2);
  const chains = cutout([
    ...links((t) => new Vector3(across(t)[0], 0, across(t)[1]), 24, false),
    ...links((t) => new Vector3(0, ...upward(t)), 28, true),
    tint(box(0, -0.12, d / 2 + 0.42, 1.15, 0.95, 0.36), BRASS, 0.4),
    tint(new TorusGeometry(0.36, 0.1, 8, 20, Math.PI).translate(0, 0.36, d / 2 + 0.42), IRON, 0.3),
    tint(new CylinderGeometry(0.13, 0.13, 0.1, 12).rotateX(Math.PI / 2).translate(0, -0.08, d / 2 + 0.62), new Color('#1c1826'), 0),
  ]);
  const shine = halo(15, 0);
  group.add(body, cover, chains, shine.mesh);
  return {
    group,
    open(t) {
      const burst = Math.min(1, t * 2.4);
      const turn = Math.max(0, t - 0.25) / 0.75;
      chains.visible = burst < 1;
      chains.scale.setScalar(1 + burst * 0.9);
      chains.position.y = -burst * burst * 5;
      cover.rotation.y = -2.25 * turn * turn * (3 - 2 * turn);
    },
    glow: (t) => void (shine.strength.value = t),
  };
}

/** Folded at first. They open their arms, and the lenses fill with light. */
function glasses(): Artefact {
  const group = new Group();
  const [r, apart] = [1.5, 1.95];
  const frame = cutout([
    ...[-1, 1].map((side) => tint(new TorusGeometry(r, 0.2, 10, 48).scale(1.08, 1, 1).translate(side * apart, 0, 0), GOLD, 0.3)),
    tint(new TorusGeometry(0.5, 0.15, 8, 20, Math.PI).translate(0, 0.12, 0), GOLD, 0.3),
    ...[-1, 1].map((side) => tint(new BoxGeometry(0.42, 0.5, 0.3).translate(side * (apart + r * 1.08 + 0.12), 0.45, -0.05), BRASS, 0.3)),
  ]);
  const arms = [-1, 1].map((side) => {
    const arm = new Group();
    arm.position.set(side * (apart + r * 1.08 + 0.14), 0.45, -0.2);
    arm.add(cutout([
      tint(new BoxGeometry(0.16, 0.26, 3.6).translate(0, 0, -1.8), BRASS, 0.3),
      tint(new BoxGeometry(0.16, 0.26, 1.1).rotateX(-0.75).translate(0, -0.36, -3.9), BRASS, 0.3),
    ]));
    group.add(arm);
    return arm;
  });
  const strength = { value: 0 };
  const lens = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    uniforms: { ...clock, uStrength: strength },
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      varying vec2 vAt; uniform float uTime, uStrength;
      void main() {
        float gleam = smoothstep(.12, .0, abs(fract((vAt.x + vAt.y) * .22 - uTime * .12) - .5) - .06);
        gl_FragColor = vec4((vec3(.3, .55, .75) * .35 + vec3(1., .9, .7) * gleam * .55) * uStrength + vec3(1., .85, .55) * max(0., uStrength - .95) * 2., 1.);
        #include <colorspace_fragment>
      }`,
  });
  const lenses = [-1, 1].map((side) => {
    const disc = new Mesh(new CircleGeometry(r, 40).scale(1.08, 1, 1), lens);
    disc.position.set(side * apart, 0, 0.02);
    return disc;
  });
  const shine = halo(17, 0);
  shine.mesh.position.z = -0.8;
  group.add(frame, ...lenses, shine.mesh);
  return {
    group,
    open(t) {
      const e = t * t * (3 - 2 * t);
      arms.forEach((arm, i) => (arm.rotation.y = (i ? 1 : -1) * (1 - e) * 1.45));
      group.scale.setScalar(1 + e * 0.25);
    },
    glow(t) {
      strength.value = t;
      shine.strength.value = t * 0.8;
    },
  };
}

function song(): Artefact {
  const group = new Group();
  const half = (up: boolean) => {
    const shell = new SphereGeometry(2, 40, 14, 0, Math.PI * 2, up ? 0 : Math.PI / 2, Math.PI / 2);
    const band = new TorusGeometry(2.02, 0.1, 8, 48).rotateX(Math.PI / 2).translate(0, up ? 0.1 : -0.1, 0);
    const lines = [0.75, 1.35].map((y) => new TorusGeometry(Math.sqrt(4 - y * y) + 0.02, 0.055, 6, 40).rotateX(Math.PI / 2).translate(0, up ? y : -y, 0));
    return cutout([tint(shell, GOLD, 0.5), tint(band, BRASS, 0.3), ...lines.map((l) => tint(l, BRASS, 0.3))]);
  };
  const [top, bottom] = [half(true), half(false)];
  const hoops = [[1.1, 0.3, 3], [-0.7, 0.9, 3.5]].map(([x, y, r]) => {
    const hoop = cutout([tint(new TorusGeometry(r, 0.07, 6, 72), BRASS, 0.2)]);
    hoop.rotation.set(x, y, 0);
    return hoop;
  });
  const heart = new Mesh(new SphereGeometry(1.25, 24, 16), new ShaderMaterial({
    vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'void main() { gl_FragColor = vec4(1.9, 1.6, 1.05, 1.);\n#include <colorspace_fragment>\n}',
  }));
  const hum = halo(19, 1);
  group.add(top, bottom, ...hoops, heart, hum.mesh);
  return {
    group,
    open(t) {
      const e = t * t * (3 - 2 * t);
      top.position.y = e * 2.1;
      bottom.position.y = -e * 2.1;
      heart.visible = t > 0;
      hoops.forEach((hoop, i) => (hoop.rotation.z = clock.uTime.value * (i ? -0.5 : 0.4)));
    },
    glow: (t) => void (hum.strength.value = t),
  };
}
