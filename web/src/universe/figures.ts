/** Everyone as a stick figure with a cutout head: how they stand, fly and land, and the few batches that draw them. */
import {
  BufferAttribute, DoubleSide, Group, InstancedBufferGeometry, Mesh, PerspectiveCamera, PlaneGeometry, ShaderMaterial, Vector3, type Color,
} from 'three';
import type { Dataset, Person } from '../lib/data';
import type { StreamId } from '../lib/streams';
import type { Manner } from './arrangement';
import { LABEL, type Atlas } from './atlas';
import { chance, clock, HASH, INK, PAINT, PAPER } from './look';
import { moveOf, perform, plain, reset, SHOW, type Effects } from './moves';
import type { Prop } from './propArt';
import { blend, CLOTH, J, POSES, SIZE, stride, type Pose } from './poses';
import { live, ribbon, RIBBON } from './ribbon';

export interface Persona {
  person: string;
  title: string;
  power: string;
  prop: string;
  cape: string | null;
  habit: string;
  narrator: string;
}

interface Trip {
  from: Vector3;
  bend: Vector3;
  to: Vector3;
  start: number;
  seconds: number;
}

export interface Figure {
  person: Person;
  /** Where the feet are. */
  at: Vector3;
  scale: number;
  tone: number;
  /** 1 when in view, 0 when stepped aside for someone else to be seen. */
  present: number;
  idle: Pose;
  manner: Manner;
  /** How far a bounce has them off the ground right now. */
  lift: number;
  /** 1 with a cup in hand. */
  cup: number;
  trip: Trip | null;
  velocity: Vector3;
  wind: Vector3;
  garment: 'cape' | 'robe' | 'none';
  walks: boolean;
  headless: boolean;
  /** Looks at the wall, not at us. */
  away: boolean;
  carries: Prop | null;
  /** Something else in the hand for now, and its place on the sheet. */
  swap: { prop: Prop; cell: string } | null;
  /** They hold up their phone. */
  calling: boolean;
  /** The pose they are easing toward or resting in. */
  stance: Pose;
  /** How much of what they carry is out, from 0 to 1 or a little more. */
  shown: number;
  /** The act they are in the middle of. */
  act: { move: ReturnType<typeof moveOf>; start: number } | null;
  fx: Effects;
  /** 1 while speaking. */
  talk: number;
  /** Middle of the head, for pointing at it. */
  head: Vector3;
}

/** Heights of a name in pixels; the widely known stand out, to help with scanning. */
const NAME = 17.5;
const MAJOR_NAME = 23;
const LIMBS = 7;
const CROUCH = 0.4;
const LAND = 0.55;
const RISE = 0.45;
/** Drawing order within one figure, as steps toward the camera. */
const LAYER = 0.03;
const HEAD_SIZE = 2.5;
/** The furthest the one who walks will walk. */
const STROLL = 26;

/** What a crowd can do as one. */
export type Mood = 'offer' | 'strain' | 'kneel' | 'nod';
const MOODS: Record<Mood, Pose> = { offer: POSES.offer, strain: POSES.strain, kneel: POSES.kneel, nod: POSES.sitHold };

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const WORLD_UP = new Vector3(0, 1, 0);

const shade = /* glsl */ `
/** Those out of focus sink into the blue of the sky. */
vec3 toned(vec3 color, float tone) { return mix(vec3(.012, .011, .036) + color * vec3(.035, .04, .08), color, tone); }`;

export class Crowd {
  readonly group = new Group();
  readonly figures: Figure[];
  readonly index: Map<string, number>;
  private focus: Set<string> | null = null;
  private chosen: Figure | null = null;
  private limbs: InstancedBufferGeometry;
  private cloth: InstancedBufferGeometry;
  private heads: InstancedBufferGeometry;
  private labels: InstancedBufferGeometry;
  private cups: InstancedBufferGeometry;
  private props: InstancedBufferGeometry;
  private cells: Map<string, number>;
  private labelGoal: Float32Array;
  private lastLabels = -1;
  private widths: number[];
  private viewport = { value: [1, 1] };

  constructor(data: Dataset, personas: Persona[], home: Map<string, StreamId>, heads: Atlas, names: Atlas & { widths: number[] }, props: Atlas & { cells: Map<string, number> }, art: Record<string, Prop>) {
    const persona = new Map(personas.map((p) => [p.person, p]));
    const n = data.people.length;
    this.widths = names.widths;
    this.index = new Map(data.people.map((p, i) => [p.id, i]));
    this.figures = data.people.map((person): Figure => {
      const cape = persona.get(person.id)?.cape ?? '';
      const garment = /robe/.test(cape) && cape !== 'bathrobe' ? 'robe' : cape ? 'cape' : 'none';
      const carries = art[person.id] ?? null;
      const idles = carries?.hold === 'hand'
        ? garment === 'robe' ? [POSES.sitHold, POSES.hold] : [POSES.heroHold, POSES.heroHold, POSES.hold]
        : garment === 'robe' ? [POSES.sit, POSES.sit, POSES.stand, POSES.folded] : [POSES.hero, POSES.hero, POSES.stand, POSES.folded, POSES.wave];
      return {
        person,
        at: new Vector3(),
        scale: person.major ? 1.34 : 1,
        tone: 1,
        present: 1,
        idle: idles[Math.floor(chance(person.id, 3) * idles.length)],
        manner: {},
        lift: 0,
        cup: 0,
        trip: null,
        velocity: new Vector3(),
        wind: new Vector3(),
        garment,
        walks: person.id === 'thich-nhat-hanh',
        headless: person.id === 'douglas-harding',
        head: new Vector3(),
        away: person.id === 'bodhidharma',
        carries,
        swap: null,
        calling: false,
        stance: POSES.stand.slice(),
        shown: 0,
        act: null,
        fx: plain(),
        talk: 0,
      };
    });

    this.limbs = ribbon(n * LIMBS, { iA: 3, iB: 3, iC: 3, iLook: 4 });
    for (const [width, layer, color] of [[0.055, -0.5, PAPER], [0, 0, INK]] as const) this.add(this.limbs, limbMaterial(width, layer, color), 1);

    this.cloth = instanced(new PlaneGeometry(1, 1, 10, 12), n, { iNeck: 3, iRight: 3, iDown: 3, iWind: 3, iSize: 4, iPaint: 3, iTone: 1 });
    this.add(this.cloth, clothMaterial(), 1);
    this.figures.forEach((f, i) => PAINT[home.get(f.person.id)!].clone().offsetHSL((chance(f.person.id, 5) - 0.5) * 0.035, 0, (chance(f.person.id, 6) - 0.5) * 0.09).toArray(this.cloth.attributes.iPaint.array, i * 3));

    this.heads = instanced(new PlaneGeometry(1, 1), n, { iCenter: 3, iTurn: 4, iSpin: 1 });
    this.add(this.heads, headMaterial(heads), 1);

    this.cups = instanced(new PlaneGeometry(1, 1), n, { iCenter: 3, iCup: 4 });
    this.add(this.cups, cupMaterial(), 3);

    this.cells = props.cells;
    this.props = instanced(new PlaneGeometry(1, 1), n, { iCenter: 3, iProp: 4, iLayer: 1 });
    this.add(this.props, propMaterial(props), 1);

    this.labels = instanced(new PlaneGeometry(1, 1), n, { iCenter: 3, iName: 4 });
    this.labelGoal = new Float32Array(n);
    this.add(this.labels, labelMaterial(names, this.viewport), 9);
  }

