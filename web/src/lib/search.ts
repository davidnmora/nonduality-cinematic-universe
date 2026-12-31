/** Finding people by name, other names and traditions, forgiving accents, case, punctuation and small slips. */
import type { Person } from './data';
import { traditionName } from './streams';

/** A run of text, marked when it matches what was typed. */
export interface Part {
  text: string;
  hit: boolean;
}

export interface Match {
  person: Person;
  name: Part[];
  /** The other name that matched, when the name itself did not. */
  alias: Part[] | null;
  traditions: Part[][];
}

type Range = [number, number];

/** Letters and digits only, with where each came from and which begin a word. */
interface Folded {
  text: string;
  from: number[];
  starts: boolean[];
}

const LETTER = /[\p{L}\p{N}]/u;
const bare = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const memo = new Map<string, Folded>();

function fold(source: string): Folded {
  const known = memo.get(source);
  if (known) return known;
  const out: Folded = { text: '', from: [], starts: [] };
  let inWord = false;
  for (let i = 0; i < source.length; i++) {
    const letters = [...bare(source[i])].filter((c) => LETTER.test(c)).join('');
    for (let k = 0; k < letters.length; k++) {
      out.text += letters[k];
      out.from.push(i);
      out.starts.push(!inWord && k === 0);
    }
    inWord = letters !== '';
  }
  memo.set(source, out);
  return out;
}

/** The typed words, folded. */
const wordsOf = (s: string) => s.split(/\s+/).map((w) => fold(w).text).filter(Boolean);

const rangeOf = (f: Folded, at: number, length: number): Range => [f.from[at], f.from[at + length - 1] + 1];

/** Where `query` begins at the start of a word, or -1. */
function atWord(f: Folded, query: string) {
  let at = f.text.indexOf(query);
  while (at >= 0 && !f.starts[at]) at = f.text.indexOf(query, at + 1);
  return at;
}

/** The typed text at a word's start, or else each typed word at the start of some word, in any order. */
function byWords(source: string, words: string[]): { first: boolean; ranges: Range[] } | null {
  const f = fold(source);
  const whole = words.join('');
  const at = atWord(f, whole);
  if (at >= 0) return { first: at === 0, ranges: [rangeOf(f, at, whole.length)] };
  const each = words.map((w) => [atWord(f, w), w.length]);
  return each.every(([i]) => i >= 0) ? { first: false, ranges: each.map(([i, n]) => rangeOf(f, i, n)) } : null;
}

function parts(source: string, ranges: Range[] = []): Part[] {
  const out: Part[] = [];
  let at = 0;
  for (const [start, end] of ranges.toSorted((a, b) => a[0] - b[0])) {
    if (end <= at) continue;
    if (start > at) out.push({ text: source.slice(at, start), hit: false });
    out.push({ text: source.slice(Math.max(at, start), end), hit: true });
    at = end;
  }
  if (at < source.length) out.push({ text: source.slice(at), hit: false });
  return out;
}

/** The fewest slips (a letter added, missing, wrong or swapped with the next) that turn `typed` into the beginning of `word`. */
function slips(typed: string, word: string) {
  let before: number[] = [];
  let last = Array.from({ length: word.length + 1 }, (_, j) => j);
  for (let i = 1; i <= typed.length; i++) {
    const row = [i];
    for (let j = 1; j <= word.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + Number(typed[i - 1] !== word[j - 1]));
      if (i > 1 && j > 1 && typed[i - 1] === word[j - 2] && typed[i - 2] === word[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    [before, last] = [last, row];
  }
  return Math.min(...last);
}

const allowed = (typed: string) => (typed.length >= 7 ? 2 : typed.length >= 4 ? 1 : 0);

/** Slips across all typed words, or null when any of them is too far from every word of the name. */
function nearly(source: string, words: string[]): number | null {
  const targets = source.split(/[^\p{L}\p{N}\p{M}]+/u).map((w) => fold(w).text).filter(Boolean);
  let total = 0;
  for (const typed of words) {
    const best = Math.min(...targets.map((t) => slips(typed, t)));
    if (best > allowed(typed)) return null;
    total += best;
  }
  return total;
}

const byFame = (a: Person, b: Person) => Number(b.major) - Number(a.major) || a.name.localeCompare(b.name);

const plain = (person: Person): Match => ({
  person,
  name: parts(person.name),
  alias: null,
  traditions: person.traditions.map((t) => parts(label(t))),
});

/** As in a list, without the article it has in a sentence. */
const label = (tradition: string) => traditionName(tradition).replace(/^(the|a) /, '');

/** People matching the typed text, best first; with nothing typed, the widely known. */
export function search(people: Person[], query: string): Match[] {
  const words = wordsOf(query);
  const whole = words.join('');
  if (!whole) return people.filter((p) => p.major).toSorted(byFame).map(plain);

  const found: { rank: number; match: Match }[] = [];
  for (const p of people) {
    const match = plain(p);
    const name = byWords(p.name, words);
    // One or two letters begin too many traditions, and sit inside too many names, to be of help.
    const long = whole.length >= 3;
    const traditions = p.traditions.map((t) => (long ? byWords(label(t), words) : null));
    match.traditions = p.traditions.map((t, i) => parts(label(t), traditions[i]?.ranges));
    if (name) {
      found.push({ rank: name.first ? 0 : 1, match: { ...match, name: parts(p.name, name.ranges) } });
      continue;
    }
    const alias = (p.aliases ?? []).map((a) => ({ a, hit: byWords(a, words) })).find((x) => x.hit);
    if (alias) {
      found.push({ rank: 2, match: { ...match, alias: parts(alias.a, alias.hit!.ranges) } });
      continue;
    }
    const f = fold(p.name);
    const inside = long ? f.text.indexOf(whole) : -1;
    if (inside >= 0) found.push({ rank: 3, match: { ...match, name: parts(p.name, [rangeOf(f, inside, whole.length)]) } });
    else if (traditions.some(Boolean)) found.push({ rank: 4, match });
  }

  if (!found.length) {
    for (const p of people) {
      const name = nearly(p.name, words);
      const other = (p.aliases ?? [])
        .flatMap((a) => { const n = nearly(a, words); return n === null ? [] : [{ a, n }]; })
        .sort((a, b) => a.n - b.n)[0];
      if (name !== null) found.push({ rank: name, match: plain(p) });
      else if (other) found.push({ rank: other.n, match: { ...plain(p), alias: parts(other.a) } });
    }
  }
  return found.toSorted((a, b) => a.rank - b.rank || byFame(a.match.person, b.match.person)).map((x) => x.match);
}
