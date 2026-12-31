/** What someone made, circling them: books, small televisions, microphones and loose pages. The first eight carry their titles. */
import { CanvasTexture, DoubleSide, Group, InstancedBufferGeometry, Mesh, PerspectiveCamera, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Vector3 } from 'three';
import type { Dataset, Media } from '../lib/data';
import { spoken, watchFirst } from '../lib/topics';
import type { Atlas } from './atlas';
import { instanced, propMaterial, type Figure } from './figures';
import { chance, PAINT } from './look';

export const TITLED = 8;
const SWARM = 60;
const WIDE = 512;
const HIGH = 448;
const INK = '#1c1826';
const PAPER = '#f7efdd';

type Kind = '_tv' | '_book' | '_mic' | '_paper';
const kindOf = (m: Media): Kind => ({ book: '_book', article: '_paper', podcast: '_mic', interview: '_mic' } as Record<string, Kind>)[m.type] ?? '_tv';

/** Someone's works, those on the theme first, then as on the map: David's favourites, his playlists, the most watched. */
export function worksOf(data: Dataset, person: string, theme: string | null): Media[] {
  const { compare } = watchFirst(data);
  const on = (m: Media) => Number(theme !== null && m.themes.some((t) => t.theme === theme));
  const all = data.media.filter((m) => spoken(m).includes(person)).sort((a, b) => on(b) - on(a) || compare(a, b));
  // Books have no views to be sorted by: without a favourite among them they would never be seen.
  const books = all.filter((m) => m.type === 'book').slice(0, 3);
  const first = all.filter((m) => !books.includes(m)).slice(0, TITLED - books.length);
  const titled = [...first, ...books].sort((a, b) => on(b) - on(a) || all.indexOf(a) - all.indexOf(b));
  return [...titled, ...all.filter((m) => !titled.includes(m))];
}

interface Item {
  work: Media;
  mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  angle: number;
  grown: number;
  /** Where it is on the screen: middle and half the size. */
  box: { x: number; y: number; rx: number; ry: number; depth: number };
}

const quad = new PlaneGeometry(WIDE / HIGH, 1);

export class Works {
  readonly group = new Group();
  pointed: Media | null = null;
  private items: Item[] = [];
  private swarm: InstancedBufferGeometry;
  private dust: { cell: number; on: boolean; seed: string }[] = [];
  private owner: Figure | null = null;
  private since = 0;
  private turned = 0;
  private speed = 1;
  private out = 0;

  constructor(private sheet: Atlas & { cells: Map<string, number>; sheet: HTMLCanvasElement }) {
    this.swarm = instanced(new PlaneGeometry(1, 1), SWARM, { iCenter: 3, iProp: 4, iLayer: 1 });
    const mesh = new Mesh(this.swarm, propMaterial(sheet));
    mesh.frustumCulled = false;
    this.group.add(mesh);
  }

  /** Put these works around someone, or send them away. */
  show(owner: Figure | null, works: Media[], theme: string | null, now: number) {
    for (const { mesh } of this.items) {
      mesh.removeFromParent();
      mesh.material.uniforms.uMap.value?.dispose();
      mesh.material.dispose();
    }
    this.owner = owner;
    this.pointed = null;
    this.since = now;
    this.out = 0;
    const titled = owner ? works.slice(0, TITLED) : [];
    this.items = titled.map((work, i) => {
      const mesh = new Mesh(quad, cardMaterial());
      this.group.add(mesh);
      this.paint(work, mesh.material);
      return { work, mesh, angle: ((i + 0.5) / titled.length) * Math.PI * 2, grown: 0, box: { x: 0, y: 0, rx: 0, ry: 0, depth: 0 } };
    });
    this.dust = (owner ? works.slice(TITLED, TITLED + SWARM) : []).map((m) => ({
      cell: this.sheet.cells.get(kindOf(m)) ?? 0, on: theme !== null && m.themes.some((t) => t.theme === theme), seed: m.id,
    }));
  }

