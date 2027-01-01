/** The music of the Convergence: drone, choir, organ and bells, made on the spot with Web Audio, and cut to nothing at its height. */

import { GIFT } from './letterbox';

export type Moment = 'question' | 'gathering' | 'offering' | 'strain' | 'silence' | 'descent' | 'ready' | 'theatre' | 'screening' | 'truth' | 'after' | 'off';

/** The seven voices of the offering, D minor from the bottom up, as MIDI notes. */
const CHOIR = [50, 57, 62, 65, 69, 74, 77];
/** The strain: Dm, Bb, F, C and a shining D major with the ninth. Each step reaches higher than the last. */
const STEPS = [
  { at: 0, pedal: 26, organ: [50, 57], choir: [50, 57, 62] },
  { at: 1.1, pedal: 34, organ: [46, 53], choir: [50, 58, 65, 70] },
  { at: 2.1, pedal: 29, organ: [53, 60], choir: [53, 60, 65, 69, 77] },
  { at: 3, pedal: 36, organ: [48, 55], choir: [52, 60, 67, 72, 76, 79] },
  { at: 3.9, pedal: 26, organ: [50, 57, 66], choir: [50, 57, 66, 69, 74, 76, 81, 86] },
];
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** A group of sounds that can be faded out and thrown away together. */
class Part {
  readonly in: GainNode;
  private out: GainNode;
  private live = new Set<AudioScheduledSourceNode>();
  private ended = false;

  constructor(private ctx: BaseAudioContext, to: AudioNode, room?: AudioBuffer, wet = 0, attack = 0, at = 0) {
    this.in = ctx.createGain();
    this.out = ctx.createGain();
    const rise = ctx.createGain();
    if (attack) {
      rise.gain.setValueAtTime(0, at);
      rise.gain.linearRampToValueAtTime(1, at + attack);
    }
    this.in.connect(rise).connect(this.out).connect(to);
    if (room) {
      const reverb = ctx.createConvolver();
      const send = ctx.createGain();
      reverb.buffer = room;
      send.gain.value = wet;
      this.in.connect(send).connect(reverb).connect(rise);
    }
  }

  /** Start a source, and forget it and its own nodes once it is over. */
  play<T extends AudioScheduledSourceNode>(source: T, at: number, until?: number, ...own: AudioNode[]): T {
    this.live.add(source);
    source.onended = () => {
      this.live.delete(source);
      for (const node of [source, ...own]) node.disconnect();
      if (this.ended && !this.live.size) this.out.disconnect();
    };
    source.start(at);
    if (until !== undefined) source.stop(until);
    return source;
  }

  osc(wave: PeriodicWave | OscillatorType, freq: number, at: number, to: AudioNode, level = 1, until?: number) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (wave instanceof PeriodicWave) o.setPeriodicWave(wave);
    else o.type = wave;
    o.frequency.value = freq;
    g.gain.value = level;
    o.connect(g).connect(to);
    return this.play(o, at, until, g);
  }

  /** Play a recording: a strike of a bell at some speed, or a loop. */
  sample(buffer: AudioBuffer, at: number, level = 1, rate = 1, loop = false) {
    const s = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    s.buffer = buffer;
    s.loop = loop;
    s.playbackRate.value = rate;
    g.gain.value = level;
    s.connect(g).connect(this.in);
    return this.play(s, at, undefined, g);
  }

  end(at: number, fade: number) {
    if (this.ended) return;
    this.ended = true;
    this.out.gain.setValueAtTime(1, at);
    this.out.gain.linearRampToValueAtTime(0, at + fade);
    for (const source of this.live) source.stop(at + fade + 0.02);
    // Outlasts them all, so the group is not unplugged before its fade is over.
    this.play(this.ctx.createConstantSource(), at, at + fade + 0.05);
  }
}

/** The first half: the drone stays, and each moment lays its own scene over it. */
interface Dark {
  part: Part;
  drone: Part;
  tone: BiquadFilterNode;
  scene?: Part;
  risen?: boolean;
}

