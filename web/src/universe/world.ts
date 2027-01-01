/** The scene, the camera and the loop. Svelte tells it what is chosen; it tells Svelte what is pointed at. */
import { Group, HalfFloatType, MathUtils, MOUSE, PerspectiveCamera, Scene as Stage3D, TOUCH, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { Dataset, Media, Quote } from '../lib/data';
import { shortName } from '../lib/layout';
import type { Arrangement, Scenery, View } from './arrangement';
import { headAtlas, nameAtlas, propAtlas } from './atlas';
import { Board, type Axes } from './board';
import { Camps } from './camps';
import { Crowd, type Persona } from './figures';
import { buildIslands } from './islands';
import { Cinema } from './cinema';
import { Convergence, type Phase } from './convergence';
import { Descent } from './descent';
import { bar, NARROW } from './letterbox';
import { chance, clock, type IslandId } from './look';
import { generations } from './bonds';
import { groupPose, multiverse, WELCOME, type Island } from './multiverse';
import { ERAS, FUTURE, heading, overRiver, river, STOPS, type River } from './river';
import { LIGHT, light, paintSky, stars } from './sky';
import { Stage, type Dwellers, type QuoteTheme } from './stage';
import { PROPS } from './propArt';
import { HUSHED, offered, QUESTIONS, type QuestionId } from './questions';
import { Origin } from './origin';
import { Relics } from './relics';
import { Threads } from './threads';
import type { TribeId } from './tribes';
import { linesOf, Voices, type Turn } from './voices';
import { TITLED, TITLED_NARROW, Works, worksOf } from './works';

const FOV = 35;
/** The year shown is that of the water this far ahead of the camera's stop. */
const AHEAD = 8;

export interface Journey {
  year: number;
  /** From 0 at the springs to 1 today. */
  along: number;
  /** The name of the era; null in a break. */
  era: string | null;
  /** -1 for someone who tries to go back before the beginning, 1 for someone who goes on to the edge, after today. */
  beyond: -1 | 0 | 1;
}

/** The eras as parts of the whole journey, from 0 to 1, for the slider. */
export const PARTS = ERAS.map((e) => {
  const part = (s: number) => MathUtils.clamp((s - AHEAD - STOPS[0]) / (STOPS[1] - STOPS[0]), 0, 1);
  return { name: e.name, from: part(e.start), to: part(e.end) };
});

export interface Report {
  /** Who is under the pointer, and where on the screen. */
  point(person: string | null): void;
  choose(person: string | null): void;
  /** The work under the pointer. */
  hover(work: Media | null): void;
  /** What is being said, oldest first. */
  talk(turns: Turn[]): void;
  /** The part of the picture that no panel covers, in pixels. */
  room(): Box;
  /** Where the traveller on the timeline is. */
  travel(journey: Journey): void;
  /** How far the ritual is. */
  ritual(phase: Phase): void;
  /** The visitor reaches for the artefact, or for one on its pedestal. */
  touch(question: QuestionId | null): void;
  /** The visitor chooses an island, or a tribe. */
  visit(land: IslandId | TribeId): void;
  /** An artefact, an island or a tribe under the pointer. */
  near(is: boolean): void;
  /** What the crowd murmurs. Not anyone's words. */
  murmur(murmurs: Murmur[]): void;
  /** The film on the page, which nothing may cover. */
  film(): Box | null;
  /** The origin story: the year it has come to and the island that came last. Null when it is over. */
  tell(story: Tale | null): void;
}

export interface Tale {
  year: number;
  island: string;
}

export interface Murmur {
  id: string;
  person: string;
  text: string;
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** A bubble on the page, and where it is on its way to. */
interface Bubble {
  el: HTMLElement;
  person: string;
  at: { x: number; y: number } | null;
  goal: { x: number; y: number };
  /** The place it keeps beside its speaker's head: how far across, as a part of its width, and how far up (see SPOTS_UP). */
  spot: { dx: number; up: number; settled: boolean; eye: Vector3 } | null;
  /** How tall it was last drawn. */
  high: number;
}

/** How far over the middle of a head of this radius the bottom of a bubble this high may be; the last is beside it and below it. */
const SPOTS_UP = [(r: number) => r + 20, (r: number) => r + 60, (r: number) => r + 120, (r: number) => r + 200, (_: number, h: number) => h * 0.4 - h, (r: number, h: number) => -r - h - 30];

/** When the oldest lands on the first visit to the islands, and how long until the newest does, in seconds. */
const FIRST = 2.6;
const UNFOLD = 5;

export type Place = 'multiverse' | 'timeline' | 'power' | 'tribes' | 'assemble' | 'together' | 'convergence' | 'cinema' | 'advert';

/** What the address asks for. */
export interface Scene {
  place: Place;
  person: string | null;
  /** For the Multiverse: the island being visited. */
  island: IslandId | null;
  /** For the Vibe Tribes: the tribe being visited. */
  tribe: TribeId | null;
  theme: string | null;
  axes: Axes;
  /** For the Convergence: what is asked, and whether the answer is already known. */
  question: QuestionId | null;
  again: boolean;
}

interface Shot {
  from: { target: Vector3; offset: Vector3 };
  to: { target: Vector3; offset: Vector3 };
  start: number;
  seconds: number;
}

/** The outline of a bubble's tail, from its nearest edge toward a head; both ends of the open side lie just inside the bubble. */
function tail(x: number, y: number, r: number, w: number, h: number) {
  const [cx, cy] = [MathUtils.clamp(x, 34, w - 34), MathUtils.clamp(y, 24, h - 24)];
  const below = y > h || y < 0;
  const from = below ? { x: cx, y: y > h ? h - 3 : 3 } : { x: x > w ? w - 3 : 3, y: cy };
  const away = Math.hypot(x - from.x, y - from.y);
  if (away < r + 8 || (x > 0 && x < w && y > 0 && y < h)) return '';
  const k = Math.min(1 - (r * 1.05) / away, 90 / away);
  const tip = `${(from.x + (x - from.x) * k).toFixed(1)} ${(from.y + (y - from.y) * k).toFixed(1)}`;
  return below ? `M${from.x - 11} ${from.y} L${tip} L${from.x + 11} ${from.y}` : `M${from.x} ${from.y - 11} L${tip} L${from.x} ${from.y + 11}`;
}

/** Three circles that lead to a head: this one is only thinking. */
function puffs(x: number, y: number, r: number, w: number, h: number) {
  const from = { x: MathUtils.clamp(x, 24, w - 24), y: y > h ? h : y < 0 ? 0 : MathUtils.clamp(y, 12, h - 12) };
  const away = Math.hypot(x - from.x, y - from.y);
  if (away < r + 10) return '';
  const k = Math.min(1 - r / away, 64 / away);
  return [[0.22, 6.5], [0.58, 4.5], [0.9, 3]].map(([t, size]) => {
    const [cx, cy] = [from.x + (x - from.x) * k * t, from.y + (y - from.y) * k * t];
    return `M${(cx - size).toFixed(1)} ${cy.toFixed(1)}a${size} ${size} 0 1 0 ${size * 2} 0a${size} ${size} 0 1 0 ${-size * 2} 0`;
  }).join('');
}

/** Two who once said it should all have been done with puppets. */
const PUPPETS = { 'zubin-damania': '_sockA', 'suzanne-chang': '_sockB' };

export class World {
  private renderer: WebGLRenderer;
  private scene = new Stage3D();
  private camera = new PerspectiveCamera(FOV, 1, 0.5, 600);
  private controls: OrbitControls;
  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;
  private crowd: Crowd | null = null;
  private threads: Threads | null = null;
  private descent: Descent | null = null;
  private data: Dataset | null = null;
  private islands: Arrangement | null = null;
  private land: (Awaited<ReturnType<typeof buildIslands>> & { islands: Island[] }) | null = null;
  private island: IslandId | null = null;
  private camps: Camps | null = null;
  private tribe: TribeId | null = null;
  private origin: Origin | null = null;
  /** When the origin story began, while it is told. */
  private began: number | null = null;
  /** The moves the camera has yet to make in it. */
  private shots: { at: number; view: View; seconds: number }[] = [];
  /** Tell the origin story as soon as the islands are shown to someone who came for nobody in particular. */
  tells = false;
  private poster: Arrangement | null = null;
  private river: River | null = null;
  private board: Board | null = null;
  private stage: Stage | null = null;
  private hall: Convergence | null = null;
  private cinema: Cinema | null = null;
  private relics = new Relics();
  private tags: QuoteTheme[] = [];
  /** A film is on in the cinema. */
  private showing = false;
  private pinned: HTMLElement | null = null;
  private murmurs: (Murmur & { until: number })[] = [];
  private nextMurmur = 0;
  private murmured = 0;
  private question: QuestionId | null = null;
  private silent = false;
  private dark = { value: 1 };
  private current: Arrangement | null = null;
  private key = '';
  private voices: Voices | null = null;
  private works: Works | null = null;
  private bubbles = new Map<number | string, Bubble>();
  private room: Box = { left: 0, top: 0, right: 1, bottom: 1 };
  private present = new Set<string>();
  private looked = -1;
  private theme: string | null = null;
  /** How far the camera may go from the chosen person before their words and works go, and whether they have been in the picture. */
  private reach = { far: 0, met: false };
  /** The visitor has gone away from the chosen person. */
  private astray = false;
  private under: string | null = null;
  /** How long the pointer has been on someone else than whose circle is lit. */
  private wait = 0;
  private searching = false;
  /** Who was speaking a moment ago. */
  private spoke: string | null = null;
  private nextAct = 4;
  /** The chosen person has yet to do their thing. */
  private firstAct = false;
  /** True while someone points at a bubble, so that it stays. */
  held = false;
  /** Every set built so far, how much of it is up, and whether it should be. */
  private sets = new Map<Scenery, { t: number; up: boolean }>();
  /** The camera's place on the river: where it is and where it is going. */
  private rail = { s: 0, goal: 0, side: 0, sideGoal: 0 };
  /** How hard someone pushes back past the beginning of time. */
  private push = 0;
  private backdrop = { sun: new Group(), stars: new Group() };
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
      minDistance: 7, maxDistance: 125, minPolarAngle: 0.45, maxPolarAngle: 1.75, minAzimuthAngle: -1.15, maxAzimuthAngle: 1.15,
      mouseButtons: { LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE },
      touches: { ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_ROTATE },
    });
    this.controls.addEventListener('start', () => {
      // On the way to someone, whoever takes over starts from where they are.
      if (this.shot && this.chosen) this.reach.far = Math.max(this.reach.far, this.current!.at.get(this.chosen)!.distanceTo(this.camera.position) * 1.3);
      this.shot = null;
    });
    this.listen();
  }

  async load(data: Dataset, personas: Persona[], dwellers: Dwellers, banter: Quote[], tags: QuoteTheme[]) {
    const { renderer, scene } = this;
    this.data = data;
    this.tags = tags;
    const { home, at, islands } = multiverse(data);
    const [heads, names, props, land, water, camps] = await Promise.all([
      headAtlas(data.people, data.faces), nameAtlas(data.people.map(shortName)), propAtlas(PROPS, this.small), buildIslands(islands), river(data, home, this.canvas.clientWidth < 720), Camps.build(data, this.canvas.clientWidth < NARROW),
    ]);
    const ground = new Group().add(land.group, this.relics.group);
    this.land = { ...land, islands };
    const { relics } = this;
    const scenery: Scenery = {
      group: ground,
      show(t) {
        relics.group.scale.setScalar(Math.max(0.001, t));
        islands.forEach((_, i) => land.stand(i, MathUtils.clamp(t * 1.6 - i * 0.1, 0, 1)));
      },
    };
    const manner = new Map();
    this.islands = {
      at, manner, scenery,
      view: { target: new Vector3(0, -3.5, 3.6), wide: 33, high: 31, rise: 1.25 },
      bounds: { low: new Vector3(-34, -12, -33), high: new Vector3(34, 18, 33), far: 125 },
    };
    this.poster = { ...this.islands, manner: new Map(data.people.map((p) => [p.id, { bare: true }])), at: groupPose(data, home), view: { target: new Vector3(0, 10, 4), wide: 27, high: 14, rise: 0.02 } };
    this.origin = new Origin(data, home, at, islands);
    this.river = water;
    this.board = new Board(data);
    this.camps = camps;
    this.stage = new Stage(data, dwellers, this.small ? 0.4 : 1);
    this.hall = new Convergence(data, home, this.small ? 0.5 : 1, this.small, (phase) => this.enter(phase));
    this.hall.names = new Map(data.people.map((p) => [p.id, p.name]));
    this.cinema = new Cinema(data);
    this.hall.screen.copy(this.cinema.screen.center);

    scene.background = paintSky(renderer, this.small ? 768 : 1536);
    this.crowd = new Crowd(data, personas, home, heads, names, props, PROPS);
    this.works = new Works(props);
    this.voices = new Voices(linesOf(data.quotes, banter, tags), (turns) => this.report.talk(turns));
    this.threads = new Threads(data.relations, home, this.small ? 0.4 : 1);
    this.descent = new Descent(home, islands);
    this.backdrop.sun.add(light(this.dark));
    this.backdrop.sun.position.copy(LIGHT);
    this.backdrop.stars.add(stars(this.small ? 1800 : 3600, this.ratio));
    scene.add(this.backdrop.sun, this.backdrop.stars, this.crowd.group, this.threads.mesh, this.descent.mesh, this.works.group, this.hall.afloat, this.origin.group);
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
  }

  private arrangement({ place, theme, axes }: Scene): Arrangement {
    switch (place) {
      case 'multiverse': return this.islands!;
      case 'together': case 'advert': return this.poster!;
      case 'convergence': return this.hall!.arrangement;
      case 'cinema': return this.cinema!.arrangement;
      case 'timeline': return this.river!;
      case 'power': return this.board!.arrange(axes);
      case 'tribes': return this.camps!.arrangement;
      case 'assemble': return this.stage!.arrange(this.data!.themes.find((t) => t.id === theme) ?? null);
    }
  }

  /** Make the world what the address says it is. */
  show(scene: Scene) {
    if (!this.crowd || !this.threads) return;
    const key = [scene.place, scene.place === 'assemble' && scene.theme, scene.place === 'power' && Object.values(scene.axes), scene.place === 'convergence' && [scene.question, scene.again]].join();
    const first = !this.current;
    const moved = key !== this.key;
    if (moved || scene.island !== this.island || scene.person !== this.chosen) this.endStory();
    if (moved) {
      this.key = key;
      const next = this.arrangement(scene);
      this.hall!.end(this.crowd);
      this.quiet = ['convergence', 'cinema', 'advert'].includes(scene.place);
      this.crowd.nameless = this.quiet;
      this.say([]);
      this.settle(next, first);
      this.threads.ambient = ['multiverse', 'tribes'].includes(scene.place);
      this.descent!.shown = scene.place === 'multiverse';
      this.crowd.clearance = next === this.river ? 14 : 0;
      this.crowd.within = scene.place === 'tribes' ? 54 : null;
      Object.assign(this.controls, { maxDistance: next.bounds.far, enabled: next !== this.river && !this.quiet });
      if (next === this.river) this.rail = { s: STOPS[0], goal: STOPS[0], side: this.bank, sideGoal: this.bank };
      for (const [person, cell] of Object.entries(PUPPETS)) this.crowd.hand(person, scene.place === 'advert' ? { prop: PROPS[cell], cell } : null);
      const ritual = scene.place === 'convergence' && scene.question;
      if (first) this.arrive(scene.place === 'multiverse' && !scene.person);
      else if (this.still) this.crowd.place(next.at);
      else if (ritual) this.crowd.flyTo(next.at, this.now + (scene.again ? 0 : 1.6), 2.4, 9);
      else if (scene.place === 'cinema') this.crowd.flyTo(next.at, this.now, 1.3, 4);
      else this.crowd.flyTo(next.at, this.now, 2.2);
      if (ritual) {
        this.ask(ritual, scene.again);
      }
    }
    const { person, island, tribe } = scene;
    const visits = island !== this.island || tribe !== this.tribe;
    const left = !moved && this.tribe !== null && !tribe;
    this.island = island;
    this.tribe = tribe;
    const theme = scene.place === 'assemble' ? scene.theme : null;
    if (moved || visits || person !== this.chosen) {
      const lines = island && !person ? WELCOME[island].slice(0, this.narrow ? 1 : 2) : [];
      this.voices!.turnTo({ person, theme, lines }, first ? 5 : person ? 1.9 : 1.2);
      this.held = false;
      this.theme = theme;
      this.reveal(person, TITLED);
      this.report.hover(null);
      // Once there, they do their thing.
      this.nextAct = this.now + (person ? 2 : 4);
      this.firstAct = person !== null;
    }
    if (person !== this.chosen) {
      this.chosen = person;
      this.threads.choose(person);
      this.light(null);
      if (person) this.vanish(false);
    } else if (!moved && !visits) return;
    if (this.tells && scene.place === 'multiverse' && !person && !island) this.tell();
    else if (person) this.meet(person);
    else if (island) this.approach(island, first ? 5.5 : 2);
    else if (tribe) this.gather(tribe, first ? 5.5 : 2);
    else if ((moved || left) && !first && scene.place !== 'convergence') this.aim(this.view(), 3.4);
    if (moved && scene.place === 'advert' && !this.still) this.sweep();
  }

  /** Put up everything around the people in an arrangement, and fold the rest away. */
  private settle(next: Arrangement, atOnce = this.still) {
    this.current = next;
    this.showing = false;
    if (next === this.cinema!.arrangement) this.cinema!.update(0, false, true);
    if (!this.sets.has(next.scenery)) {
      // The board and the stage come back changed, as the same group of things: keep how far up they are.
      const same = [...this.sets].find(([s]) => s.group === next.scenery.group);
      if (same) this.sets.delete(same[0]);
      this.sets.set(next.scenery, { t: same?.[1].t ?? 0, up: true });
      this.scene.add(next.scenery.group);
    }
    for (const [scenery, set] of this.sets) {
      set.up = scenery === next.scenery;
      if (this.still || (atOnce && set.up)) set.t = Number(set.up);
      this.raise(scenery, set.t);
    }
    this.crowd!.setManner(next.manner);
  }

  /** From the hall to the cinema, in the middle of the ritual. */
  private toCinema(atOnce: boolean) {
    const next = this.cinema!.arrangement;
    this.say([]);
    this.settle(next);
    if (atOnce) this.crowd!.place(next.at);
    else this.crowd!.flyTo(next.at, this.now + 0.3, 1.3, 4);
  }

  /** A trailer's slow push toward the light. */
  private sweep() {
    const { target, offset } = this.view();
    this.cut({ target: target.clone().add(new Vector3(-13, -4, 0)), offset: offset.clone().multiplyScalar(0.42) });
    this.aim({ target: target.clone().add(new Vector3(2, 0, 0)), offset: offset.clone().multiplyScalar(0.95) }, 11);
  }

  private quietly = false;
  /** While something is being shown nobody else talks, shows off or can be chosen. */
  private get quiet() {
    return this.quietly;
  }
  private set quiet(on: boolean) {
    this.quietly = on;
    this.voices?.hush(on || this.silent);
    if (on) this.report.point(null), (this.under = null);
  }

  /** The ritual moves on: the camera and the page go with it. */
  private enter(phase: Phase) {
    const hall = this.hall!;
    if (hall.away) {
      if (this.current !== this.cinema!.arrangement) this.toCinema(this.still);
      this.showing = phase === 'screening' || phase === 'truth';
      const upright = !!QUESTIONS.find((q) => q.id === this.question)?.clip.tall;
      // The film lies over the screen, and a player does not like to be moved: by then the camera is there.
      const close = this.frameOf(this.cinema!.near(upright && this.narrow));
      if (phase === 'truth') this.cut(close);
      else if (phase === 'screening') this.aim(close, 3.2);
      else this.aim(this.frameOf({ ...this.cinema!.arrangement.view, high: 26 }), phase === 'theatre' ? 3.8 : 4);
    } else {
      const view = hall.view!;
      if (view.seconds) this.aim(this.frameOf(view), view.seconds);
      else this.cut(this.frameOf(view));
    }
    this.nextMurmur = this.now + ({ descent: 3, ready: 1, truth: 6 }[phase as string] ?? Infinity);
    if (phase === 'after') this.say([]);
    this.report.ritual(phase);
  }

  /** The same question once more, in the same seats. */
  repeat() {
    if (this.hall?.running && this.question) this.ask(this.question, this.hall.again);
  }

  private ask(id: QuestionId, again: boolean) {
    this.question = id;
    if (this.current !== this.hall!.arrangement) {
      this.settle(this.hall!.arrangement);
      if (this.still) this.crowd!.place(this.current!.at);
      else this.crowd!.flyTo(this.current!.at, this.now, 1.6, 9);
    }
    this.hall!.narrow = this.narrow;
    this.hall!.begin(id, offered(QUESTIONS.find((q) => q.id === id)!, this.data!.quotes, this.tags), again);
  }

  /** Straight to the artefact: everyone who is still on the way is there. */
  skip() {
    if (!this.hall?.running) return;
    this.crowd!.place(this.hall.arrangement.at);
    this.hall.enter('ready');
  }

  /** The next step of the ritual, or the one given. */
  proceed(phase?: Phase) {
    if (!this.hall?.running) return;
    // Without movement there is nothing to see on the way to the cinema.
    if (phase === 'theatre' && this.still) this.hall.enter('truth');
    else if (phase) this.hall.enter(phase);
    else this.hall.next();
  }

  /** The lines that went into the artefact. */
  get insight() {
    return this.hall?.lines ?? [];
  }

  /** Someone takes out their phone, or with null everyone puts it away. */
  call(person: string | null) {
    this.crowd?.call(person, { prop: PROPS._phone, cell: '_phone' }, this.now);
  }

  /** Put the artefacts found so far on their pedestals. */
  found(ids: QuestionId[]) {
    this.relics.show(ids);
  }

  /** Everyone is seated: open the curtains of the cinema and come near. */
  screen() {
    if (this.current !== this.cinema?.arrangement) return;
    this.showing = true;
    this.aim(this.frameOf(this.cinema.near(false)), 2.6);
  }

  /** Keep a part of the page on the cinema's screen for as long as it exists. */
  pin(el: HTMLElement) {
    this.pinned = el;
    return () => void (this.pinned = null);
  }

  private say(murmurs: (Murmur & { until: number })[]) {
    if (!murmurs.length && !this.murmurs.length) return;
    this.murmurs = murmurs;
    this.report.murmur(murmurs);
  }

  /** What no bubble may cover: the film, or before that the artefact and the words under it. */
  private kept(): Box | null {
    const film = this.report.film();
    if (film || !this.hall?.running || !['descent', 'ready'].includes(this.hall.phase)) return film;
    const { width, height } = this.size;
    const half = Math.min(width * 0.3, height * 0.27);
    return { left: width / 2 - half, right: width / 2 + half, top: height * 0.5 - half, bottom: height * 0.83 };
  }

  /** The crowd, in awe. */
  private murmur() {
    if (!this.hall?.running) return;
    const left = this.murmurs.filter((m) => this.now < m.until);
    if (left.length !== this.murmurs.length) this.say(left);
    if (this.now < this.nextMurmur || this.silent) return;
    this.nextMurmur = this.now + 2.8 + Math.random() * 1.6;
    const lines = this.hall.phase === 'truth' ? QUESTIONS.find((q) => q.id === this.question)!.awe : HUSHED;
    const film = this.kept();
    const free = [...this.present].filter((id) => {
      if (this.murmurs.some((m) => m.person === id)) return false;
      const { x, y, r } = this.headOf(id);
      return r > 7 && (!film || x < film.left - 20 || x > film.right + 20 || y < film.top - 20 || y > film.bottom + 30);
    });
    const person = free[Math.floor(Math.random() * free.length)];
    if (!person || this.murmurs.length >= (this.narrow ? 2 : 4)) return;
    const text = lines[this.murmured++ % lines.length];
    this.say([...this.murmurs, { id: `murmur-${this.murmured}`, person, text, until: this.now + 9 }]);
  }

  private raise(scenery: Scenery, t: number) {
    scenery.group.visible = t > 0;
    if (t > 0) scenery.show(t);
  }

  /** Everyone comes in from the deep; the one who walks starts near, and is still last. `inOrder`: from the oldest to the newest, so that the lineages unfold. */
  private arrive(inOrder: boolean) {
    const { at } = this.current!;
    const view = this.view();
    if (!this.frame) {
      this.last = performance.now();
      this.frame = requestAnimationFrame(this.tick);
    }
    if (this.still) {
      this.crowd!.place(at);
      this.cut(view);
      return;
    }
    const away = new Map([...at].map(([id, to]) => {
      const angle = chance(id, 21) * Math.PI * 2;
      const start = new Vector3(Math.cos(angle) * 95, 14 + chance(id, 22) * 55, -70 + Math.sin(angle) * 35);
      return [id, id === 'thich-nhat-hanh' ? to.clone().add(new Vector3(-13, 0, 7)) : start];
    }));
    this.crowd!.place(away);
    const order = inOrder ? generations(this.data!) : [];
    // The first few land one at a time, and the many of our own day close together.
    const due = new Map(order.map((id, i) => [id, FIRST + UNFOLD * (i / (order.length - 1)) ** 0.7]));
    if (inOrder) due.set('thich-nhat-hanh', FIRST + UNFOLD + 8);
    this.crowd!.flyTo(at, this.now + 0.3, 3.2, undefined, due);
    this.cut({ target: view.target.clone().add(new Vector3(0, 7, 0)), offset: view.offset.clone().multiplyScalar(1.45).add(new Vector3(18, -8, 0)) });
    this.aim(view, inOrder ? 7 : 5.5);
  }

  /** Tell the origin story again, now or as soon as the islands are there. */
  replay() {
    this.tells = true;
    if (this.current === this.islands && !this.chosen && !this.island) this.tell();
  }

  private tell() {
    this.tells = false;
    if (this.still) return;
    const { at, scenery, view } = this.islands!;
    const { due, rises } = this.origin!.plan;
    this.quiet = true;
    this.controls.enabled = false;
    this.threads!.telling = true;
    this.crowd!.veiled = true;
    this.sets.get(scenery)!.t = 1;
    this.raise(scenery, 1);
    // They come from behind the islands; the one who walks sets out near his own.
    this.crowd!.place(new Map([...at].map(([id, to]) => {
      const angle = chance(id, 21) * Math.PI * 2;
      if (id === 'thich-nhat-hanh') return [id, to.clone().add(new Vector3(-13, 0, 7))];
      return [id, due.has(id) ? new Vector3(Math.cos(angle) * 60, 14 + chance(id, 22) * 40, -60 + Math.sin(angle) * 25) : to];
    })));
    this.crowd!.flyTo(at, this.now, undefined, undefined, due);
    this.began = this.now;
    this.dark.value = 0.05;
    const buddha = at.get('buddha')!.clone();
    this.cut(this.frameOf({ target: buddha.add(new Vector3(0, 1.3, 0)), wide: 5, high: 3.6, rise: 0.16 }));
    const half: View = { target: new Vector3(this.narrow ? -10 : -3, -3, 1), wide: 31, high: 24, rise: 1.1 };
    this.shots = [
      { at: 1.6, view: half, seconds: rises.get('zen')! - 0.2 },
      { at: rises.get('tibetan')! - 0.6, view, seconds: 7 },
    ];
    this.narrate();
  }

  /** One moment of the origin story. */
  private narrate() {
    if (this.began === null) return;
    const [t, origin] = [this.now - this.began, this.origin!];
    this.land!.islands.forEach(({ id }, i) => this.land!.stand(i, origin.risen(id, t)));
    this.relics.group.scale.setScalar(MathUtils.clamp(t - origin.plan.end + 1.5, 0.001, 1));
    origin.update(t, this.crowd!);
    while (this.shots[0]?.at <= t) {
      const { view, seconds } = this.shots.shift()!;
      this.aim(this.frameOf(view), seconds);
    }
    if (t >= origin.plan.end) return this.endStory(false);
    this.report.tell({ year: origin.year(t), island: origin.newest(t).name });
  }

  /** The story is over, or someone has seen enough: everything is where it belongs. */
  endStory(early = true) {
    if (this.began === null) return;
    this.began = null;
    this.shots = [];
    this.origin!.hide();
    this.raise(this.islands!.scenery, 1);
    this.threads!.telling = false;
    this.crowd!.veiled = false;
    this.quiet = false;
    this.controls.enabled = true;
    this.nextAct = this.now + 1;
    if (early) {
      this.crowd!.place(this.islands!.at);
      this.aim(this.view(), 1.4);
    }
    this.report.tell(null);
  }

  private get narrow() {
    return this.size.width < NARROW;
  }

  /** Where across the river the journey starts: a narrow window keeps to the Buddha's side. */
  private get bank() {
    return this.narrow ? -6 : 0;
  }

  /** The whole arrangement, as far away as the window's shape asks for. */
  private view() {
    if (this.current === this.river) return this.railView(this.rail.goal, this.rail.sideGoal);
    return this.frameOf(this.current!.view);
  }

  private frameOf({ target, wide, high, rise }: View) {
    const half = Math.tan(MathUtils.degToRad(FOV / 2));
    const distance = Math.min(Math.max(112, this.current!.bounds.far - 13), Math.max(wide / (half * this.camera.aspect), high / half));
    return { target: target.clone(), offset: new Vector3(0, rise, 1).normalize().multiplyScalar(distance) };
  }

  /** Behind and above a stop on the river, looking toward today. */
  private railView(s: number, side: number) {
    const target = overRiver(s + 9, side);
    target.y += 1.6;
    const back = heading(s).negate();
    back.y = 0;
    back.normalize().y = 0.27;
    return { target, offset: back.normalize().multiplyScalar(this.narrow ? 36 : 25) };
  }

  /** Move along the river. Whoever was being looked at stays chosen, but is left behind. */
  private travel(by: number, side = 0) {
    this.shot = null;
    const [first, last] = STOPS;
    const over = Math.min(0, this.rail.goal + by - first);
    this.push = over ? this.push + over : 0;
    this.rail.goal = MathUtils.clamp(this.rail.goal + by, first, last);
    this.rail.sideGoal = MathUtils.clamp(this.rail.sideGoal + side, -11, 11);
    if (this.chosen && !this.astray) this.part();
  }

  /** Go to a place on the river, from 0 for its springs to 1 for today. */
  travelTo(along: number) {
    this.travel(MathUtils.lerp(...STOPS, along) - this.rail.goal);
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
    if (this.current === this.river) Object.assign(this.rail, { goal: STOPS[0], sideGoal: this.bank }), (this.push = 0);
    else this.aim(this.view(), 1.8);
  }

  /** Bring the camera to an island. */
  approach(id: IslandId, seconds = 2) {
    const { center, radius: own } = this.land!.islands.find((i) => i.id === id)!;
    // Not so close to the tiniest that its tree and its name are cut off.
    const radius = Math.max(own, 6.4);
    this.aim(this.frameOf({ target: center.clone().add(new Vector3(0, radius * 0.12, 0)), wide: radius * 1.2, high: radius * 1.02, rise: 0.9 }), seconds);
  }

  /** Bring the camera to a tribe. */
  gather(id: TribeId, seconds = 2) {
    const { center, radius: own } = this.camps!.camps.find((c) => c.id === id)!;
    // Not so close to a small tribe that their hats and their name are cut off.
    const radius = Math.max(own, 5.8);
    // Out of the way of the words about them: those are below, or at the left.
    const [aside, low] = this.narrow ? [0, 0.75] : [0.42, 0.22];
    this.aim(this.frameOf({ target: center.clone().add(new Vector3(-aside, -low, 0).multiplyScalar(radius)), wide: radius * 1.25, high: radius * 1.3, rise: 0.5 }), seconds);
  }

  /** Light some people and dim the rest; null goes back to the chosen person's circle, or everyone. */
  light(people: Set<string> | null) {
    this.searching = people !== null;
    const who = this.chosen ?? this.threads?.pointed;
    const circle = who ? new Set([who, ...this.threads!.around(who), ...this.descent!.around(who)]) : null;
    this.crowd?.setFocus(people ?? circle, this.chosen);
  }

  /** Among islands or tribes, where the teaching ties show. */
  private get tied() {
    return this.current === this.islands || this.current === this.camps?.arrangement;
  }

  /** There, pointing at someone for a moment lights everyone they are tied to. */
  private preview(dt: number) {
    if (!this.threads) return;
    const who = this.tied && !this.chosen && !this.quiet && !this.searching && !this.shot ? this.under : null;
    this.wait = who === this.threads.pointed ? 0 : this.wait + dt;
    if (this.wait < 0.18) return;
    this.wait = 0;
    this.threads.pointed = who;
    if (!this.searching) this.light(null);
  }

  /** Show only separate selves. */
  vanish(gone: boolean) {
    if (!this.crowd || !this.threads) return;
    this.crowd.vanished = gone;
    this.threads.hidden = gone;
  }

  /** Bring the camera to someone, or to where they are about to land. */
  private meet(person: string) {
    const f = this.crowd!.figures[this.crowd!.index.get(person)!];
    const spot = this.current!.at.get(person)!.clone();
    const target = spot.add(new Vector3(0, 1.15 * f.scale, 0));
    // Keep the angle, come close, and leave room for the card beside or below.
    const offset = this.camera.position.clone().sub(this.controls.target).normalize();
    if (this.current === this.river) {
      const { s, across } = this.river!.place.get(person)!;
      Object.assign(this.rail, { goal: MathUtils.clamp(s - 6, ...STOPS), sideGoal: MathUtils.clamp(across * 0.6, -11, 11) });
      offset.copy(heading(s)).negate();
    }
    // Where the ties show, from higher up, and far enough away to hold their teachers and students there.
    const landed = this.tied;
    offset.y = this.current === this.islands ? MathUtils.clamp(offset.y, 0.55, 0.7) : landed ? MathUtils.clamp(offset.y, 0.36, 0.5) : MathUtils.clamp(offset.y, 0.2, 0.34);
    const near = landed ? this.threads!.taught(person).map((id) => this.current!.at.get(id)!.distanceTo(this.current!.at.get(person)!)).filter((d) => d < 9) : [];
    const distance = (this.narrow ? 19 : this.small ? 15 : 13) + Math.max(0, ...near.map((d) => d - 2.5)) * 1.1;
    offset.normalize().multiplyScalar(distance);
    // Their lineage may reach far: there is more room to look at it.
    this.astray = false;
    this.reach = { far: distance * (landed ? 2.6 : 2.2), met: false };
    const half = Math.tan(MathUtils.degToRad(FOV / 2)) * distance;
    const right = new Vector3(0, 1, 0).cross(offset).normalize();
    if (!this.narrow) target.addScaledVector(right, half * this.camera.aspect * 0.28);
    else target.y -= half * 0.27;
    this.aim({ target, offset }, this.crowd!.flying > 60 ? 3.4 : 1.7);
  }

  private reveal(person: string | null, most: number) {
    this.works!.show(person ? this.crowd!.figures[this.crowd!.index.get(person)!] : null, person ? worksOf(this.data!, person, this.theme).slice(0, this.narrow ? Math.min(most, TITLED_NARROW) : most) : []);
  }

  /** Whoever travels far enough from the chosen person leaves their words and works behind; they stay chosen, with their circle lit. Back with them, the works return. */
  private stray() {
    if (!this.chosen || this.shot || this.quiet || !this.current || this.current === this.river) return;
    const spot = this.current.at.get(this.chosen)!.clone().add(new Vector3(0, 1.15, 0));
    const away = spot.distanceTo(this.camera.position) / this.reach.far;
    const v = spot.project(this.camera);
    const off = v.z > 1 ? Infinity : Math.max(Math.abs(v.x), Math.abs(v.y));
    if (off < 1) this.reach.met = true;
    if (!this.astray && (away > 1 || (off > 1.12 && this.reach.met))) this.part();
    else if (this.astray && away < 0.85 && off < 0.85) {
      this.astray = false;
      this.reveal(this.chosen, TITLED);
    }
  }

  private part() {
    this.astray = true;
    this.reveal(null, 0);
    this.voices!.stop();
  }

  /** Put a bubble of the page under the world's care, for as long as it exists. */
  hang(id: number | string, person: string, el: HTMLElement) {
    this.bubbles.set(id, { el, person, at: null, goal: { x: 0, y: 0 }, spot: null, high: 0 });
    this.looked = -1;
    // Scrolling over someone's words still moves the world.
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.canvas.dispatchEvent(new WheelEvent(e.type, e));
    }, { passive: false });
    return () => void this.bubbles.delete(id);
  }

  /** Nobody says anything, or they may again. */
  hush(on: boolean) {
    this.silent = on;
    this.voices?.hush(on || this.quiet);
  }

  /** Take one bubble away. */
  dismiss(id: number) {
    this.held = false;
    this.voices?.dismiss(id);
  }

  /** To the chosen person's next quote, or the one before. */
  leaf(by: number) {
    this.voices?.leaf(by);
  }

  /** Where someone's head is on the screen, and its size there. */
  private headOf(person: string) {
    const f = this.crowd!.figures[this.crowd!.index.get(person)!];
    const v = f.head.clone().project(this.camera);
    const r = (0.6 * f.scale * this.size.height) / 2 / Math.tan(MathUtils.degToRad(FOV / 2)) / f.head.distanceTo(this.camera.position);
    return { f, x: (v.x * 0.5 + 0.5) * this.size.width, y: (0.5 - v.y * 0.5) * this.size.height, r, ahead: v.z < 1 };
  }

  /** Who may speak, who is up to something, and where the bubbles hang. */
  private mind(dt: number) {
    const { crowd, voices, room } = this;
    if (!crowd || !voices) return;
    if (this.now - this.looked > 0.2 || this.looked < 0) {
      this.looked = this.now;
      Object.assign(room, this.report.room());
      this.present.clear();
      for (const { person } of crowd.figures) {
        const { f, x, y, ahead } = this.headOf(person.id);
        const seen = ahead && x > room.left && x < room.right && y > room.top && y < room.bottom;
        if (seen && f.present > 0.6 && !crowd.vanished && !(f.trip && this.now > f.trip.start)) this.present.add(person.id);
      }
      this.arrangeBubbles();
    }
    voices.update(dt, this.held);
    const { speaker } = voices;
    crowd.voiced = new Set(voices.turns.map((t) => t.line.person));
    crowd.speaker = speaker ? crowd.figures[crowd.index.get(speaker)!] : null;
    // Mid-sentence Zhuangzi is not sure which one is talking.
    if (speaker === 'zhuangzi' && this.spoke !== speaker) crowd.perform(speaker, this.now + 0.8);
    this.spoke = speaker;
    this.murmur();
    if (this.now > this.nextAct && this.present.size && !this.hall?.running) {
      const someone = [...this.present][Math.floor(Math.random() * this.present.size)];
      const own = this.chosen && this.present.has(this.chosen) && Math.random() < 0.45;
      crowd.perform(own || this.firstAct ? this.chosen! : someone, this.now);
      this.firstAct = false;
      this.nextAct = this.now + (this.chosen ? 3 : 0.7);
    }
    const k = this.still ? 1 : 1 - Math.exp(-dt * 9);
    for (const [id, b] of this.bubbles) {
      // Words wait, unseen, while whoever says them is out of the picture or behind a panel.
      const seen = typeof id === 'string' || this.present.has(b.person);
      b.el.style.visibility = seen ? 'visible' : 'hidden';
      if (!seen) {
        b.at = null;
        continue;
      }
      const { x, y, r } = this.headOf(b.person);
      // Another quote is taller or shorter: it keeps its place by the head, at once.
      if (b.el.offsetHeight !== b.high) {
        b.high = b.el.offsetHeight;
        if (b.at && b.spot) b.at = { ...(b.goal = this.placed(b, b.spot, x, y, r)) };
      }
      if (!b.at) {
        b.at = { ...b.goal };
      } else {
        b.at.x += (b.goal.x - b.at.x) * k;
        b.at.y += (b.goal.y - b.at.y) * k;
      }
      const [w, h] = [b.el.offsetWidth, b.el.offsetHeight];
      b.el.style.transform = `translate(${b.at.x.toFixed(1)}px, ${b.at.y.toFixed(1)}px)`;
      b.el.querySelector('.tail')?.setAttribute('d', tail(x - b.at.x, y - b.at.y, r, w, h));
      b.el.querySelector('.puffs')?.setAttribute('d', puffs(x - b.at.x, y - b.at.y, r, w, h));
    }
  }

  /** Where a bubble is when it keeps to this spot by a head, inside the free part of the window. */
  private placed({ el }: Bubble, { dx, up }: { dx: number; up: number }, x: number, y: number, r: number, h = el.offsetHeight) {
    const { room } = this;
    const w = el.offsetWidth;
    return {
      x: MathUtils.clamp(x + dx * w, room.left, Math.max(room.left, room.right - w)),
      y: MathUtils.clamp(y - SPOTS_UP[up](r, h) - h, room.top, Math.max(room.top, room.bottom - h)),
    };
  }

  /**
   * Find each bubble the nearest place where it covers no speaker and no other bubble, the oldest first. Then it stays there:
   * it looks for another only once the camera has come to rest,
   * or when the camera has moved and it would cover its speaker's face. The place has room for the tallest quote it may hold.
   */
  private arrangeBubbles() {
    const { room } = this;
    const film = this.quiet ? this.kept() : null;
    const taken: Box[] = [];
    const heads = [...this.bubbles.values()].map((b) => ({ b, ...this.headOf(b.person) }));
    const others = this.quiet ? [] : [...this.present].filter((id) => !heads.some((h) => h.b.person === id)).map((id) => this.headOf(id));
    const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    for (const { b, x, y, r, f } of heads) {
      if (!this.quiet && !this.present.has(f.person.id)) continue;
      const [w, h] = [b.el.offsetWidth, b.el.offsetHeight];
      const face = { left: x - r, right: x + r, top: y - r, bottom: y + r };
      const kept = b.spot && !this.quiet && (b.spot.settled || this.shot) ? this.placed(b, b.spot, x, y, r) : null;
      const moved = b.spot && b.spot.eye.distanceTo(this.camera.position) > 0.5;
      if (kept && (!moved || overlap(face, { left: kept.x, top: kept.y, right: kept.x + w, bottom: kept.y + h }) < r * r * 1.4)) {
        // A head that only sways does not move its words.
        if (Math.hypot(kept.x - b.goal.x, kept.y - b.goal.y) > 14 || this.shot) b.goal = kept;
        taken.push({ left: b.goal.x - 8, top: b.goal.y - 8, right: b.goal.x + w + 8, bottom: b.goal.y + h + 8 });
        continue;
      }
      const tallest = b.el.querySelector<HTMLElement>('.tallest')?.offsetHeight ?? h;
      let best = Infinity;
      for (const dx of [-0.32, -0.68, 0, -1, 0.35, -1.35, 0.9, -1.9]) {
        for (const up of SPOTS_UP.keys()) {
          const { x: left, y: top } = this.placed(b, { dx, up }, x, y, r, tallest);
          const at = { left, top, right: left + w, bottom: top + tallest };
          let cost = Math.hypot(left + w / 2 - x, top + tallest - (y - r)) * 1.1 + (b.at ? Math.hypot(left - b.goal.x, top - b.goal.y) * 0.25 : 0);
          // Words belong over a head; beside it or below only when there is no room.
          if (!this.quiet && top + tallest > y - r) cost += 260;
          if (film) cost += overlap(at, film) * 9;
          for (const t of taken) cost += overlap(at, t) * 0.6;
          for (const [l, r2, t, b2] of this.works?.boxes ?? []) cost += overlap(at, { left: l, right: r2, top: t, bottom: b2 }) * 0.12;
          for (const o of heads) cost += overlap(at, { left: o.x - o.r, right: o.x + o.r, top: o.y - o.r, bottom: o.y + o.r * 1.1 }) * 0.5;
          for (const o of others) cost += overlap(at, { left: o.x - o.r, right: o.x + o.r, top: o.y - o.r, bottom: o.y + o.r * 1.1 }) * 0.06;
          if (cost < best) (best = cost), (b.spot = { dx, up, settled: !this.shot, eye: this.camera.position.clone() });
        }
      }
      if (b.spot) b.goal = this.placed(b, b.spot, x, y, r);
      taken.push({ left: b.goal.x - 8, top: b.goal.y - 8, right: b.goal.x + w + 8, bottom: b.goal.y + h + 8 });
    }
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
    if (this.current === this.river) this.ride(dt);
    else if (!this.shot && this.current) this.controls.target.clamp(this.current.bounds.low, this.current.bounds.high);
    this.controls.update();
    for (const [scenery, set] of this.sets) {
      const goal = Number(set.up);
      if (set.t === goal) continue;
      set.t = MathUtils.clamp(set.t + (set.up ? dt / 2.4 : -dt / 1.1), 0, 1);
      this.raise(scenery, set.t);
    }
    this.follow(dt);
    this.narrate();
    if (this.crowd) this.hall?.update(dt, this.crowd, this.still);
    this.relics.update(this.now);
    this.land?.ease(dt, this.still);
    this.camps?.ease(dt, this.still);
    if (this.current === this.cinema?.arrangement) this.cinema!.update(dt, this.showing, this.still);
    // The sky goes dark for the great question.
    // And it is dark in the beginning.
    const dark = this.began !== null ? MathUtils.clamp(((this.now - this.began) / this.origin!.plan.end) * 1.4, 0.05, 1) : this.hall?.dim ? 0.16 : this.showing ? 0.35 : 1;
    this.dark.value += (dark - this.dark.value) * (this.still ? 1 : 1 - Math.exp(-dt * 1.6));
    this.scene.backgroundIntensity = this.dark.value;
    const steady = this.camera.position.clone();
    const shake = this.still ? 0 : (this.hall?.shake ?? 0) * 0.42;
    if (shake) this.camera.position.add(new Vector3(Math.sin(this.now * 61), Math.sin(this.now * 73 + 2), Math.sin(this.now * 47 + 4)).multiplyScalar(shake));
    this.camera.updateMatrixWorld();
    this.crowd?.update(this.now, dt, this.camera, this.size, this.still);
    if (this.crowd && this.threads) {
      this.threads.update(dt, this.crowd);
      this.descent!.update(dt, this.crowd, this.chosen ?? this.threads.pointed, this.threads.hidden || this.threads.telling);
    }
    this.preview(dt);
    this.stray();
    this.works?.update(this.now, dt, this.camera, this.size, this.still);
    if (this.crowd && this.works) this.crowd.covered = this.works.boxes;
    this.mind(dt);
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
    this.fit();
    this.camera.position.copy(steady);

    this.slow = gap > 0.028 && gap < 0.2 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow > 45 && this.ratio > 1) {
      this.ratio = Math.max(1, this.ratio - 0.35);
      this.slow = 0;
      this.renderer.setPixelRatio(this.ratio);
      this.composer?.setPixelRatio(this.ratio);
    }
  };

  /** Lay the pinned part of the page over the cinema's screen. */
  private fit() {
    if (!this.pinned || !this.cinema) return;
    const { center, wide, high } = this.cinema.screen;
    const [a, b] = [new Vector3(-wide, high, 0), new Vector3(wide, -high, 0)].map((v) => v.add(center).project(this.camera));
    const { width, height } = this.size;
    const box = { left: (a.x * 0.5 + 0.5) * width, top: (0.5 - a.y * 0.5) * height, width: ((b.x - a.x) / 2) * width, height: ((a.y - b.y) / 2) * height };
    // Whole pixels, a little over the edge, and only when they change: a player does not like to be moved.
    const whole = [Math.floor(box.left) - 1, Math.floor(box.top) - 1, Math.ceil(box.width) + 3, Math.ceil(box.height) + 3].map((v) => `${v}px`).join(' ');
    if (this.pinned.dataset.at === whole) return;
    this.pinned.dataset.at = whole;
    const [left, top, w, h] = whole.split(' ');
    Object.assign(this.pinned.style, { left, top, width: w, height: h });
  }

  /** The camera glides after its place on the river. */
  private ride(dt: number) {
    const { rail } = this;
    const k = this.still ? 1 : 1 - Math.exp(-dt * 4.5);
    rail.s += (rail.goal - rail.s) * k;
    rail.side += (rail.sideGoal - rail.side) * k;
    const [from, to] = STOPS;
    const { ages } = this.river!;
    this.river!.pass(this.chosen && !this.astray ? null : rail.s, rail.side, this.still ? 1 : dt);
    this.report.travel({
      year: ages.year(rail.s + AHEAD),
      along: (rail.goal - from) / (to - from),
      era: rail.s > FUTURE ? null : (ages.era(rail.s + AHEAD)?.name ?? null),
      beyond: rail.s > FUTURE ? 1 : this.push < -8 ? -1 : 0,
    });
    if (this.shot || (this.chosen && !this.astray)) return;
    const { target, offset } = this.railView(rail.s, rail.side);
    const near = this.camera.position.clone().sub(this.controls.target).lerp(offset, k);
    this.controls.target.lerp(target, k);
    this.camera.position.copy(this.controls.target).add(near);
  }

  /** On the river the sun waits at the far end and the stars come along, a little slower. */
  private follow(dt: number) {
    const riding = this.current === this.river;
    const k = this.still ? 1 : 1 - Math.exp(-dt * 2.5);
    const { target } = this.controls;
    const sun = riding ? target.clone().addScaledVector(heading(this.rail.s), 120).add(this.narrow ? new Vector3(9, 24, 0) : new Vector3(50, 13, 0)) : LIGHT;
    this.backdrop.sun.position.lerp(sun, k);
    this.backdrop.stars.position.lerp(riding ? target.clone().multiplyScalar(0.86) : new Vector3(), k);
  }

  private resize = () => {
    const { clientWidth: width, clientHeight: height } = this.canvas.parentElement!;
    this.size = { width, height };
    // Another window, other places for what is being said.
    for (const b of this.bubbles.values()) b.spot = null;
    if (this.hall) this.hall.bar.value = bar(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.composer?.setSize(width, height);
    this.bloom?.resolution.set(width / 2, height / 2);
  };

  /** Scrolling up goes forward, as if walking into the picture. */
  private wheel = (e: WheelEvent) => {
    if (this.current !== this.river || !this.river) return;
    e.preventDefault();
    const pixels = e.deltaY * (e.deltaMode === 1 ? 30 : 1);
    this.travel(MathUtils.clamp(-pixels, -240, 240) * 0.035);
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
    const workUnder = (e: PointerEvent) => {
      const box = this.canvas.getBoundingClientRect();
      return this.works?.pick(e.clientX - box.left, e.clientY - box.top) ?? null;
    };
    /** What there is to choose besides people. */
    const lands = () => (this.current === this.islands ? this.land : this.current === this.camps?.arrangement ? this.camps : null);
    const landUnder = (e: PointerEvent): IslandId | TribeId | null => {
      const land = lands();
      const box = this.canvas.getBoundingClientRect();
      return land && land.pick(e.clientX - box.left, e.clientY - box.top, this.camera, this.size);
    };
    const riding = () => this.current !== null && this.current === this.river;
    this.canvas.addEventListener('wheel', this.wheel, { passive: false });
    this.stop.push(() => this.canvas.removeEventListener('wheel', this.wheel));
    /** True when the pointer is on an artefact that can be touched; nobody else can be chosen meanwhile. */
    const relic = (e: PointerEvent): QuestionId | 'here' | null => {
      const box = this.canvas.getBoundingClientRect();
      const [x, y] = [e.clientX - box.left, e.clientY - box.top];
      const at = this.hall?.running ? this.hall.touchable : null;
      if (at) {
        const r = (3.4 * this.size.height) / 2 / Math.tan(MathUtils.degToRad(FOV / 2)) / at.distanceTo(this.camera.position);
        const v = at.project(this.camera);
        return Math.hypot((v.x * 0.5 + 0.5) * this.size.width - x, (0.5 - v.y * 0.5) * this.size.height - y) < r ? 'here' : null;
      }
      return this.current === this.islands ? this.relics.pick(x, y, this.camera, this.size) : null;
    };
    let last = { x: 0, y: 0 };
    let down: { x: number; y: number } | null = null;
    on('pointerdown', (e) => {
      if (!e.isPrimary) return;
      down = last = { x: e.clientX, y: e.clientY };
      if (riding()) this.canvas.setPointerCapture(e.pointerId);
    });
    on('pointermove', (e) => {
      if (e.pointerType === 'mouse' && !e.buttons) {
        // While someone is chosen, a click on anything but another person or a work only lets go of them.
        const near = this.chosen ? null : relic(e);
        const work = near || this.quiet ? null : workUnder(e);
        const island = near || work || this.quiet || this.chosen || under(e) ? null : landUnder(e);
        lands()?.point(island as never);
        this.report.near(near !== null || island !== null);
        if (near || this.quiet) return;
        if (this.works) this.works.pointed = work;
        this.report.hover(work);
        this.under = work ? null : under(e);
        this.report.point(this.under);
      }
      if (!riding() || !down || !e.isPrimary || Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7) return;
      // As if pulling the river toward you.
      const scale = this.narrow ? 0.1 : 0.07;
      this.travel((e.clientY - last.y) * scale, (last.x - e.clientX) * scale * 0.4);
      last = { x: e.clientX, y: e.clientY };
    });
    on('pointerleave', () => {
      if (this.works) this.works.pointed = null;
      this.under = null;
      lands()?.point(null);
      this.report.near(false);
      this.report.hover(null);
      this.report.point(null);
    });
    on('pointerup', (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7) {
        const near = this.chosen ? null : relic(e);
        const work = near || this.quiet ? null : workUnder(e);
        if (near) this.report.touch(near === 'here' ? null : near);
        else if (this.quiet) return void (down = null);
        else if (work) window.open(work.url, '_blank', 'noopener');
        else {
          const person = under(e);
          const island = person || this.chosen ? null : landUnder(e);
          if (island) this.report.visit(island);
          // A second click lets go of them.
          else this.report.choose(person === this.chosen ? null : person);
        }
      }
      down = null;
    });
    on('pointercancel', () => (down = null));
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
