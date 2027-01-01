/** The Convergence: a bowl of seats around an altar, light that rises from everyone, the artefact it becomes, and its way onto the cinema's screen. */
import {
  AdditiveBlending, CanvasTexture, CylinderGeometry, DoubleSide, Group, InstancedBufferGeometry, LatheGeometry, LinearMipmapLinearFilter, MathUtils, Mesh, PlaneGeometry,
  ShaderMaterial, SRGBColorSpace, Vector2, Vector3, type BufferAttribute, type Color, type IUniform,
} from 'three';
import { faceUrl, type Dataset, type Quote } from '../lib/data';
import type { StreamId } from '../lib/streams';
import type { Arrangement, Manner, View } from './arrangement';
import { artefact, type Artefact } from './artefact';
import { keepsake } from './atlas';
import { cutout, tint } from './cutout';
import type { Crowd, Mood } from './figures';
import { GIFT, GIFTS, programme, READING, SKY } from './letterbox';
import { chance, clock, GOLD, HASH, PAINT, PAPER } from './look';
import { PROPS } from './propArt';
import type { QuestionId } from './questions';
import { live, ribbon, RIBBON } from './ribbon';
import { shaft } from './stage';

/** The ritual, step by step. Those without a length in SECONDS wait for the visitor. In the last four everyone is in the cinema. */
export const PHASES = ['question', 'gathering', 'offering', 'strain', 'silence', 'descent', 'ready', 'theatre', 'screening', 'truth', 'after'] as const;
const HALL = PHASES.indexOf('ready');
export type Phase = (typeof PHASES)[number];
const SECONDS: Partial<Record<Phase, number>> = { question: 4, gathering: 6.5, strain: 5.5, silence: 2.5, descent: 5.5, theatre: 4.4, screening: 3.4 };

const LOW = -5;
const ROWS = [8.6, 11.1, 13.6, 16.1, 18.6];
const RISE = 1.2;
/** Half of the opening toward the camera, and the space between two streams, as angles. */
const DOOR = 0.7;
const AISLE = 0.09;
/** The streams as they sit, from the right of the opening round to the left, so that nobody has to fly across. */
const ROUND: StreamId[] = ['open', 'modern', 'mystics', 'tibetan', 'theravada', 'zen', 'advaita'];
/** Where all light meets, and where the artefact comes to rest. */
const MEET = new Vector3(0, 16.5, 0);
const REST = 5.1;
/** Where it waits, in the world, while everyone finds a seat in the cinema. */
const HOVER = new Vector3(0, 7.5, 0);

/** Level ground at the opening, rising to the back. */
const slope = (angle: number) => MathUtils.smoothstep(Math.abs(angle), DOOR * 0.55, DOOR * 1.9);
/** The angle of a point around the altar, 0 toward the camera. */
const angleOf = (x: number, z: number) => Math.atan2(x, z);

const VIEWS: Partial<Record<Phase, View & { seconds: number }>> & Record<'question' | 'offering', View> = {
  question: { target: new Vector3(0, -1, 0), wide: 21, high: 13.5, rise: 0.4, seconds: 3.6 },
  gathering: { target: new Vector3(0, -0.5, 0), wide: 21, high: 13, rise: 0.4, seconds: 5 },
  offering: { target: new Vector3(0, 3.2, 0), wide: 18, high: 12, rise: 0.27, seconds: 9 },
  strain: { target: new Vector3(0, 5.5, 0), wide: 15, high: 11, rise: 0.14, seconds: 5.5 },
  silence: { target: new Vector3(0, 3, 0), wide: 12, high: 8.5, rise: 0.13, seconds: 0 },
  descent: { target: new Vector3(0, 0.6, 0), wide: 7.5, high: 6.2, rise: 0.13, seconds: 5.5 },
  ready: { target: new Vector3(0, 0.3, 0), wide: 6.5, high: 5.6, rise: 0.13, seconds: 3 },
};
const MOOD: Partial<Record<Phase, Mood>> = { offering: 'offer', strain: 'strain', silence: 'strain', descent: 'kneel', ready: 'kneel', after: 'nod' };

