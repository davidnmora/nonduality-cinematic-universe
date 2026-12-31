/** A drawn line in space: a curve through three points with round ends, always turned to the camera. Used for limbs and for threads of light. */
import { DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute } from 'three';

const STEPS = 12;
const CAP = 4;

export function ribbon(count: number, attributes: Record<string, number>) {
  const g = new InstancedBufferGeometry();
  g.instanceCount = count;
  const rows: [number, number, number][] = []; // place along the curve, reach past its end, half width
  for (let i = 0; i < CAP; i++) {
    const a = (i / CAP) * (Math.PI / 2);
    rows.push([0, -Math.cos(a), Math.sin(a)]);
  }
  for (let i = 0; i <= STEPS; i++) rows.push([i / STEPS, 0, 1]);
  for (let i = CAP - 1; i >= 0; i--) {
    const a = (i / CAP) * (Math.PI / 2);
    rows.push([1, Math.cos(a), Math.sin(a)]);
  }
  const position = new Float32Array(rows.flatMap(([t, cap, w]) => [t, cap, -w, t, cap, w]));
  const index: number[] = [];
  for (let i = 0; i < rows.length - 1; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setIndex(index);
  for (const [name, size] of Object.entries(attributes)) g.setAttribute(name, live(count, size));
  return g;
}

export function live(count: number, size: number) {
  const attribute = new InstancedBufferAttribute(new Float32Array(count * size), size);
  attribute.setUsage(DynamicDrawUsage);
  return attribute;
}

/** Needs `position` as (place, cap, side) and three points; gives the point in view space. */
export const RIBBON = /* glsl */ `
vec3 curveAt(vec3 a, vec3 b, vec3 c, float t) { float s = 1. - t; return a * s * s + b * 2. * s * t + c * t * t; }
vec3 ribbonPoint(vec3 a, vec3 b, vec3 c, float width) {
  float t = position.x;
  vec3 p = (viewMatrix * vec4(curveAt(a, b, c, t), 1.)).xyz;
  vec3 along = (viewMatrix * vec4(mix(b - a, c - b, t) + (c - a) * .001 + vec3(0., 1e-5, 0.), 0.)).xyz;
  along = normalize(along);
  vec3 side = normalize(cross(along, normalize(-p)) + vec3(1e-5, 0., 0.));
  return p + (along * position.y + side * position.z) * width;
}`;
