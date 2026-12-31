/** Types and loading for the tables pipeline/build.py writes. Schemas: data/schema/. */

export type RelationType =
  | 'studied_with'
  | 'authorized_by'
  | 'influenced_by'
  | 'in_lineage_of'
  | 'companion'
  | 'appeared_with';

export interface Person {
  id: string;
  name: string;
  born: number | null;
  died: number | null;
  living: boolean | null;
  dates_note: string | null;
  active_from: number | null;
  active_to: number | null;
  traditions: string[];
  tier: 'full' | 'light';
  bio: string;
  bio_source: string;
  links: { label: string; url: string }[];
  controversy: { note: string; source: string } | null;
  why_included: string;
}

/** `from` is the student or the one influenced; `to` is the teacher or the influence. Companions have no direction. */
export interface Relation {
  id: string;
  from: string;
  to: string;
  type: RelationType;
  confidence: 'high' | 'medium' | 'unverified';
  source: string | null;
  evidence: string | null;
  note: string | null;
}

/** One tie between a person and a tradition; `any` means outside every tradition. */
export interface Path {
  id: string;
  person: string;
  tradition: string;
  tie: 'raised_in' | 'trained_in' | 'left' | 'teaches_in' | 'teaches_outside';
  year: number | null;
  source: string;
  evidence: string;
  note: string | null;
}

export interface Media {
  id: string;
  type: string;
  title: string;
  date: string | null;
  length_seconds: number | null;
  url: string;
  publisher: string | null;
  people: { person: string; role: string }[];
  themes: { theme: string; evidence: string }[];
}

export interface Dataset {
  people: Person[];
  relations: Relation[];
  media: Media[];
  paths: Path[];
}

export async function loadDataset(): Promise<Dataset> {
  const table = async (name: string) => {
    const res = await fetch(`${import.meta.env.BASE_URL}data/${name}.json`);
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    return res.json();
  };
  const [people, relations, media, paths] = await Promise.all(['people', 'relations', 'media', 'paths'].map(table));
  return { people, relations, media, paths };
}

const year = (y: number) => (y < 0 ? `${-y} BCE` : `${y}`);

export function lifespan(p: Person): string {
  if (p.born !== null && p.died !== null) return `${year(p.born)}–${year(p.died)}`;
  if (p.born !== null) return p.living ? `born ${year(p.born)}` : `born ${year(p.born)}, death year unknown`;
  return p.died !== null ? `died ${year(p.died)}` : '';
}
