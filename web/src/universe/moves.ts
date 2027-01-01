/** What people do when they are not flying: a dozen or two small acts, and who does which. */
import { blend, J, POSES, stride, SIZE, type Pose } from './poses';

/** What an act changes besides the pose. */
export interface Effects {
  /** Off the ground, and to the picture's right. */
  lift: number;
  shift: number;
  /** The head: extra tilt, and its size. */
  tilt: number;
  head: number;
  /** 1 facing us, -1 facing away, 0 edge on. */
  spin: number;
  /** How much of the person is there. */
  body: number;
  /** What they carry: its size, tilt and place, or something else in its stead. */
  prop: { size: number; tilt: number; x: number; y: number; cell: string | null };
}

export const plain = (): Effects => ({ lift: 0, shift: 0, tilt: 0, head: 1, spin: 1, body: 1, prop: { size: 1, tilt: 0, x: 0, y: 0, cell: null } });

export function reset(fx: Effects) {
  Object.assign(fx, { lift: 0, shift: 0, tilt: 0, head: 1, spin: 1, body: 1 });
  Object.assign(fx.prop, { size: 1, tilt: 0, x: 0, y: 0, cell: null });
}

interface Move {
  seconds: number;
  /** `u` runs from 0 to 1 and `t` in seconds; `on` is 1 in the middle and eases in and out. */
  act(u: number, t: number, on: number, pose: Pose, fx: Effects): void;
}

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (t: number) => Math.min(1, Math.max(0, t));
/** From 0 to 1 between two moments. */
const during = (u: number, a: number, b: number) => ease(clamp((u - a) / (b - a)));
/** Up and down again between two moments. */
const bump = (u: number, a: number, b: number) => (u <= a || u >= b ? 0 : Math.sin(((u - a) / (b - a)) * Math.PI));
const to = (pose: Pose, joint: number, x: number, y: number, k: number) => {
  pose[joint] += (x - pose[joint]) * k;
  pose[joint + 1] += (y - pose[joint + 1]) * k;
};
const nudge = (pose: Pose, joint: number, x: number, y: number) => {
  pose[joint] += x;
  pose[joint + 1] += y;
};
/** Bring the right hand somewhere, measured from the neck so that it works sitting and standing. */
const reach = (pose: Pose, x: number, y: number, k: number) => {
  const [nx, ny] = [pose[J.neck], pose[J.neck + 1]];
  to(pose, J.handR, nx + x, ny + y, k);
  to(pose, J.elbowR, nx + Math.max(0.3, x * 0.5 + 0.28), ny + Math.min(-0.12, y * 0.5 - 0.22), k);
};
const reachLeft = (pose: Pose, x: number, y: number, k: number) => {
  const [nx, ny] = [pose[J.neck], pose[J.neck + 1]];
  to(pose, J.handL, nx + x, ny + y, k);
  to(pose, J.elbowL, nx + Math.min(-0.3, x * 0.5 - 0.28), ny + Math.min(-0.12, y * 0.5 - 0.22), k);
};
const scratch = new Float32Array(SIZE);
const steps = new Float32Array(SIZE);
const shiver = (pose: Pose, t: number, k: number) => {
  for (let j = 0; j < J.kneeL; j += 2) nudge(pose, j, Math.sin(t * 47 + j * 2.1) * 0.03 * k, Math.sin(t * 53 + j * 1.3) * 0.018 * k);
};
const giggle = (pose: Pose, t: number, k: number, fx: Effects) => {
  const h = Math.abs(Math.sin(t * 11)) * k;
  nudge(pose, J.neck, 0, -0.05 * h);
  for (const j of [J.elbowL, J.elbowR, J.handL, J.handR]) nudge(pose, j, 0, 0.05 * h);
  fx.tilt += (0.22 + Math.sin(t * 5.5) * 0.12) * k;
};

