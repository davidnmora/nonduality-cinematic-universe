/** The seven islands: painted paper ground, hatched rock below, and one landmark each. */
import {
  BackSide, BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, LatheGeometry,
  Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, TorusGeometry, Vector2, Vector3,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { StreamId } from '../lib/streams';
import { banner } from './atlas';
import { chance, clock, HASH, INK, PAINT, PAPER } from './look';
import { groundAt, type Island } from './multiverse';

/** The sun is behind the islands, so as on a stage, a lamp in front lights what we see. */
const LAMP = new Vector3(26, 38, 48);

const paint = new ShaderMaterial({
  side: DoubleSide,
  uniforms: { ...clock, uInk: { value: INK }, uLight: { value: LAMP } },
  vertexShader: /* glsl */ `
    attribute vec3 color; attribute float grain; varying vec3 vColor, vNormal2, vWorld; varying float vGrain;
    void main() {
      vColor = color; vGrain = grain; vNormal2 = normalize(mat3(modelMatrix) * normal);
      vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uInk, uLight; varying vec3 vColor, vNormal2, vWorld; varying float vGrain; ${HASH}
    void main() {
      vec3 n = normalize(vNormal2);
      vec3 l = normalize(uLight - vWorld);
      float lit = dot(n, l) * .5 + .5 + (noise(vWorld.xz * 1.3 + vWorld.y) - .5) * mix(.04, .16, vGrain);
      // Three washes of paint, then pen strokes where it is dark.
      float wash = .42 + .3 * smoothstep(.40, .43, lit) + .36 * smoothstep(.66, .69, lit);
      float line = abs(fract((vWorld.x * .55 + vWorld.y * 1.5 - vWorld.z * .4) * 2.1 + noise(vWorld.xy * 1.5) * .7) - .5) * 2.;
      float dark = 1. - smoothstep(.2, .58, lit);
      float hatch = smoothstep(1. - dark * .5 - .05, 1. - dark * .5 + .05, line) * step(.02, dark) * vGrain;
      vec3 color = vColor * mix(vec3(.62, .66, 1.02), vec3(1.1, 1.02, .9), smoothstep(.3, .8, lit)) * wash;
      gl_FragColor = vec4(mix(min(color, vec3(.93)), uInk, hatch * .8), 1.);
      #include <colorspace_fragment>
    }`,
});

const edge = (color: Color, width: number, push: number) =>
  new ShaderMaterial({
    side: BackSide,
    uniforms: { ...clock, uColor: { value: color }, uWidth: { value: width } },
    polygonOffset: true,
    polygonOffsetFactor: push,
    polygonOffsetUnits: push,
    vertexShader: /* glsl */ `
      uniform float uWidth, uBoil; ${HASH}
      void main() {
        float shake = .8 + .5 * noise(position.xy * 2.3 + position.z + uBoil * 5.1);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * uWidth * shake, 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.);
        #include <colorspace_fragment>
      }`,
  });
const inkEdge = edge(INK, 0.075, 1);
const paperEdge = edge(PAPER, 0.17, 3);

/** Give a shape one colour, or one per corner, and drop what the merged picture does not need. */
function tint(g: BufferGeometry, color: Color | ((v: Vector3) => Color), grain = 1) {
  const out = g.index ? g.toNonIndexed() : g;
  const at = out.attributes.position;
  const colors = new Float32Array(at.count * 3);
  const v = new Vector3();
  for (let i = 0; i < at.count; i++) (color instanceof Color ? color : color(v.fromBufferAttribute(at, i))).toArray(colors, i * 3);
  out.deleteAttribute('uv');
  out.setAttribute('color', new BufferAttribute(colors, 3));
  out.setAttribute('grain', new BufferAttribute(new Float32Array(at.count).fill(grain), 1));
  out.computeVertexNormals();
  return out;
}

/** Paint, an ink line around it, and the cream edge the scissors left. */
function cutout(parts: BufferGeometry[]) {
  const group = new Group();
  group.add(new Mesh(mergeGeometries(parts), paint));
  const hulls = parts.map((p) => {
    const bare = new BufferGeometry();
    bare.setAttribute('position', p.attributes.position);
    const hull = mergeVertices(bare, 0.001);
    hull.computeVertexNormals();
    return hull;
  });
  const hull = mergeGeometries(hulls);
  group.add(new Mesh(hull, inkEdge), new Mesh(hull, paperEdge));
  return group;
}

const at = (g: BufferGeometry, x: number, y: number, z: number, turn = 0) => g.rotateY(turn).translate(x, y, z);

const STONE = new Color('#e6d6b4');
const ROCK = new Color('#8b7a8e');
const SNOW = new Color('#fbf6ea');
const WOOD = new Color('#9a6238');

function ground(island: Island) {
  const paintColor = PAINT[island.id];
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
function flip(g: BufferGeometry) {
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
function landmark(id: StreamId, r: number): BufferGeometry[] {
  const color = PAINT[id];
  const back = -r * 0.86;
  switch (id) {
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
    case 'open': {
      const hull = new SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1.9, 0.75, 0.8);
      const boat = (x: number, z: number, turn: number) => [
        tint(at(hull.clone(), x, 0.42, z, turn), WOOD),
        tint(at(new CylinderGeometry(0.06, 0.06, 3, 6).translate(0, 1.4, 0), x, 0.4, z, turn), WOOD),
        tint(at(new ConeGeometry(1, 2.2, 3).scale(1, 1, 0.12).translate(0.1, 1.9, 0), x, 0.4, z, turn), SNOW, 0),
      ];
      return [...boat(-r * 0.9, back * 0.7, 0.5), ...boat(r * 0.86, back * 0.78, -0.4)];
    }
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
    case 'advaita': {
      const hill = new Color('#b8674a');
      return [peak(0, back - 0.4, 6.4, 4.2, hill, null, 'arunachala'), peak(-4, back + 0.4, 3.2, 2.8, hill, null, 'foothill'), boulder(r * 0.7, back * 0.6, 0.8, id, hill), tint(new ConeGeometry(0.42, 1.3, 7).translate(0, 6.7, back - 0.4), new Color('#ffcf5a'), 0)];
    }
  }
}

export async function buildIslands(islands: Island[]) {
  const group = new Group();
  for (const island of islands) {
    const g = new Group();
    g.position.copy(island.center);
    g.add(ground(island), cutout(landmark(island.id, island.radius)));
    const sign = await banner(island.name, `#${PAINT[island.id].clone().lerp(PAPER, 0.5).getHexString()}`);
    const high = 1.8;
    const plate = new Mesh(
      new PlaneGeometry(high * sign.ratio, high),
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uMap: { value: sign.texture } },
        vertexShader: `varying vec2 vUv; varying float vFar; void main() { vUv = uv; vec4 v = modelViewMatrix * vec4(0., 0., 0., 1.); vFar = smoothstep(22., 38., -v.z); v.xy += position.xy; gl_Position = projectionMatrix * v; }`,
        fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying float vFar;
          void main() {
            gl_FragColor = texture2D(uMap, vUv) * vec4(1., 1., 1., vFar); // out of the way from close by
            #include <colorspace_fragment>
          }`,
      }),
    );
    plate.position.set(0, -2, island.radius + 1.2);
    plate.renderOrder = 5;
    g.add(plate);
    group.add(g);
  }
  return group;
}
