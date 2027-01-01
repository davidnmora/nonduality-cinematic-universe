/** The small paper cinema where the Convergence ends, and where Angelo and Christina laugh. Everyone has a seat, and everyone sits the wrong way round, to watch whoever is watching. */
import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, ExtrudeGeometry, Group, MathUtils, Mesh, PlaneGeometry, Shape, SphereGeometry, Vector3 } from 'three';
import type { Dataset } from '../lib/data';
import type { Arrangement, Manner, View } from './arrangement';
import { cutout, plate, tint } from './cutout';
import { chance, GOLD, INK, PAINT, PAPER } from './look';

const LOW = -9;
/** Seats beside each other, rows behind each other, and how much higher each row is than the one before it. */
const SEAT = 2.1;
const ROW = 2;
const STEP = 0.84;
const ACROSS = 14;
const FRONT = 9;
/** The seat cushions, which everyone sits on. */
const CUSHION = 0.3;

/** The screen, 16 by 9, and the opening that the curtains hang in. */
const WIDE = 9;
const HIGH = (WIDE * 9) / 16;
const FRAME = 0.4;
const OPENING = 12.7;

const RED = new Color('#c4303a');
const FOLD = new Color('#7d1730');
const VELVET = new Color('#a8344a');
const CARPET = new Color('#4a3a6b');
const BULB = new Color('#fff1b8');

/** In the middle of the front row, side by side. */
const HOSTS = ['zubin-damania', 'suzanne-chang', 'christina-guimond', 'angelo-dilullo'];

const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: Color, grain = 0) => tint(new BoxGeometry(w, h, d).translate(x, y, z), color, grain);

/** A flat shape with some thickness, its front at `z`. */
const slab = (shape: Shape, thick: number, z: number, color: Color) =>
  tint(new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, z - thick), color, 0);

/** Rows from the front, each as x positions from the middle out, so that a row not full is full in the middle. */
function rows(people: number) {
  const out: number[][] = [];
  for (let left = people; left > 0; ) {
    const even = out.length % 2 === 0;
    const count = Math.min(left, even ? ACROSS : ACROSS - 1);
    out.push(Array.from({ length: count }, (_, i) => (even ? (Math.floor(i / 2) + 0.5) * (i % 2 ? 1 : -1) : Math.ceil(i / 2) * (i % 2 ? 1 : -1)) * SEAT));
    left -= count;
  }
  return out;
}

/** The hosts, then the widely known, then the rest. */
function order(data: Dataset) {
  const rank = (id: string, major: boolean) => (HOSTS.includes(id) ? 0 : major ? 1 : 2);
  return data.people.toSorted((a, b) => rank(a.id, a.major) - rank(b.id, b.major) || chance(a.id, 71) - chance(b.id, 71)).map((p) => p.id);
}

/** Half of the curtains: a sheet that hangs in folds, drawn together at the waist when open. */
class Curtain {
  readonly group: Group;
  private sheets: { geometry: BufferGeometry; rest: Float32Array; folds: number }[];

  constructor(private side: number, private low: number, private high: number, private z: number) {
    // Until it is hung, x is how far in from the wall, y how far up, and z which face.
    const sheet = new BoxGeometry(1, 1, 1, 72, 12, 1).translate(0.5, 0.5, 0);
    this.group = cutout([tint(sheet, (v) => (v.y < 0.05 ? GOLD : RED.clone().lerp(FOLD, 0.5 - 0.5 * Math.cos(v.x * Math.PI * 18))), 0)]);
    // The cream edge goes around the whole curtain and not around every fold, so its sheet stays flat, behind the others.
    const [painted, inked, edged] = this.group.children as Mesh[];
    edged.geometry = edged.geometry.clone();
    this.sheets = [painted, inked, edged].map((m) => ({ geometry: m.geometry, rest: Float32Array.from(m.geometry.attributes.position.array), folds: m === edged ? 0 : 1 }));
    this.group.traverse((o) => (o.frustumCulled = false));
  }

