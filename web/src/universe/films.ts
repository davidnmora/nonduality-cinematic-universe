/** Real people, and the exact part of each film that is shown. Picked by David, who also set where they stop. */
export interface Film {
  title: string;
  video: string;
  /** In seconds. */
  from: number;
  to: number;
}

/** Why explore nonduality? Ordinary experience, reported by a guest at a retreat. */
export const BORING: Film = { video: 'NIWQAUP0G_A', title: 'Where are All the Cool Things??, Simply Always Awake', from: 20, to: 37 };

/** Zubin and Suzanne, at the end of a serious conversation: 1:21:59 to 1:22:31. */
export const PUPPETS: Film = { video: '0-SagRrj-1U', title: 'It should have been puppets, Zubin and Suzanne Chang', from: 4919, to: 4951 };

/** Chris West announces a powerful method: 0:02 to 0:09. */
export const NOTHING: Film = { video: 'nOoFJTDvfj4', title: 'Heal Your Nervous System By Doing Nothing, Chris West', from: 2, to: 9 };

/** Kat van Oudheusden, asked how she woke up, would rather have cake: 2:36 to 2:54. */
export const CAKE: Film = { video: 'HENI80P_Of0', title: 'Why Every Non-Duality Speaker Is Lying, Zubin and Kat van Oudheusden', from: 156, to: 174 };

/** Behind a button on both their cards, and shown in the cinema: 1:29:36 to 1:31:44. */
export const GIGGLES: Film = { video: 'kuqmDYYnLSA', title: 'I’ve taken this process too far, Simply Always Awake', from: 5376, to: 5504 };
export const GIGGLERS = ['angelo-dilullo', 'christina-guimond'];
