/** Who says what. People speak only when asked: chosen, pointed at for a while, or at home on the island being visited. Every word is a line on file. */
import type { Quote } from '../lib/data';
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
  /** When it goes by itself; Infinity for never. */
  until: number;
}

/** Whom to hear: the chosen person, on the theme if they can, or the lines picked for a place. */
export interface Subject {
  person: string | null;
  theme: string | null;
  lines: string[];
}

const FUNNY = new Set(['joke', 'self-deprecating', 'absurd']);

const reading = (text: string) => 2 + text.length * 0.052;

export function linesOf(quotes: Quote[], banter: Quote[], tags: QuoteTheme[]): Line[] {
  const themes = new Map(tags.map((t) => [t.quote, t.themes]));
  return [...quotes, ...banter].map((q) => ({ ...q, themes: themes.get(q.id) ?? [] }));
}

export class Voices {
  turns: Speech[] = [];
  private byPerson = new Map<string, Line[]>();
  /** How often a line was heard, so that the others get their turn. */
  private heard = new Map<string, number>();
  private subject: Subject = { person: null, theme: null, lines: [] };
  private clock = 0;
  /** When the subject is due to speak; Infinity once they have. */
  private next = Infinity;
  private count = 0;
  private silent = false;

  constructor(private lines: Line[], private changed: (turns: Turn[]) => void) {
    for (const line of lines) this.byPerson.set(line.person, [...(this.byPerson.get(line.person) ?? []), line]);
  }

  /** Drop what is being said, and hear this subject after a while. */
  turnTo(subject: Subject, wait: number) {
    this.subject = subject;
    this.next = this.clock + wait;
    this.set([]);
  }

  /** The chosen person says something else, now. */
  more() {
    this.next = this.clock;
  }

  /** Someone pointed at for a while says one thing, which goes again by itself. */
  overhear(person: string) {
    if (this.silent || this.turns.some((t) => t.line.person === person)) return;
    const line = this.pick(person);
    if (line) this.set([...this.turns.filter((t) => t.until === Infinity), this.speech(line, reading(line.text) * 1.5 + 2)]);
  }

  dismiss(id: number) {
    this.set(this.turns.filter((t) => t.id !== id));
  }

  hush(on: boolean) {
    if (on === this.silent) return;
    this.silent = on;
    this.next = this.clock + 0.5;
    if (on) this.set([]);
  }

  /** Whoever is speaking right now: the last to begin, until their words have been read. */
  get speaker(): string | null {
    const last = this.turns.at(-1);
    return last && this.clock < last.from + reading(last.line.text) ? last.line.person : null;
  }

  /** `held` stops the clock while someone reads or is about to follow a source. */
  update(dt: number, held: boolean) {
    if (held || this.silent) return;
    this.clock += dt;
    const left = this.turns.filter((t) => this.clock < t.until);
    if (left.length !== this.turns.length) this.set(left);
    if (this.clock < this.next) return;
    this.next = Infinity;
    const { person, lines } = this.subject;
    const due = person ? [this.pick(person)] : lines.map((id) => this.lines.find((l) => l.id === id));
    const said = due.flatMap((line) => (line ? [this.speech(line)] : []));
    if (said.length) this.set(said);
  }

  private speech(line: Line, lasts = Infinity): Speech {
    this.heard.set(line.id, (this.heard.get(line.id) ?? 0) + 1);
    return { id: ++this.count, line, from: this.clock, until: this.clock + lasts };
  }

  private set(turns: Speech[]) {
    if (!turns.length && !this.turns.length) return;
    this.turns = turns;
    this.changed(turns);
  }

  /** One of their lines: on the theme if there is one, rather funny than not, rather short than long, and not the same again. */
  private pick(person: string): Line | null {
    const { theme } = this.subject;
    let best: Line | null = null;
    let top = -Infinity;
    for (const line of this.byPerson.get(person) ?? []) {
      let score = Math.random() * 1.6 - (this.heard.get(line.id) ?? 0) * 5 - line.text.length / 140;
      if (line.tone && FUNNY.has(line.tone)) score += 1.2;
      if (theme && !line.themes.includes(theme)) score -= 6;
      if (score > top) [best, top] = [line, score];
    }
    return best;
  }
}
