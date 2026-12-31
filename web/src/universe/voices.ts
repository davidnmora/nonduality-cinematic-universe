/** Who says what, and who answers. Every word is a line on file; only the order is ours. */
import type { Quote, Relation } from '../lib/data';
import type { QuoteTheme } from './stage';

export interface Line extends Quote {
  tone?: 'joke' | 'blunt' | 'self-deprecating' | 'absurd' | 'grave';
  themes: string[];
}

export interface Turn {
  id: number;
  line: Line;
}

interface Speech extends Turn {
  from: number;
  until: number;
}

/** What the talk is about: a person, a theme, or whatever comes up. */
export interface Subject {
  person: string | null;
  theme: string | null;
}

/** What the talk needs to know of the world. */
export interface Room {
  /** Who can be seen well enough to speak. */
  present: Set<string>;
  apart(a: string, b: string): number;
  /** How many bubbles there is room for. */
  most: number;
}

const TURNS = 4;
/** Seconds of quiet between two conversations. */
const PAUSE = 5;
const FUNNY = new Set(['joke', 'self-deprecating', 'absurd']);
/** Nobody gets a joke for an answer when they speak of these. */
const TENDER = new Set(['death', 'trauma', 'suffering', 'fear-loss']);

const reading = (text: string) => 2 + text.length * 0.052;
const tender = (line: Line) => line.tone === 'grave' || line.themes.some((t) => TENDER.has(t));

export function linesOf(quotes: Quote[], banter: Quote[], tags: QuoteTheme[]): Line[] {
  const themes = new Map(tags.map((t) => [t.quote, t.themes]));
  return [...quotes, ...banter].map((q) => ({ ...q, themes: themes.get(q.id) ?? [] }));
}

export class Voices {
  turns: Speech[] = [];
  private byPerson = new Map<string, Line[]>();
  private ties = new Set<string>();
  /** How often a line was heard, so that the others get their turn. */
  private heard = new Map<string, number>();
  private subject: Subject = { person: null, theme: null };
  private said: Line[] = [];
  private clock = 0;
  private next = Infinity;
  private count = 0;
  private silent = false;

  constructor(private lines: Line[], relations: Relation[], private changed: (turns: Turn[]) => void) {
    for (const line of lines) this.byPerson.set(line.person, [...(this.byPerson.get(line.person) ?? []), line]);
    for (const r of relations) this.ties.add(`${r.from} ${r.to}`).add(`${r.to} ${r.from}`);
  }

  /** Drop what is being said and talk about something else after a while. */
  turnTo(subject: Subject, wait: number) {
    this.subject = subject;
    this.said = [];
    this.next = this.clock + wait;
    this.set([]);
  }

  /** The chosen person says something else, now. */
  more() {
    this.said = [];
    this.next = this.clock;
    this.set([]);
  }

  hush(on: boolean) {
    this.silent = on;
    this.said = [];
    this.next = this.clock + 0.5;
    if (on) this.set([]);
  }

  /** Whoever is speaking right now: the last to begin, until their words have been read. */
  get speaker(): string | null {
    const last = this.turns.at(-1);
    return last && this.clock < last.from + reading(last.line.text) ? last.line.person : null;
  }

  /** `held` stops the clock while someone reads or is about to follow a source. Returns who begins to speak. */
  update(dt: number, room: Room, held: boolean): string | null {
    if (held || this.silent) return null;
    this.clock += dt;
    const left = this.turns.filter((t) => this.clock < t.until && room.present.has(t.line.person));
    if (left.length !== this.turns.length) this.set(left);
    if (this.clock < this.next) return null;
    const line = this.said.length < TURNS ? this.pick(room) : null;
    if (!line) {
      // Nothing to add: some quiet, and then another start.
      this.next = this.clock + (this.said.length ? PAUSE : 1.5);
      this.said = [];
      return null;
    }
    this.said.push(line);
    this.heard.set(line.id, (this.heard.get(line.id) ?? 0) + 1);
    const time = reading(line.text);
    this.next = this.clock + time * 0.85 + 0.4;
    this.set([...this.turns.filter((t) => t.line.person !== line.person), { id: ++this.count, line, from: this.clock, until: this.clock + time * 1.7 + 2 }].slice(-room.most));
    return line.person;
  }

  private set(turns: Speech[]) {
    if (!turns.length && !this.turns.length) return;
    this.turns = turns;
    this.changed(turns);
  }

  private pick(room: Room): Line | null {
    const { person, theme } = this.subject;
    const last = this.said.at(-1);
    // A chosen person begins every conversation, and has the floor when nobody around can answer.
    const pool = !last && person ? (this.byPerson.get(person) ?? []) : this.lines;
    let best: Line | null = null;
    let top = -Infinity;
    for (const line of pool) {
      if (!room.present.has(line.person) || this.said.includes(line)) continue;
      let score = Math.random() * 1.6 - (this.heard.get(line.id) ?? 0) * 5 - line.text.length / 140;
      if (line.tone && FUNNY.has(line.tone)) score += last ? 0.7 : 1.2;
      if (theme && !line.themes.includes(theme)) {
        // On the stage everyone keeps to the theme; only the chosen person may stray, for want of a line on it.
        if (last || !person) continue;
        score -= 6;
      }
      if (last) {
        if (line.person === last.person) continue;
        const shared = line.themes.filter((t) => last.themes.includes(t)).length;
        if (!shared || (tender(last) && line.tone && line.tone !== 'grave') || line.text.length > 230) continue;
        score += shared * 1.4 + line.themes.filter((t) => this.said[0].themes.includes(t)).length * 0.6;
        if (this.ties.has(`${line.person} ${last.person}`)) score += 1.5;
        if (line.person === person) score += 0.8;
        score -= room.apart(line.person, last.person) / 9;
      } else if (!person && line.text.length > 150) continue;
      if (score > top) [best, top] = [line, score];
    }
    return best;
  }
}