/** Where singers sing into, and the formant that makes them brighter. */
interface Mouth {
  in: GainNode;
  bright: GainNode;
  vibratos: GainNode[];
}

export class Score {
  private ctx?: BaseAudioContext;
  private master!: GainNode;
  private volume!: GainNode;
  private room!: AudioBuffer;
  private waves!: Record<'voice' | 'string' | 'organ', PeriodicWave>;
  private bowl!: AudioBuffer;
  private temple!: AudioBuffer;
  private dark?: Dark;
  private light?: Part;
  private ring?: Part;
  /** What rings on through the white, and into the descent. */
  private echo?: Part;
  private moment: Moment = 'off';

  /** `which` colours the end: 'enlightenment' is a huge ancient book in chains (deep bell), 'self' is a humming golden orb (a beating hum). */
  constructor(private which: 'enlightenment' | 'self', private plan: { lines: number[]; gifts: number[]; whole: number }, context?: BaseAudioContext) {
    try {
      const ctx = context ?? new AudioContext();
      this.master = ctx.createGain();
      this.master.gain.value = 0.56;
      const limiter = ctx.createDynamicsCompressor();
      for (const [param, value] of [[limiter.threshold, -9], [limiter.knee, 6], [limiter.ratio, 20], [limiter.attack, 0.002], [limiter.release, 0.2]] as const) param.value = value;
      // The compressor adds make-up gain of its own; the volume takes it back.
      this.volume = ctx.createGain();
      this.volume.gain.value = 0.84;
      this.master.connect(limiter).connect(this.volume).connect(ctx.destination);
      // A cathedral: five seconds of tail, its hiss taken off.
      let last = 0;
      this.room = buffer(ctx, 5, 2, (t) => (last += 0.35 * (Math.random() * 2 - 1 - last)) * Math.exp(-t * 1.15) * Math.min(1, t * 30));
      const wave = (parts: number[]) => ctx.createPeriodicWave(new Float32Array(parts.length + 1), new Float32Array([0, ...parts]));
      const rolled = (n: number, power: number) => Array.from({ length: n }, (_, i) => (i + 1) ** -power);
      this.waves = { voice: wave(rolled(20, 1.3)), string: wave(rolled(24, 1)), organ: wave([1, 0.5, 0.35, 0.25, 0, 0.14]) };
      // Struck metal: [times the pitch, loudness, seconds of ring]. Near twins beat against each other.
      this.bowl = struck(ctx, [[1, 0.5, 3], [1.006, 0.4, 3], [2.71, 0.2, 2], [2.73, 0.12, 2], [5.1, 0.06, 0.9]]);
      this.temple = struck(ctx, [[0.5, 0.3, 3.5], [1, 0.4, 2.8], [1.19, 0.2, 2], [1.5, 0.12, 1.6], [2, 0.18, 1.4], [2.74, 0.1, 0.9], [3.76, 0.05, 0.6]]);
      this.ctx = ctx;
      this.wake();
    } catch {
      // No sound to be had: the ritual goes on in silence.
    }
  }