const MOVES = {
  /** Three bites, and then it grows back. */
  eat: { seconds: 6, act(u, _t, _on, pose, fx) {
    for (const i of [0, 1, 2]) reach(pose, 0.12, 0.16, bump(u, i * 0.25, i * 0.25 + 0.25) ** 0.6);
    const left = 1 - 0.3 * (during(u, 0.1, 0.13) + during(u, 0.35, 0.38) + during(u, 0.6, 0.63));
    const back = during(u, 0.82, 0.94);
    fx.prop.size = left + (1 - left) * back + bump(u, 0.88, 1) * 0.25;
  } },
  drink: { seconds: 3.4, act(u, _t, _on, pose, fx) {
    const k = during(u, 0.05, 0.3) - during(u, 0.7, 0.95);
    reach(pose, 0.14, 0.12, k);
    fx.prop.tilt = 0.55 * bump(u, 0.25, 0.75);
    fx.tilt = 0.2 * bump(u, 0.25, 0.75);
  } },
  laugh: { seconds: 3, act: (_u, t, on, pose, fx) => giggle(pose, t, on, fx) },
  bow: { seconds: 5, act(u, t, _on, pose, fx) {
    const k = during(u, 0, 0.18) - during(u, 0.4, 0.5);
    nudge(pose, J.neck, -0.42 * k, -0.4 * k);
    for (const j of [J.elbowL, J.handL]) nudge(pose, j, -0.1 * k, -0.25 * k);
    fx.tilt = 1.1 * k;
    giggle(pose, t, during(u, 0.5, 0.6) - during(u, 0.9, 1), fx);
  } },
  whirl: { seconds: 6, act(u, _t, on, pose, fx) {
    reach(pose, 0.62, 0.42, on);
    reachLeft(pose, -0.66, -0.12, on);
    fx.tilt = 0.3 * on;
    fx.spin = Math.cos(ease(u) * Math.PI * 14);
  } },
  tremble: { seconds: 3.6, act(_u, t, on, pose, fx) {
    shiver(pose, t, on * 1.5);
    fx.prop.x = Math.sin(t * 41) * 0.03 * on;
  } },
  dance: { seconds: 5, act(_u, t, on, pose, fx) {
    const s = Math.sin(t * 6.5);
    nudge(pose, J.hip, 0.12 * s * on, 0);
    nudge(pose, J.neck, -0.06 * s * on, Math.abs(s) * 0.04 * on);
    reach(pose, 0.5, 0.15 + 0.4 * s, on);
    reachLeft(pose, -0.5, 0.15 - 0.4 * s, on);
    fx.tilt = 0.25 * s * on;
    fx.lift = Math.abs(Math.cos(t * 6.5)) * 0.1 * on;
  } },
  nap: { seconds: 6, act(_u, t, on, pose, fx) {
    nudge(pose, J.neck, 0.06 * on, (-0.12 + Math.sin(t * 2) * 0.03) * on);
    fx.tilt = -0.65 * on;
  } },
  vanish: { seconds: 4, act: (u, _t, _on, _pose, fx) => { fx.body = 1 - during(u, 0.1, 0.16) + during(u, 0.8, 0.86); } },
  /** Up without meaning to, and pulled back down. */
  levitate: { seconds: 6.5, act(u, t, on, pose, fx) {
    const up = during(u, 0, 0.55) * (1 - during(u, 0.84, 0.92));
    fx.lift = up * 1.1 + Math.sin(t * 2.4) * 0.06 * up;
    reach(pose, 0.5, -0.02, on * 0.7);
    reachLeft(pose, -0.5, -0.02, on * 0.7);
    for (const j of [J.footL, J.footR]) nudge(pose, j, 0, -0.1 * up);
    fx.tilt = 0.3 * bump(u, 0.45, 0.9);
  } },
  swing: { seconds: 4, act(_u, t, on, pose, fx) {
    const s = Math.sin(t * 5);
    reach(pose, 0.34 + 0.2 * s, -0.32, on);
    reachLeft(pose, 0.1 + 0.2 * s, -0.42, on);
    fx.prop.tilt = 0.35 * s * on;
  } },
  toss: { seconds: 3, act(u, _t, on, pose, fx) {
    const v = clamp((u - 0.25) / 0.5);
    fx.prop.y = 4 * v * (1 - v) * 1.15;
    fx.prop.tilt = v * Math.PI * 4;
    reach(pose, 0.42, -0.14 + 0.16 * bump(u, 0.15, 0.4) - 0.14 * bump(u, 0.7, 0.9), on);
    fx.tilt = 0.25 * bump(u, 0.25, 0.75);
  } },
  /** Falls off, and is not picked up for a while. */
  drop: { seconds: 5.5, act(u, _t, _on, pose, fx) {
    const fall = clamp((u - 0.12) / 0.16) ** 2;
    fx.prop.y = -(pose[J.handR + 1] - 0.12) * fall;
    fx.prop.x = 0.18 * fall;
    fx.prop.tilt = -1.35 * fall;
    if (u > 0.82) Object.assign(fx.prop, { size: during(u, 0.86, 0.96), y: 0, x: 0, tilt: 0 });
    else fx.prop.size = 1 - during(u, 0.76, 0.82);
    const shrug = bump(u, 0.34, 0.66) ** 0.5;
    reach(pose, 0.52, -0.02, shrug);
    reachLeft(pose, -0.52, -0.02, shrug);
    fx.tilt = 0.25 * shrug;
  } },
  shout: { seconds: 2.4, act(u, t, _on, pose, fx) {
    const k = during(u, 0.2, 0.28) - during(u, 0.7, 0.9);
    fx.head = 1 - 0.1 * bump(u, 0, 0.22) + 0.35 * k;
    reach(pose, 0.55, 0.45, k);
    reachLeft(pose, -0.55, 0.45, k);
    shiver(pose, t, k);
  } },
  point: { seconds: 3.2, act(_u, t, on, pose) {
    reachLeft(pose, -0.72, 0.2 + Math.sin(t * 6) * 0.04, on);
  } },
  /** Leaves, thinks better of it, comes back. */
  leave: { seconds: 9, act(u, t, _on, pose, fx) {
    const x = during(u, 0, 0.36) - during(u, 0.6, 0.96);
    fx.shift = -2.1 * x;
    const going = Math.min(1, bump(u, 0, 0.36) * 3 + bump(u, 0.6, 0.96) * 3);
    scratch.set(pose);
    blend(pose, scratch, stride(steps, t * 6.5), going);
  } },
  salute: { seconds: 2.8, act(_u, _t, on, pose) { reachLeft(pose, -0.26, 0.42, on); } },
  clap: { seconds: 2, act(u, _t, on, pose) {
    const open = 0.32 * (1 - bump(u, 0.3, 0.62) ** 0.3);
    reach(pose, 0.05 + open, -0.12, on);
    reachLeft(pose, -0.05 - open, -0.12, on);
  } },
  peek: { seconds: 4.4, act(u, _t, _on, pose, fx) {
    const x = bump(u, 0.02, 0.45) - bump(u, 0.5, 0.95);
    nudge(pose, J.neck, 0.4 * x, -0.06 * Math.abs(x));
    fx.tilt = -0.45 * x;
  } },
  show: { seconds: 3.2, act(_u, t, on, pose, fx) {
    reach(pose, 0.5, 0.5, on);
    fx.prop.size = 1 + 0.25 * on;
    fx.prop.tilt = Math.sin(t * 7) * 0.1 * on;
  } },
  /** Looks left, looks right, slips one in, and then Boo. */
  sneak: { seconds: 6, act(u, _t, on, pose, fx) {
    fx.tilt = 0.4 * bump(u, 0, 0.2) - 0.4 * bump(u, 0.2, 0.4);
    reachLeft(pose, 0.38, -0.2, during(u, 0.36, 0.46) - during(u, 0.56, 0.62));
    const boo = during(u, 0.7, 0.75) - during(u, 0.92, 1);
    scratch.set(pose);
    blend(pose, scratch, POSES.leap, boo * on);
    fx.lift = 0.35 * bump(u, 0.7, 0.86);
    fx.head = 1 + 0.22 * boo;
  } },
  /** For the one who faces the wall: a look over the shoulder. */
  turn: { seconds: 4, act(u, _t, _on, _pose, fx) { fx.spin = -Math.cos((during(u, 0, 0.18) - during(u, 0.8, 1)) * Math.PI); } },
  butterfly: { seconds: 6, act(u, t, _on, _pose, fx) {
    const k = during(u, 0.05, 0.12) - during(u, 0.88, 0.95);
    fx.body = 1 - k;
    if (k < 0.5) return void (fx.prop.size = 1 - 2 * k);
    fx.prop.cell = '_butterfly';
    fx.prop.size = (k - 0.5) * 2 * (0.86 + 0.14 * Math.sin(t * 17));
    fx.prop.x = Math.sin(t * 1.9) * 0.5;
    fx.prop.y = 0.2 + Math.sin(t * 3.1) * 0.2;
    fx.prop.tilt = Math.sin(t * 2.3) * 0.25;
  } },
  pour: { seconds: 5, act(u, t, _on, pose, fx) {
    const up = during(u, 0, 0.2) - during(u, 0.5, 0.65);
    reach(pose, 0.42, 0.72, up);
    fx.prop.tilt = 2.3 * (during(u, 0.2, 0.32) - during(u, 0.48, 0.6));
    shiver(pose, t, 1.5 * (during(u, 0.28, 0.34) - during(u, 0.8, 1)));
  } },
  tap: { seconds: 3, act(_u, t, on, pose, fx) {
    const beat = Math.max(0, Math.sin(t * 9)) * on;
    reachLeft(pose, 0.3, -0.12 - beat * 0.12, on);
    fx.tilt = -0.18 * on;
  } },
  shrug: { seconds: 2.8, act(_u, _t, on, pose, fx) {
    reach(pose, 0.52, 0, on);
    reachLeft(pose, -0.52, 0, on);
    nudge(pose, J.neck, 0, -0.05 * on);
    fx.tilt = 0.28 * on;
  } },
  bounce: { seconds: 3.2, act(_u, t, on, pose, fx) {
    fx.lift = Math.abs(Math.sin(t * 5.2)) * 0.55 * on;
    scratch.set(pose);
    blend(pose, scratch, POSES.leap, fx.lift * 1.2);
  } },
  /** It works. */
  nothing: { seconds: 5, act() {} },
} satisfies Record<string, Move>;

