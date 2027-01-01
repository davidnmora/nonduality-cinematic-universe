/** What an arrangement is to the world: where everyone goes, what stands around them, and how to look at it. */
import type { Group, Vector3 } from 'three';

/** How someone behaves on their spot. */
export interface Manner {
  /** How high they bounce. */
  hop?: number;
  /** They bounce only now and then. */
  seldom?: boolean;
  /** Holding a cup of tea. */
  tea?: boolean;
  /** Sitting with popcorn. */
  popcorn?: boolean;
  /** Big things stay out of the picture. */
  bare?: boolean;
}

export interface View {
  target: Vector3;
  /** Half the width and height that must fit in the picture. */
  wide: number;
  high: number;
  /** How far above the level the camera sits, as a slope. */
  rise: number;
}

export interface Bounds {
  low: Vector3;
  high: Vector3;
  /** The furthest the camera may back away. */
  far: number;
}

export interface Arrangement {
  at: Map<string, Vector3>;
  manner: Map<string, Manner>;
  scenery: Scenery;
  view: View;
  bounds: Bounds;
}

/** Everything around the people in one arrangement. `show` takes 0 for folded away to 1 for in place. */
export interface Scenery {
  group: Group;
  show(t: number): void;
}

export interface Spot {
  x: number;
  z: number;
  /** The room this one asks for. */
  gap: number;
}

/** Move people apart until each has their room, as far as `keep` lets them go. */
export function settle(spots: Spot[], keep: (s: Spot, i: number) => void, rounds = 400) {
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < spots.length; i++) {
      for (let j = i + 1; j < spots.length; j++) {
        const [a, b] = [spots[i], spots[j]];
        const [dx, dz] = [b.x - a.x, (b.z - a.z) * 0.95];
        const d = Math.hypot(dx, dz) || 0.01;
        const push = ((a.gap + b.gap) / 2 - d) / 4;
        if (push <= 0) continue;
        a.x -= (dx / d) * push;
        b.x += (dx / d) * push;
        a.z -= (dz / d) * push;
        b.z += (dz / d) * push;
      }
    }
    spots.forEach(keep);
  }
}