  update(now: number, dt: number, camera: PerspectiveCamera, viewport: { width: number; height: number }, still: boolean) {
    const { owner } = this;
    this.group.visible = owner !== null;
    if (!owner) return;
    // They wait until their maker has landed.
    if (owner.trip) this.since = Math.max(this.since, now - 0.4);
    const t = now - this.since - 0.9;
    this.out = still ? 1 : Math.min(1, Math.max(0, t / 1.4));
    this.speed += ((this.pointed || still ? 0 : 1) - this.speed) * (1 - Math.exp(-dt * 6));
    this.turned += dt * 0.13 * this.speed;
    const narrow = viewport.width < 720;
    const radius = (narrow ? 1.75 : 2.75) * owner.scale;
    const perUnit = viewport.height / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const v = new Vector3();
    this.items.forEach((item, i) => {
      const e = spring(Math.min(1, Math.max(0, this.out * 1.9 - i * 0.11)));
      item.grown += ((item.work === this.pointed ? 1 : 0) - item.grown) * (1 - Math.exp(-dt * 10));
      const angle = item.angle + this.turned;
      const size = (narrow ? 0.72 : 1.08) * e * (1 + item.grown * 0.3);
      item.mesh.position.set(Math.sin(angle) * radius * e, 1.12 * owner.scale + Math.sin(angle * 2 + i) * 0.16 + (still ? 0 : Math.sin(now * 0.9 + i * 1.9) * 0.05), Math.cos(angle) * radius * 0.92 * e).add(owner.at);
      item.mesh.scale.setScalar(Math.max(0.001, size));
      item.mesh.quaternion.copy(camera.quaternion);
      item.mesh.rotateZ((chance(item.work.id, 3) - 0.5) * 0.16 * (1 - item.grown));
      const depth = item.mesh.position.distanceTo(camera.position);
      v.copy(item.mesh.position).project(camera);
      Object.assign(item.box, { x: (v.x * 0.5 + 0.5) * viewport.width, y: (0.5 - v.y * 0.5) * viewport.height, rx: ((size * WIDE) / HIGH / 2 / depth) * perUnit * 0.9, ry: (size / 2 / depth) * perUnit * 0.94, depth });
    });
    const { iCenter, iProp, iLayer } = this.swarm.attributes;
    for (let i = 0; i < SWARM; i++) {
      const d = this.dust[i];
      if (!d) {
        iProp.array[i * 4] = 0;
        continue;
      }
      const e = spring(Math.min(1, Math.max(0, this.out * 2 - 0.6 - chance(d.seed, 1) * 0.4)));
      const angle = chance(d.seed, 2) * Math.PI * 2 + this.turned * (1.4 + chance(d.seed, 4));
      const r = radius * (d.on ? 0.7 : 0.95 + chance(d.seed, 5) * 0.5);
      v.set(Math.sin(angle) * r * e, (d.on ? 2.2 : 2.5 + chance(d.seed, 6) * 0.9) * owner.scale, Math.cos(angle) * r * e).add(owner.at).toArray(iCenter.array, i * 3);
      iProp.array.set([(narrow ? 0.16 : 0.22) * (d.on ? 1.5 : 1) * e, (chance(d.seed, 7) - 0.5) * 0.8, 1, d.cell], i * 4);
      iLayer.array[i] = 0;
    }
    for (const a of [iCenter, iProp, iLayer]) a.needsUpdate = true;
  }

  /** The work under a point on the screen, the nearest first. */
  pick(x: number, y: number): Media | null {
    if (!this.owner || this.out < 0.8) return null;
    const hits = this.items.filter(({ box }) => Math.abs(x - box.x) < box.rx && Math.abs(y - box.y) < box.ry);
    return hits.sort((a, b) => a.box.depth - b.box.depth)[0]?.work ?? null;
  }

  /** The titled works on the screen, as left, right, top and bottom. */
  get boxes(): [number, number, number, number][] {
    return this.items.map(({ box: { x, y, rx, ry } }) => [x - rx, x + rx, y - ry, y + ry]);
  }

  /** How far from the camera the nearest thing at this point is, to settle who is in front. */
  depthAt(work: Media) {
    return this.items.find((i) => i.work === work)!.box.depth;
  }

  private paint(work: Media, material: ShaderMaterial) {
    const el = document.createElement('canvas');
    [el.width, el.height] = [WIDE, HIGH];
    const g = el.getContext('2d')!;
    const kind = kindOf(work);
    const draw = (picture: HTMLImageElement | null) => (kind === '_book' ? book(g, work) : card(g, work, kind, picture, this.sheet));
    const texture = new CanvasTexture(el);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    void Promise.all(['400 34px "Londrina Solid"', '400 27px "Patrick Hand"'].map((f) => document.fonts.load(f))).catch(() => []).then(() => {
      draw(null);
      material.uniforms.uMap.value = texture;
      texture.needsUpdate = true;
      const video = work.id.startsWith('yt:') ? work.id.slice(3) : null;
      if (!video) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = `https://i.ytimg.com/vi/${video}/mqdefault.jpg`;
      img.decode().then(() => {
        draw(img);
        texture.needsUpdate = true;
      }, () => {});
    });
  }
}

const spring = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2);

