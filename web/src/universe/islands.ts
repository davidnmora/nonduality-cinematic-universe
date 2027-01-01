/** The eight islands: painted paper ground, hatched rock below, and one landmark each. */
import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, LatheGeometry, PlaneGeometry, Raycaster, SphereGeometry, TorusGeometry, Vector2,
  Vector3, type Mesh, type PerspectiveCamera,
} from 'three';
import { cutout, plate, tint } from './cutout';
import { chance, GROUND, INK, PAPER, type IslandId } from './look';
import { GROUNDED, RAISED, groundAt, type Island } from './multiverse';

const at = (g: BufferGeometry, x: number, y: number, z: number, turn = 0) => g.rotateY(turn).translate(x, y, z);

const STONE = new Color('#e6d6b4');
const ROCK = new Color('#8b7a8e');
const SNOW = new Color('#fbf6ea');
const WOOD = new Color('#9a6238');

function ground(island: Island) {
  const paintColor = GROUND[island.id];
  const [rings, around] = [9, 56];
  const water = island.id === 'open';
  const rim = (a: number) => island.radius * (1.06 + 0.05 * Math.sin(a * 3 + chance(island.id) * 9) + 0.035 * Math.sin(a * 7 + 2));
  const top = new PlaneGeometry(1, 1, around, rings);
  const p = top.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = ((i % (around + 1)) / around) * Math.PI * 2;
    const r = (Math.floor(i / (around + 1)) / rings) * rim(a);
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    p.setXYZ(i, x, groundAt(island, island.center.x + x, island.center.z + z), z);
  }
  const pale = paintColor.clone().lerp(PAPER, water ? 0.12 : 0.42);
  const deep = paintColor.clone().lerp(PAPER, water ? 0.3 : 0.18);
  const surface = tint(flip(top), (v) => (Math.hypot(v.x, v.z) > island.radius * 0.93 ? deep : pale), 0);

  const depth = island.radius * 1.15;
  const under = new PlaneGeometry(1, 1, around, 9);
  const u = under.attributes.position;
  for (let i = 0; i < u.count; i++) {
    const step = Math.floor(i / (around + 1));
    const t = step / 9;
    const a = ((i % (around + 1)) / around) * Math.PI * 2;
    const jag = step === 0 ? 0 : (chance(`${island.id}${(i % (around + 1)) % around}`, step) - 0.5) * 0.24 * (1 - t);
    const r = rim(a) * (Math.pow(1 - t, 0.72) + jag);
    u.setXYZ(i, Math.cos(a) * r, -0.02 - t * depth - (step ? jag * 3 : 0), Math.sin(a) * r);
  }
  const rock = tint(flip(under), (v) => (v.y > -0.8 ? paintColor.clone().multiplyScalar(0.8) : ROCK.clone().lerp(paintColor, 0.22)), 1);
  return cutout([surface, rock]);
}

/** Turn a grid inside out, so that its outside faces the light. */
export function flip(g: BufferGeometry) {
  const index = g.index!.array;
  for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];
  return g;
}

function boulder(x: number, z: number, size: number, name: string, color = ROCK, y = 0) {
  const g = new IcosahedronGeometry(size, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.82 + 0.3 * chance(`${name}${p.getX(i).toFixed(2)}${p.getY(i).toFixed(2)}${p.getZ(i).toFixed(2)}`);
    p.setXYZ(i, p.getX(i) * k * 1.2, p.getY(i) * k * 0.8, p.getZ(i) * k);
  }
  return tint(g.translate(x, y + size * 0.4, z), color);
}

function peak(x: number, z: number, high: number, wide: number, color: Color, snow: Color | null, name: string, y = 0) {
  const g = new ConeGeometry(wide, high, 9, 7);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / high + 0.5;
    const k = 1 + (chance(`${name}${Math.round(Math.atan2(p.getZ(i), p.getX(i)) * 9)}${t.toFixed(1)}`) - 0.5) * 0.5 * (1 - t);
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  const line = (v: Vector3) => high * 0.62 + 0.5 * Math.sin(Math.atan2(v.z - z, v.x - x) * 4);
  return tint(g.translate(x, y + high / 2, z), (v) => (snow && v.y - y > line(v) ? snow : color));
}