  private add(geometry: InstancedBufferGeometry, material: ShaderMaterial, order: number) {
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    this.group.add(mesh);
  }

  place(spots: Map<string, Vector3>) {
    for (const f of this.figures) {
      f.at.copy(spots.get(f.person.id)!);
      f.trip = null;
      f.velocity.set(0, 0, 0);
    }
  }

  /** Nobody is seen before they set out. */
  veiled = false;

  /** Send everyone to new places, one after another. One of them walks.
   *  `due`, in seconds from now, is when each should arrive; without it they come in no order. */
  flyTo(spots: Map<string, Vector3>, now: number, spread = 3, stroll = STROLL, due?: Map<string, number>) {
    for (const f of this.figures) {
      const to = spots.get(f.person.id)!;
      if (f.walks && f.at.distanceTo(to) > stroll * 1.6) f.at.sub(to).setLength(stroll).setY(0).add(to);
      const whole = f.at.distanceTo(to);
      if (whole < 0.05) continue;
      const far = Math.min(whole, 90);
      const luck = chance(f.person.id, 11);
      const bend = f.at.clone().lerp(to, 0.5);
      bend.y += f.walks ? 0 : 3 + far * (0.22 + luck * 0.2);
      if (!f.walks) bend.add(new Vector3((chance(f.person.id, 12) - 0.5) * far * 0.5, 0, 2 + luck * far * 0.22));
      const flight = 1.5 + far * 0.026 + luck * 0.5;
      const landing = due?.get(f.person.id);
      const seconds = f.walks ? Math.min(24, 6 + far * 0.6) : landing === undefined ? flight : Math.min(flight, Math.max(1, landing - CROUCH));
      f.trip = {
        from: f.at.clone(),
        bend,
        to: to.clone(),
        start: now + (landing === undefined ? luck * spread : Math.max(0, landing - (f.walks ? 0 : CROUCH) - seconds)),
        seconds,
      };
    }
  }

  /** How everyone behaves once they are there. */
  setManner(manner: Map<string, Manner>) {
    for (const f of this.figures) f.manner = manner.get(f.person.id) ?? {};
  }

  /** Those closer to the camera than this step aside. */
  clearance = 0;

  /** Show only separate selves: there are none. */
  vanished = false;
  private vanishedAt = 0;

  /** Whoever is speaking: the others lean in to listen. */
  speaker: Figure | null = null;

  /** Parts of the screen where no name may be, as left, right, top and bottom. */
  covered: [number, number, number, number][] = [];

  /** Everyone with a bubble over their head: lit, whoever else is not. */
  voiced = new Set<string>();

  /** Have someone do their thing, unless they are in the air or at it already. */
  perform(person: string, now: number) {
    const f = this.figures[this.index.get(person)!];
    if (!f.trip && !f.act) f.act = { move: f.calling ? SHOW : moveOf(person), start: now };
  }

  /** Have one person take out their phone, and everyone else put theirs away. */
  call(person: string | null, phone: NonNullable<Figure['swap']>, now: number) {
    for (const f of this.figures) {
      const calling = f.person.id === person;
      if (f.calling === calling) continue;
      f.calling = calling;
      f.swap = calling ? phone : null;
      f.shown = 0;
      f.act = calling && !f.trip ? { move: SHOW, start: now } : null;
    }
  }

  /** No names over anyone. */
  nameless = false;
  /** How near the camera must be before anyone's name shows, where there are other names to read first. Those who are lit keep theirs. */
  within: number | null = null;

  /** What everyone does together, whatever they would do alone. */
  mood: Mood | null = null;
  /** A wind that comes from the middle, from 0 to 1. */
  gale = 0;
  /** Things on their way into the light: whose, where to, and how far along from 0 to 1. */
  offering: { to: Vector3; along: Map<string, number> } = { to: new Vector3(), along: new Map() };

  /** Put something else in someone's hand, or give back what they carry. */
  hand(person: string, swap: Figure['swap']) {
    const i = this.index.get(person);
    if (i !== undefined) this.figures[i].swap = swap;
  }

  get flying() {
    return this.figures.filter((f) => f.trip).length;
  }