/** A box whose corners and sides are not quite where they should be. */
function box(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: string, fill: string, width = 7) {
  const off = (i: number) => (chance(seed, 60 + i) - 0.5) * 9;
  g.beginPath();
  g.moveTo(x + off(0), y + off(1));
  g.quadraticCurveTo(x + w / 2, y + off(2), x + w + off(3), y + off(4));
  g.quadraticCurveTo(x + w + off(5), y + h / 2, x + w + off(6), y + h + off(7));
  g.quadraticCurveTo(x + w / 2, y + h + off(8), x + off(9), y + h + off(10));
  g.quadraticCurveTo(x + off(11), y + h / 2, x + off(0), y + off(1));
  g.closePath();
  g.lineJoin = 'round';
  g.lineWidth = width + 14;
  g.strokeStyle = PAPER;
  g.stroke();
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = width;
  g.strokeStyle = INK;
  g.stroke();
}

function wrap(g: CanvasRenderingContext2D, text: string, width: number, most: number) {
  const lines: string[] = [''];
  for (const word of text.split(/\s+/)) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (g.measureText(longer).width <= width || !lines.at(-1)) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  if (lines.length <= most) return lines;
  let last = lines[most - 1];
  while (last && g.measureText(`${last}…`).width > width) last = last.slice(0, -1);
  return [...lines.slice(0, most - 1), `${last.trimEnd()}…`];
}

const COVERS = Object.values(PAINT).map((c) => `#${c.getHexString()}`);

/** A closed book, its title on the cover and again on the spine. */
function book(g: CanvasRenderingContext2D, work: Media) {
  g.clearRect(0, 0, WIDE, HIGH);
  const colour = COVERS[Math.floor(chance(work.id, 1) * COVERS.length)];
  const title = work.title.split(':')[0];
  box(g, 118, 24, 292, 398, work.id, '#fffaf0');
  box(g, 106, 18, 292, 392, `${work.id}b`, colour);
  g.fillStyle = '#1c182655';
  g.fillRect(110, 24, 46, 380);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = PAPER;
  g.save();
  g.translate(134, 214);
  g.rotate(-Math.PI / 2);
  g.font = '400 27px "Londrina Solid"';
  g.fillText(wrap(g, title, 350, 1)[0], 0, 0);
  g.restore();
  let size = 48;
  let lines: string[];
  do {
    g.font = `400 ${size}px "Londrina Solid"`;
    lines = wrap(g, title, 212, 9);
    size -= 4;
  } while (size > 22 && (lines.length * size * 1.12 > 330 || lines.some((l) => g.measureText(l).width > 216)));
  g.lineWidth = 7;
  g.strokeStyle = INK;
  lines.forEach((l, i) => {
    const y = 214 + (i - (lines.length - 1) / 2) * (size + 4) * 1.08;
    g.strokeText(l, 276, y);
    g.fillText(l, 276, y);
  });
}

/** A television with its picture, a microphone or a page, over a strip of paper with the title. */
function card(g: CanvasRenderingContext2D, work: Media, kind: Kind, picture: HTMLImageElement | null, sheet: Atlas & { cells: Map<string, number>; sheet: HTMLCanvasElement }) {
  g.clearRect(0, 0, WIDE, HIGH);
  if (kind === '_tv') {
    for (const [width, colour] of [[20, PAPER], [7, INK]] as const) {
      g.beginPath();
      g.moveTo(196, 14);
      g.lineTo(250, 58);
      g.lineTo(322, 10);
      g.lineWidth = width;
      g.lineCap = 'round';
      g.strokeStyle = colour;
      g.stroke();
    }
    box(g, 38, 52, 436, 268, work.id, '#a8501f');
    g.fillStyle = '#2a2440';
    g.fillRect(60, 72, 392, 226);
    if (picture) g.drawImage(picture, 60, 74, 392, 220.5);
    g.lineWidth = 6;
    g.strokeStyle = INK;
    g.strokeRect(60, 74, 392, 220.5);
  } else {
    const size = sheet.texture.image.width / sheet.columns;
    const cell = sheet.cells.get(kind) ?? 0;
    g.drawImage(sheet.sheet, (cell % sheet.columns) * size, Math.floor(cell / sheet.columns) * size, size, size, 106, 14, 300, 300);
  }
  box(g, 22, 324, 468, 104, `${work.id}t`, PAPER, 5);
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '400 36px "Patrick Hand"';
  const lines = wrap(g, work.title, 440, 2);
  lines.forEach((l, i) => g.fillText(l, 256, 378 + (i - (lines.length - 1) / 2) * 41));
}

const cardMaterial = () =>
  new ShaderMaterial({
    side: DoubleSide,
    alphaToCoverage: true,
    uniforms: { uMap: { value: null } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(uMap, vUv);
        float a = clamp((c.a - .5) / max(fwidth(c.a), .0001) + .5, 0., 1.);
        if (a < .02) discard;
        gl_FragColor = vec4(min(c.rgb, vec3(.93)), a);
        #include <colorspace_fragment>
      }`,
  });