  hang(open: number) {
    const tall = this.high - this.low;
    for (const { geometry, rest, folds } of this.sheets) {
      const at = geometry.attributes.position;
      for (let i = 0; i < at.count; i++) {
        const [u, v, face] = [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]];
        // Tied back a third of the way up, falling loose below.
        const tie = Math.exp(-(((v - 0.36) / 0.2) ** 2));
        const width = MathUtils.lerp(OPENING + 0.15, 2.9 - 1.5 * tie, open);
        const fold = Math.cos(u * Math.PI * 18) * MathUtils.lerp(0.26, 0.34 - 0.16 * tie, open);
        const hem = 0.12 * Math.cos(u * Math.PI * 18) * (1 - v);
        // The two halves face each other, so one is hung back to front.
        at.setXYZ(i, this.side * (OPENING - u * width), this.low + v * tall - hem, this.z + (folds ? fold : -0.45) + face * this.side * -0.16);
      }
      at.needsUpdate = true;
      geometry.computeVertexNormals();
    }
  }
}

export class Cinema {
  /** The four corners region of the screen's surface, in world coordinates: centre, half width and half height. The screen is flat and faces +z. */
  readonly screen: { center: Vector3; wide: number; high: number };
  readonly arrangement: Arrangement;
  private group = new Group();
  private curtains: Curtain[];
  private drawn = 0;

  constructor(data: Dataset) {
    const seats = rows(data.people.length);
    const back = seats.length - 1;
    const z = FRONT - back * ROW - 2.6;
    const middle = back * STEP + CUSHION + 2 + FRAME + HIGH;
    this.screen = { center: new Vector3(0, LOW + middle, z), wide: WIDE, high: HIGH };

    const [low, high] = [middle - HIGH - FRAME - 0.5, middle + HIGH + 1.3];
    this.curtains = [-1, 1].map((side) => new Curtain(side, low, high, z + 1));
    for (const c of this.curtains) c.hang(0);
    this.group.add(this.house(z, middle, high, back * STEP - 0.6), this.floor(seats), ...this.curtains.map((c) => c.group));
    this.group.position.y = LOW;
    void plate('Now showing: the truth', GOLD, 2.2, [14, 26]).then((sign) => {
      sign.position.set(0, high + 2.8, z + 2);
      this.group.add(sign);
    });

    const at = new Map<string, Vector3>();
    const people = order(data);
    const small = new Set(data.people.filter((p) => !p.major).map((p) => p.id));
    seats.forEach((row, r) => {
      const sitting: string[] = [];
      // Right behind the hosts sit people no bigger than they are, so that all are seen.
      if (r === 1) while (sitting.length < 5 && people.some((id) => small.has(id))) sitting.push(...people.splice(people.findIndex((id) => small.has(id)), 1));
      sitting.push(...people.splice(0, row.length - sitting.length));
      // The hosts sit in the order they are named, left to right.
      const hosts = r === 0 ? HOSTS.filter((id) => sitting.includes(id)) : [];
      const places = [...row.slice(0, hosts.length).sort((a, b) => a - b), ...row.slice(hosts.length)];
      [...hosts, ...sitting.filter((id) => !hosts.includes(id))].forEach((id, i) => at.set(id, new Vector3(places[i], LOW + r * STEP + CUSHION, FRONT - r * ROW)));
    });
    const manner = new Map<string, Manner>(data.people.map((p) => [p.id, { popcorn: true, bare: true }]));
    const view: View = { target: new Vector3(0, LOW + 10, z), wide: WIDE + 1.1, high: 22, rise: 0.12 };
    this.arrangement = {
      at,
      manner,
      scenery: {
        group: this.group,
        show: (t) => {
          const e = 1 - (1 - t) ** 3;
          this.group.scale.setScalar(Math.max(0.001, e));
          this.group.position.y = LOW - (1 - e) * 26;
        },
      },
      view,
      bounds: { low: new Vector3(-16, LOW, z - 2), high: new Vector3(16, LOW + high + 5, FRONT + 3), far: 125 },
    };
  }

  /** Near the screen, clear of the black bars. In a narrow window an upright film fills the picture, and the sides of the screen fall outside it. */
  near(upright: boolean): View {
    const { center, wide, high } = this.screen;
    return { target: center.clone().add(new Vector3(0, -1, 0)), wide: upright ? high * (9 / 16) + 0.8 : wide + 0.5, high: 9.6, rise: 0.04 };
  }