  /** Move to a moment. Moments may be skipped or come in any order ('ready' straight from 'gathering' when the visitor skips). `at` is for offline rendering. */
  to(moment: Moment, at?: number): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state === 'closed') return;
    this.wake();
    if (moment === this.moment) return;
    this.moment = moment;
    const t = at ?? ctx.currentTime + 0.01;
    this.ring?.end(t, 0.05);
    this.ring = undefined;
    if (!['descent', 'ready', 'theatre', 'screening'].includes(moment)) {
      this.echo?.end(t, 0.5);
      this.echo = undefined;
    }
    if (moment === 'silence') {
      // The choir stops, and one great bell is left ringing in the cathedral, so that nobody thinks the sound broke.
      this.cut(t, 0.35);
      this.echo = new Part(ctx, this.master, this.room, 1.1);
      for (const [metal, note, level] of [[this.temple, 38, 0.42], [this.temple, 50, 0.2], [this.bowl, 62, 0.16], [this.bowl, 69, 0.1]] as const) this.echo.sample(metal, t, level, hz(note) / 220);
    }
    else if (moment === 'truth') this.cut(t, 0.55);
    else if (moment === 'off') this.cut(t, 0.4);
    else if (moment === 'after') {
      this.cut(t, 0.3);
      this.ring = new Part(ctx, this.master, this.room, 0.5);
      this.ring.sample(this.bowl, t + 0.35, 0.16, hz(81) / 220);
    } else if (['descent', 'ready', 'theatre', 'screening'].includes(moment)) {
      if (this.dark) this.cut(t, 0.8);
      this.light ??= this.heaven(t, moment === 'descent' ? 2 : 0.8);
      // The artefact strikes the screen.
      if (moment === 'screening') this.light.sample(this.temple, t + 2.4, 0.3, hz(50) / 220);
    } else {
      if (this.light || this.dark?.risen) this.cut(t, 0.3);
      const dark = (this.dark ??= this.abyss(t));
      dark.scene?.end(t, 1.2);
      const scene = (dark.scene = new Part(ctx, dark.part.in));
      if (moment === 'question') dark.part.sample(this.temple, t, 0.25, hz(38) / 220);
      else if (moment === 'gathering') {
        dark.tone.frequency.setTargetAtTime(1500, t, 2.5);
        dark.part.sample(this.bowl, t, 0.11, hz(50) / 220);
        scene.sample(this.bowl, t + 3.3, 0.08, hz(57) / 220);
      } else if (moment === 'offering') this.gather(scene, t);
      else this.strain(dark, scene, t);
    }
  }

  /** Short fade, keeps running. */
  mute(on: boolean): void {
    if (this.ctx) this.volume.gain.setTargetAtTime(on ? 0 : 0.84, this.ctx.currentTime, 0.04);
  }

  /** Fade over ~0.4 s, then close the context. */
  dispose(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.cut(ctx.currentTime, 0.4);
    this.ring?.end(ctx.currentTime, 0.4);
    this.echo?.end(ctx.currentTime, 0.4);
    this.ctx = undefined;
    if (ctx instanceof AudioContext) setTimeout(() => void ctx.close().catch(() => {}), 500);
  }

  private wake() {
    const ctx = this.ctx;
    if (ctx && 'close' in ctx && ctx.state === 'suspended') (ctx as AudioContext).resume().catch(() => {});
  }

  private cut(at: number, fade: number) {
    this.dark?.scene?.end(at, fade);
    this.dark?.drone.end(at, fade);
    this.dark?.part.end(at, fade);
    this.light?.end(at, fade);
    this.dark = this.light = undefined;
  }

  private abyss(t: number): Dark {
    const ctx = this.ctx!;
    const part = new Part(ctx, this.master, this.room, 0.6, 1.5, t);
    const drone = new Part(ctx, part.in);
    const tone = this.filter('lowpass', 700, drone.in);
    const shimmer = this.filter('peaking', 900, tone, 5, 9);
    this.wobble(drone, t, 0.07, 450, shimmer.frequency);
    [[38, 0.055], [45, 0.03], [50, 0.021]].forEach(([note, level], i) => {
      const string = ctx.createGain();
      string.connect(shimmer);
      this.wobble(drone, t + i * 1.4, 0.23, 0.3, string.gain);
      for (const cents of [-4, 5]) drone.osc(this.waves.string, hz(note), t, string, level).detune.value = cents;
    });
    drone.osc('sine', hz(26), t, drone.in, 0.037);
    return { part, drone, tone };
  }

  private wobble(part: Part, t: number, rate: number, depth: number, param: AudioParam) {
    const g = this.ctx!.createGain();
    g.gain.value = depth;
    g.connect(param);
    part.osc('sine', rate, t, g);
  }

  /** A soft 'ah': three formants side by side, and a little of the body underneath. */
  private mouth(part: Part, t: number): Mouth {
    const ctx = this.ctx!;
    const into = ctx.createGain();
    const formant = (type: BiquadFilterType, freq: number, q: number, level: number) => {
      const g = ctx.createGain();
      g.gain.value = level;
      g.connect(part.in);
      into.connect(this.filter(type, freq, g, q));
      return g;
    };
    formant('lowpass', 450, 0.7, 0.4);
    formant('bandpass', 700, 4, 1);
    formant('bandpass', 1100, 5, 0.7);
    const vibratos = [4.7, 5, 5.35].map((rate) => {
      const depth = ctx.createGain();
      depth.gain.value = 11;
      part.osc('sine', rate, t, depth);
      return depth;
    });
    return { in: into, bright: formant('bandpass', 2600, 7, 0.25), vibratos };
  }

  /** Two singers on each note, a little apart, sharing the three vibratos of about 5 Hz. */
  private choir(part: Part, mouth: Mouth, notes: number[], t: number, level: number, attack: number, until?: number) {
    notes.forEach((note, i) => {
      const voice = this.swell(mouth.in, t, level, attack, until);
      [-7, 8].forEach((cents, k) => {
        const o = part.osc(this.waves.voice, hz(note), t, voice, 1, until);
        o.detune.value = cents;
        mouth.vibratos[(i + k) % 3].connect(o.detune);
      });
    });
  }

  /** A gain that rises from nothing, and falls back just before `until`. */
  private swell(to: AudioNode, t: number, level: number, attack: number, until?: number) {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    if (until !== undefined) {
      g.gain.setValueAtTime(level, until - 0.3);
      g.gain.linearRampToValueAtTime(0, until);
    }
    g.connect(to);
    return g;
  }

  /** Calm and wide, while quotes are read: a voice for each tradition, a bowl for every line and gift, a heartbeat near the end. */
  private gather(scene: Part, t: number) {
    const mouth = this.mouth(scene, t);
    const { lines, gifts, whole } = this.plan;
    const gap = whole / CHOIR.length;
    CHOIR.forEach((note, i) => this.choir(scene, mouth, [note], t + i * gap, 0.04, Math.min(3, gap)));
    const bowls = [62, 69, 65, 72, 67, 74, 69];
    lines.forEach((at, i) => scene.sample(this.bowl, t + at, 0.075, hz(bowls[i % bowls.length]) / 220));
    // A gift gets a brighter one, as it goes into the light.
    for (const at of gifts) scene.sample(this.bowl, t + at + GIFT - 1.1, 0.06, hz(81) / 220);
    for (let s = (whole * 2) / 3; s < whole + 20; s += 2) {
      const g = this.swell(scene.in, t + s, 0.05, 0.08, t + s + 0.7);
      scene.osc('sine', hz(38), t + s, g, 1, t + s + 0.7);
    }
  }

  /** Organ and choir climb chord by chord, louder and brighter, with bells that crowd together at the top. */
  private strain(dark: Dark, scene: Part, t: number) {
    const top = t + 5.5;
    dark.risen = true;
    dark.drone.end(t, 1.4);
    const mouth = this.mouth(scene, t);
    mouth.bright.gain.setValueAtTime(0.2, t);
    mouth.bright.gain.linearRampToValueAtTime(2, top);
    scene.in.gain.setValueAtTime(1, t);
    scene.in.gain.exponentialRampToValueAtTime(3.5, top);
    STEPS.forEach((step, i) => {
      const from = t + step.at;
      const until = i + 1 < STEPS.length ? t + STEPS[i + 1].at + 0.25 : undefined;
      this.choir(scene, mouth, step.choir, from, 0.04, 0.25, until);
      const pipes = this.swell(scene.in, from, 1, 0.2, until);
      for (const note of step.organ) scene.osc(this.waves.organ, hz(note), from, pipes, 0.032, until);
      scene.osc(this.waves.organ, hz(step.pedal), from, pipes, 0.085, until);
    });
    for (const [at, note, level] of [[0, 50, 0.08], [1.1, 58, 0.09], [2.1, 53, 0.11], [3, 60, 0.12], [3.9, 62, 0.16], [4.5, 69, 0.13], [4.95, 74, 0.13], [5.25, 81, 0.13]]) {
      scene.sample(this.temple, t + at, level, hz(note) / 220);
    }
  }

  private filter(type: BiquadFilterType, freq: number, to: AudioNode, q = 0.7, gain = 0) {
    const f = this.ctx!.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    f.gain.value = gain;
    f.connect(to);
    return f;
  }

  /** The soft light after the silence: a hushed D major choir, high shimmer and bowls, looping for ever. */
  private heaven(t: number, attack: number) {
    const ctx = this.ctx!;
    const part = new Part(ctx, this.master, this.room, 0.65, attack, t);
    part.in.gain.value = 1.5;
    this.choir(part, this.mouth(part, t), [50, 57, 66, 76], t, 0.022, 2);
    [86, 90, 93].forEach((note, i) => {
      const trem = ctx.createGain();
      trem.gain.value = 0.004;
      trem.connect(part.in);
      this.wobble(part, t, 0.23 + i * 0.17, 0.003, trem.gain);
      part.osc('sine', hz(note) + i * 0.4, t, trem);
    });
    // Twelve seconds of bells; what rings past the end wraps round to the start, so the loop has no seam.
    const notes = [[0.3, 69, 0.08], [3.3, 74, 0.055], [6.3, 78, 0.045], [9.3, 76, 0.055]].map((n) => [this.bowl, ...n] as const);
    if (this.which === 'enlightenment') notes.push([this.temple, 0, 38, 0.16]);
    const bells = ctx.createBuffer(1, ctx.sampleRate * 12, ctx.sampleRate);
    const data = bells.getChannelData(0);
    for (const [metal, start, note, level] of notes) {
      const strike = metal.getChannelData(0);
      const rate = hz(note) / 220;
      const from = Math.round(start * ctx.sampleRate);
      for (let i = 0; i * rate < strike.length - 1; i++) {
        const at = i * rate, j = Math.floor(at);
        data[(from + i) % data.length] += (strike[j] + (strike[j + 1] - strike[j]) * (at - j)) * level;
      }
    }
    part.sample(bells, t, 1, 1, true);
    if (this.which === 'self') {
      const hum = this.swell(part.in, t, 1, 3.5);
      for (const [freq, level] of [[136.1, 0.06], [137.4, 0.05], [272.9, 0.012]]) part.osc('sine', freq, t, hum, level);
    }
    return part;
  }
}

/** One blow on a piece of metal at 220 Hz, eight seconds long, to be played faster or slower. */
function struck(ctx: BaseAudioContext, partials: number[][]) {
  const out = ctx.createBuffer(1, ctx.sampleRate * 8, ctx.sampleRate);
  const data = out.getChannelData(0);
  for (const [ratio, share, ring] of partials) {
    const step = (2 * Math.PI * 220 * ratio) / ctx.sampleRate;
    for (let i = 0; i < data.length; i++) {
      const s = i / ctx.sampleRate;
      data[i] += Math.sin(step * i) * share * Math.exp(-s / ring) * Math.min(1, s * 250) * (1 - i / data.length);
    }
  }
  return out;
}

function buffer(ctx: BaseAudioContext, seconds: number, channels: number, sample: (t: number) => number) {
  const out = ctx.createBuffer(channels, Math.round(seconds * ctx.sampleRate), ctx.sampleRate);
  for (let c = 0; c < channels; c++) {
    const data = out.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = sample(i / ctx.sampleRate);
  }
  return out;
}