/** One landmark each, near the back so that it rises over the crowd. Positions are from the island's centre. */
function landmark(id: IslandId, r: number): BufferGeometry[] {
  const color = GROUND[id];
  const back = -r * 0.86;
  switch (id) {
    case 'source': {
      // The tree he sat down under.
      const crown = [[0, 4.3, 1.25], [-1.1, 3.6, 0.95], [1.15, 3.7, 1], [-0.5, 5.1, 0.85], [0.7, 4.9, 0.8]];
      return [
        tint(new CylinderGeometry(0.26, 0.5, 3.2, 8).translate(0, 1.6, back), WOOD),
        ...crown.map(([x, y, size], i) => boulder(x, back, size, `${id}${i}`, color.clone().multiplyScalar(i % 2 ? 0.78 : 0.92), y - size * 0.4)),
      ];
    }
    case 'theravada': {
      const bell = [[2.6, 0], [2.6, 0.5], [2.3, 0.55], [2.3, 1], [2, 1.05], [1.95, 1.9], [1.6, 2.7], [0.95, 3.2], [0.6, 3.3], [0.6, 3.8], [0.42, 3.9], [0.22, 5], [0.05, 6.4]];
      return [tint(at(new LatheGeometry(bell.map(([x, y]) => new Vector2(x, y)), 18), 0, 0.2, back), color.clone().lerp(PAPER, 0.25)), boulder(-r * 0.75, back * 0.5, 0.7, id), boulder(3.8, back, 0.6, id + 2)];
    }
    case 'tibetan': {
      const blue = new Color('#6d7fa6');
      const flags = [new Color('#3f78c4'), SNOW, new Color('#d1483b'), new Color('#4b9a5c'), new Color('#ecc04a')];
      const line = Array.from({ length: 15 }, (_, i) => {
        const t = (i + 0.5) / 15;
        return tint(new BoxGeometry(0.42, 0.5, 0.03).translate(-r * 0.95 + t * r * 1.9, 3.6 - Math.sin(t * Math.PI) * 1.1, back * 0.72), flags[i % 5], 0);
      });
      const poles = [-1, 1].map((s) => tint(new CylinderGeometry(0.07, 0.09, 4, 6).translate(s * r * 0.95, 1.9, back * 0.72), WOOD));
      return [peak(-2.4, back - 0.8, 7.5, 3.2, blue, SNOW, 'a'), peak(1.6, back - 1.3, 9.5, 3.7, blue, SNOW, 'b'), peak(5, back, 5.6, 2.4, blue, SNOW, 'c'), ...line, ...poles];
    }
    case 'mystics': {
      const door = (x: number, y: number, z: number, s: number) => tint(new CylinderGeometry(0.5 * s, 0.5 * s, 0.1, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).scale(1, 1, 1).translate(x, y, z), INK, 0);
      return [
        tint(new BoxGeometry(3.4, 2.4, 2.6).translate(0.6, 1.2, back), STONE),
        tint(new SphereGeometry(1.35, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(0.6, 2.4, back), color),
        tint(new BoxGeometry(1.4, 5.2, 1.4).translate(-2, 2.6, back), STONE),
        tint(new ConeGeometry(1.15, 2.2, 4).rotateY(Math.PI / 4).translate(-2, 6.3, back), color.clone().multiplyScalar(0.8)),
        tint(new BoxGeometry(0.8, 1, 0.1).translate(0.6, 0.5, back + 1.32), INK, 0),
        door(0.6, 1, back + 1.32, 0.8),
        tint(new BoxGeometry(0.34, 0.9, 0.1).translate(-2, 4, back + 0.72), new Color('#ffd98a'), 0),
      ];
    }
    case 'zen':
      return [
        // One brushstroke of a circle, not quite closed.
        tint(new TorusGeometry(2.7, 0.34, 8, 44, Math.PI * 1.82).rotateZ(1.9).translate(0, 3.3, back), INK.clone().lerp(PAPER, 0.06), 0),
        boulder(-r * 0.72, back * 0.62, 1.1, id),
        boulder(-r * 0.6, back * 0.78, 0.6, id + 1),
        boulder(r * 0.74, back * 0.55, 0.8, id + 2),
      ];
    case 'modern': {
      // Where a teaching is given these days: an armchair, a side table, flowers.
      const seat = color.clone().lerp(PAPER, 0.15);
      const petals = [[0, 0], [-0.4, 0.15], [0.4, 0.1], [0.1, 0.45], [-0.2, 0.5]].map(([x, y], i) =>
        tint(new IcosahedronGeometry(0.28, 0).translate(3.4 + x, 3.6 + y, back), i % 2 ? new Color('#f3a0b8') : SNOW, 0));
      return [
        tint(new BoxGeometry(3.4, 1.1, 2.4).translate(0, 1, back), seat),
        tint(new BoxGeometry(3.6, 4, 0.8).translate(0, 2.4, back - 1.3), seat),
        tint(new BoxGeometry(0.8, 2.1, 2.7).translate(-2, 1.25, back), seat),
        tint(new BoxGeometry(0.8, 2.1, 2.7).translate(2, 1.25, back), seat),
        tint(new CylinderGeometry(0.9, 0.9, 0.14, 16).translate(3.6, 1.9, back), WOOD),
        tint(new CylinderGeometry(0.12, 0.3, 1.9, 8).translate(3.6, 0.95, back), WOOD),
        tint(new CylinderGeometry(0.34, 0.2, 1.1, 10).translate(3.4, 2.5, back), STONE),
        ...petals,
      ];
    }
    // Nothing here, so that nobody behind is hidden.
    case 'open': case 'advaita':
      return [];
  }
}

const ornaments = (island: Island) => {
  const parts = landmark(island.id, island.radius);
  return parts.length ? [cutout(parts)] : [];
};

/** A piece of land that can be chosen: its ground with all on it, and its name. */
export interface Part<Id extends string> {
  id: Id;
  body: Group;
  signs: { mesh: Mesh; half: { x: number; y: number } }[];
}

/** Which piece of land the pointer is on. */
export function picking<Id extends string>(parts: Part<Id>[]) {
  const ray = new Raycaster();
  /** The one under a point on the screen: its ground, its landmark or its name. */
  const pick = (x: number, y: number, camera: PerspectiveCamera, size: { width: number; height: number }): Id | null => {
    const unit = size.height / 2 / Math.tan((camera.fov * Math.PI) / 360);
    for (const { id, signs } of parts) {
      for (const { mesh, half } of signs) {
        const v = mesh.getWorldPosition(new Vector3());
        const scale = unit / v.distanceTo(camera.position);
        v.project(camera);
        if (v.z < 1 && Math.abs((v.x * 0.5 + 0.5) * size.width - x) < half.x * scale && Math.abs((0.5 - v.y * 0.5) * size.height - y) < Math.max(12, half.y * scale)) return id;
      }
    }
    ray.setFromCamera(new Vector2((x / size.width) * 2 - 1, 1 - (y / size.height) * 2), camera);
    const hits = parts.flatMap(({ id, body }) => ray.intersectObject(body).slice(0, 1).map((hit) => ({ id, away: hit.distance })));
    return hits.sort((a, b) => a.away - b.away)[0]?.id ?? null;
  };
  let pointed: Id | null = null;
  const grown = new Map(parts.map((part) => [part, 0]));
  /** The one under the pointer: its name grows a little, in its own time. */
  const point = (id: Id | null) => {
    pointed = id;
  };
  const ease = (dt: number, still: boolean) => {
    for (const [part, was] of grown) {
      const goal = Number(part.id === pointed);
      if (was === goal) continue;
      const next = still || Math.abs(goal - was) < 0.002 ? goal : was + (goal - was) * (1 - Math.exp(-dt * 7));
      grown.set(part, next);
      for (const { mesh } of part.signs) mesh.scale.setScalar(mesh.userData.fit * (1 + 0.03 * next));
    }
  };
  return { pick, point, ease };
}

/** How far in front of a landmark's middle its island's name hangs. */
const LANDMARK_FRONT = 1.7;

export async function buildIslands(islands: Island[]) {
  const group = new Group();
  const parts: Part<IslandId>[] = [];
  for (const island of islands) {
    const g = new Group();
    g.position.copy(island.center);
    const body = new Group().add(ground(island), ...ornaments(island));
    g.add(body);
    const color = GROUND[island.id].clone().lerp(PAPER, 0.5);
    const signs: Part<IslandId>['signs'] = [];
    // The name hangs on the cliff at the front, turned up a little, where nobody stands.
    const board = new Group();
    const raised = RAISED[island.id];
    if (island.id === GROUNDED) {
      board.position.set(0, groundAt(island, island.center.x, island.center.z + island.radius * 0.76) + 0.5, island.radius * 0.76);
      board.rotation.x = -0.75;
    } else if (raised) {
      board.position.set(...raised, -island.radius * 0.86 + LANDMARK_FRONT);
      board.rotation.x = -0.2;
    } else {
      board.position.set(0, -1.5, island.radius * 1.14);
      board.rotation.x = -0.35;
    }
    g.add(board);
    for (const [text, high, y] of [[island.name, 2, 0], [island.aside, 1.3, -1.12]] as const) {
      if (!text) continue;
      const mesh = await plate(text, color, high, [9, 15], [900, 901], true);
      mesh.position.y = y;
      mesh.geometry.computeBoundingBox();
      const { x } = mesh.geometry.boundingBox!.max;
      // No wider than the cliff, or up in the air than the island.
      // The tiniest island could not hold a name that anyone can read, and there is room around it.
      const fit = island.id === 'source' ? 1 : Math.min(1, (island.radius * (raised ? 1.05 : 0.8)) / x);
      mesh.userData.fit = fit;
      mesh.scale.setScalar(fit);
      // The lettering fills about two thirds of its plate's height.
      signs.push({ mesh, half: { x: x * fit, y: high * 0.36 } });
      board.add(mesh);
    }
    parts.push({ id: island.id, body, signs });
    group.add(g);
  }

  /** How far an island has come up out of the deep, from 0 to 1. */
  const stand = (i: number, t: number) => {
    const e = 1 - (1 - t) ** 3;
    const island = group.children[i];
    island.scale.setScalar(Math.max(0.001, e));
    island.position.copy(islands[i].center).y -= (1 - e) * 30;
  };
  return { group, ...picking(parts), stand };
}