  /** Draw the curtains: 0 closed over the screen, 1 open. Call it every frame with where they should be; it eases toward it. */
  update(dt: number, open: boolean, still: boolean) {
    const goal = Number(open);
    if (this.drawn === goal) return;
    this.drawn = still ? goal : MathUtils.clamp(this.drawn + (open ? dt : -dt) / 2.2, 0, 1);
    for (const c of this.curtains) c.hang(MathUtils.smootherstep(this.drawn, 0, 1));
  }

  /** The wall with the screen, and the arch around it. */
  private house(z: number, middle: number, high: number, low: number) {
    const wall = PAINT.modern.clone().lerp(PAPER, 0.35);
    const outer = OPENING + 1.8;
    const parts = [
      box(outer * 2 - 1, high - low, 0.5, 0, (high + low) / 2, z - 0.75, CARPET.clone().multiplyScalar(0.6)),
      box((WIDE + FRAME) * 2, (HIGH + FRAME) * 2, 0.4, 0, middle, z - 0.3, INK),
      tint(new PlaneGeometry(WIDE * 2, HIGH * 2).translate(0, middle, z), PAPER.clone().multiplyScalar(0.84), 0),
    ];
    for (const s of [-1, 1]) {
      const x = s * (OPENING + 0.9);
      parts.push(
        box(1.8, high - low + 0.6, 2, x, (high + low) / 2, z + 0.8, wall),
        ...[-0.45, 0, 0.45].map((d) => box(0.14, high - low - 3, 0.2, x + d, (high + low) / 2, z + 1.85, wall.clone().multiplyScalar(0.7))),
        box(2.4, 0.9, 2.5, x, low + 0.5, z + 0.8, GOLD),
        box(2.4, 0.7, 2.5, x, high - 0.6, z + 0.8, GOLD),
        tint(new SphereGeometry(0.75, 14, 10).translate(x, high + 1.9, z + 1), GOLD, 0),
      );
    }
    // The pelmet, cut in scallops, and the bulbs along it.
    const scallops = 13;
    const pelmet = new Shape().moveTo(-outer, high + 1.2).lineTo(-outer, high);
    for (let i = 0; i < scallops; i++) {
      const [a, b] = [i, i + 1].map((k) => MathUtils.lerp(-outer, outer, k / scallops));
      pelmet.quadraticCurveTo((a + b) / 2, high - 1.9, b, high);
    }
    pelmet.lineTo(outer, high + 1.2);
    parts.push(slab(pelmet, 0.4, z + 2.4, GOLD.clone().lerp(PAINT.zen, 0.25)));
    parts.push(box(outer * 2 + 0.5, 0.9, 1.2, 0, high + 0.75, z + 2.2, wall.clone().multiplyScalar(0.62)));
    for (let i = 0; i < 25; i++) parts.push(tint(new SphereGeometry(0.24, 10, 8).translate(MathUtils.lerp(-outer + 0.4, outer - 0.4, i / 24), high + 0.75, z + 2.9), BULB, 0));
    return cutout(parts);
  }

  /** Steps down toward the camera, with a seat for everyone. */
  private floor(seats: number[][]) {
    const wide = ((ACROSS + 1) * SEAT) / 2;
    const chair = new Shape().moveTo(-0.86, 0).lineTo(-0.86, 1).quadraticCurveTo(-0.8, 1.42, 0, 1.42).quadraticCurveTo(0.8, 1.42, 0.86, 1).lineTo(0.86, 0);
    const steps = seats.map((_, r) => {
      const top = r * STEP;
      return box(wide * 2, top + 1, ROW, 0, (top - 1) / 2, FRONT - r * ROW, r % 2 ? CARPET : CARPET.clone().lerp(PAINT.modern, 0.3), 1);
    });
    const chairs = seats.flatMap((row, r) =>
      row.flatMap((x) => {
        const [y, z] = [r * STEP, FRONT - r * ROW];
        return [slab(chair, 0.3, 0, VELVET).translate(x, y, z - 0.55), box(1.72, CUSHION, 1.3, x, y + CUSHION / 2, z + 0.1, VELVET)];
      }));
    const lamps = [-1, 1].flatMap((s) => seats.map((_, r) => tint(new CylinderGeometry(0.2, 0.2, 0.24, 10).translate(s * (wide - 0.35), r * STEP + 0.12, FRONT - r * ROW + 0.6), BULB, 0)));
    const group = new Group();
    group.add(cutout(steps), cutout([...chairs, ...lamps]));
    return group;
  }
}