  /** Those in the set stay lit; null lights everyone. */
  setFocus(ids: Set<string> | null, chosen: string | null) {
    this.focus = ids;
    this.chosen = chosen === null ? null : this.figures[this.index.get(chosen)!];
    this.lastLabels = -1;
  }

  private pose = new Float32Array(SIZE);
  private walk = new Float32Array(SIZE);

  /** Move one figure along and leave its pose in `this.pose`; returns how much it is stretched out in flight. */
  private step(f: Figure, now: number, dt: number, i: number, still: boolean) {
    const pose = this.pose;
    const trip = f.trip;
    const t = trip ? now - trip.start : 0;
    f.velocity.set(0, 0, 0);
    let flat = 0;
    const wanted = this.mood ? MOODS[this.mood] : f.manner.tea ? POSES.tea : f.manner.popcorn ? POSES.sitHold : f.calling ? (f.idle === POSES.sit || f.idle === POSES.sitHold ? POSES.sitHold : POSES.hold) : f.idle;
    const idle = blend(f.stance, f.stance, wanted, still ? 1 : 1 - Math.exp(-dt * (3 + chance(f.person.id, 14) * 4)));
    f.lift = 0;
    if (!trip || t < 0) pose.set(idle);
    else if (f.walks) {
      const u = clamp(t / trip.seconds);
      f.at.lerpVectors(trip.from, trip.to, u);
      blend(pose, idle, stride(this.walk, t * 5), Math.min(1, t * 2, (1 - u) * trip.seconds * 2));
      if (u === 1) f.trip = null;
    } else if (t < CROUCH) blend(pose, idle, POSES.crouch, ease(t / CROUCH));
    else if (t < CROUCH + trip.seconds) {
      const u = (t - CROUCH) / trip.seconds;
      const e = u * 0.35 + ease(u) * 0.65;
      const before = f.velocity.copy(f.at);
      const s = 1 - e;
      f.at.set(0, 0, 0).addScaledVector(trip.from, s * s).addScaledVector(trip.bend, 2 * s * e).addScaledVector(trip.to, e * e);
      before.subVectors(f.at, before).divideScalar(Math.max(dt, 0.004));
      flat = ease(clamp(u * 6)) * ease(clamp((1 - u) * 5));
      if (u < 0.5) blend(pose, POSES.crouch, POSES.fly, ease(clamp(u * 8)));
      else blend(pose, POSES.fly, POSES.land, ease(clamp((u - 0.84) / 0.16)));
    } else if (t < CROUCH + trip.seconds + LAND) {
      f.at.copy(trip.to);
      pose.set(POSES.land);
    } else {
      const u = (t - CROUCH - trip.seconds - LAND) / RISE;
      f.at.copy(trip.to);
      blend(pose, POSES.land, idle, ease(clamp(u)));
      if (u >= 1) f.trip = null;
    }
    if (!still && !f.trip) {
      const beat = now * (1.1 + chance(f.person.id, 7) * 0.7) + i;
      const breath = Math.sin(beat) * 0.018;
      pose[J.neck + 1] += breath;
      pose[J.neck] += Math.sin(beat * 0.47) * 0.035;
      for (const j of [J.elbowL, J.elbowR, J.handL, J.handR]) pose[j + 1] += breath * 0.8;
      if (wanted === POSES.wave) pose[J.handR] += Math.sin(now * 5 + i) * 0.13 * clamp(Math.sin(now * 0.5 + i * 1.7) * 3);
    }
    if (!still && !f.trip && f.manner.hop) {
      const beat = now * (1.25 - f.manner.hop * 0.28) + chance(f.person.id, 8) * 7;
      const u = beat % 1;
      const ground = 0.3;
      if (f.manner.seldom && chance(f.person.id, 100 + Math.floor(beat)) > 0.035) f.lift = 0;
      else if (u < ground) blend(pose, idle, POSES.crouch, Math.sin((u / ground) * Math.PI) * 0.75);
      else {
        const air = (u - ground) / (1 - ground);
        f.lift = 4 * air * (1 - air) * f.manner.hop;
        blend(pose, idle, POSES.leap, Math.sin(air * Math.PI) * clamp(f.manner.hop * 1.3));
      }
    }
    if (this.mood && !still && !f.trip) {
      const beat = now + chance(f.person.id, 15) * 9;
      if (this.mood === 'strain') for (let j = 0; j < J.kneeL; j += 2) (pose[j] += Math.sin(beat * 47 + j) * 0.022), (pose[j + 1] += Math.sin(beat * 53 + j) * 0.016);
      if (this.mood === 'nod') pose[J.neck + 1] -= Math.max(0, Math.sin(beat * 2.6)) ** 2 * 0.12;
    }
    reset(f.fx);
    if (f.away) f.fx.spin = -1;
    if (f.trip || still) f.act = null;
    f.talk += ((this.speaker === f && !f.trip ? 1 : 0) - f.talk) * (1 - Math.exp(-dt * 6));
    if (f.talk > 0.01 && !still) {
      // The free hand helps the words along.
      const beat = Math.sin(now * 5.3) + Math.sin(now * 3.1);
      pose[J.handL] += (pose[J.neck] - 0.5 - pose[J.handL] + beat * 0.05) * f.talk * 0.8;
      pose[J.handL + 1] += (pose[J.neck + 1] - 0.16 - pose[J.handL + 1] + beat * 0.1) * f.talk * 0.8;
      pose[J.neck + 1] += Math.abs(Math.sin(now * 6.1)) * 0.025 * f.talk;
      f.fx.tilt += Math.sin(now * 3.7) * 0.07 * f.talk;
    }
    if (f.act) {
      const t = now - f.act.start;
      if (t >= f.act.move.seconds) f.act = null;
      else perform(f.act.move, t, pose, f.fx);
    }
    return flat;
  }

