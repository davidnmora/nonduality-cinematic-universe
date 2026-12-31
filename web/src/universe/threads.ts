/** Links between people as threads of light, running from teacher to student. */
import { AdditiveBlending, DoubleSide, Mesh, ShaderMaterial, Vector3, type InstancedBufferGeometry } from 'three';
import { drawn, groupOf, type StreamId, type Tie } from '../lib/streams';
import type { Relation } from '../lib/data';
import type { Crowd } from './figures';
import { chance, clock, PAINT } from './look';
import { ribbon, RIBBON } from './ribbon';

export class Threads {
  readonly mesh: Mesh;
  readonly ties: Tie[];
  private geometry: InstancedBufferGeometry;
  private glow: Float32Array;
  private chosen: string | null = null;
  /** Whether teaching ties show while nobody is chosen. */
  ambient = true;
  hidden = false;

  /** `strength`: light adds up faster where the picture is not drawn in linear colour. */
  constructor(relations: Relation[], home: Map<string, StreamId>, private strength: number) {
    this.ties = drawn(relations);
    const n = this.ties.length;
    this.glow = new Float32Array(n);
    this.geometry = ribbon(n, { iA: 3, iB: 3, iC: 3, iPaint: 3, iGlow: 3 });
    this.ties.forEach((t, i) => PAINT[home.get(t.to)!].toArray(this.geometry.attributes.iPaint.array, i * 3));
    this.mesh = new Mesh(
      this.geometry,
      new ShaderMaterial({
        side: DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: clock,
        vertexShader: /* glsl */ `
          attribute vec3 iA, iB, iC, iPaint, iGlow; varying vec3 vPaint, vGlow; varying vec2 vAt;
          ${RIBBON}
          void main() {
            vPaint = iPaint; vGlow = iGlow; vAt = position.xz;
            float far = -(viewMatrix * vec4(iB, 1.)).z;
            // Thin at the teacher, thick at the student, and never thinner than the screen can show.
            float width = max(mix(.035, .12, position.x) * iGlow.z, far * .0011);
            gl_Position = projectionMatrix * vec4(ribbonPoint(iA, iB, iC, width), 1.);
            if (iGlow.x < .004) gl_Position = vec4(2., 2., 2., 1.);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime; varying vec3 vPaint, vGlow; varying vec2 vAt;
          void main() {
            float core = 1. - vAt.y * vAt.y;
            float run = fract(vAt.x - uTime * .22 - vGlow.y);
            float pulse = pow(run, 14.) * 1.6;
            vec3 color = mix(vPaint, vec3(1., .9, .7), .25 + pulse * .2) * (core * .75 + pulse * core) * vGlow.x;
            gl_FragColor = vec4(color, 1.);
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }

  choose(person: string | null) {
    this.chosen = person;
  }

  /** The people a person has a link with. */
  around(person: string) {
    return new Set(this.ties.filter((t) => t.from === person || t.to === person).flatMap((t) => [t.from, t.to]));
  }

  private goal(t: Tie) {
    if (this.hidden) return 0;
    const group = groupOf(t);
    if (this.chosen) {
      if (t.from !== this.chosen && t.to !== this.chosen) return 0;
      return group === 'teacher' ? 0.75 : group === 'company' ? 0.22 : 0.45;
    }
    if (!this.ambient) return 0;
    return group === 'teacher' ? 0.3 : group === 'time' ? 0.17 : 0;
  }

  update(dt: number, crowd: Crowd) {
    const { iA, iB, iC, iGlow } = this.geometry.attributes;
    const [a, c, b] = [new Vector3(), new Vector3(), new Vector3()];
    this.ties.forEach((t, i) => {
      this.glow[i] += (this.goal(t) - this.glow[i]) * (1 - Math.exp(-dt * 5));
      iGlow.array.set([this.glow[i] * this.strength, chance(t.id), groupOf(t) === 'teacher' ? 1.25 : 0.8], i * 3);
      if (this.glow[i] < 0.004) return;
      const teacher = crowd.figures[crowd.index.get(t.to)!];
      const student = crowd.figures[crowd.index.get(t.from)!];
      a.copy(teacher.at).setY(teacher.at.y + 1.1 * teacher.scale);
      c.copy(student.at).setY(student.at.y + 1.1 * student.scale);
      b.lerpVectors(a, c, 0.5);
      b.y += 1.5 + Math.min(26, a.distanceTo(c) * 0.42);
      a.toArray(iA.array, i * 3);
      b.toArray(iB.array, i * 3);
      c.toArray(iC.array, i * 3);
    });
    for (const x of [iA, iB, iC, iGlow]) x.needsUpdate = true;
  }
}
