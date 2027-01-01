/** Who says what. People speak only when asked: chosen, or at home on the island being visited. Every word is a line on file. */
import type { Quote } from '../lib/data';
import type { QuoteTheme } from './stage';

export interface Line extends Quote {
  tone?: 'joke' | 'blunt' | 'self-deprecating' | 'absurd' | 'grave';
  themes: string[];
}

export interface Turn {
  id: number;
  line: Line;
  /** For the chosen person: which of their lines this is, from 0, and how many there are to leaf through. */
  deck?: { at: number; of: number };
}

interface Speech extends Turn {
  from: number;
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
  /** All the chosen person's lines, in the order they are leafed through. */
  private deck: Line[] = [];
  private at = 0;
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
    this.deck = subject.person ? this.shuffle(subject.person) : [];
    this.at = 0;
    this.next = this.clock + wait;
    this.set([]);
  }

  /** The chosen person says it again, if they are not saying anything. */
  again() {
    if (!this.turns.length) this.next = this.clock;
  }

  /** On to another of the chosen person's lines, in the same bubble; after the last comes the first. */
  leaf(by: number) {
    const [turn] = this.turns;
    if (!turn || !this.deck.length) return;
    this.at = (this.at + by + this.deck.length) % this.deck.length;
    this.set([{ ...this.speech(this.deck[this.at]), id: turn.id }]);
  }

  /** Nothing more, until someone is asked again. */
  stop() {
    this.next = Infinity;
    this.set([]);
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
    if (this.clock < this.next) return;
    this.next = Infinity;
    const { person, lines } = this.subject;
    const due = person ? [this.deck[this.at]] : lines.map((id) => this.lines.find((l) => l.id === id));
    const said = due.flatMap((line) => (line ? [this.speech(line)] : []));
    if (said.length) this.set(said);
  }

  private speech(line: Line): Speech {
    this.heard.set(line.id, (this.heard.get(line.id) ?? 0) + 1);
    return { id: ++this.count, line, from: this.clock, ...(this.deck.length && { deck: { at: this.at, of: this.deck.length } }) };
  }

  private set(turns: Speech[]) {
    if (!turns.length && !this.turns.length) return;
    this.turns = turns;
    this.changed(turns);
  }

  /** Their lines: on the theme first if there is one, rather funny than not, rather short than long, and those already heard last. */
  private shuffle(person: string): Line[] {
    const { theme } = this.subject;
    const score = (line: Line) =>
      Math.random() * 1.6 - (this.heard.get(line.id) ?? 0) * 5 - line.text.length / 140
      + (line.tone && FUNNY.has(line.tone) ? 1.2 : 0) - (theme && !line.themes.includes(theme) ? 6 : 0);
    return (this.byPerson.get(person) ?? []).map((line) => ({ line, score: score(line) })).sort((a, b) => b.score - a.score).map((x) => x.line);
  }
}