  private axis = new Vector3();
  private right = new Vector3();
  private toCamera = new Vector3();
  private p = new Vector3();
  private base = new Vector3();
  private gust = new Vector3();

  update(now: number, dt: number, camera: PerspectiveCamera, viewport: { width: number; height: number }, still: boolean) {
    this.viewport.value = [viewport.width, viewport.height];
    const { iA, iB, iC, iLook } = this.limbs.attributes;
    const c = this.cloth.attributes;
    const h = this.heads.attributes;
    const l = this.labels.attributes;
    const cameraRight = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const cameraUp = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const { axis, right, toCamera, p, base, pose } = this;
    const p2 = this.gust;
    const cups = this.cups.attributes;
    const props = this.props.attributes;
    if (!this.vanished) this.vanishedAt = now;

    // The line of sight to whoever is chosen.
    const sight = new Vector3();
    const reach = this.chosen ? sight.subVectors(this.chosen.at, camera.position).length() : 0;
    sight.normalize();
    const inTheWay = (f: Figure) => {
      if (this.vanished && now > this.vanishedAt + chance(f.person.id, 9) * 1.1) return true;
      if (f !== this.chosen && this.clearance && f.at.distanceTo(camera.position) < this.clearance) return true;
      if (!this.chosen || f === this.chosen) return false;
      const along = p.subVectors(f.at, camera.position).dot(sight);
      if (along > reach - 0.4 || reach > 30) return false;
      const off = p.addScaledVector(sight, -along).length();
      // Their own circle stays, unless someone stands right in front of them.
      if (this.focus?.has(f.person.id)) return off < 1.2;
      return off < 2.4 || along < reach * 0.72;
    };

    this.figures.forEach((f, i) => {
      f.present += ((inTheWay(f) ? 0 : 1) - f.present) * (1 - Math.exp(-dt * 9));
      if (this.veiled && f.trip && now < f.trip.start) f.present = 0;
      const flat = this.step(f, now, dt, i, still);
      const { fx } = f;
      const whole = f.scale * f.present;
      const s = Math.max(0.001, whole * fx.body);
      const goal = !this.focus || this.focus.has(f.person.id) || this.voiced.has(f.person.id) ? 1 : 0;
      f.tone += (goal - f.tone) * (1 - Math.exp(-dt * 7));

      axis.copy(WORLD_UP);
      const speed = f.velocity.length();
      if (speed > 0.1) axis.addScaledVector(f.velocity, (flat * 2.2) / speed).normalize();
      base.copy(f.at).addScaledVector(WORLD_UP, (f.lift + fx.lift) * f.scale).addScaledVector(cameraRight, fx.shift * f.scale);
      toCamera.subVectors(camera.position, f.at).normalize();
      right.crossVectors(axis, toCamera).addScaledVector(cameraRight, 0.15).normalize();
      // Turning is flat paper going edge on, never quite to nothing.
      right.multiplyScalar(Math.abs(fx.spin) < 0.08 ? 0.08 : fx.spin);

      // Flying turns the body about its middle, standing leaves the feet where they are.
      const mid = 0.9;
      const point = (joint: number, dx = 0, dy = 0) =>
        p.copy(base).addScaledVector(right, (pose[joint] + dx) * s).addScaledVector(axis, (pose[joint + 1] + dy - mid) * s).addScaledVector(WORLD_UP, mid * s);
      let limb = i * LIMBS;
      const line = (a: number, b: number | null, z: number, width: number, layer: number, tip: number, dyA = 0) => {
        point(a, 0, dyA).toArray(iA.array, limb * 3);
        point(z).toArray(iC.array, limb * 3);
        if (b === null) for (let k = 0; k < 3; k++) iB.array[limb * 3 + k] = (iA.array[limb * 3 + k] + iC.array[limb * 3 + k]) / 2;
        else {
          // Bend the curve so that it passes through the knee or elbow.
          point(b).toArray(iB.array, limb * 3);
          for (let k = 0; k < 3; k++) iB.array[limb * 3 + k] = 2 * iB.array[limb * 3 + k] - (iA.array[limb * 3 + k] + iC.array[limb * 3 + k]) / 2;
        }
        iLook.array.set([width * s, layer * LAYER * s, f.tone, tip], limb * 4);
        limb++;
      };
      line(J.hip, J.kneeL, J.footL, 0.042, 0, 0);
      line(J.hip, J.kneeR, J.footR, 0.042, 0, 0);
      line(J.neck, null, J.hip, 0.05, 1, 0);
      line(J.neck, J.elbowL, J.handL, 0.04, 6, 1, -0.1);
      line(J.neck, J.elbowR, J.handR, 0.04, 6, 1, -0.1);
      for (const foot of [J.footL, J.footR]) {
        const out = foot === J.footL ? -0.15 : 0.15;
        point(foot).toArray(iA.array, limb * 3);
        point(foot, out / 2, 0.02).toArray(iB.array, limb * 3);
        point(foot, out, 0).toArray(iC.array, limb * 3);
        iLook.array.set([0.045 * s, 0, f.tone, 0], limb * 4);
        limb++;
      }

      // Cloth trails behind whatever moves; everyone gets a cape for the flight.
      const lag = p.copy(f.velocity).multiplyScalar(-0.045);
      if (lag.length() > 0.9) lag.setLength(0.9);
      if (!still) lag.addScaledVector(cameraRight, 0.03 + 0.02 * Math.sin(now * 0.4 + f.at.x * 0.2));
      if (this.gale) lag.add(p2.copy(f.at).setY(0).normalize().multiplyScalar(this.gale * (0.75 + 0.35 * Math.sin(now * 9 + i * 1.9)))).addScaledVector(WORLD_UP, this.gale * (0.35 + 0.3 * Math.sin(now * 13 + i)));
      f.wind.lerp(lag, 1 - Math.exp(-dt * 6));
      point(J.neck, 0, -0.02).toArray(c.iNeck.array, i * 3);
      right.toArray(c.iRight.array, i * 3);
      p.copy(axis).negate().toArray(c.iDown.array, i * 3);
      f.wind.toArray(c.iWind.array, i * 3);
      const robe = f.garment === 'robe';
      const grown = f.garment === 'none' ? flat : 1;
      const flare = pose[CLOTH + 1] * (robe ? 0.98 : 1.12);
      c.iSize.array.set([pose[CLOTH] * (robe ? 1.04 : 0.98) * s * grown, flare * s * Math.min(1, grown * 2), (robe ? 3 : -4) * LAYER * s, robe ? 1 : 0], i * 4);
      c.iTone.array[i] = f.tone;

      f.cup += (((f.manner.tea || f.manner.popcorn) && !f.trip && !f.swap ? 1 : 0) - f.cup) * (1 - Math.exp(-dt * 6));
      point(J.handR, 0.13, 0.12).toArray(cups.iCenter.array, i * 3);
      cups.iCup.array.set([f.cup * s, f.tone, 11 * LAYER * s, f.manner.popcorn ? 1 : 0], i * 4);

      const [ax, ay] = [axis.dot(cameraRight), axis.dot(cameraUp)];
      const tilt = Math.atan2(-ax, Math.max(0.25, ay)) * 0.7 + (still ? 0 : Math.sin(now * 0.8 + i * 2.1) * 0.035);
      const listening = this.speaker && this.speaker !== f && !f.trip ? 1 - clamp((f.at.distanceTo(this.speaker.at) - 6) / 4) : 0;
      const lean = listening ? -Math.sign(p.subVectors(this.speaker!.at, f.at).dot(cameraRight)) * 0.16 * listening : 0;
      point(J.neck, 0, 0.29);
      if (f.headless) p.addScaledVector(cameraRight, 1.05 * s).addScaledVector(WORLD_UP, (0.35 + (still ? 0 : Math.sin(now * 1.3) * 0.12)) * s).addScaledVector(f.velocity, -0.05);
      const given = this.offering.along.get(f.person.id);
      const head = f.headless && given ? 1 - given * 0.9 : 1;
      if (f.headless && given) p.lerp(this.offering.to, given);
      f.head.copy(p);
      p.toArray(h.iCenter.array, i * 3);
      h.iTurn.array.set([HEAD_SIZE * s * fx.head * head, tilt + fx.tilt + lean, f.tone, 9 * LAYER * s], i * 4);
      h.iSpin.array[i] = fx.spin;

      this.carry(f, i, whole, tilt, dt, cameraRight, cameraUp, point, props);

      p.copy(f.at).addScaledVector(WORLD_UP, -0.12 * s).toArray(l.iCenter.array, i * 3);
    });

    if (now - this.lastLabels > 0.12 || this.lastLabels < 0) {
      this.lastLabels = now;
      this.chooseLabels(camera, viewport);
    }
    this.figures.forEach((f, i) => {
      const shown = l.iName.array[i * 4];
      l.iName.array.set([shown + (this.labelGoal[i] - shown) * (1 - Math.exp(-dt * 10)), this.widths[i] / LABEL.width, f.person.major ? MAJOR_NAME : NAME, 0], i * 4);
    });
    for (const g of [this.limbs, this.cloth, this.heads, this.cups, this.props, this.labels])
      for (const a of Object.values(g.attributes)) if ('isInstancedBufferAttribute' in a) a.needsUpdate = true;
  }

