/** Where everyone stands: seven floating islands, placed as on the map's constellation, and the group pose around the light. */
import { Vector3 } from 'three';
import type { Dataset } from '../lib/data';
import { constellation } from '../lib/layout';
import { homeStream, STREAMS, type StreamId } from '../lib/streams';
import { settle } from './arrangement';
import { chance } from './look';

export interface Island {
  id: StreamId;
  name: string;
  /** Smaller, under the name. */
  aside?: string;
  center: Vector3;
  radius: number;
}

/** Height of the ground above an island's rim, so those at the back look over those in front. */
export const groundAt = (island: Island, x: number, z: number) => {
  if (island.id === 'open') return 0;
  const r = Math.min(1, Math.hypot(x - island.center.x, z - island.center.z) / island.radius);
  return island.radius * 0.2 * (1 - r * r);
};

/** What this world calls them; the map keeps the plain names. */
const NAMES: Partial<Record<StreamId, { name: string; aside?: string }>> = {
  mystics: { name: 'Making Abraham nonproud' },
  open: { name: 'Pathless path', aside: '(or whatever)' },
};

/** What visitors to an island hear: two lines each, picked by hand, by their ids in the quotes and the banter. */
export const WELCOME: Record<StreamId, [string, string]> = {
  theravada: ['buddha/2', 'ajahn-brahm/b3'],
  tibetan: ['pema-chodron/3', 'tulku-urgyen/2'],
  mystics: ['rumi/4', 'teresa-of-avila/b2'],
  zen: ['shunryu-suzuki/1', 'thich-nhat-hanh/b2'],
  open: ['alan-watts/b4', 'douglas-harding/1'],
  modern: ['tony-parsons/1', 'papaji/1'],
  advaita: ['ram-dass/1', 'ramana-maharshi/3'],
};

/** Island centres: the constellation's places, spread so that no two islands touch. Those further back float higher. */
const PLACES: Record<StreamId, [number, number, number]> = {
  theravada: [-24, 7, -15],
  tibetan: [-2, 11.5, -24],
  mystics: [22, 8.5, -16],
  zen: [-28, -3, 2],
  open: [0, 0, 0],
  modern: [26, -2, 3],
  advaita: [-9, -7, 14],
};

export function multiverse(data: Dataset) {
  const home = new Map(data.people.map((p) => [p.id, homeStream(p, data.paths.filter((t) => t.person === p.id))]));
  const flat = constellation(data.people, data.relations, home, new Set(data.faces.map((f) => f.person))).at;
  const at = new Map<string, Vector3>();
  const islands = STREAMS.map((s): Island => {
    const members = data.people.filter((p) => home.get(p.id) === s.id);
    const island = { id: s.id, name: s.name, ...NAMES[s.id], center: new Vector3(...PLACES[s.id]), radius: 2.7 + 1.42 * Math.sqrt(members.length) };
    const room = island.radius - 1.3;
    const points = members.map((p) => flat.get(p.id)!);
    const mid = { x: points.reduce((t, p) => t + p.x, 0) / points.length, y: points.reduce((t, p) => t + p.y, 0) / points.length };
    const reach = { x: Math.max(1, ...points.map((p) => Math.abs(p.x - mid.x))), y: Math.max(1, ...points.map((p) => Math.abs(p.y - mid.y))) };
    const spots = members.map((p, i) => ({
      x: ((points[i].x - mid.x) / reach.x) * room + chance(p.id) * 0.1,
      z: ((points[i].y - mid.y) / reach.y) * room,
      gap: p.major ? 2.55 : 2,
    }));
    // Apart from each other, and further apart in depth, because the camera looks from the front.
    settle(spots, (s) => {
      const r = Math.hypot(s.x, s.z);
      if (r > room) [s.x, s.z] = [(s.x / r) * room, (s.z / r) * room];
      s.z = Math.max(s.z, -island.radius * 0.4); // the landmark stands behind them
    });
    members.forEach((p, i) => {
      const [x, z] = [island.center.x + spots[i].x, island.center.z + spots[i].z];
      at.set(p.id, new Vector3(x, island.center.y + groundAt(island, x, z), z));
    });
    return island;
  });
  return { home, at, islands };
}

/** Everyone in curved rows around the light, as on a film poster: the widely known in front, streams side by side. */
export function groupPose(data: Dataset, home: Map<string, StreamId>) {
  const order = STREAMS.map((s) => s.id);
  const cast = data.people.toSorted((a, b) => Number(b.major) - Number(a.major) || chance(a.id) - chance(b.id));
  const at = new Map<string, Vector3>();
  let taken = 0;
  for (let row = 0; taken < cast.length; row++) {
    const members = cast.slice(taken, taken + 13 + row * 3);
    taken += members.length;
    members.sort((a, b) => order.indexOf(home.get(a.id)!) - order.indexOf(home.get(b.id)!) || chance(a.id) - chance(b.id));
    const radius = 24 + row * 1.6;
    members.forEach((p, i) => {
      const angle = ((i - (members.length - 1) / 2) * 2.15) / radius;
      at.set(p.id, new Vector3(Math.sin(angle) * radius, 3 + row * 2, 22 - Math.cos(angle) * radius));
    });
  }
  return at;
}
