/** The deep sky, painted once at the start, and the light that everything gathers around. */
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CubeCamera, DoubleSide, Group, HalfFloatType, Mesh, PlaneGeometry, Points, Scene,
  ShaderMaterial, SphereGeometry, Vector3, WebGLCubeRenderTarget, type WebGLRenderer,
} from 'three';
import { clock, HASH } from './look';

export const LIGHT = new Vector3(13, 26, -50);

export function paintSky(renderer: WebGLRenderer, size: number) {
  const target = new WebGLCubeRenderTarget(size, { type: HalfFloatType, generateMipmaps: false });
  const scene = new Scene();
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      float hash3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise3(vec3 x) {
        vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
        return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      float fbm(vec3 p) { float v = 0., a = .5; for (int i = 0; i < 6; i++) { v += a * noise3(p); p = p * 2.03 + 11.7; a *= .5; } return v; }
      void main() {
        vec3 d = normalize(vDir);
        vec3 q = d * 2.1 + 40.;
        vec3 warp = vec3(fbm(q), fbm(q + 5.2), fbm(q + 9.1));
        float cloud = fbm(d * 2.4 + warp * 2.2 + 30.);
        float wisps = fbm(d * 5. + warp * 3. + 60.);
        // A band of cloud rises behind the islands, warm at its heart.
        float band = exp(-pow((d.y - .12 - d.x * .35) * 2.3, 2.));
        float heart = pow(max(0., dot(d, normalize(vec3(.05, .14, -1.)))), 5.);
        vec3 color = mix(vec3(.004, .004, .016), vec3(.012, .014, .05), d.y * .5 + .5);
        float mass = smoothstep(.38, .8, cloud) * band;
        color += vec3(.05, .035, .2) * mass * 1.5;
        color += vec3(.01, .11, .16) * smoothstep(.45, .85, wisps) * band * 1.1;
        color += vec3(.42, .13, .12) * smoothstep(.42, .8, cloud * .6 + wisps * .45) * heart * 1.1;
        color += vec3(.55, .3, .1) * pow(heart, 3.) * (.18 + .5 * smoothstep(.4, .75, wisps));
        color *= mix(.35, 1., smoothstep(.2, .55, fbm(d * 3.5 + warp + 80.)));
        gl_FragColor = vec4(color * .42, 1.);
      }`,
  });
  const ball = new Mesh(new SphereGeometry(10, 48, 32), material);
  scene.add(ball);
  new CubeCamera(0.1, 20, target).update(renderer, scene);
  ball.geometry.dispose();
  material.dispose();
  return target.texture;
}

/** Drawn stars: small four-pointed strokes of the pen, some of them near enough to drift past. */
export function stars(count: number, ratio: number) {
  const position = new Float32Array(count * 3);
  const look = new Float32Array(count * 3);
  const v = new Vector3();
  for (let i = 0; i < count; i++) {
    const near = i % 6 === 0;
    v.randomDirection().multiplyScalar(near ? 45 + Math.random() * 70 : 170 + Math.random() * 60);
    v.toArray(position, i * 3);
    look.set([near ? 1.5 + Math.random() * 1.5 : 1.5 + Math.random() ** 5 * 11, Math.random() * 6.28, Math.random()], i * 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setAttribute('aLook', new BufferAttribute(look, 3));
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { ...clock, uRatio: { value: ratio } },
    vertexShader: /* glsl */ `
      attribute vec3 aLook; uniform float uTime, uRatio; varying float vGlow, vBig; varying vec3 vColor;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        vGlow = .55 + .45 * sin(uTime * (.5 + aLook.z * 1.4) + aLook.y);
        vBig = smoothstep(4., 6., aLook.x);
        vColor = mix(vec3(.72, .82, 1.), vec3(1., .84, .6), step(.6, aLook.z));
        gl_PointSize = aLook.x * uRatio * (1. + vBig * .6);
      }`,
    fragmentShader: /* glsl */ `
      varying float vGlow, vBig; varying vec3 vColor;
      void main() {
        vec2 p = abs(gl_PointCoord - .5) * 2.;
        float dot_ = 1. - smoothstep(.3, 1., length(p));
        float cross_ = (1. - smoothstep(.0, .10, p.x * p.y * 5. + .02 * length(p))) * (1. - smoothstep(.3, 1., length(p)));
        gl_FragColor = vec4(vColor * vGlow * mix(dot_ * .8, cross_ * 1.6, vBig), 1.);
        #include <colorspace_fragment>
      }`,
  });
  const points = new Points(g, m);
  points.frustumCulled = false;
  return points;
}

/** The one light: a disc with engraved rays, like the sun in an old print. */
export function light(dim: { value: number }) {
  const group = new Group();
  const rays = new Mesh(
    new PlaneGeometry(110, 110),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { ...clock, uDim: dim },
      vertexShader: /* glsl */ `
        varying vec2 vAt;
        void main() {
          vAt = position.xy / 55.;
          vec4 view = modelViewMatrix * vec4(0., 0., 0., 1.);
          view.xy += position.xy;
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt; uniform float uTime, uBoil, uDim; ${HASH}
        void main() {
          float r = length(vAt), a = atan(vAt.y, vAt.x) / 6.28318;
          float disc = 1. - smoothstep(.058, .061, r + (noise(vec2(a * 40., uBoil)) - .5) * .003);
          float glow = .009 / (r * r + .012) * (1. - smoothstep(.3, 1., r));
          // Rays: long and short strokes in turn, each broken here and there where the pen lifted.
          float n = 96., k = floor((a + uTime * .0012) * n), f = fract((a + uTime * .0012) * n);
          float reach = mix(.22, .62, hash(vec2(mod(k, n), 3.))) * (mod(k, 2.) < 1. ? 1. : .55);
          float thick = .22 * (1. - smoothstep(.07, reach, r));
          float ink = smoothstep(.5 - thick - .06, .5 - thick, f) * (1. - smoothstep(.5 + thick, .5 + thick + .06, f));
          ink *= step(.078, r) * step(r, reach) * step(.22, noise(vec2(r * 40., k * 3.1)));
          vec3 color = vec3(1., .74, .38) * glow * .34 + vec3(1.6, 1.25, .75) * ink * .5 * (1. - r) + vec3(2.4, 2., 1.45) * disc * uDim * uDim;
          gl_FragColor = vec4(color * uDim, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  rays.renderOrder = -1;
  group.add(rays);
  return group;
}
