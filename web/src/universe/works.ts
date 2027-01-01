/** What someone made, floating beside them: books, small televisions, microphones and loose pages. */
import { CanvasTexture, DoubleSide, Group, Mesh, PerspectiveCamera, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Vector3 } from 'three';
import type { Dataset, Media } from '../lib/data';
import { onSubstack, spoken, watchFirst } from '../lib/topics';
import type { Atlas } from './atlas';
import type { Figure } from './figures';
import { chance, PAINT } from './look';

export const TITLED = 8;
const WIDE = 512;
const HIGH = 512;
/** Drawn at twice the size, so that titles stay sharp on fine screens. */
const FINE = 2;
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
  const shelf = all.filter((m) => m.type === 'book');
  const books = [...shelf.filter((m) => m.pick), ...shelf.filter((m) => !m.pick).slice(0, 3)];
  const first = all.filter((m) => !books.includes(m)).slice(0, TITLED - books.length);
  const titled = [...first, ...books].sort((a, b) => on(b) - on(a) || all.indexOf(a) - all.indexOf(b));
  return [...titled, ...all.filter((m) => !titled.includes(m))];
}

interface Item {
  work: Media;
  mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  /** 0 to 1 while pointed at. */
  grown: number;
  /** Where it is on the screen: middle and half the size. */
  box: { x: number; y: number; rx: number; ry: number };
}

interface Showing {
  owner: Figure;
  works: Media[];
}

const quad = new PlaneGeometry(WIDE / HIGH, 1);
/** Beside someone, left and right of the body: how far out and how far up. The space over the head is for words. */
const SPOTS = [[-2.08, 2.3], [2.08, 2.3], [-2.08, 0.35], [2.08, 0.35], [-4.06, 2.15], [4.06, 2.15], [-4.06, 0.2], [4.06, 0.2]] as const;
/** On a narrow screen: fewer, so that they can be as large, beside the head and above the card. */
const NARROW_SPOTS = [[-1.95, 2.75], [1.95, 2.75], [-1.95, 1.1], [1.95, 1.1]] as const;
export const TITLED_NARROW = NARROW_SPOTS.length;
/** From further away than this, works are drawn larger, so that they can be read. */
const NEAR = 13;

export class Works {
  readonly group = new Group();
  pointed: Media | null = null;
  private items: Item[] = [];
  private now: Showing | null = null;
  private next: Showing | null = null;
  private seen = 0;

  constructor(private sheet: Atlas & { cells: Map<string, number>; sheet: HTMLCanvasElement }) {}

  /** Whose works are out, or about to be. */
  get owner(): string | null {
    return this.next?.owner.person.id ?? null;
  }

  /** Let these works appear beside someone, once those already out have faded; null for none. */
  show(owner: Figure | null, works: Media[]) {
    this.next = owner && works.length ? { owner, works } : null;
  }

  private build() {
    for (const { mesh } of this.items) {
      mesh.removeFromParent();
      mesh.material.uniforms.uMap.value?.dispose();
      mesh.material.dispose();
    }
    this.now = this.next;
    this.pointed = null;
    this.items = (this.now?.works ?? []).map((work) => {
      const mesh = new Mesh(quad, cardMaterial());
      mesh.renderOrder = 4;
      this.group.add(mesh);
      this.paint(work, mesh.material);
      return { work, mesh, grown: 0, box: { x: 0, y: 0, rx: 0, ry: 0 } };
    });
  }

