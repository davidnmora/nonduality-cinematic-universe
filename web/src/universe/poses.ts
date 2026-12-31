/** Poses of a flat stick figure about two units tall, feet at the origin. Blending two poses is blending their numbers. */

const JOINTS = ['hip', 'neck', 'elbowL', 'handL', 'elbowR', 'handR', 'kneeL', 'footL', 'kneeR', 'footR'] as const;
type Joint = (typeof JOINTS)[number];

/** x and y of every joint in the order above, then the cloth's length and flare. */
export type Pose = Float32Array;
export const SIZE = JOINTS.length * 2 + 2;
export const J = Object.fromEntries(JOINTS.map((name, i) => [name, i * 2])) as Record<Joint, number>;
export const CLOTH = JOINTS.length * 2;

const pose = (joints: Record<Joint, [number, number]>, length: number, flare: number): Pose =>
  new Float32Array([...JOINTS.flatMap((j) => joints[j]), length, flare]);

const legs = { kneeL: [-0.15, 0.36], footL: [-0.17, 0], kneeR: [0.15, 0.36], footR: [0.17, 0] } satisfies Partial<Record<Joint, [number, number]>>;

export const POSES = {
  stand: pose({ hip: [0, 0.7], neck: [0, 1.28], elbowL: [-0.34, 0.98], handL: [-0.4, 0.66], elbowR: [0.34, 0.98], handR: [0.4, 0.66], ...legs }, 1.1, 1),
  hero: pose({ hip: [0, 0.72], neck: [0, 1.32], elbowL: [-0.58, 1.02], handL: [-0.17, 0.74], elbowR: [0.58, 1.02], handR: [0.17, 0.74], kneeL: [-0.22, 0.36], footL: [-0.3, 0], kneeR: [0.22, 0.36], footR: [0.3, 0] }, 1.14, 1.15),
  folded: pose({ hip: [0, 0.7], neck: [0, 1.28], elbowL: [-0.4, 0.92], handL: [0.02, 0.9], elbowR: [0.4, 0.92], handR: [-0.02, 0.94], ...legs }, 1.1, 1),
  wave: pose({ hip: [0, 0.7], neck: [0, 1.28], elbowL: [-0.34, 0.98], handL: [-0.4, 0.66], elbowR: [0.55, 1.1], handR: [0.66, 1.62], ...legs }, 1.1, 1),
  tea: pose({ hip: [0, 0.7], neck: [0, 1.28], elbowL: [-0.34, 0.98], handL: [-0.4, 0.66], elbowR: [0.46, 0.86], handR: [0.5, 1.1], ...legs }, 1.1, 1),
  /** The same few, with something in the hand on the right. */
  hold: pose({ hip: [0, 0.7], neck: [0, 1.28], elbowL: [-0.34, 0.98], handL: [-0.4, 0.66], elbowR: [0.4, 0.88], handR: [0.56, 1.02], ...legs }, 1.1, 1),
  heroHold: pose({ hip: [0, 0.72], neck: [0, 1.32], elbowL: [-0.58, 1.02], handL: [-0.17, 0.74], elbowR: [0.44, 0.92], handR: [0.62, 1.08], kneeL: [-0.22, 0.36], footL: [-0.3, 0], kneeR: [0.22, 0.36], footR: [0.3, 0] }, 1.14, 1.15),
  sitHold: pose({ hip: [0, 0.16], neck: [0, 0.78], elbowL: [-0.4, 0.46], handL: [-0.5, 0.22], elbowR: [0.42, 0.42], handR: [0.6, 0.6], kneeL: [-0.72, 0.2], footL: [0.14, 0.05], kneeR: [0.72, 0.2], footR: [-0.14, 0.03] }, 0.7, 1.7),
  /** What a crowd does as one: arms up, arms up and leaning in, and on their knees with the hands together. */
  offer: pose({ hip: [0, 0.71], neck: [0, 1.31], elbowL: [-0.48, 1.2], handL: [-0.56, 1.7], elbowR: [0.48, 1.2], handR: [0.56, 1.7], ...legs }, 1.1, 1.1),
  strain: pose({ hip: [0, 0.56], neck: [0, 1.12], elbowL: [-0.5, 1.3], handL: [-0.34, 1.82], elbowR: [0.5, 1.3], handR: [0.34, 1.82], kneeL: [-0.36, 0.36], footL: [-0.42, 0], kneeR: [0.36, 0.36], footR: [0.42, 0] }, 1, 1.4),
  kneel: pose({ hip: [0, 0.34], neck: [0, 0.88], elbowL: [-0.36, 0.56], handL: [-0.05, 0.66], elbowR: [0.36, 0.56], handR: [0.05, 0.68], kneeL: [-0.24, 0.05], footL: [-0.36, 0.02], kneeR: [0.24, 0.05], footR: [0.36, 0.02] }, 0.85, 1.35),
  leap: pose({ hip: [0, 0.74], neck: [0, 1.34], elbowL: [-0.46, 1.36], handL: [-0.6, 1.78], elbowR: [0.46, 1.36], handR: [0.6, 1.78], kneeL: [-0.34, 0.42], footL: [-0.24, 0.12], kneeR: [0.34, 0.42], footR: [0.24, 0.12] }, 1.1, 1.3),
  sit: pose({ hip: [0, 0.16], neck: [0, 0.78], elbowL: [-0.4, 0.46], handL: [-0.5, 0.22], elbowR: [0.4, 0.46], handR: [0.5, 0.22], kneeL: [-0.72, 0.2], footL: [0.14, 0.05], kneeR: [0.72, 0.2], footR: [-0.14, 0.03] }, 0.7, 1.7),
  crouch: pose({ hip: [0, 0.36], neck: [0, 0.86], elbowL: [-0.42, 0.62], handL: [-0.56, 0.3], elbowR: [0.42, 0.62], handR: [0.56, 0.3], kneeL: [-0.42, 0.42], footL: [-0.2, 0], kneeR: [0.42, 0.42], footR: [0.2, 0] }, 0.78, 1.35),
  fly: pose({ hip: [0, 0.7], neck: [0, 1.28], elbowL: [-0.3, 0.98], handL: [-0.22, 0.6], elbowR: [0.42, 1.55], handR: [0.4, 2.2], kneeL: [-0.12, 0.3], footL: [-0.08, -0.1], kneeR: [0.26, 0.42], footR: [0.12, 0.08] }, 1.15, 0.85),
  land: pose({ hip: [-0.05, 0.34], neck: [0.12, 0.84], elbowL: [-0.42, 0.98], handL: [-0.82, 1.16], elbowR: [0.42, 0.46], handR: [0.4, 0.02], kneeL: [-0.42, 0.5], footL: [-0.36, 0], kneeR: [0.2, 0.08], footR: [0.62, 0.06] }, 0.8, 1.5),
};

export function blend(out: Pose, a: Pose, b: Pose, t: number) {
  for (let i = 0; i < SIZE; i++) out[i] = a[i] + (b[i] - a[i]) * t;
  return out;
}

/** One step of a walk; `phase` runs in radians. */
export function stride(out: Pose, phase: number) {
  out.set(POSES.stand);
  for (const [knee, foot, hand, turn] of [[J.kneeL, J.footL, J.handR, 0], [J.kneeR, J.footR, J.handL, Math.PI]] as const) {
    const swing = Math.sin(phase + turn);
    const lift = Math.max(0, Math.cos(phase + turn));
    out[foot] = swing * 0.34;
    out[foot + 1] = lift * 0.13;
    out[knee] = swing * 0.17 + 0.06;
    out[knee + 1] = 0.37 + lift * 0.06;
    out[hand] += swing * 0.12;
  }
  out[J.neck + 1] += Math.abs(Math.sin(phase)) * 0.03;
  return out;
}
