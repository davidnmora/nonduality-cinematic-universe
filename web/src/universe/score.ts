/** The music of the Convergence: trailer-sized, made on the spot with Web Audio, and cut to nothing at its height. */

export type Moment = 'question' | 'gathering' | 'offering' | 'strain' | 'silence' | 'descent' | 'ready' | 'truth' | 'after' | 'off';

/** The seven voices of the choir, D minor from the bottom up, as MIDI notes. */
const CHOIR = [50, 57, 62, 65, 69, 74, 77];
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

  osc(type: OscillatorType, freq: number, at: number, to: AudioNode, level = 1, until?: number) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.value = level;
    o.connect(g).connect(to);
    return this.play(o, at, until, g);
  }

  loop(buffer: AudioBuffer, at: number, to: AudioNode) {
    const s = this.ctx.createBufferSource();
    s.buffer = buffer;
    s.loop = true;
    s.connect(to);
    return this.play(s, at);
  }

  end(at: number, fade: number) {
    if (this.ended) return;
    this.ended = true;
    this.out.gain.setValueAtTime(1, at);
    this.out.gain.linearRampToValueAtTime(0, at + fade);
    for (const source of this.live) source.stop(at + fade + 0.02);
  }
}

/** The rising half: drone, choir and pulse. `lift` is added, in cents, to every pitch and filter. */
interface Dark {
  part: Part;
  lift: ConstantSourceNode;
  drone: BiquadFilterNode;
  choir?: BiquadFilterNode;
  beat?: Part;
  risen?: boolean;
}

export class Score {
  private ctx?: BaseAudioContext;
  private master!: GainNode;
  private volume!: GainNode;
  private room!: AudioBuffer;
  private noise!: AudioBuffer;
  private dark?: Dark;
  private light?: Part;
  private ring?: Part;
  private moment: Moment = 'off';

