/** Things made of painted paper: washes of colour, an ink line, the cream edge the scissors left, and hand-lettered signs. */
import { BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Object3D } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { banner } from './atlas';
import { clock, HASH, INK, PAPER } from './look';

/** The sun is behind the islands, so as on a stage, a lamp in front lights what we see. */
const LAMP = new Vector3(26, 38, 48);

/** Paint, lit by the lamp. `dusk` turns the lamp down, from 1 to nearly nothing. */
const painted = (dusk: { value: number }) => new ShaderMaterial({
  side: DoubleSide,
  uniforms: { ...clock, uInk: { value: INK }, uLight: { value: LAMP }, uDusk: dusk },
  vertexShader: /* glsl */ `
    attribute vec3 color; attribute float grain; varying vec3 vColor, vNormal2, vWorld; varying float vGrain;
    void main() {
      vColor = color; vGrain = grain; vNormal2 = normalize(mat3(modelMatrix) * normal);
      vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uInk, uLight; uniform float uDusk; varying vec3 vColor, vNormal2, vWorld; varying float vGrain; ${HASH}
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
      gl_FragColor = vec4(mix(min(color, vec3(.93)), uInk, hatch * .8) * mix(vec3(.05, .06, .2), vec3(1.), uDusk), 1.);
      #include <colorspace_fragment>
    }`,
});
const paint = painted({ value: 1 });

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
export function tint(g: BufferGeometry, color: Color | ((v: Vector3) => Color), grain = 1) {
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
export function cutout(parts: BufferGeometry[], dusk?: { value: number }) {
  const group = new Group();
  group.add(new Mesh(mergeGeometries(parts), dusk ? painted(dusk) : paint));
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

/** A sign that always faces the camera and steps out of the way of whoever comes close. It can also wait until one is near enough to care. */
export async function plate(text: string, color: Color, high: number, near: [number, number] = [22, 38], far: [number, number] = [900, 901], lying = false) {
  const sign = await banner(text, `#${color.getHexString()}`);
  const mesh = new Mesh(
    new PlaneGeometry(high * sign.ratio, high),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uMap: { value: sign.texture }, uNear: { value: near }, uFar: { value: far } },
      vertexShader: `uniform vec2 uNear, uFar; varying vec2 vUv; varying float vFar;
        void main() { vUv = uv; vec4 v = modelViewMatrix * vec4(0., 0., 0., 1.); vFar = smoothstep(uNear.x, uNear.y, -v.z) * (1. - smoothstep(uFar.x, uFar.y, -v.z)); ${lying ? 'v = modelViewMatrix * vec4(position, 1.);' : 'v.xy += position.xy * length(modelMatrix[0].xyz);'} gl_Position = projectionMatrix * v; }`,
      fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying float vFar;
        void main() {
          gl_FragColor = texture2D(uMap, vUv) * vec4(1., 1., 1., vFar);
          #include <colorspace_fragment>
        }`,
    }),
  );
  // Lying in the scene, it is drawn before the ties, so that those in front of it pass over it.
  mesh.renderOrder = lying ? 1 : 5;
  return mesh;
}

/** Give back what a thing no longer shown held on the graphics card. The shared paints stay. */
export function discard(thing: Object3D) {
  thing.removeFromParent();
  thing.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    const map = o.material.uniforms?.uMap?.value;
    if (!map) return;
    map.dispose();
    o.material.dispose();
  });
}