  /** Put what someone carries in their hand, beside them, above or behind them. */
  private carry(f: Figure, i: number, whole: number, tilt: number, dt: number, cameraRight: Vector3, cameraUp: Vector3, point: (joint: number) => Vector3, props: InstancedBufferGeometry['attributes']) {
    const { fx } = f;
    const carries = f.swap?.prop ?? f.carries;
    const { p } = this;
    if (!carries) return void (props.iProp.array[i * 4] = 0);
    const held = carries.hold === 'hand';
    // Tea takes a hand; big things stay behind on a flight, and grow a little for whoever is chosen.
    const goal = f.trip ? (held ? 1 : 0) : f.swap ? 1 : (f.manner.tea || f.manner.popcorn) && held ? 0 : f.manner.bare && !held ? 0 : held || carries.hold === 'over' ? 1 : f === this.chosen ? 1 : 0.8;
    f.shown += (goal - f.shown) * (1 - Math.exp(-dt * 7));
    const other = fx.prop.cell !== null;
    const size = (other ? 1.7 : carries.size) * whole * f.shown * fx.prop.size;
    let turn = held ? tilt * 0.6 + fx.prop.tilt : fx.prop.tilt;
    let layer = 11;
    if (other) p.copy(f.at).addScaledVector(WORLD_UP, 1.15 * whole), (turn = fx.prop.tilt);
    else if (held) {
      point(J.handR);
      const [x, y] = [(50 - (carries.grip?.[0] ?? 50)) / 108, ((carries.grip?.[1] ?? 50) - 50) / 108];
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      p.addScaledVector(cameraRight, (c * x - s * y) * size).addScaledVector(cameraUp, (s * x + c * y) * size);
    } else if (carries.hold === 'over') {
      p.copy(f.head).addScaledVector(WORLD_UP, 0.42 * whole + size * 0.42);
      layer = -1;
    } else {
      // The drawings stand on a line at 95 of 100.
      p.copy(f.at).addScaledVector(WORLD_UP, size * 0.417);
      if (carries.hold === 'floor') p.addScaledVector(cameraRight, 0.42 * whole + size * 0.4);
      layer = carries.hold === 'floor' ? 7 : -9;
    }
    p.addScaledVector(cameraRight, fx.prop.x * whole).addScaledVector(WORLD_UP, fx.prop.y * whole);
    const given = f.headless ? 0 : (this.offering.along.get(f.person.id) ?? 0);
    if (given) p.lerp(this.offering.to, given);
    // A bubble hangs over whatever they are by now.
    if (other) f.head.copy(p).addScaledVector(WORLD_UP, 0.3 * whole);
    p.toArray(props.iCenter.array, i * 3);
    props.iProp.array.set([size * (1 - given * 0.85), turn + given * 9, f.tone, this.cells.get(fx.prop.cell ?? f.swap?.cell ?? f.person.id) ?? 0], i * 4);
    props.iLayer.array[i] = layer * LAYER * whole;
  }