const ease = (t: number) => t * t * (3 - 2 * t);
const within = (t: number, a: number, b: number) => ease(MathUtils.clamp((t - a) / (b - a), 0, 1));

/** How far a gift is on its way from the giver to the middle of the picture, and from there into the light, by seconds since it began. One of them is hard to part with. */
const given = (person: string, t: number) => ({
  out: within(t, 0, 1.3) - (person === 'ram-dass' ? 0.5 * (within(t, 1.9, 2.3) - within(t, 2.7, 3.1)) : 0),
  up: within(t, GIFT - 1.1, GIFT - 0.1),
});

export class Convergence {
  readonly arrangement: Arrangement;
  phase: Phase = 'question';
  /** Seconds into the phase, and since everything began. */
  private t = 0;
  private group = new Group();
  private light: { go: IUniform<number>; power: IUniform<number>; out: IUniform<number> } = { go: { value: 0 }, power: { value: 0 }, out: { value: 0 } };
  /** Seconds of reading, and seconds of everything being drawn into the light. */
  private reading = { value: 0 };
  private pull = { value: 0 };
  /** How much of the height a black bar covers. */
  readonly bar = { value: 0 };
  private words: Mesh<InstancedBufferGeometry, ShaderMaterial> | null = null;
  /** What each giver has to give, as one large picture. */
  private gifts = new Map<string, Mesh<PlaneGeometry, ShaderMaterial>>();
  private plan = programme(false);
  /** 1 in a narrow window. */
  private slim = { value: 0 };
  /** Holds the artefact, in world coordinates, so that it can leave the hall. */
  readonly afloat = new Group();
  private carried = new Group();
  /** The middle of the cinema's screen. */
  readonly screen = new Vector3();
  private things = new Map<QuestionId, Artefact>();
  private thing: Artefact | null = null;
  private beam: Mesh;
  /** How much light is left on the bowl. */
  private dusk = { value: 1 };
  private opened = 0;
  private lit = 0;
  running = false;
  /** The artefact was there at once. */
  again = false;