  /** `which` colours the end: 'enlightenment' is a huge ancient book in chains (deep bell), 'self' is a humming golden orb (a beating hum). */
  constructor(private which: 'enlightenment' | 'self', context?: BaseAudioContext) {
    try {
      const ctx = context ?? new AudioContext();
      this.master = ctx.createGain();
      this.master.gain.value = 0.56;
      const limiter = ctx.createDynamicsCompressor();
      for (const [param, value] of [[limiter.threshold, -9], [limiter.knee, 6], [limiter.ratio, 20], [limiter.attack, 0.002], [limiter.release, 0.2]] as const) param.value = value;
      // The compressor adds make-up gain of its own; the volume takes it back.
      this.volume = ctx.createGain();
      this.volume.gain.value = 0.76;
      this.master.connect(limiter).connect(this.volume).connect(ctx.destination);
      this.room = buffer(ctx, 2.8, 2, (t) => (Math.random() * 2 - 1) * Math.exp(-t * 2.4) * Math.min(1, t * 60));
      this.noise = buffer(ctx, 2, 1, () => Math.random() * 2 - 1);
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
    if (moment === 'silence') this.cut(t, 0.03);
    else if (moment === 'truth') this.cut(t, 0.55);
    else if (moment === 'off') this.cut(t, 0.4);
    else if (moment === 'after') {
      this.cut(t, 0.3);
      this.ring = new Part(ctx, this.master, this.room, 0.5);
      this.bell(this.ring, hz(81), t + 0.35, 0.11, 3);
    } else if (moment === 'descent' || moment === 'ready') {
      if (this.dark) this.cut(t, 0.8);
      this.light ??= this.heaven(t, moment === 'descent' ? 2 : 0.8);
    } else {
      if (this.light || this.dark?.risen) this.cut(t, 0.3);
      const dark = (this.dark ??= this.abyss(t));
      dark.beat?.end(t, 0.15);
      dark.beat = undefined;
      if (moment === 'question') this.hit(dark.part, t, 0.75, 2.6);
      else if (moment === 'gathering') {
        dark.drone.frequency.setTargetAtTime(750, t, 2.2);
        this.pulse(dark, t, () => 1.5, 0.28);
      } else if (moment === 'offering') {
        this.sing(dark, t, 1.3);
        this.pulse(dark, t, (s) => Math.max(0.5, 1.3 - s * 0.08), 0.32);
      } else this.strain(dark, t);
    }
  }

  /** Short fade, keeps running. */
  mute(on: boolean): void {
    if (this.ctx) this.volume.gain.setTargetAtTime(on ? 0 : 0.76, this.ctx.currentTime, 0.04);
  }

  /** Fade over ~0.4 s, then close the context. */
  dispose(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.cut(ctx.currentTime, 0.4);
    this.ring?.end(ctx.currentTime, 0.4);
    this.ctx = undefined;
    if (ctx instanceof AudioContext) setTimeout(() => void ctx.close().catch(() => {}), 500);
  }

  private wake() {
    const ctx = this.ctx;
    if (ctx && 'close' in ctx && ctx.state === 'suspended') (ctx as AudioContext).resume().catch(() => {});
  }

  private cut(at: number, fade: number) {
    this.dark?.beat?.end(at, fade);
    this.dark?.part.end(at, fade);
    this.light?.end(at, fade);
    this.dark = this.light = undefined;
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

  private abyss(t: number): Dark {
    const part = new Part(this.ctx!, this.master, this.room, 0.35, 1.2, t);
    const lift = part.play(this.ctx!.createConstantSource(), t);
    lift.offset.setValueAtTime(0, t);
    const drone = this.filter('lowpass', 240, part.in);
    lift.connect(drone.detune);
    for (const [note, level] of [[26, 0.11], [38, 0.075], [45, 0.04], [53, 0.022]]) {
      for (const cents of [-6, 7]) {
        const o = part.osc('sawtooth', hz(note), t, drone, level);
        o.detune.value = cents;
        lift.connect(o.detune);
      }
    }
    part.osc('sine', hz(38), t, part.in, 0.05);
    return { part, lift, drone };
  }

  /** The choir, one voice every `gap` seconds, through two vowel formants. */
  private sing(dark: Dark, t: number, gap: number) {
    if (dark.choir) return;
    const { part, lift } = dark;
    const low = this.filter('lowpass', 1500, part.in);
    const second = this.filter('peaking', 1150, low, 4, 8);
    const first = (dark.choir = this.filter('peaking', 700, second, 3, 10));
    for (const f of [low, second, first]) lift.connect(f.detune);
    CHOIR.forEach((note, i) => {
      const from = t + i * gap;
      const voice = this.ctx!.createGain();
      voice.gain.setValueAtTime(0, from);
      voice.gain.linearRampToValueAtTime(0.028, from + Math.min(1, 0.2 + gap));
      voice.connect(first);
      const vibrato = this.ctx!.createGain();
      vibrato.gain.value = 9;
      part.osc('sine', 4.4 + i * 0.23, from, vibrato);
      for (const [type, cents] of [['sawtooth', -11], ['sawtooth', 10], ['sine', 0]] as const) {
        const o = part.osc(type, hz(note), from, voice);
        o.detune.value = cents;
        vibrato.connect(o.detune);
        lift.connect(o.detune);
      }
    });
  }

  private strain(dark: Dark, t: number) {
    const { part, lift } = dark;
    const top = t + 5.5;
    dark.risen = true;
    this.sing(dark, t, 0.1);
    lift.offset.setValueAtTime(0, t);
    lift.offset.linearRampToValueAtTime(250, t + 2.5);
    lift.offset.linearRampToValueAtTime(1200, top);
    part.in.gain.setValueAtTime(1, t);
    part.in.gain.exponentialRampToValueAtTime(4.5, top);
    dark.drone.frequency.setValueAtTime(750, t);
    dark.drone.frequency.exponentialRampToValueAtTime(2500, top);
    dark.choir!.frequency.setValueAtTime(700, t);
    dark.choir!.frequency.exponentialRampToValueAtTime(1500, top);
    // Riser and rumble, both from the same noise.
    for (const [type, from, to, q, level] of [['bandpass', 250, 7000, 1.4, 0.65], ['lowpass', 70, 140, 1, 0.3]] as const) {
      const gain = this.ctx!.createGain();
      gain.gain.setValueAtTime(0.004, t);
      gain.gain.exponentialRampToValueAtTime(level, top);
      gain.connect(part.in);
      const band = this.filter(type, from, gain, q);
      band.frequency.setValueAtTime(from, t);
      band.frequency.exponentialRampToValueAtTime(to, top);
      part.loop(this.noise, t, band);
    }
    this.pulse(dark, t, (s) => Math.max(0.11, 0.5 - s * 0.08), 0.22);
  }

  /** A low heartbeat whose spacing depends on the seconds gone by. Booked half a minute ahead. */
  private pulse(dark: Dark, t: number, gap: (since: number) => number, level: number) {
    const beat = (dark.beat = new Part(this.ctx!, dark.part.in));
    for (let s = 0.05; s < 30; s += gap(s)) this.thud(beat, t + s, 82, 42, level, 0.5);
  }

  private thud(part: Part, t: number, from: number, to: number, level: number, length: number) {
    const g = this.envelope(part.in, t, level, 0.008, length);
    const o = part.osc('sine', from, t, g, 1, t + length);
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length * 0.5);
  }

  /** The one great blow that opens it all. */
  private hit(part: Part, t: number, level: number, length: number) {
    this.thud(part, t, 110, 36.7, level, length);
    const g = this.envelope(part.in, t, level * 0.8, 0.004, 0.9);
    part.loop(this.noise, t, this.filter('lowpass', 220, g)).stop(t + 0.9);
  }

  private envelope(to: AudioNode, t: number, level: number, attack: number, length: number) {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.setTargetAtTime(0, t + attack, length / 5);
    g.gain.setTargetAtTime(0, t + length * 0.85, length / 50);
    g.connect(to);
    return g;
  }

  private bell(part: Part, freq: number, t: number, level: number, length: number) {
    for (const [ratio, share, last] of [[1, 1, 1], [2.01, 0.35, 0.6], [2.76, 0.2, 0.4], [5.4, 0.07, 0.2]]) {
      const g = this.envelope(part.in, t, level * share, 0.006, length * last);
      part.osc('sine', freq * ratio, t, g, 1, t + length * last);
    }
  }

  /** The soft light after the silence: shimmer, a warm chord and bells in D major, looping for ever. */
  private heaven(t: number, attack: number) {
    const ctx = this.ctx!;
    const part = new Part(ctx, this.master, this.room, 0.55, attack, t);
    part.in.gain.value = 1.8;
    [86, 90, 93, 98].forEach((note, i) => {
      const trem = ctx.createGain();
      trem.gain.value = 0.006;
      trem.connect(part.in);
      const depth = ctx.createGain();
      depth.gain.value = 0.004;
      depth.connect(trem.gain);
      part.osc('sine', 0.23 + i * 0.17, t, depth);
      part.osc('sine', hz(note) + i * 0.4, t, trem);
    });
    for (const note of [50, 57, 62, 66]) for (const cents of [-5, 6]) part.osc('triangle', hz(note), t, part.in, 0.012).detune.value = cents;
    // Ten seconds of bells; what rings past the end wraps round to the start, so the loop has no seam.
    const notes = [[0.3, 81, 0.07], [1.7, 86, 0.045], [2.6, 90, 0.035], [5.2, 88, 0.05], [7.4, 85, 0.035], [8.1, 81, 0.04]];
    if (this.which === 'enlightenment') notes.push([0, 38, 0.11], [0, 50, 0.04]);
    const bells = ctx.createBuffer(1, ctx.sampleRate * 10, ctx.sampleRate);
    const data = bells.getChannelData(0);
    for (const [start, note, level] of notes) {
      const from = Math.round(start * ctx.sampleRate);
      for (const [ratio, share, decay] of [[1, 1, 0.9], [2.01, 0.35, 0.6], [2.76, 0.2, 0.4]]) {
        const step = (2 * Math.PI * hz(note) * ratio) / ctx.sampleRate;
        for (let i = 0; i < ctx.sampleRate * 7; i++) {
          const s = i / ctx.sampleRate;
          data[(from + i) % data.length] += Math.sin(step * i) * level * share * Math.exp(-s / decay) * Math.min(1, s * 200);
        }
      }
    }
    part.loop(bells, t, part.in);
    if (this.which === 'self') {
      const hum = ctx.createGain();
      hum.gain.setValueAtTime(0, t);
      hum.gain.linearRampToValueAtTime(1, t + 3.5);
      hum.connect(part.in);
      for (const [freq, level] of [[136.1, 0.06], [137.4, 0.05], [272.9, 0.012]]) part.osc('sine', freq, t, hum, level);
    }
    return part;
  }
}

function buffer(ctx: BaseAudioContext, seconds: number, channels: number, sample: (t: number) => number) {
  const out = ctx.createBuffer(channels, Math.round(seconds * ctx.sampleRate), ctx.sampleRate);
  for (let c = 0; c < channels; c++) {
    const data = out.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = sample(i / ctx.sampleRate);
  }
  return out;
}
