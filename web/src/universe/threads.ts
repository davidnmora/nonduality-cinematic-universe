/** Links between people: teaching as painted ribbons with light running from teacher to student, the rest as threads of light. */
import { CustomBlending, DoubleSide, OneFactor, OneMinusSrcAlphaFactor, Mesh, ShaderMaterial, Vector3, type InstancedBufferGeometry } from 'three';
import { drawn, groupOf, type StreamId, type Tie } from '../lib/streams';
import type { Relation } from '../lib/data';
import { TAUGHT } from './bonds';
import type { Crowd } from './figures';
import { chance, clock, PAINT, PAPER } from './look';
import { ribbon, RIBBON } from './ribbon';

/** Painted lines with light running along them, from the first of their three points to the last. */
export function painted(count: number) {
  const geometry = ribbon(count, { iA: 3, iB: 3, iC: 3, iPaint: 3, iGlow: 4, iGrown: 1 });
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      // Paint covers what is behind it and light adds to it, in one go.
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      uniforms: clock,
      vertexShader: /* glsl */ `
        attribute vec3 iA, iB, iC, iPaint; attribute vec4 iGlow; attribute float iGrown; varying float vGrown; varying vec3 vPaint; varying vec4 vGlow; varying vec2 vAt;
        ${RIBBON}
        void main() {
          vPaint = iPaint; vGrown = iGrown; vGlow = iGlow; vAt = position.xz;
          float far = -(viewMatrix * vec4(iB, 1.)).z;
          // Thin at the teacher, thick at the student, and never thinner than the screen can show.
          float width = max(mix(iGlow.w > .5 ? .036 : .045, iGlow.w > .5 ? .15 : .1, position.x) * iGlow.z, far * (iGlow.w > .5 ? .0013 * iGlow.z : .0011));
          gl_Position = projectionMatrix * vec4(ribbonPoint(iA, iB, iC, width), 1.);
          if (iGlow.x < .004) gl_Position = vec4(2., 2., 2., 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime; varying float vGrown; varying vec3 vPaint; varying vec4 vGlow; varying vec2 vAt;
        void main() {
          if (vAt.x > vGrown) discard;
          float core = 1. - vAt.y * vAt.y;
          float run = fract(vAt.x - uTime * .22 - vGlow.y);
          float pulse = pow(run, 14.) * 1.6;
          vec3 color = mix(vPaint, vec3(1., .9, .7), .25 + pulse * .2) * (core * .75 + pulse * core) * vGlow.x;
          float cover = 0.;
          if (vGlow.w > .5) {
            // Paint with an inked edge, so that it shows on pale ground as well as in the dark.
            float edge = smoothstep(.62, .74, abs(vAt.y));
            vec3 paint = mix(vPaint * 1.15 + .12, vec3(1., .95, .8), min(1., pulse * .6));
            cover = min(1., vGlow.x);
            color = mix(paint, vec3(.012, .009, .02), edge) * cover;
          }
          gl_FragColor = vec4(color, cover);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return { geometry, mesh };
}

export class Threads {
  readonly mesh: Mesh;
  readonly ties: Tie[];
  private geometry: InstancedBufferGeometry;
  private glow: Float32Array;
  /** How far each tie has grown from teacher to student: it waits until both stand. */
  private grown: Float32Array;
  private chosen: string | null = null;
  /** Someone pointed at, whose circle shows while nobody is chosen. */
  pointed: string | null = null;
  /** Whether teaching ties show while nobody is chosen. */
  ambient = true;
  /** During the origin story, descent shows as well: it is what joins the centuries. */
  telling = false;
  hidden = false;

  /** `strength`: light adds up faster where the picture is not drawn in linear colour. */
  constructor(relations: Relation[], home: Map<string, StreamId>, private strength: number) {
    this.ties = drawn(relations);
    const n = this.ties.length;
    this.glow = new Float32Array(n);
    this.grown = new Float32Array(n);
    ({ geometry: this.geometry, mesh: this.mesh } = painted(n));
    // The green of the pathless is lost on its own ground, so there the ties are pale.
    this.ties.forEach((t, i) => PAINT[home.get(t.to)!].clone().lerp(PAPER, home.get(t.to) === 'open' ? 0.6 : 0).toArray(this.geometry.attributes.iPaint.array, i * 3));
  }

  choose(person: string | null) {
    this.chosen = person;
  }

  private lines = new Map<string, Set<Tie>>();
  /** Every tie on the way up through their teachers' teachers and down through their students' students, as far as it goes. */
  private lineage(person: string) {
    const known = this.lines.get(person);
    if (known) return known;
    const line = new Set<Tie>();
    for (const [near, far] of [['from', 'to'], ['to', 'from']] as const) {
      const seen = new Set([person]);
      for (const who of seen) {
        for (const t of this.ties) {
          if (t[near] !== who || !TAUGHT.includes(groupOf(t))) continue;
          line.add(t);
          seen.add(t[far]); // a set that grows is walked to its new end
        }
      }
    }
    this.lines.set(person, line);
    return line;
  }

  /** Those a person has a link with, and their whole lineage in both directions. */
  around(person: string) {
    return new Set([...this.ties.filter((t) => t.from === person || t.to === person), ...this.lineage(person)].flatMap((t) => [t.from, t.to]));
  }

  /** Their teachers and students. */
  taught(person: string) {
    return this.ties.filter((t) => ['teacher', 'time'].includes(groupOf(t)) && (t.from === person || t.to === person)).map((t) => (t.from === person ? t.to : t.from));
  }

  private goal(t: Tie) {
    if (this.hidden) return 0;
    const group = groupOf(t);
    const who = this.chosen ?? this.pointed;
    if (who) {
      if (this.lineage(who).has(t)) return group === 'teacher' ? 1 : 0.85;
      if (t.from !== who && t.to !== who) return 0;
      return group === 'company' ? (this.chosen ? 0.1 : 0.6) : this.chosen ? 0.3 : 0.8;
    }
    if (!this.ambient) return 0;
    return group === 'teacher' ? 0.95 : group === 'time' ? 0.85 : group === 'lineage' && this.telling ? 0.7 : 0;
  }

  update(dt: number, crowd: Crowd) {
    const { iA, iB, iC, iGlow, iGrown } = this.geometry.attributes;
    const [a, c, b] = [new Vector3(), new Vector3(), new Vector3()];
    this.ties.forEach((t, i) => {
      this.glow[i] += (this.goal(t) - this.glow[i]) * (1 - Math.exp(-dt * 5));
      const group = groupOf(t);
      const taught = TAUGHT.includes(group);
      iGlow.array.set([this.glow[i] * (taught ? 1 : this.strength), chance(t.id), group === 'teacher' ? 1.3 : 0.75, Number(taught)], i * 4);
      const teacher = crowd.figures[crowd.index.get(t.to)!];
      const student = crowd.figures[crowd.index.get(t.from)!];
      const away = [teacher, student].some((f) => f.trip && (!f.walks || f.present < 0.5));
      this.grown[i] = away ? Math.max(0, this.grown[i] - dt * 4) : Math.min(1, this.grown[i] + dt / 0.9);
      iGrown.array[i] = this.grown[i] * this.grown[i] * (3 - 2 * this.grown[i]);
      if (this.glow[i] < 0.004) return;
      a.copy(teacher.at).setY(teacher.at.y + 1.1 * teacher.scale);
      c.copy(student.at).setY(student.at.y + 1.1 * student.scale);
      b.lerpVectors(a, c, 0.5);
      // Low over the heads between neighbours, high from island to island.
      b.y += 1 + Math.min(20, a.distanceTo(c) * 0.36);
      a.toArray(iA.array, i * 3);
      b.toArray(iB.array, i * 3);
      c.toArray(iC.array, i * 3);
    });
    for (const x of [iA, iB, iC, iGlow, iGrown]) x.needsUpdate = true;
  }
}
