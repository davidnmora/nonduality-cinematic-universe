/** Where everyone stands: eight floating islands, with people beside those they are tied to, and the group pose around the light. */
import { MathUtils, Vector3 } from 'three';
import type { Dataset } from '../lib/data';
import { homeStream, STREAMS, type StreamId } from '../lib/streams';
import { settle } from './arrangement';
import { bonds } from './bonds';
import { chance, type IslandId } from './look';

export interface Island {
  id: IslandId;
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
const NAMES: Partial<Record<IslandId, { name?: string; aside?: string }>> = {
  mystics: { name: 'Abrahamic traditions', aside: '(barely)' },
  modern: { name: '“Modern” nonduality' },
  source: { name: 'The O.G.', aside: '(Original Gautama)' },
  open: { name: 'Pathless path', aside: '(or whatever)' },
};

/** Whose name lies on the ground at the front: its cliff is behind the page's buttons. */
export const GROUNDED: StreamId = 'advaita';

/** Those whose cliffs are behind the islands in front: their names hang before their landmarks, this far right and up. */
export const RAISED: Partial<Record<IslandId, [number, number]>> = { theravada: [0, 4.6], tibetan: [0.4, 5.1], mystics: [0, 5.5], modern: [0, 5] };

/** He came before the traditions that claim him, so he has a tiny island to himself. */
const ALONE = { id: 'source', person: 'buddha', radius: 2.5 } as const;

/** What visitors to an island hear: two lines each (the Buddha has nobody to talk to), picked by hand, by their ids in the quotes and the banter. */
export const WELCOME: Record<IslandId, string[]> = {
  source: ['buddha/2'],
  theravada: ['ajahn-chah/1', 'ajahn-brahm/b3'],
  tibetan: ['pema-chodron/3', 'tulku-urgyen/2'],
  mystics: ['rumi/4', 'teresa-of-avila/b2'],
  zen: ['shunryu-suzuki/1', 'thich-nhat-hanh/b2'],
  open: ['alan-watts/b4', 'douglas-harding/1'],
  modern: ['tony-parsons/1', 'papaji/1'],
  advaita: ['ram-dass/1', 'ramana-maharshi/3'],
};

/** Island centres. Streams with many ties between them are neighbours, and those further back float higher. */
const PLACES: Record<IslandId, [number, number, number]> = {
  source: [-25.2, 5, -9.5],
  theravada: [-15.5, 4, -15],
  tibetan: [0.5, 2.8, -20.8],
  mystics: [15.5, 4.4, -14.5],
  zen: [-22.5, -2.5, 7.5],
  open: [0, 0, 0],
  modern: [21.5, -1.5, 4.5],
  advaita: [11, -4.8, 20.5],
};

/** People take this much more room than they need, so that the ties between them can be seen. */
const ROOMY = 1.3;

interface Member {
  id: string;
  island: Island;
  x: number;
  z: number;
  gap: number;
}

export function multiverse(data: Dataset) {
  const home = new Map(data.people.map((p) => [p.id, homeStream(p, data.paths.filter((t) => t.person === p.id))]));
  const members = new Map<string, Member>();
  const islands = [...STREAMS, { id: ALONE.id, name: '' }].map((s): Island => {
    const mine = data.people.filter((p) => (p.id === ALONE.person ? ALONE.id : home.get(p.id)) === s.id);
    const island = { id: s.id, name: s.name, ...NAMES[s.id], center: new Vector3(...PLACES[s.id]), radius: s.id === ALONE.id ? ALONE.radius : 2.7 + 1.42 * Math.sqrt(mine.length) };
    mine.forEach((p, i) => {
      // To begin with, like seeds in a sunflower.
      const [r, angle] = [Math.sqrt((i + 0.5) / mine.length) * (island.radius - 1.3), i * 2.39996];
      members.set(p.id, { id: p.id, island, x: Math.cos(angle) * r, z: Math.sin(angle) * r, gap: (p.major ? 2.55 : 2) * ROOMY });
    });
    return island;
  });
  gather(data, members, islands);
  const at = new Map([...members].map(([id, { island, ...m }]) => {
    const [x, z] = [island.center.x + m.x, island.center.z + m.z];
    return [id, new Vector3(x, island.center.y + groundAt(island, x, z), z)];
  }));
  return { home, at, islands };
}

/** Draw people to those they are tied to, and nothing else: within an island to each other, and toward the shore that faces a tie on another. */
function gather(data: Dataset, members: Map<string, Member>, islands: Island[]) {
  const ties = new Map<string, { to: Member; pull: number }[]>([...members.keys()].map((id) => [id, []]));
  for (const { a, b, pull } of bonds(data)) {
    const [p, q] = [members.get(a)!, members.get(b)!];
    const k = p.island === q.island ? pull : pull * 0.4;
    ties.get(a)!.push({ to: q, pull: k });
    ties.get(b)!.push({ to: p, pull: k });
  }
  const away = (m: Member, x: number, z: number, to: Member) => Math.hypot(to.island.center.x + to.x - m.island.center.x - x, to.island.center.z + to.z - m.island.center.z - z);
  const strain = (m: Member, x: number, z: number, but: Member) => ties.get(m.id)!.reduce((sum, t) => (t.to === but ? sum : sum + t.pull * away(m, x, z, t.to)), 0);
  const groups = islands.map((island) => [...members.values()].filter((m) => m.island === island));
  const room = (rounds: number) => {
    for (const group of groups) {
      settle(group, (s, i) => {
        const { radius, id } = group[i].island;
        const k = (radius - 1.3) / Math.hypot(s.x, s.z);
        if (k < 1) [s.x, s.z] = [s.x * k, s.z * k];
        // In front of the landmark, and not so far back that they hide the name of an island behind; at the front there is room for names.
        s.z = MathUtils.clamp(s.z, -radius * (id === 'open' || id === GROUNDED ? 0.55 : 0.4), radius * (id === GROUNDED ? 0.45 : 0.68));
      }, rounds);
    }
  };
  /** Any two on an island change places when that brings both closer to their own. */
  const trade = () => {
    for (const group of groups) {
      for (const [i, a] of group.entries()) {
        for (const b of group.slice(i + 1)) {
          if (strain(a, b.x, b.z, b) + strain(b, a.x, a.z, a) < strain(a, a.x, a.z, b) + strain(b, b.x, b.z, a) - 0.01) [a.x, a.z, b.x, b.z] = [b.x, b.z, a.x, a.z];
        }
      }
    }
  };
  const ROUNDS = 240;
  for (let round = 0; round < ROUNDS; round++) {
    if (round % 20 === 0) trade();
    const step = 0.35 * (1 - round / ROUNDS) + 0.03;
    for (const m of members.values()) {
      let [x, z, sum] = [0, 0, 0.3];
      for (const { to, pull } of ties.get(m.id)!) {
        const k = pull * Math.min(1, 8 / (away(m, m.x, m.z, to) || 1));
        x += k * (to.island.center.x + to.x - m.island.center.x - m.x);
        z += k * (to.island.center.z + to.z - m.island.center.z - m.z);
        sum += pull;
      }
      m.x += (step * x) / sum;
      m.z += (step * z) / sum;
    }
    room(4);
  }
  room(300);
  trade();
  room(100);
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