  pointed: string | null = null;

  /** Names appear where there is room: whoever is pointed at first, then the widely known, then the nearest. */
  private chooseLabels(camera: PerspectiveCamera, viewport: { width: number; height: number }) {
    const taken = [...this.covered];
    const v = new Vector3();
    const rank = (f: Figure) => (f.person.id === this.pointed ? 1e6 : 0) + (this.focus?.has(f.person.id) ? 1e4 : 0) + (f.person.major ? 70 : 0) - f.at.distanceTo(camera.position);
    // A name may not cover the face of someone else, unless only one of the two is widely known.
    const perUnit = viewport.height / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const faces = this.figures.map((f) => {
      const r = (0.36 * f.scale * f.present * perUnit) / f.head.distanceTo(camera.position);
      v.copy(f.head).project(camera);
      return { x: (v.x * 0.5 + 0.5) * viewport.width, y: (0.5 - v.y * 0.5) * viewport.height, r, major: f.person.major };
    });
    const order = this.figures.map((f, i) => ({ f, i, rank: rank(f) })).sort((a, b) => b.rank - a.rank);
    for (const { f, i } of order) {
      v.copy(f.at).project(camera);
      const x = (v.x * 0.5 + 0.5) * viewport.width;
      const y = (0.5 - v.y * 0.5) * viewport.height;
      const size = f.person.major ? MAJOR_NAME : NAME;
      const half = ((this.widths[i] / LABEL.height) * size * 1.5) / 2;
      const box: [number, number, number, number] = [x - half, x + half, y, y + size * 1.3];
      const away = f.at.distanceTo(camera.position);
      const lit = !this.focus || this.focus.has(f.person.id);
      const first = f.person.id === this.pointed || f === this.chosen;
      const near = this.within ? first || !!this.focus || away < this.within : away < 100 || f.person.major;
      const clear = first || faces.every((o, k) => k === i || (f.person.major && !o.major) || box[1] < o.x - o.r || box[0] > o.x + o.r || box[3] < o.y - o.r * 1.1 || box[2] > o.y + o.r * 1.1);
      const free = v.z < 1 && f.present > 0.5 && clear && taken.every(([l, r, t, b]) => box[1] < l || box[0] > r || box[3] < t || box[2] > b);
      const show = free && lit && near && !(f.trip && f.velocity.lengthSq() > 4);
      this.labelGoal[i] = show && !this.nameless ? 1 : 0;
      if (show) taken.push(box);
    }
  }

  /** Whoever's head or body is under a point on the screen. */
  pick(x: number, y: number, camera: PerspectiveCamera, viewport: { width: number; height: number }): string | null {
    const v = new Vector3();
    const [w, h] = [viewport.width / 2, viewport.height / 2];
    const perUnit = h / Math.tan((camera.fov * Math.PI) / 360);
    let best: { id: string; score: number } | null = null;
    for (const f of this.figures) {
      const depth = f.head.distanceTo(camera.position);
      const px = perUnit / depth;
      v.copy(f.head).project(camera);
      if (v.z > 1 || f.present < 0.5) continue;
      const [hx, hy] = [w + v.x * w, h - v.y * h];
      const reach = Math.max(12, 0.55 * f.scale * px);
      const onHead = Math.hypot(x - hx, y - hy) / reach;
      v.copy(f.at).project(camera);
      const onBody = Math.abs(x - (w + v.x * w)) < 0.4 * f.scale * px && y > hy && y < h - v.y * h + 14 ? 0.95 : 9;
      const hit = Math.min(onHead, onBody);
      if (hit > 1) continue;
      const score = hit + depth * 0.02 + (f.tone < 0.5 ? 2 : 0);
      if (!best || score < best.score) best = { id: f.person.id, score };
    }
    return best?.id ?? null;
  }
}

function instanced(base: PlaneGeometry, count: number, attributes: Record<string, number>) {
  const g = new InstancedBufferGeometry();
  g.instanceCount = count;
  g.setIndex(base.index);
  g.setAttribute('position', base.attributes.position as BufferAttribute);
  g.setAttribute('uv', base.attributes.uv as BufferAttribute);
  for (const [name, size] of Object.entries(attributes)) g.setAttribute(name, live(count, size));
  return g;
}

const limbMaterial = (extra: number, layer: number, color: Color) =>
  new ShaderMaterial({
    side: DoubleSide,
    uniforms: { ...clock, uExtra: { value: extra }, uLayer: { value: layer * LAYER }, uColor: { value: color } },
    vertexShader: /* glsl */ `
      attribute vec3 iA, iB, iC; attribute vec4 iLook;
      uniform float uBoil, uExtra, uLayer; varying float vTone;
      ${HASH} ${RIBBON}
      void main() {
        vTone = iLook.z;
        float t = position.x;
        float wobble = noise(vec2(t * 3. + uBoil * 7.3, float(gl_InstanceID) * 1.7)) - .5;
        float hand = iLook.w * smoothstep(.86, .98, t);
        float width = iLook.x * (1. + wobble * .35 + hand * .75) + uExtra * min(1., iLook.x / .03);
        vec3 p = ribbonPoint(iA, iB + wobble * .03, iC, width);
        p.z += iLook.y + uLayer;
        gl_Position = projectionMatrix * vec4(p, 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; varying float vTone; ${shade}
      void main() { gl_FragColor = vec4(toned(uColor, vTone), 1.);
        #include <colorspace_fragment>
      }`,
  });

