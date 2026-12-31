/** Traditions grouped into streams, and where each person's path puts them. */
import type { Dataset, Path, Person, Relation, RelationType } from './data';

export type StreamId = 'theravada' | 'tibetan' | 'mystics' | 'zen' | 'open' | 'modern' | 'advaita';

/** In band order. Open water sits between the streams most people step out of. */
export const STREAMS: { id: StreamId; name: string; traditions: string[] }[] = [
  { id: 'theravada', name: 'Theravada and insight', traditions: ['theravada', 'insight'] },
  { id: 'tibetan', name: 'Tibetan Buddhism', traditions: ['tibetan-buddhism'] },
  { id: 'mystics', name: 'Christian and Sufi', traditions: ['christian', 'sufi'] },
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

/** Left: a sourced break. Outside: says their teaching is outside a tradition, or all of them. Within: teaches in one, with no break on record. */
export type Stance = 'left' | 'outside' | 'within' | 'unknown';

export function stance(ties: Path[]): Stance {
  if (ties.some((t) => t.tie === 'left')) return 'left';
  if (ties.some((t) => t.tie === 'teaches_outside')) return 'outside';
  return ties.some((t) => t.tie === 'teaches_in') ? 'within' : 'unknown';
}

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
  { id: 'taught', name: 'Studied with, authorized by', types: ['studied_with', 'authorized_by'] },
  { id: 'influence', name: 'Influenced by', types: ['influenced_by'] },
  { id: 'lineage', name: 'In the lineage of', types: ['in_lineage_of'] },
  { id: 'company', name: 'Appeared together, companions', types: ['appeared_with', 'companion'] },
];

export const groupOf = (r: Relation) => LINK_GROUPS.find((g) => g.types.includes(r.type))!.id;

export interface Family {
  student: Person;
  teacher: Person;
  studentOut: boolean;
  teacherOut: boolean;
}

/** Every direct teacher and student whose own stances are both known, each pair once. */
export function families(data: Dataset, ties: Map<string, Path[]>): Family[] {
  const people = new Map(data.people.map((p) => [p.id, p]));
  const out = (id: string) => {
    const s = stance(ties.get(id) ?? []);
    return s === 'unknown' ? null : s !== 'within';
  };
  const pairs = new Map<string, Family>();
  for (const r of data.relations) {
    if ((r.type !== 'studied_with' && r.type !== 'authorized_by') || r.confidence === 'unverified') continue;
    const [studentOut, teacherOut] = [out(r.from), out(r.to)];
    if (studentOut === null || teacherOut === null) continue;
    pairs.set(`${r.from}/${r.to}`, { student: people.get(r.from)!, teacher: people.get(r.to)!, studentOut, teacherOut });
  }
  return [...pairs.values()];
}
