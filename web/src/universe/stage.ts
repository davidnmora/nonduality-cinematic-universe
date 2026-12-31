/** Assemble!: a stage like a layered cake. Those who dwell on a theme land on it, closest first; the rest have tea around it. */
import { AdditiveBlending, CylinderGeometry, DoubleSide, Group, LatheGeometry, MathUtils, Mesh, ShaderMaterial, Vector2, Vector3 } from 'three';
import type { Dataset, Quote, Theme } from '../lib/data';
import { share, table, type Row } from '../lib/topics';
import { settle, type Arrangement } from './arrangement';
import { cutout, discard, plate, tint } from './cutout';
import { chance, clock, GOLD, PAINT, PAPER } from './look';

const LOW = -5;
/** Radius and height of every layer, from the top down. */
const TIERS = [[1.5, 5.6], [4.7, 4.3], [8.4, 2.9], [12.4, 1.5]] as const;
const OUTER = 27;
/** How many stand on each layer, how far out, and how far round to the sides. */
const RINGS = [[1, 0, 0], [6, 3.3, 2.1], [10, 6.8, 1.85], [14, 10.7, 1.7]] as const;
const ROOM = RINGS.reduce((n, [count]) => n + count, 0);

export interface QuoteTheme {
  quote: string;
  themes: string[];
}

/** Why someone is on the stage. */
export interface Claim {
  person: string;
  /** Tagged works on the theme, of all their tagged works; null for those with too few works to go by. */
  works: { on: number; of: number } | null;
  /** Lines on file about the theme. */
  lines: number;
}

/** Who dwells on a theme, closest first: by the share of their works, then, for those with few works on file, by their quotes. */
export class Dwellers {
  private rows: Map<string, Row>;
  private lines = new Map<string, Map<string, number>>();
  private major: Set<string>;

  constructor(data: Dataset, banter: Quote[], tags: QuoteTheme[]) {
    this.rows = new Map(table(data.media).map((r) => [r.person, r]));
    this.major = new Set(data.people.filter((p) => p.major).map((p) => p.id));
    const speaker = new Map([...data.quotes, ...banter].map((q) => [q.id, q.person]));
    for (const { quote, themes } of tags) {
      const who = speaker.get(quote);
      if (!who) continue;
      for (const t of themes) {
        const count = this.lines.get(t) ?? new Map<string, number>();
        this.lines.set(t, count.set(who, (count.get(who) ?? 0) + 1));
      }
    }
  }

  claim(person: string, theme: string): Claim {
    const row = this.rows.get(person);
    return { person, works: row ? { on: row.counts.get(theme) ?? 0, of: row.works } : null, lines: this.lines.get(theme)?.get(person) ?? 0 };
  }

  on(theme: string): Claim[] {
    const working = [...this.rows.values()]
      .filter((r) => (r.counts.get(theme) ?? 0) >= 2)
      .sort((a, b) => share(b, theme) - share(a, theme))
      .slice(0, 17);
    const quoted = [...(this.lines.get(theme) ?? [])]
      .filter(([id]) => !this.rows.has(id))
      .sort(([a, n], [b, m]) => m - n || Number(this.major.has(b)) - Number(this.major.has(a)) || chance(a) - chance(b));
    return [...working.map((r) => r.person), ...quoted.map(([id]) => id)].slice(0, ROOM).map((id) => this.claim(id, theme));
  }
}

export class Stage {
  private group = new Group();
  private sign: Mesh | null = null;
  private beam: Mesh;
  private places: Map<string, Vector3>;
  private tea: Map<string, { tea: true }>;
  private round = 0;
  private shown = 0;

