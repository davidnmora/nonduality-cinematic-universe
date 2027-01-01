/** Who speaks to which theme, and what to watch first. */
import type { Dataset, Media, Theme } from './data';

/** Fewer tagged works than this say little about what someone dwells on. */
export const ENOUGH = 8;

export const spoken = (m: Media) => m.people.filter((x) => x.role !== 'subject').map((x) => x.person);

/** A post on Substack: something to read, and it says so wherever it is shown. */
export const onSubstack = (m: Media) => m.id.startsWith('substack:');

export function groups(themes: Theme[]) {
  return themes.filter((t) => t.parent === null).map((g) => ({ ...g, themes: themes.filter((t) => t.parent === g.id) }));
}

export interface Row {
  person: string;
  works: number;
  /** Works on each theme. */
  counts: Map<string, number>;
}

/** Tagged works per person and theme, for everyone with enough of them. */
export function table(media: Media[]): Row[] {
  const rows = new Map<string, Row>();
  for (const m of media) {
    if (!m.themes.length) continue;
    for (const person of spoken(m)) {
      let row = rows.get(person);
      if (!row) rows.set(person, (row = { person, works: 0, counts: new Map() }));
      row.works++;
      for (const { theme } of m.themes) row.counts.set(theme, (row.counts.get(theme) ?? 0) + 1);
    }
  }
  return [...rows.values()].filter((r) => r.works >= ENOUGH);
}

export const share = (row: Row, theme: string) => (row.counts.get(theme) ?? 0) / row.works;

/** David's favourites, then what is in his playlists, then by how often it was watched. */
export function watchFirst(data: Dataset) {
  const listed = new Set(data.playlists.map((p) => p.media));
  const chosen = (m: Media) => (m.pick ? 2 : listed.has(m.id) ? 1 : 0);
  return {
    chosen: (m: Media) => chosen(m) > 0,
    compare: (a: Media, b: Media) =>
      chosen(b) - chosen(a) || (b.views ?? 0) - (a.views ?? 0) || (b.date ?? '').localeCompare(a.date ?? ''),
  };
}