const clothMaterial = () =>
  new ShaderMaterial({
    side: DoubleSide,
    uniforms: { ...clock, uInk: { value: INK }, uPaper: { value: PAPER } },
    vertexShader: /* glsl */ `
      attribute vec3 iNeck, iRight, iDown, iWind, iPaint; attribute vec4 iSize; attribute float iTone;
      uniform float uTime; varying vec2 vUv; varying vec3 vPaint; varying vec2 vSize; varying float vTone, vRobe, vFold, vSeed;
      void main() {
        float u = uv.x - .5, v = 1. - uv.y;
        float seed = float(gl_InstanceID) * 1.37;
        float robe = iSize.w;
        float top = mix(.34, .3, robe);
        float width = iSize.y * mix(top, 1., robe > .5 ? pow(v, .75) : pow(v, .6));
        float gust = length(iWind);
        // One slow speed for all: wind times the clock would flap faster the longer the page is open.
        float wave = sin(v * 4. - uTime * .9 + seed + u * 2.) * v;
        vec3 front = normalize(cross(iRight, -iDown));
        vec3 p = iNeck + iRight * u * width + iDown * iSize.x * (v - .05 * cos(u * 6.28) * (1. - v)) ;
        p += iWind * v * v * mix(1.5, .55, robe);
        p += iRight * wave * mix(.028, .012, robe) * (1. + gust) * iSize.y;
        p += iDown * sin(u * 16. + seed + uTime * .3) * .025 * v * iSize.x;
        p -= iDown * gust * sin(uTime * 2.6 + seed + u * 3.) * .04 * v;
        vUv = vec2(uv.x, v); vPaint = iPaint; vSize = vec2(width, iSize.x); vTone = iTone; vRobe = robe; vSeed = seed;
        vFold = wave;
        vec4 view = viewMatrix * vec4(p, 1.);
        view.z += iSize.z;
        gl_Position = projectionMatrix * view;
        if (iSize.x < .05) gl_Position = vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uInk, uPaper; uniform float uBoil;
      varying vec2 vUv; varying vec3 vPaint; varying vec2 vSize; varying float vTone, vRobe, vFold, vSeed;
      ${HASH} ${shade}
      void main() {
        float shake = (noise(vec2(vUv.y * 9. + vSeed, uBoil * 3.1 + vUv.x * 4.)) - .5) * .02;
        float edge = min(min(vUv.x, 1. - vUv.x) * vSize.x, min(vUv.y + .06, 1. - vUv.y) * vSize.y) + shake;
        // Folds: a few pen strokes fanning out from the neck, and shade beside them.
        float fan = (vUv.x - .5) * mix(5., 6., vRobe) + vFold * .35 + noise(vec2(vUv.y * 3., vSeed)) * .35 + vSeed;
        float fold = abs(fract(fan) - .5) * 2.;
        float stroke = smoothstep(.93, .97, fold) * smoothstep(.16, .4, vUv.y + .25 * hash(vec2(floor(fan), vSeed)));
        float side = smoothstep(.35, .95, fract(fan));
        vec3 color = vPaint * mix(1.08, .72, side * smoothstep(.05, .7, vUv.y));
        float seam = vRobe * (1. - smoothstep(.012, .022, abs((vUv.x - .5) * vSize.x + (vUv.y - .35) * .28))) * step(vUv.y, .55);
        color = mix(color, uInk, max(stroke * .85, seam));
        color = mix(uInk, color, smoothstep(.07, .078, edge));
        color = mix(uPaper, color, smoothstep(.034, .042, edge));
        gl_FragColor = vec4(toned(color, vTone), 1.);
        #include <colorspace_fragment>
      }`,
  });

const cell = (a: Atlas) => /* glsl */ `
  vec2 atlasUv(vec2 uv, float i) {
    vec2 grid = vec2(${a.columns}., ${a.rows}.);
    vec2 at = vec2(mod(i, grid.x), floor(i / grid.x));
    return vec2((at.x + uv.x) / grid.x, 1. - (at.y + 1. - uv.y) / grid.y);
  }`;

const headMaterial = (atlas: Atlas) =>
  new ShaderMaterial({
    alphaToCoverage: true,
    uniforms: { uMap: { value: atlas.texture }, uInk: { value: INK } },
    vertexShader: /* glsl */ `
      attribute vec3 iCenter; attribute vec4 iTurn; attribute float iSpin; varying vec2 vUv; varying float vTone, vBack; ${cell(atlas)}
      void main() {
        vUv = atlasUv(uv, float(gl_InstanceID)); vTone = iTurn.z; vBack = step(iSpin, 0.);
        float c = cos(iTurn.y), s = sin(iTurn.y);
        vec4 view = viewMatrix * vec4(iCenter, 1.);
        view.xy += mat2(c, s, -s, c) * (position.xy * vec2(sign(iSpin + .0001) * max(.06, abs(iSpin)), 1.)) * iTurn.x;
        view.z += iTurn.w;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform vec3 uInk; varying vec2 vUv; varying float vTone, vBack; ${shade}
      void main() {
        vec4 c = texture2D(uMap, vUv);
        float a = clamp((c.a - .5) / max(fwidth(c.a), .0001) + .5, 0., 1.);
        if (a < .02) discard;
        // Photos of every age become one warm print.
        float light = dot(c.rgb, vec3(.333));
        vec3 color = mix(uInk, vec3(.93, .885, .8), smoothstep(-.02, .8, light));
        // The back of a head has nothing on it.
        color = mix(color, vec3(.5, .41, .31) * (.9 + .2 * smoothstep(.3, .7, fract(vUv.x * 90. + vUv.y * 14.))), vBack);
        gl_FragColor = vec4(toned(color, vTone), a);
        #include <colorspace_fragment>
      }`,
  });

