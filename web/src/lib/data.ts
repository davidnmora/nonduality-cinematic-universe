/** Types and loading for the tables pipeline/build.py writes. Schemas: data/schema/. */

export type RelationType =
  | 'student_of'
  | 'spent_time_with'
  | 'authorized_by'
  | 'influenced_by'
  | 'in_lineage_of'
  | 'close_friend'
  | 'appeared_with';

export interface Person {
  id: string;
  name: string;
  /** Other names, for the search. */
  aliases?: string[];
  born: number | null;
  died: number | null;
  living: boolean | null;
  dates_note: string | null;
  gender: 'man' | 'woman' | 'nonbinary' | null;
  gender_source: string | null;
  active_from: number | null;
  /** Where the start year is stated, when that is not the bio's own source. */
  active_from_source?: string;
  /** The start year as clues suggest, where no source states it. */
  active_from_guess?: { year: number; kind: 'stated' | 'video' | 'book' | 'talk' | 'interview' | 'site' | 'mention'; source: string; evidence: string };
  active_to: number | null;
  traditions: string[];
  tier: 'full' | 'light';
  /** Widely known: drawn larger on the timeline and the character plot. */
  major: boolean;
  bio: string;
  bio_source: string;
  links: { label: string; url: string }[];
  controversy: { note: string; source: string } | null;
  why_included: string;
}

/** `from` is the student or the one influenced; `to` is the teacher or the influence. Close friends have no direction. */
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
  /** YouTube's own count on the day the channel was listed. */
  views?: number | null;
  /** A favourite of David's. */
  pick?: boolean;
}

/** Themes without a parent are groups, and nothing is tagged with them. */
export interface Theme {
  id: string;
  name: string;
  description: string;
  parent: string | null;
}

/** A short passage in someone's own words, a translation, or a saying credited to them. */
export interface Quote {
  id: string;
  person: string;
  /** What prompted the words, when they need it. */
  context?: string;
  text: string;
  attribution: 'own_words' | 'translated' | 'attributed';
  work: string | null;
  date: string | null;
  source: string;
}

/** Where a face cutout came from. */
export interface Face {
  person: string;
  kind: 'photo' | 'painting' | 'statue';
  author: string | null;
  license: string;
  /** Null when the page the image came from is not known. */
  source: string | null;
}

/** A way to meet or work with someone: a session, a class, a retreat. */
export interface Offering {
  id: string;
  person: string;
  kind: 'one_on_one' | 'group' | 'class' | 'retreat' | 'community';
  title: string;
  /** As the page states it; null when it states none. */
  price: string | null;
  /** Costs nothing; a requested donation is not free. */
  free: boolean;
  url: string;
  note: string | null;
  /** The day the page was read. */
  checked: string;
}

export type ScoreAxis = 'serious-playful' | 'intellectual-visceral' | 'structured-intuitive' | 'traditional-freeform';

/** A person on one axis of character: -1 is its first pole, 1 its second. */
export interface Score {
  person: string;
  axis: ScoreAxis;
  value: number;
  set_by: 'guess' | 'corrected';
}

export interface Dataset {
  people: Person[];
  relations: Relation[];
  media: Media[];
  paths: Path[];
  quotes: Quote[];
  faces: Face[];
  offerings: Offering[];
  scores: Score[];
  themes: Theme[];
  playlists: { playlist: string; position: number; media: string }[];
}

/** The data folder, seen from any page: the Universe and Suzanne's are one folder down. */
const DATA = location.pathname.replace(/(\/universe|\/suzanne)?\/[^/]*$/, '/data/');

export const faceUrl = (f: Face) => `${DATA}faces/${f.person}.webp`;

export async function table(name: string) {
  const res = await fetch(`${DATA}${name}.json`);
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  return res.json();
}

export async function loadDataset(): Promise<Dataset> {
  const names = ['people', 'relations', 'media', 'paths', 'quotes', 'faces', 'offerings', 'scores', 'themes', 'playlists'];
  return Object.fromEntries(await Promise.all(names.map(async (name) => [name, await table(name)])));
}

export const KINDS: Record<Offering['kind'], string> = {
  one_on_one: 'One to one',
  group: 'Open meeting',
  class: 'Class',
  retreat: 'Retreat or event',
  community: 'Community',
};

/** How to meet or work with someone: one to one first, then whatever is free. */
export const offersOf = (data: Dataset, person: string) =>
  data.offerings
    .filter((x) => x.person === person)
    .sort((a, b) => Number(b.kind === 'one_on_one') - Number(a.kind === 'one_on_one') || Number(b.free) - Number(a.free));

/** "31 December 2026", for the day the oldest of these pages was read. */
export const checkedOn = (offers: Offering[]) =>
  new Date(`${offers.map((x) => x.checked).sort()[0]}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const year = (y: number) => (y < 0 ? `${-y} BCE` : `${y}`);

export function lifespan(p: Person): string {
  if (p.born !== null && p.died !== null) return `${year(p.born)}–${year(p.died)}`;
  if (p.born !== null) return p.living ? `born ${year(p.born)}` : `born ${year(p.born)}, death year unknown`;
  return p.died !== null ? `died ${year(p.died)}` : '';
}