  constructor(data: Dataset, private dwellers: Dwellers, strength: number) {
    this.beam = shaft(strength);
    const profile = [[0.001, TIERS[0][1]], ...TIERS.flatMap(([r, y], i) => [[r, y], [r + 0.12, TIERS[i + 1]?.[1] ?? 0]]), [OUTER, 0]].map(([r, y]) => new Vector2(r, y));
    const layers = tint(new LatheGeometry(profile.toReversed(), 64), (v) => {
      const r = Math.hypot(v.x, v.z);
      if (r > TIERS[3][0] + 0.3) return PAINT.open.clone().lerp(PAPER, 0.16);
      return v.y > TIERS[1][1] + 0.05 ? GOLD : v.y > TIERS[2][1] + 0.05 ? PAINT.advaita.clone().lerp(PAPER, 0.5) : v.y > TIERS[3][1] + 0.05 ? PAPER.clone().multiplyScalar(0.92) : PAINT.modern.clone().lerp(PAPER, 0.5);
    }, 0);
    const under = tint(new CylinderGeometry(OUTER, OUTER * 0.86, 1.1, 64, 1).translate(0, -0.62, 0), PAINT.open.clone().multiplyScalar(0.7), 1);
    this.group.add(cutout([layers, under]), this.beam);
    this.group.position.y = LOW;

    // Everyone has a place of their own for tea: out of the way at the front, and not hidden behind the stage.
    const spots = data.people.map((p) => {
      const side = chance(p.id, 41) < 0.5 ? -1 : 1;
      const angle = side * MathUtils.lerp(0.62, 2.35, chance(p.id, 42));
      const r = MathUtils.lerp(TIERS[3][0] + 2, OUTER - 1.6, Math.sqrt(chance(p.id, 43)));
      return { x: Math.sin(angle) * r, z: Math.cos(angle) * r, gap: p.major ? 2.75 : 2.25 };
    });
    settle(spots, (s) => {
      const side = s.x < 0 ? -1 : 1;
      const r = MathUtils.clamp(Math.hypot(s.x, s.z), TIERS[3][0] + 1.4, OUTER - 1.3);
      const angle = side * MathUtils.clamp(Math.abs(Math.atan2(s.x, s.z)), 0.55, 2.45);
      [s.x, s.z] = [Math.sin(angle) * r, Math.cos(angle) * r];
    });
    this.places = new Map(data.people.map((p, i) => [p.id, new Vector3(spots[i].x, LOW, spots[i].z)]));
    this.tea = new Map(data.people.map((p) => [p.id, { tea: true }]));
  }

  arrange(theme: Theme | null): Arrangement {
    const at = new Map(this.places);
    const manner = new Map<string, { tea?: boolean }>(this.tea);
    const cast = theme ? this.dwellers.on(theme.id) : [];
    let taken = 0;
    RINGS.forEach(([count, r, reach], ring) => {
      const members = cast.slice(taken, taken + count);
      taken += count;
      members.forEach(({ person }, i) => {
        // The closest to the front, the next ones to either side. An even number leaves the front free, so that the one above is seen.
        const step = Math.min((2 * reach) / Math.max(1, count - 1), 2.9 / Math.max(1, r));
        const even = members.length % 2 === 0;
        const place = even ? (Math.floor(i / 2) + 0.5) * (i % 2 ? -1 : 1) : Math.ceil(i / 2) * (i % 2 ? 1 : -1);
        const angle = place * step;
        at.set(person, new Vector3(Math.sin(angle) * r, LOW + TIERS[ring][1], Math.cos(angle) * r));
        manner.delete(person);
      });
    });
    void this.letter(theme?.name ?? 'Pick a theme');
    this.beam.visible = cast.length > 0;
    return {
      at,
      manner,
      scenery: {
        group: this.group,
        show: (t) => {
          this.shown = t;
          const e = 1 - (1 - t) ** 3;
          this.group.scale.setScalar(Math.max(0.001, e));
          this.group.position.y = LOW - (1 - e) * 26;
        },
      },
      view: { target: new Vector3(0, -1.6, 0), wide: 34, high: 16.5, rise: 0.4 },
      bounds: { low: new Vector3(-28, -8, -26), high: new Vector3(28, 14, 28), far: 125 },
    };
  }

  private async letter(text: string) {
    const round = ++this.round;
    const sign = await plate(text, GOLD, 3.4, [14, 26]);
    if (round !== this.round) return discard(sign);
    if (this.sign) discard(this.sign);
    sign.position.set(0, 13.2, -6);
    this.sign = sign;
    this.group.add(sign);
  }
}

/** Light falling on whoever stands at the top. */
export function shaft(strength: number) {
  const mesh = new Mesh(
    new CylinderGeometry(0.7, 2.4, 22, 40, 1, true).translate(0, TIERS[0][1] + 11, 0),
    new ShaderMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { ...clock, uStrength: { value: strength } },
      vertexShader: 'varying vec2 vUv; varying float vFace; void main() { vUv = uv; vFace = abs(normalize(normalMatrix * normal).z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying float vFace; uniform float uTime, uStrength;
        void main() {
          float rays = .75 + .25 * sin(vUv.x * 75. + uTime * .4) * sin(vUv.x * 31. - uTime * .7);
          gl_FragColor = vec4(vec3(1., .78, .42) * vFace * vFace * rays * uStrength * .16 * smoothstep(0., .08, vUv.y) * (1. - vUv.y * .8), 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.renderOrder = 3;
  return mesh;
}