/** A picture from the sheet of props, turned to the camera. */
const propMaterial = (atlas: Atlas) =>
  new ShaderMaterial({
    side: DoubleSide,
    alphaToCoverage: true,
    uniforms: { uMap: { value: atlas.texture } },
    vertexShader: /* glsl */ `
      attribute vec3 iCenter; attribute vec4 iProp; attribute float iLayer; varying vec2 vUv; varying float vTone; ${cell(atlas)}
      void main() {
        vUv = atlasUv(uv, iProp.w); vTone = iProp.z;
        float c = cos(iProp.y), s = sin(iProp.y);
        vec4 view = viewMatrix * vec4(iCenter, 1.);
        view.xy += mat2(c, s, -s, c) * position.xy * iProp.x;
        view.z += iLayer;
        gl_Position = projectionMatrix * view;
        if (iProp.x < .02) gl_Position = vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; varying vec2 vUv; varying float vTone; ${shade}
      void main() {
        vec4 c = texture2D(uMap, vUv);
        float a = clamp((c.a - .5) / max(fwidth(c.a), .0001) + .5, 0., 1.);
        if (a < .02) discard;
        gl_FragColor = vec4(toned(min(c.rgb, vec3(.93)), vTone), a);
        #include <colorspace_fragment>
      }`,
  });

/** A cup of tea with an ear and a curl of steam. */
const cupMaterial = () =>
  new ShaderMaterial({
    transparent: true,
    uniforms: { ...clock, uInk: { value: INK }, uPaper: { value: PAPER } },
    vertexShader: /* glsl */ `
      attribute vec3 iCenter; attribute vec4 iCup; varying vec2 vAt; varying float vTone, vSeed, vCorn;
      void main() {
        vAt = position.xy * 2.; vTone = iCup.y; vCorn = iCup.w; vSeed = float(gl_InstanceID) * 2.3;
        vec4 view = viewMatrix * vec4(iCenter, 1.);
        view.xy += position.xy * iCup.x * 1.1;
        view.z += iCup.z;
        gl_Position = projectionMatrix * view;
        if (iCup.x < .02) gl_Position = vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uInk, uPaper; uniform float uTime; varying vec2 vAt; varying float vTone, vSeed, vCorn; ${shade}
      void main() {
        if (vCorn > .5) {
          // A striped bucket, and what sticks out of it.
          vec2 q = vAt + vec2(0., .3);
          float bucket = max(abs(q.x) - mix(.24, .38, smoothstep(-.4, .3, q.y)), abs(q.y + .05) - .35);
          float corn = 9.;
          for (int k = 0; k < 6; k++) { float a = float(k); corn = min(corn, length(q - vec2(-.3 + a * .12, .36 + .09 * sin(a * 2.4 + vSeed))) - .11); }
          float d = min(bucket, corn);
          float solid = 1. - smoothstep(.07, .09, d);
          if (solid < .02) discard;
          vec3 stripes = mix(vec3(.6, .06, .05), uPaper, step(.5, fract(q.x / mix(.24, .38, smoothstep(-.4, .3, q.y)) * 2. + .25)));
          vec3 c = bucket < 0. ? stripes : vec3(1., .82, .42);
          c = mix(c, uInk, smoothstep(-.025, -.005, bucket < .03 ? bucket : corn));
          c = mix(c, uPaper, smoothstep(.04, .055, d));
          gl_FragColor = vec4(toned(c, vTone), solid);
          #include <colorspace_fragment>
          return;
        }
        vec2 p = vAt + vec2(0., .25);
        float half_ = mix(.2, .33, smoothstep(-.28, .1, p.y));
        float bowl = max(abs(p.x) - half_, abs(p.y + .08) - .22);
        float ear = abs(length((p - vec2(.36, -.04)) * vec2(1., 1.1)) - .12) - .015;
        float cup = min(bowl, ear);
        float body = 1. - smoothstep(.07, .09, cup);
        vec3 color = mix(uPaper, uInk, smoothstep(-.02, .0, cup));
        color = mix(color, uPaper, smoothstep(.04, .055, cup));
        float up = (p.y - .2) / .9;
        float curl = p.x - .07 * sin(up * 9. - uTime * 2.2 + vSeed) * (.4 + up);
        float steam = (1. - smoothstep(.02, .05, abs(curl))) * smoothstep(.0, .2, up) * (1. - smoothstep(.4, .95, up)) * .7;
        float a = max(body, steam);
        if (a < .02) discard;
        gl_FragColor = vec4(toned(mix(uPaper, color, body), vTone), a);
        #include <colorspace_fragment>
      }`,
  });

const labelMaterial = (atlas: Atlas, viewport: { value: number[] }) =>
  new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { uMap: { value: atlas.texture }, uViewport: viewport },
    vertexShader: /* glsl */ `
      attribute vec3 iCenter; attribute vec4 iName; uniform vec2 uViewport; varying vec2 vUv; varying float vShown; ${cell(atlas)}
      void main() {
        vShown = iName.x;
        vUv = atlasUv(vec2(.5 + (uv.x - .5) * iName.y, uv.y), float(gl_InstanceID));
        gl_Position = projectionMatrix * viewMatrix * vec4(iCenter, 1.);
        float high = iName.z * 1.5;
        vec2 px = vec2(position.x * iName.y * ${LABEL.width}. / ${LABEL.height}. * high, (position.y - .42) * high);
        gl_Position.xy += px * 2. / uViewport * gl_Position.w;
        if (iName.x < .02) gl_Position = vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; varying vec2 vUv; varying float vShown;
      void main() { vec4 c = texture2D(uMap, vUv); gl_FragColor = vec4(c.rgb, c.a * vShown);
        #include <colorspace_fragment>
      }`,
  });
