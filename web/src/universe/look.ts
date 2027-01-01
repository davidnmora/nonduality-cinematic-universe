/** The look shared by everything in the world: ink on cream paper, coloured by stream, in a deep sky. */
import { Color, type IUniform } from 'three';
import type { StreamId } from '../lib/streams';

export const INK = new Color('#1c1826');
export const PAPER = new Color('#f7efdd');
export const GOLD = new Color('#ffcf6b');

/** The map's stream colours, a little richer for paint on paper. */
export const PAINT: Record<StreamId, Color> = {
  theravada: new Color('#e8b02f'),
  tibetan: new Color('#a8501f'),
  mystics: new Color('#2b93cf'),
  zen: new Color('#d2792a'),
  open: new Color('#4f8f97'),
  modern: new Color('#8257d6'),
  advaita: new Color('#dd5f98'),
};

/** The islands of the Multiverse: one for each stream, and one for the Buddha alone, whom several of them grow out of. */
export type IslandId = StreamId | 'source';

/** What the islands are painted in. */
export const GROUND: Record<IslandId, Color> = { ...PAINT, source: new Color('#86a84a') };

/** Shared by every material. `uBoil` steps a few times a second, so lines shift as if redrawn by hand. */
export const clock: Record<'uTime' | 'uBoil', IUniform<number>> = { uTime: { value: 0 }, uBoil: { value: 0 } };

export const HASH = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

/** The same number for the same name on every visit, from 0 to 1. */
export function chance(name: string, salt = 0) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
