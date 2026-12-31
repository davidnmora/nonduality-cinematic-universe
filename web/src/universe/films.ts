/** What the paper cinema shows: real people, laughing. Picked by David; the times are checked against the captions. */
export interface Film {
  id: string;
  title: string;
  /** Ours, about what is seen. */
  note: string;
  credit: string;
  video: string;
  from: number;
  to: number;
}

export const FILMS: Film[] = [
  {
    id: 'cool-things', title: 'Where Are All the Cool Things?', note: 'A guest at a retreat reports back from ordinary experience.',
    credit: 'Simply Always Awake', video: 'NIWQAUP0G_A', from: 20, to: 100,
  },
  {
    id: 'puppets', title: 'Should Have Been Puppets', note: 'Zubin and Suzanne, at the end of a serious conversation.',
    credit: 'Zubin', video: '0-SagRrj-1U', from: 4919, to: 5035,
  },
  {
    id: 'too-far', title: 'I’ve Taken This Process Too Far', note: 'An awakening story: Chris Guimond tells Angelo how it went. It touches on thoughts of death.',
    credit: 'Simply Always Awake', video: 'kuqmDYYnLSA', from: 5376, to: 5510,
  },
];

/** The part that makes the case for all this. */
export const ADVERT = { video: 'NIWQAUP0G_A', title: 'Where are All the Cool Things??, Simply Always Awake', from: 20, to: 37 };