type MoveName = keyof typeof MOVES;

const WHO: Partial<Record<MoveName, string>> = {
  eat: 'kat-van-oudheusden pamela-olson vivekananda lisa-cairns ramakrishna arvis-joen-justi',
  drink: 'angelo-dilullo alma-campiani hafez tulku-urgyen marpa satish-kumar mooji milarepa',
  laugh: 'ajahn-brahm alan-watts eshwar gangaji donald-hoffman mingyur-rinpoche',
  bow: 'adyashanti huineng',
  whirl: 'rumi',
  tremble: 'christina-guimond lisette-larkins taizan-maezumi',
  dance: 'zubin-damania violet-synergy tim-cliss jill-bolte-taylor',
  nap: 'longchenpa robert-adams chogyam-trungpa rupert-spira',
  vanish: 'ajahn-mun shams-tabrizi',
  levitate: 'teresa-of-avila padmasambhava siddharameshwar-maharaj sri-vasudeva',
  swing: 'joan-tollifson philip-kapleau mira-funk tony-parsons papaji',
  toss: 'wayne-liquorman sailor-bob-adamson yasutani-hakuun eli-jaxon-bear carl-jung swami-sarvapriyananda',
  drop: 'suzanne-chang jakusho-kwong nagarjuna',
  shout: 'linji seung-sahn hakuin meister-eckhart',
  point: 'nisargadatta-maharaj buddhadasa atmananda-krishna-menon jim-newman',
  leave: 'jiddu-krishnamurti bernadette-roberts ramana-maharshi',
  salute: 'daniel-ingram bhausaheb-maharaj',
  clap: 'geshe-dorji-damdul shankara',
  peek: 'chris-west maria-schonfeld buddha douglas-harding sam-harris richard-lang thomas-metzinger',
  show: 'erik-ireland ramesh-balsekar jeff-foster dalai-lama dhammarato tilopa shunryu-suzuki shodo-harada karuna michaela-carlin neem-karoli-baba osho rick-archer dogen',
  sneak: 'ram-dass',
  turn: 'bodhidharma',
  butterfly: 'zhuangzi',
  pour: 'shinzen-young harada-daiun',
  tap: 'kogen kevin-schanilec michael-taft mahasi-sayadaw britt-hartley toni-packer kabir josh-putnam byron-katie ryan-burton',
  shrug: 'loch-kelly greg-goode francis-lucille ug-krishnamurti jean-klein pema-chodron naropa',
  bounce: 'raven-rise',
  nothing: 'laozi gaudapada thich-nhat-hanh ajahn-chah eckhart-tolle john-of-the-cross',
};
const BY_PERSON = new Map(Object.entries(WHO).flatMap(([name, who]) => who.split(' ').map((id) => [id, name as MoveName] as const)));

/** Holding up whatever is in the hand. */
export const SHOW: Move = MOVES.show;

export const moveOf = (person: string): Move => MOVES[BY_PERSON.get(person) ?? 'laugh'];

/** Play one act on top of a pose. */
export function perform(move: Move, t: number, pose: Pose, fx: Effects) {
  const u = clamp(t / move.seconds);
  move.act(u, t, Math.min(1, ease(clamp(t / 0.45)), ease(clamp((move.seconds - t) / 0.45))), pose, fx);
}
