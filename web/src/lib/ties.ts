/** What someone's record says: the words for each kind of tie, and someone's path and ties in order. */
import type { Dataset, Path, Relation, RelationType } from './data';

/** How each link type reads from the student's side and from the teacher's side. */
const OUT: Record<RelationType, string> = {
  student_of: 'Their teacher',
  spent_time_with: 'Spent time with',
  authorized_by: 'Asked or authorized to teach by',
  influenced_by: 'Influenced by',
  in_lineage_of: 'In the lineage of',
  close_friend: 'Close friend of',
  appeared_with: 'Appeared with',
};
const IN: Record<RelationType, string> = {
  student_of: 'Teacher of',
  spent_time_with: 'Spent time with them',
  authorized_by: 'Asked or authorized to teach',
  influenced_by: 'Influenced',
  in_lineage_of: 'Lineage leads to',
  close_friend: 'Close friend of',
  appeared_with: 'Appeared with',
};
const TIE: Record<Path['tie'], string> = {
  raised_in: 'Raised in',
  trained_in: 'Trained in',
  left: 'Left',
  teaches_in: 'Teaches in',
  teaches_outside: 'Teaches outside',
};
const ORDER = Object.keys(TIE) as Path['tie'][];

export const tieName = (tie: Path['tie'], living: boolean | null) => (living === false ? TIE[tie].replace('Teaches', 'Taught') : TIE[tie]);

/** Someone's ties to traditions, as they came: by year where both have one, else by kind. */
export const pathOf = (ties: Path[]) =>
  ties.toSorted((a, b) => (a.year !== null && b.year !== null && a.year - b.year) || ORDER.indexOf(a.tie) - ORDER.indexOf(b.tie));

/** Someone's ties to people under their names: teachers first, then students, then what goes both ways. */
export function relationsOf(data: Dataset, id: string): [string, { r: Relation; other: string }[]][] {
  const kinds = Object.keys(OUT);
  const mutual = (r: Relation) => Number(OUT[r.type] === IN[r.type]);
  const rows = data.relations
    .filter((r) => r.from === id || r.to === id)
    .map((r) => ({ r, other: r.from === id ? r.to : r.from, label: (r.from === id ? OUT : IN)[r.type] }))
    .sort((a, b) => mutual(a.r) - mutual(b.r) || Number(a.r.from !== id) - Number(b.r.from !== id) || kinds.indexOf(a.r.type) - kinds.indexOf(b.r.type));
  return [...Map.groupBy(rows, (x) => x.label)];
}
