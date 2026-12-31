/** The scene, the camera and the loop. Svelte tells it what is chosen; it tells Svelte what is pointed at. */
import { HalfFloatType, MathUtils, MOUSE, PerspectiveCamera, Scene, TOUCH, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { Dataset } from '../lib/data';
import { shortName } from '../lib/layout';
import { headAtlas, nameAtlas } from './atlas';
import { Crowd, type Persona } from './figures';
import { buildIslands } from './islands';
import { chance, clock } from './look';
import { groupPose, multiverse } from './multiverse';
import { light, paintSky, stars } from './sky';
import { Threads } from './threads';

export interface Report {
  /** Who is under the pointer, and where on the screen. */
  point(person: string | null): void;
  choose(person: string | null): void;
}

interface Shot {
  from: { target: Vector3; offset: Vector3 };
  to: { target: Vector3; offset: Vector3 };
  start: number;
  seconds: number;
}

const FOV = 35;

export class World {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV, 1, 0.5, 600);
  private controls: OrbitControls;
  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;
  private crowd: Crowd | null = null;
  private threads: Threads | null = null;
  private homes = new Map<string, Vector3>();
  private poster = new Map<string, Vector3>();
  private gathered = false;
  private shot: Shot | null = null;
  private chosen: string | null = null;
  private frame = 0;
  private last = 0;
  private now = 0;
  private size = { width: 1, height: 1 };
  private stop: (() => void)[] = [];
  /** Slow frames in a row make the picture coarser rather than jerky. */
  private slow = 0;
  private ratio: number;

  constructor(private canvas: HTMLCanvasElement, private report: Report, private still: boolean, private small: boolean) {
    this.renderer = new WebGLRenderer({ canvas, antialias: small, powerPreference: 'high-performance' });
    this.ratio = Math.min(devicePixelRatio, small ? 1.75 : 2);
    this.renderer.setPixelRatio(this.ratio);
    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, {
      enableDamping: true, dampingFactor: 0.07, rotateSpeed: 0.45, zoomSpeed: 0.8, screenSpacePanning: true,
      minDistance: 7, maxDistance: 125, minPolarAngle: 0.75, maxPolarAngle: 1.75, minAzimuthAngle: -1.15, maxAzimuthAngle: 1.15,
      mouseButtons: { LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE },
      touches: { ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_ROTATE },
    });
    this.controls.addEventListener('start', () => (this.shot = null));
    this.listen();
  }

  async load(data: Dataset, personas: Persona[]) {
    const { renderer, scene } = this;
    const { home, at, islands } = multiverse(data);
    this.homes = at;
    this.poster = groupPose(data, home);
    const [heads, names, land] = await Promise.all([headAtlas(data.people, data.faces), nameAtlas(data.people.map(shortName)), buildIslands(islands)]);
    scene.background = paintSky(renderer, this.small ? 768 : 1536);
    this.crowd = new Crowd(data, personas, home, heads, names);
    this.threads = new Threads(data.relations, home, this.small ? 0.4 : 1);
    scene.add(stars(this.small ? 1800 : 3600, this.ratio), light(), land, this.crowd.group, this.threads.mesh);
    if (!this.small) {
      const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
      this.composer = new EffectComposer(renderer, target);
      this.composer.setPixelRatio(this.ratio);
      this.bloom = new UnrealBloomPass(new Vector2(1, 1), 0.38, 0.75, 0.98);
      this.composer.addPass(new RenderPass(scene, this.camera));
      this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
    }
    this.resize();
    this.arrive(data);
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Everyone comes in from the deep; the one who walks starts near, and is still last. */
  private arrive(data: Dataset) {
    const home = this.view();
    if (this.still) {
      this.crowd!.place(this.homes);
      this.cut(home);
      return;
    }
    const away = new Map(data.people.map((p) => {
      const to = this.homes.get(p.id)!;
      const angle = chance(p.id, 21) * Math.PI * 2;
      const start = new Vector3(Math.cos(angle) * 95, 14 + chance(p.id, 22) * 55, -70 + Math.sin(angle) * 35);
      return [p.id, p.id === 'thich-nhat-hanh' ? to.clone().add(new Vector3(-13, 0, 7)) : start];
    }));
    this.crowd!.place(away);
    this.crowd!.flyTo(this.homes, this.now + 0.3, 3.2);
    this.cut({ target: home.target.clone().add(new Vector3(0, 7, 0)), offset: home.offset.clone().multiplyScalar(1.45).add(new Vector3(18, -8, 0)) });
    this.aim(home, 5.5);
  }

  /** The whole arrangement, as far away as the window's shape asks for. */
  private view() {
    const aspect = this.camera.aspect;
    const half = Math.tan(MathUtils.degToRad(FOV / 2));
    const [wide, high] = this.gathered ? [27, 14] : [42, 26];
    const distance = Math.min(112, Math.max(wide / (half * aspect), high / half));
    const target = this.gathered ? new Vector3(0, 10, 4) : new Vector3(0, 1.6, -3);
    return { target, offset: new Vector3(0, this.gathered ? 0.02 : 0.2, 1).normalize().multiplyScalar(distance) };
  }

  private cut(view: { target: Vector3; offset: Vector3 }) {
    this.shot = null;
    this.controls.target.copy(view.target);
    this.camera.position.copy(view.target).add(view.offset);
    this.controls.update();
  }

  private aim(to: { target: Vector3; offset: Vector3 }, seconds: number) {
    if (this.still) return this.cut(to);
    this.shot = {
      from: { target: this.controls.target.clone(), offset: this.camera.position.clone().sub(this.controls.target) },
      to,
      start: this.now,
      seconds,
    };
  }

  overview() {
    this.aim(this.view(), 1.8);
  }

  gather(together: boolean) {
    if (!this.crowd) return;
    this.gathered = together;
    const spots = together ? this.poster : this.homes;
    if (this.still) this.crowd.place(spots);
    else this.crowd.flyTo(spots, this.now, 2.2);
    if (this.chosen) this.report.choose(null);
    this.aim(this.view(), 3.4);
  }

  choose(person: string | null) {
    if (!this.crowd || !this.threads || person === this.chosen) return;
    this.chosen = person;
    this.threads.choose(person);
    this.crowd.setFocus(person ? new Set([person, ...this.threads.around(person)]) : null, person);
    if (!person) return;
    const f = this.crowd.figures[this.crowd.index.get(person)!];
    const spot = (f.trip?.to ?? f.at).clone();
    const target = spot.add(new Vector3(0, 1.15 * f.scale, 0));
    // Keep the angle, come close, and leave room for the card beside or below.
    const offset = this.camera.position.clone().sub(this.controls.target).normalize();
    offset.y = MathUtils.clamp(offset.y, 0.2, 0.34);
    const distance = this.small || this.size.width < 720 ? 15 : 13;
    offset.normalize().multiplyScalar(distance);
    const half = Math.tan(MathUtils.degToRad(FOV / 2)) * distance;
    if (this.size.width >= 720) target.add(new Vector3(half * this.camera.aspect * 0.28, 0, 0));
    else target.y -= half * 0.42;
    this.aim({ target, offset }, 1.7);
  }

  point(person: string | null) {
    if (this.crowd) this.crowd.pointed = person;
  }

  /** For tests: how many are still in the air. */
  get flying() {
    return this.crowd?.flying ?? 0;
  }

  private tick = (time: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const gap = (time - this.last) / 1000;
    this.last = time;
    const dt = Math.min(0.05, Math.max(0, gap));
    this.now += dt;
    if (!this.still) {
      clock.uTime.value = this.now;
      clock.uBoil.value = Math.floor(this.now * 6) % 97;
    }
    if (this.shot) {
      const { from, to, start, seconds } = this.shot;
      const t = Math.min(1, (this.now - start) / seconds);
      const e = t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
      const [a, b] = [from.offset.length(), to.offset.length()];
      this.controls.target.lerpVectors(from.target, to.target, e);
      const offset = from.offset.clone().normalize().lerp(to.offset.clone().normalize(), e).normalize();
      // Rise a little on the way when the trip is long.
      const over = from.target.distanceTo(to.target) * 0.35 * Math.sin(Math.PI * e);
      this.camera.position.copy(this.controls.target).addScaledVector(offset, a * (b / a) ** e + over);
      if (t === 1) this.shot = null;
    }
    this.controls.target.clamp(new Vector3(-45, -14, -34), new Vector3(45, 24, 26));
    this.controls.update();
    this.camera.updateMatrixWorld();
    this.crowd?.update(this.now, dt, this.camera, this.size, this.still);
    if (this.crowd) this.threads?.update(dt, this.crowd);
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);

    this.slow = gap > 0.028 && gap < 0.2 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow > 45 && this.ratio > 1) {
      this.ratio = Math.max(1, this.ratio - 0.35);
      this.slow = 0;
      this.renderer.setPixelRatio(this.ratio);
      this.composer?.setPixelRatio(this.ratio);
    }
  };

  private resize = () => {
    const { clientWidth: width, clientHeight: height } = this.canvas.parentElement!;
    this.size = { width, height };
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.composer?.setSize(width, height);
    this.bloom?.resolution.set(width / 2, height / 2);
  };

  private listen() {
    const on = <K extends keyof HTMLElementEventMap>(type: K, f: (e: HTMLElementEventMap[K]) => void) => {
      this.canvas.addEventListener(type, f);
      this.stop.push(() => this.canvas.removeEventListener(type, f));
    };
    const under = (e: PointerEvent) => {
      const box = this.canvas.getBoundingClientRect();
      return this.crowd?.pick(e.clientX - box.left, e.clientY - box.top, this.camera, this.size) ?? null;
    };
    let down: { x: number; y: number } | null = null;
    on('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
    on('pointermove', (e) => {
      if (e.pointerType === 'mouse' && !e.buttons) this.report.point(under(e));
    });
    on('pointerleave', () => this.report.point(null));
    on('pointerup', (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7) this.report.choose(under(e));
      down = null;
    });
    const observer = new ResizeObserver(this.resize);
    observer.observe(this.canvas.parentElement!);
    this.stop.push(() => observer.disconnect());
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    for (const f of this.stop) f();
    this.controls.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
  }
}