  update(now: number, dt: number, camera: PerspectiveCamera, viewport: { width: number; height: number }, still: boolean) {
    // They wait until their maker has landed, and leave faster than they come.
    if (this.now !== this.next) this.seen = still ? 0 : Math.max(0, this.seen - dt / 0.25);
    else if (this.now && !this.now.owner.trip) this.seen = still ? 1 : Math.min(1, this.seen + dt / 1.1);
    if (this.now !== this.next && this.seen === 0) this.build();
    if (!this.now) return;
    const { owner } = this.now;
    const narrow = viewport.width < 720;
    const away = owner.at.distanceTo(camera.position);
    // A squarer window has less room beside the person.
    const fit = narrow ? 1 : Math.min(1, Math.max(0.75, viewport.width / viewport.height / 1.6));
    const k = Math.max(1, (away / NEAR) * (narrow ? 0.62 : 0.8)) * fit;
    const spots = narrow ? NARROW_SPOTS : SPOTS;
    const perUnit = viewport.height / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const v = owner.at.clone().project(camera);
    // Near an edge of the picture all of them keep to the other side.
    const edge = (5 * k * perUnit) / away / (viewport.width / 2);
    const side = narrow || this.items.length > 4 ? 0 : v.x - edge < -1 ? 1 : v.x + edge > 1 ? -1 : 0;
    this.items.forEach((item, i) => {
      const [x, y] = side ? [side * (i % 2 ? 4.06 : 2.08), SPOTS[i][1]] : spots[i % spots.length];
      const e = Math.min(1, Math.max(0, this.seen * 1.7 - i * 0.09));
      const shown = e * e * (3 - 2 * e);
      item.grown += ((item.work === this.pointed ? 1 : 0) - item.grown) * (1 - Math.exp(-dt * 8));
      const size = (narrow ? 1.58 : 1.9) * k * (1 + item.grown * 0.18);
      const bob = still ? 0 : Math.sin(now * 0.7 + i * 1.9) * 0.035;
      item.mesh.position.copy(owner.at)
        .addScaledVector(right, x * k)
        .addScaledVector(up, (y + bob - (1 - shown) * 0.12) * k);
      item.mesh.scale.setScalar(size);
      item.mesh.quaternion.copy(camera.quaternion);
      item.mesh.rotateZ((chance(item.work.id, 3) - 0.5) * 0.12 * (1 - item.grown));
      item.mesh.material.uniforms.uShown.value = shown;
      const depth = item.mesh.position.distanceTo(camera.position);
      v.copy(item.mesh.position).project(camera);
      Object.assign(item.box, { x: (v.x * 0.5 + 0.5) * viewport.width, y: (0.5 - v.y * 0.5) * viewport.height, rx: ((size * WIDE) / HIGH / 2 / depth) * perUnit * 0.9, ry: (size / 2 / depth) * perUnit * 0.94 });
    });
  }

  /** The work under a point on the screen. */
  pick(x: number, y: number): Media | null {
    if (this.seen < 0.6) return null;
    return this.items.find(({ box }) => Math.abs(x - box.x) < box.rx && Math.abs(y - box.y) < box.ry)?.work ?? null;
  }

  /** The works on the screen, as left, right, top and bottom. */
  get boxes(): [number, number, number, number][] {
    return this.seen < 0.1 ? [] : this.items.map(({ box: { x, y, rx, ry } }) => [x - rx, x + rx, y - ry, y + ry]);
  }

  private paint(work: Media, material: ShaderMaterial) {
    const el = document.createElement('canvas');
    [el.width, el.height] = [WIDE * FINE, HIGH * FINE];
    const g = el.getContext('2d')!;
    g.scale(FINE, FINE);
    const kind = kindOf(work);
    const draw = (picture: HTMLImageElement | null) => (kind === '_book' ? book(g, work) : card(g, work, kind, picture, this.sheet));
    const texture = new CanvasTexture(el);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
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
    if (onSubstack(work)) {
      // A paper band around the page, in Substack's orange.
      g.save();
      g.translate(256, 176);
      g.rotate(-0.07);
      box(g, -142, -40, 284, 80, `${work.id}s`, '#ff6719', 5);
      g.fillStyle = INK;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '400 62px "Londrina Solid"';
      g.fillText('Substack', 0, 3);
      g.restore();
    }
  }
  box(g, 16, 324, 480, 172, `${work.id}t`, PAPER, 5);
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '400 56px "Patrick Hand"';
  const lines = wrap(g, work.title, 456, 3);
  // The pen is thin: an outline in the same ink keeps it from going faint when the card is small.
  g.lineWidth = 2.6;
  g.lineJoin = 'round';
  g.strokeStyle = INK;
  lines.forEach((l, i) => {
    const y = 412 + (i - (lines.length - 1) / 2) * 53;
    g.strokeText(l, 256, y);
    g.fillText(l, 256, y);
  });
}

const cardMaterial = () =>
  new ShaderMaterial({
    side: DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { uMap: { value: null }, uShown: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform float uShown; varying vec2 vUv;
      void main() {
        // A finer mipmap than usual: the usual one blurs the titles.
        vec4 c = texture2D(uMap, vUv, -.8);
        float a = clamp((c.a - .5) / max(fwidth(c.a), .0001) + .5, 0., 1.);
        if (a < .02) discard;
        gl_FragColor = vec4(min(c.rgb, vec3(.93)), a * uShown);
        #include <colorspace_fragment>
      }`,
  });
