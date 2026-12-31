/** Traditions grouped into streams, and where each person's path puts them. */
import type { Path, Person, Relation, RelationType } from './data';

export type StreamId = 'theravada' | 'tibetan' | 'mystics' | 'zen' | 'open' | 'modern' | 'advaita';

/** In band order. Open water sits between the streams most people step out of. */
export const STREAMS: { id: StreamId; name: string; traditions: string[] }[] = [
  { id: 'theravada', name: 'Theravada and insight', traditions: ['theravada', 'insight'] },
  { id: 'tibetan', name: 'Tibetan Buddhism', traditions: ['tibetan-buddhism'] },
  { id: 'mystics', name: 'Abrahamic', traditions: ['christian', 'sufi'] },
  { id: 'zen', name: 'Zen and Mahayana', traditions: ['chan-zen', 'mahayana'] },
  { id: 'open', name: 'Open water', traditions: [] },
  { id: 'modern', name: 'Modern nonduality', traditions: ['neo-advaita', 'direct-path', 'radical-nonduality'] },
  {
    id: 'advaita',
    name: 'Advaita and Hindu',
    traditions: ['advaita', 'kashmir-shaivism', 'bhakti', 'hindu-other', 'yoga', 'transcendental-meditation'],
  },
];

const STREAM_OF = new Map(STREAMS.flatMap((s) => s.traditions.map((t) => [t, s.id] as const)));

/** Traditions too small for a stream of their own (Theosophy, Jainism, Buddhist orders of no single school), and none at all, are open water. */
export const streamOf = (tradition: string): StreamId => STREAM_OF.get(tradition) ?? 'open';

const NAMES: Record<string, string> = {
  any: 'any tradition',
  'neo-advaita': 'Neo-Advaita',
  'direct-path': 'the Direct Path',
  'radical-nonduality': 'radical nonduality',
  'chan-zen': 'Zen',
  insight: 'insight meditation',
  'buddhist-other': 'a Buddhist order',
  'kashmir-shaivism': 'Kashmir Shaivism',
  'hindu-other': 'Hinduism',
  christian: 'Christianity',
  sufi: 'Sufism',
  jain: 'Jainism',
  independent: 'independent',
  secular: 'secular',
  science: 'science',
  somatic: 'somatic work',
};
export const traditionName = (t: string) =>
  NAMES[t] ?? t.replace(/(^|-)([a-z])/g, (_, dash, c) => (dash ? ' ' : '') + c.toUpperCase());

/** The stream a person is drawn in: where they teach from now, as far as the sources and tags say. */
export function homeStream(p: Person, ties: Path[]): StreamId {
  if (ties.some((t) => t.tie === 'teaches_outside' && t.tradition === 'any')) return 'open';
  const gone = new Set(ties.filter((t) => t.tie === 'left' || t.tie === 'teaches_outside').map((t) => t.tradition));
  const teaches = ties.filter((t) => t.tie === 'teaches_in' && !gone.has(t.tradition)).map((t) => t.tradition);
  // The person's tags are in order of importance, so they decide between several teaching ties.
  const tradition =
    p.traditions.find((t) => teaches.includes(t)) ?? p.traditions.find((t) => !gone.has(t)) ?? teaches[0];
  return tradition ? streamOf(tradition) : 'open';
}

export interface Crossing {
  tie: Path;
  from: StreamId;
  left: boolean;
}

/** The streams that formed a person and that they no longer sit in: one crossing each, a sourced break first. */
export function crossings(ties: Path[], home: StreamId): Crossing[] {
  const found = new Map<StreamId, Crossing>();
  for (const tie of ties) {
    if (tie.tie === 'teaches_in' || tie.tie === 'teaches_outside') continue;
    const from = streamOf(tie.tradition);
    if (from === home || from === 'open') continue;
    const left = tie.tie === 'left';
    if (!found.has(from) || (left && !found.get(from)!.left)) found.set(from, { tie, from, left });
  }
  return [...found.values()];
}

export const LINK_GROUPS: { id: string; name: string; types: RelationType[] }[] = [
  { id: 'teacher', name: 'Their teacher', types: ['student_of'] },
  // Being asked to teach is a mark on the tie; where no other tie is on record, it counts as time spent together.
  { id: 'time', name: 'Spent time with', types: ['spent_time_with', 'authorized_by'] },
  { id: 'influence', name: 'Influenced by', types: ['influenced_by'] },
  { id: 'lineage', name: 'In the lineage of', types: ['in_lineage_of'] },
  { id: 'company', name: 'Appeared together, close friends', types: ['appeared_with', 'close_friend'] },
];

export const groupOf = (r: Relation) => LINK_GROUPS.find((g) => g.types.includes(r.type))!.id;

/** A link as drawn: one per pair for teaching, `asked` when the teacher asked or authorized them to teach. */
export interface Tie extends Relation {
  asked: boolean;
}

export function drawn(relations: Relation[]): Tie[] {
  const pair = (r: Relation) => `${r.from}>${r.to}`;
  const pairs = (...types: RelationType[]) => new Set(relations.filter((r) => types.includes(r.type)).map(pair));
  const [asked, met] = [pairs('authorized_by'), pairs('student_of', 'spent_time_with')];
  return relations
    .filter((r) => r.type !== 'authorized_by' || !met.has(pair(r)))
    .map((r) => ({ ...r, asked: ['student_of', 'spent_time_with', 'authorized_by'].includes(r.type) && asked.has(pair(r)) }));
}