  constructor(private data: Dataset, home: Map<string, StreamId>, private strength: number, private small: boolean, private changed: (phase: Phase) => void) {
    const at = new Map<string, Vector3>();
    const manner = new Map<string, Manner>(data.people.map((p) => [p.id, { bare: true }]));
    const wedges = new Map<StreamId, [number, number]>();
    const open = 2 * (Math.PI - DOOR) - AISLE * (ROUND.length - 1);
    let from = DOOR;
    for (const stream of ROUND) {
      const members = data.people.filter((p) => home.get(p.id) === stream).sort((a, b) => Number(b.major) - Number(a.major) || chance(a.id, 51) - chance(b.id, 51));
      const width = (open * members.length) / data.people.length;
      wedges.set(stream, [from, from + width]);
      // Every row takes its share by length, the widely known in front.
      const whole = ROWS.reduce((a, b) => a + b, 0);
      let taken = 0;
      let share = 0;
      ROWS.forEach((r, row) => {
        share += (members.length * r) / whole;
        const seats = members.slice(taken, row === ROWS.length - 1 ? undefined : Math.round(share));
        taken += seats.length;
        seats.forEach((p, i) => {
          const angle = from + (width * (i + 0.5)) / seats.length;
          at.set(p.id, new Vector3(Math.sin(angle) * r, LOW + (row + 1) * RISE * slope(turnBack(angle)), Math.cos(angle) * r));
        });
      });
      from += width + AISLE;
    }

    const streamAt = (angle: number) => {
      const a = angle < 0 ? angle + Math.PI * 2 : angle;
      return ROUND.find((s) => a >= wedges.get(s)![0] - AISLE * 0.5 && a <= wedges.get(s)![1] + AISLE * 0.5);
    };
    const profile = [[0.001, 0], ...ROWS.flatMap((r, i) => [[r - 1.35, i * RISE], [r - 1.25, (i + 1) * RISE]]), [ROWS.at(-1)! + 1.5, ROWS.length * RISE], [ROWS.at(-1)! + 1.7, -0.6]];
    const bowl = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)).toReversed(), 224);
    const p = bowl.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) * slope(angleOf(p.getX(i), p.getZ(i))));
    const floor = tint(bowl, PAPER, 0.4);
    // One colour for every triangle, so that the streams meet at a clean edge.
    const [spots, colors] = [floor.attributes.position, floor.attributes.color];
    const [v, middle] = [new Vector3(), new Vector3()];
    for (let i = 0; i < spots.count; i += 3) {
      middle.set(0, 0, 0);
      let near = Infinity;
      for (const k of [0, 1, 2]) middle.add(v.fromBufferAttribute(spots, i + k)), (near = Math.min(near, Math.hypot(v.x, v.z)));
      const stream = near > ROWS[0] - 1.5 ? streamAt(angleOf(middle.x, middle.z)) : undefined;
      const color = stream ? PAINT[stream].clone().lerp(PAPER, 0.15) : PAPER.clone().multiplyScalar(0.75);
      for (const k of [0, 1, 2]) color.toArray(colors.array, (i + k) * 3);
    }
    const under = tint(new CylinderGeometry(20.4, 15, 2.4, 72, 1).translate(0, -1.75, 0), PAINT.open.clone().multiplyScalar(0.6), 1);
    const altar = [
      tint(new CylinderGeometry(3.6, 3.8, 0.55, 48).translate(0, 0.27, 0), PAPER.clone().multiplyScalar(0.95), 0.2),
      tint(new CylinderGeometry(2.6, 2.8, 0.6, 48).translate(0, 0.84, 0), GOLD, 0.2),
    ];
    this.beam = shaft(strength * 1.4);
    this.beam.scale.set(2.1, 1.1, 2.1);
    this.beam.position.y = -5.2;
    this.group.add(cutout([floor, under, ...altar], this.dusk), this.beam, this.streams(data, home, at, wedges), this.meeting());
    this.group.position.y = LOW;
    this.arrangement = {
      at, manner,
      scenery: {
        group: this.group,
        show: (t) => {
          const e = 1 - (1 - t) ** 3;
          this.group.scale.setScalar(Math.max(0.001, e));
          this.group.position.y = LOW - (1 - e) * 26;
        },
      },
      view: VIEWS.question,
      bounds: { low: new Vector3(-22, -8, -22), high: new Vector3(22, 14, 22), far: 125 },
    };
  }

  get view() {
    return this.phase === 'offering' ? { ...VIEWS.offering, seconds: this.offering } : VIEWS[this.phase];
  }

  /** Everyone has left the hall for the cinema. */
  get away() {
    return PHASES.indexOf(this.phase) > HALL;
  }

  /** Seconds the offering takes: long enough to read what rises. */
  private get offering() {
    return this.plan.whole;
  }

  /** Where the artefact is, for whoever wants to touch it; null while there is none. */
  get touchable(): Vector3 | null {
    return this.phase === 'ready' && this.thing ? new Vector3(0, LOW + REST, 0) : null;
  }

  /** How dark the sky is, and how much the ground shakes. */
  get dim() {
    return !this.running || this.phase === 'after' ? 0 : 1;
  }
  get shake() {
    return this.phase === 'strain' ? within(this.t, 0, 5) : 0;
  }

  /** Begin with a question; `again` goes straight to an artefact already found. */
  begin(question: QuestionId, lines: Quote[], again: boolean) {
    this.again = again;
    this.plan = programme(this.narrow);
    this.slim.value = Number(this.narrow);
    if (!this.gifts.size) this.wrap();
    this.thing?.group.removeFromParent();
    if (!this.things.has(question)) this.things.set(question, artefact(question));
    this.thing = this.things.get(question)!;
    this.carried.clear().add(this.thing.group);
    this.afloat.add(this.carried);
    this.lines = lines;
    this.letter(lines);
    this.running = true;
    this.opened = 0;
    this.dusk.value = 0.7;
    this.light.out.value = 0;
    this.enter(again ? 'ready' : 'question');
  }

  end(crowd: Crowd) {
    if (!this.running) return;
    this.running = false;
    Object.assign(crowd, { mood: null, gale: 0 });
    crowd.offering.along.clear();
    // Folded away with the hall, or left behind the curtains.
    if (this.away) return void this.carried.removeFromParent();
    this.group.add(this.carried);
    this.carried.position.y -= LOW;
  }

  enter(phase: Phase) {
    this.phase = phase;
    this.t = 0;
    this.changed(phase);
  }

  /** On to the next step; with reduced motion only this moves things along. */
  next() {
    const next = PHASES[PHASES.indexOf(this.phase) + 1];
    if (next) this.enter(next);
  }

  update(dt: number, crowd: Crowd, still: boolean) {
    if (!this.running || !this.thing) return;
    this.t += dt;
    const lamp = PHASES.indexOf(this.phase) >= PHASES.indexOf('descent') ? 0.42 : 0.26;
    this.dusk.value += (lamp - this.dusk.value) * (still ? 1 : 1 - Math.exp(-dt * 1.4));
    const lasts = this.phase === 'offering' ? this.offering : SECONDS[this.phase];
    if (!still && lasts && this.t >= lasts) this.next();
    const { phase, light, thing } = this;
    const t = still ? 99 : this.t;
    // Their arms go up only toward the end.
    const part = Math.min(1, t / this.offering);
    crowd.mood = phase === 'offering' && part < 0.6 ? null : (MOOD[phase] ?? null);
    crowd.gale = phase === 'strain' ? 0.35 + within(t, 0, 5) : phase === 'offering' ? within(part, 0.5, 1) * 0.35 : 0;

    const risen = PHASES.indexOf(phase);
    light.go.value = phase === 'offering' ? part * 10 : phase === 'strain' ? 10 + t : 0;
    light.power.value = phase === 'strain' ? within(t, 0, 5.2) : 0;
    light.out.value = phase === 'offering' || phase === 'strain' ? 1 : 0;
    this.reading.value = phase === 'offering' ? t : phase === 'strain' ? 999 : 0;
    this.pull.value = phase === 'strain' && !still ? t : 0;
    if (this.words) this.words.visible = phase === 'offering' || (phase === 'strain' && !still);
    crowd.offering.to.copy(MEET).setY(MEET.y + LOW);
    GIFTS.forEach(({ person }, i) => {
      const since = phase === 'offering' && !still ? t - this.plan.gifts[i] : -1;
      const on = since > 0 && since < GIFT;
      const gift = this.gifts.get(person);
      if (gift) {
        gift.visible = on;
        const { out, up } = given(person, since);
        Object.assign(gift.material.uniforms.uWay, { value: new Vector2(out, up) });
      }
      // The picture of it goes up, so it is no longer in their hand. The degree never was.
      if (person === 'zubin-damania') return;
      const now = phase === 'offering' ? Number(since > 0) : phase === 'strain' || (phase === 'silence' && !still) ? 1 : phase === 'descent' ? 1 - within(t, 1, 3) : 0;
      if (now > 0) crowd.offering.along.set(person, now);
      else crowd.offering.along.delete(person);
    });

    // The artefact comes down slowly, turning, and waits.
    const here = risen >= PHASES.indexOf('descent');
    thing.group.visible = here;
    this.beam.visible = here && !this.away;
    if (!here) return void (this.lit = 0);
    const down = phase === 'descent' ? 1 - (1 - MathUtils.clamp(t / 5.2, 0, 1)) ** 3 : 1;
    const bob = still ? 0 : Math.sin(clock.uTime.value * 1.1) * 0.14;
    const { position, scale } = this.carried;
    position.set(0, LOW + MathUtils.lerp(MEET.y + 3, REST, down), 0);
    // To the cinema, up over their heads, and then into the screen, where it becomes a picture.
    const up = this.away ? (phase === 'theatre' ? within(t, 0.6, 2.6) : 1) : 0;
    const into = phase === 'screening' ? within(t, 0.8, 2.5) : risen > PHASES.indexOf('screening') ? 1 : 0;
    const flat = phase === 'screening' ? within(t, 1.7, 2.5) : into;
    position.lerp(HOVER, up).lerp(this.screen, into);
    position.z += into * 0.4;
    const size = (phase === 'ready' && this.again ? Math.max(0.001, within(t, 0.8, 2)) : 1) * (1 + into * 0.1);
    scale.set(size, size, size * MathUtils.lerp(1, 0.04, flat));
    thing.group.position.y = bob * (1 - flat);
    const open = this.away;
    this.opened = still ? Number(open) : MathUtils.clamp(this.opened + (open ? dt / 1.6 : -dt), 0, 1);
    thing.open(this.opened);
    // It turns on its way down, and then only sways, so that its face can be seen.
    thing.group.rotation.y = still ? -0.4 : -0.4 + (1 - down) * 9 + Math.sin(clock.uTime.value * 0.5) * 0.28 * (1 - this.opened);
    thing.group.rotation.y *= 1 - flat;
    this.lit += ((phase === 'after' ? 0.25 : phase === 'theatre' ? 0.6 : phase === 'screening' ? (t > 2.6 ? 3 : 0.3) : open ? 1.1 : phase === 'ready' ? 0.75 + 0.2 * Math.sin(clock.uTime.value * 2) : 0.6) - this.lit) * (1 - Math.exp(-dt * 3));
    thing.glow(this.lit * this.strength);
  }

  /** A thread of light from everyone to the middle of their stream, and from there one beam to where all meet. */
  private streams(data: Dataset, home: Map<string, StreamId>, at: Map<string, Vector3>, wedges: Map<StreamId, [number, number]>) {
    const n = data.people.length;
    const g = ribbon(n + ROUND.length, { iA: 3, iB: 3, iC: 3, iPaint: 3, iBeam: 4 });
    const { iA, iB, iC, iPaint, iBeam } = g.attributes;
    const put = (i: number, a: Vector3, b: Vector3, c: Vector3, color: Color, look: number[]) => {
      a.toArray(iA.array, i * 3), b.toArray(iB.array, i * 3), c.toArray(iC.array, i * 3), color.toArray(iPaint.array, i * 3);
      iBeam.array.set(look, i * 4);
    };
    const node = (s: StreamId) => {
      const middle = (wedges.get(s)![0] + wedges.get(s)![1]) / 2;
      return new Vector3(Math.sin(middle) * 11.5, 8.4 + 1.4 * slope(turnBack(middle)), Math.cos(middle) * 11.5);
    };
    data.people.forEach((p, i) => {
      const s = home.get(p.id)!;
      const start = at.get(p.id)!.clone().add(new Vector3(0, 1.9 * (p.major ? 1.34 : 1) - LOW, 0));
      const end = node(s);
      put(i, start, new Vector3(start.x, end.y - 1, start.z), end, PAINT[s], [0.05, ROUND.indexOf(s) * 0.95 + chance(p.id, 53) * 0.7, 0.8, chance(p.id, 54)]);
    });
    ROUND.forEach((s, k) => {
      const start = node(s);
      put(n + k, start, new Vector3(start.x * 0.6, MEET.y - 0.6, start.z * 0.6), MEET, PAINT[s], [0.34, k * 0.95 + 1.3, 1.5, k / 7]);
    });
    const mesh = new Mesh(g, new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
      uniforms: { ...clock, uGo: this.light.go, uPower: this.light.power, uOut: this.light.out, uStrength: { value: this.strength } },
      vertexShader: /* glsl */ `
        attribute vec3 iA, iB, iC, iPaint; attribute vec4 iBeam; uniform float uGo, uPower;
        varying vec3 vPaint; varying float vAlong, vSide, vReach, vSeed, vBig; ${RIBBON}
        void main() {
          vPaint = iPaint; vAlong = position.x; vSide = position.z; vSeed = iBeam.w; vBig = step(.2, iBeam.x);
          vReach = (uGo - iBeam.y) / iBeam.z;
          vec3 p = ribbonPoint(iA, iB, iC, iBeam.x * (1. + uPower * 1.6) * (vBig > .5 ? 2.2 : 1.6));
          gl_Position = projectionMatrix * vec4(p, 1.);
          if (vReach <= 0.) gl_Position = vec4(2., 2., 2., 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uPower, uOut, uStrength; varying vec3 vPaint; varying float vAlong, vSide, vReach, vSeed, vBig; ${HASH}
        void main() {
          if (vAlong > vReach) discard;
          float across = exp(-vSide * vSide * 5.);
          float core = exp(-vSide * vSide * 60.);
          float pulse = .6 + .7 * smoothstep(.5, .9, noise(vec2(vAlong * 9. - uTime * (3. + uPower * 9.), vSeed * 40.)));
          float tip = exp(-(vReach - vAlong) * 14.) * step(vReach, 1.4);
          vec3 color = vPaint * across * pulse * mix(.55, 1.15, vBig) + vec3(1., .9, .7) * core * (mix(.12, .7, vBig) + uPower) + vec3(1., .85, .6) * tip * across;
          gl_FragColor = vec4(mix(color, vec3(1.6, 1.35, .95) * across, uPower * .6) * uOut * mix(uStrength, 1., .4), 1.);
          #include <colorspace_fragment>
        }`,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    return mesh;
  }

  /** The knot of light where the beams meet. */
  private meeting() {
    const mesh = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending,
      uniforms: { ...clock, uGo: this.light.go, uPower: this.light.power, uOut: this.light.out },
      vertexShader: /* glsl */ `
        varying vec2 vAt; uniform float uGo, uPower;
        void main() {
          vAt = position.xy * 2.;
          vec4 view = modelViewMatrix * vec4(0., 0., 0., 1.);
          view.xy += position.xy * (min(1., max(0., uGo - 2.) / 8.) * 9. + uPower * 46.);
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt; uniform float uTime, uPower, uOut; ${HASH}
        void main() {
          float r = length(vAt), a = atan(vAt.y, vAt.x) / 6.28318 + .5;
          float ray = noise(vec2(a * 46., uTime * 2.)) * noise(vec2(a * 17. + 9., uTime * 1.3));
          float glow = .035 / (r * r + .02) + ray * 2.2 * smoothstep(1., .1, r);
          gl_FragColor = vec4(vec3(1., .82, .52) * glow * smoothstep(1., .35, r) * uOut * (.55 + uPower * 1.5), 1.);
          #include <colorspace_fragment>
        }`,
    }));
    mesh.position.copy(MEET);
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    return mesh;
  }

  /** Make the pictures of the gifts, once, while the question is being asked. */
  private wrap() {
    for (const { person } of GIFTS) {
      const face = this.data.faces.find((f) => f.person === person);
      const art = PROPS[person === 'zubin-damania' ? '_degree' : person].art;
      const source = person === 'douglas-harding' && face ? faceUrl(face) : `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768" viewBox="-4 -4 108 108">${art}</svg>`)}`;
      const from = this.arrangement.at.get(person)!;
      const mesh = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
        transparent: true, depthWrite: false, depthTest: false,
        uniforms: { ...clock, uMap: { value: null }, uFrom: { value: new Vector3(from.x, from.y - LOW + 1.6, from.z) }, uWay: { value: new Vector2() }, uBar: this.bar, uSlim: this.slim },
        vertexShader: /* glsl */ `
          uniform vec3 uFrom; uniform vec2 uWay; uniform float uBar, uTime, uSlim; varying vec2 vUv; varying float vShown;
          void main() {
            vUv = uv;
            vec3 from = (modelViewMatrix * vec4(uFrom, 1.)).xyz;
            vec3 meet = (modelViewMatrix * vec4(0., ${MEET.y.toFixed(1)}, 0., 1.)).xyz;
            // Clear of the lines: between them, or below them where the window is narrow. As near as they are. Ritual.svelte puts the words right under it.
            const float deep = 12.;
            vec2 half_ = deep / vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
            vec3 middle = vec3(0., (1. - 2. * mix(uBar, 1. - uBar, mix(.5, .66, uSlim)) + sin(uTime * 1.6) * .01) * half_.y, -deep);
            float large = min(half_.x * mix(1.7, 1.4, uSlim), half_.y * 2. * (1. - 2. * uBar) * mix(.78, .33, uSlim));
            vec3 view = mix(mix(from, middle, uWay.x), meet, uWay.y);
            float size = mix(mix(1.6, large, uWay.x), large * .2, uWay.y);
            float a = sin(uTime * 1.3) * .06 + uWay.y * 5.;
            view.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * size;
            vShown = smoothstep(0., .12, uWay.x) * (1. - smoothstep(.8, 1., uWay.y));
            gl_Position = projectionMatrix * vec4(view, 1.);
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap; varying vec2 vUv; varying float vShown;
          void main() {
            gl_FragColor = texture2D(uMap, vUv) * vec4(1., 1., 1., vShown);
            #include <colorspace_fragment>
          }`,
      }));
      mesh.frustumCulled = false;
      mesh.renderOrder = 7;
      mesh.visible = false;
      // A face fills only the middle of its picture.
      keepsake(source, person === 'douglas-harding' && face ? [0.2, 0.14, 0.62] : undefined).then((picture) => {
        mesh.material.uniforms.uMap.value = picture;
        this.gifts.set(person, mesh);
        this.group.add(mesh);
      }, (error) => console.error('A gift could not be drawn', error));
    }
  }

  /** The lines, lettered on one sheet, and when each of them rises. */
  private letter(lines: Quote[]) {
    if (this.words) {
      this.words.removeFromParent();
      this.words.geometry.dispose();
      this.words.material.uniforms.uMap.value.dispose();
      this.words.material.dispose();
      this.words = null;
    }
    if (!lines.length) return;
    const [columns, rows] = [2, Math.ceil(lines.length / 2)];
    const [w, h] = this.small ? [768, 132] : [1024, 176];
    const sheet = document.createElement('canvas');
    [sheet.width, sheet.height] = [columns * w, rows * h];
    const g = sheet.getContext('2d')!;
    Object.assign(g, { textAlign: 'center', textBaseline: 'middle', lineJoin: 'round', strokeStyle: '#120f1f' });
    const unit = h / 176;
    const write = (text: string, x: number, y: number, font: string, color: string) => {
      g.font = font;
      g.lineWidth = 9 * unit;
      g.fillStyle = color;
      g.strokeText(text, x, y, w - 24);
      g.fillText(text, x, y, w - 24);
    };
    lines.forEach((q, i) => {
      const [x, y] = [((i % columns) + 0.5) * w, Math.floor(i / columns) * h];
      const words = `“${q.text}”`.split(' ');
      const half = words.findIndex((_, k) => words.slice(0, k + 1).join(' ').length >= q.text.length / 2) + 1;
      const split = q.text.length > 52 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [words.join(' ')];
      // Some dark behind the words, soft at the edges, so that they can be read over a crowd.
      g.font = `${50 * unit}px "Patrick Hand"`;
      const wide = Math.min(w - 60 * unit, Math.max(...split.map((line) => g.measureText(line).width)));
      g.filter = `blur(${10 * unit}px)`;
      g.fillStyle = '#0b0a18e0';
      g.fillRect(x - wide / 2, y + 24 * unit, wide, 130 * unit);
      g.filter = 'none';
      split.forEach((line, k) => write(line, x, y + (split.length === 1 ? 74 : 40 + k * 54) * unit, `${50 * unit}px "Patrick Hand"`, '#fff6e2'));
      write(this.names.get(q.person) ?? '', x, y + 142 * unit, `${36 * unit}px "Londrina Solid"`, '#ffcf6b');
    });
    const texture = new CanvasTexture(sheet);
    Object.assign(texture, { colorSpace: SRGBColorSpace, minFilter: LinearMipmapLinearFilter, anisotropy: 4, premultiplyAlpha: false });

    // The first few settle in the sky and stay. Behind them come the rest, at the very end, too fast to read.
    const { size, at: sky } = SKY[this.narrow ? 'narrow' : 'wide'];
    const stay = Math.min(sky.length, lines.length);
    const count = stay + 30;
    const plane = new PlaneGeometry(1, 1);
    const geometry = new InstancedBufferGeometry();
    geometry.instanceCount = count;
    geometry.setIndex(plane.index);
    geometry.setAttribute('position', plane.attributes.position as BufferAttribute);
    geometry.setAttribute('uv', plane.attributes.uv as BufferAttribute);
    const [iFrom, iTime, iSlot, iCell] = [live(count, 3), live(count, 2), live(count, 3), live(count, 1)];
    for (let i = 0; i < count; i++) {
      const line = i % lines.length;
      // From whoever's words they are.
      const from = this.arrangement.at.get(lines[line].person)!;
      iFrom.array.set([from.x, from.y - LOW + 1.6, from.z], i * 3);
      const x = (i - stay) / (count - stay);
      iTime.array.set(i < stay ? [this.plan.lines[i], READING.rise] : [0.3 + 4 * (1 - (1 - x) ** 1.6), 1.1 - 0.5 * x], i * 2);
      iSlot.array.set(i < stay ? [...sky[i], 1] : [0, 0, 0], i * 3);
      iCell.array[i] = line;
    }
    for (const [name, attribute] of Object.entries({ iFrom, iTime, iSlot, iCell })) geometry.setAttribute(name, attribute);
    const material = new ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      uniforms: { ...clock, uMap: { value: texture }, uRead: this.reading, uPull: this.pull, uBar: this.bar },
      vertexShader: /* glsl */ `
        attribute vec3 iFrom, iSlot; attribute vec2 iTime; attribute float iCell;
        uniform float uRead, uPull, uBar, uTime; varying vec2 vUv; varying float vShown, vFast;
        void main() {
          float stays = iSlot.z;
          vec3 from = (modelViewMatrix * vec4(iFrom, 1.)).xyz;
          vec3 meet = (modelViewMatrix * vec4(0., ${MEET.y.toFixed(1)}, 0., 1.)).xyz;
          // Places in the sky belong to the picture, not the world, so that the camera never carries them off.
          const float deep = 12.;
          vec2 half_ = deep / vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
          vec2 drift = vec2(sin(uTime * .31 + iCell * 2.), sin(uTime * .43 + iCell * 3.7)) * .004;
          vec3 slot = vec3((vec2(iSlot.x, 1. - 2. * mix(uBar, 1. - uBar, iSlot.y)) + drift) * half_, -deep);
          float wide = half_.x * 2. * ${size.toFixed(3)};
          float u = ((stays > .5 ? uRead : uPull) - iTime.x) / iTime.y;
          float rise = smoothstep(0., 1., clamp(u, 0., 1.));
          // In the end all of them go into the light, one after another.
          float pull = pow(clamp((uPull - .4 - iCell * .14) / 1.5, 0., 1.), 2.2);
          vec3 view; float size;
          if (stays > .5) {
            // Scales with its distance on the way, so that it seems to grow as it comes near.
            view = mix(mix(from, slot, rise), meet, pull);
            size = mix(mix(wide * .5, wide, rise), wide * .25, pull);
            vShown = smoothstep(0., .25, u) * (1. - smoothstep(.75, 1., pull));
            vFast = pull;
          } else {
            float e = pow(clamp(u, 0., 1.), 1.6);
            view = mix(from, meet, e) + vec3(0., 0., 3.);
            size = mix(13., 2.5, e);
            vShown = smoothstep(0., .2, u) * (1. - smoothstep(.7, 1., u));
            vFast = 1.;
          }
          vUv = vec2((mod(iCell, ${columns}.) + uv.x) / ${columns}., 1. - (floor(iCell / ${columns}.) + 1. - uv.y) / ${rows}.);
          view.xy += position.xy * vec2(1., ${(h / w).toFixed(4)} * (1. + vFast)) * size;
          gl_Position = projectionMatrix * vec4(view, 1.);
          if (u <= 0. || vShown <= 0.) gl_Position = vec4(2., 2., 2., 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; varying vec2 vUv; varying float vShown, vFast;
        void main() {
          vec4 c = texture2D(uMap, vUv);
          if (vFast > .02) {
            c = vec4(0.);
            for (int i = 0; i < 11; i++) c += texture2D(uMap, vUv + vec2(0., (float(i) - 5.) * vFast * .045 / ${rows}.)) / 11.;
          }
          gl_FragColor = vec4(c.rgb, c.a * vShown);
          #include <colorspace_fragment>
        }`,
    });
    this.words = new Mesh(geometry, material);
    this.words.frustumCulled = false;
    this.words.renderOrder = 6;
    this.words.visible = false;
    this.group.add(this.words);
  }

  names = new Map<string, string>();
  /** A narrow window needs larger lines, in one column. */
  narrow = false;
  /** The lines that rise this time. */
  lines: Quote[] = [];
}

/** The same angle between -π and π. */
function turnBack(angle: number) {
  return angle > Math.PI ? angle - Math.PI * 2 : angle;
}
