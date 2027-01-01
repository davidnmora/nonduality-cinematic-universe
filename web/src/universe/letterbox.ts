/** The shape of a cinema screen, shared by the page's black bars and the world behind them. */

/** A window narrower than this is a phone's. */
export const NARROW = 720;
const WIDESCREEN = 2.39;

/** How much of the height each black bar takes: enough for the widest of cinema formats, or a sliver on a phone. Ritual.svelte has the same in CSS. */
export const bar = (width: number, height: number) => (width < NARROW ? 0.065 : Math.min(0.17, Math.max(0.065, (1 - width / WIDESCREEN / height) / 2)));

/** The lines that stay to be read: when the first rises, how long until the next, how long a rise takes, and how long all of them stay at the end. */
export const READING = { first: 1, every: 3, rise: 2.6, rest: 1.5 };
/** Where they stay, across (-1 to 1) and down the picture (0 to 1), in the order they come. On a wide screen the middle is left to the gifts. */
export const SKY = {
  wide: { size: 0.335, at: [[-0.65, 0.16], [0.65, 0.16], [-0.65, 0.44], [0.65, 0.44], [-0.65, 0.72], [0.65, 0.72]] },
  narrow: { size: 0.95, at: [[0, 0.17], [0, 0.3], [0, 0.43], [0, 0.56]] },
};

/** Four have something of their own to give. Ours, not theirs, and the narrator says so as it happens. */
export const GIFTS = [
  { person: 'kat-van-oudheusden', text: 'Kat van Oudheusden offers a slice of cake (there is always more).' },
  { person: 'douglas-harding', text: 'Douglas Harding offers his head (he wasn’t using it).' },
  { person: 'ram-dass', text: 'Ram Dass offers a bag of cookies (reluctantly).' },
  { person: 'zubin-damania', text: 'Zubin Damania offers his medical degree (he’s not using it).' },
] as const;
/** Seconds to finish reading before a gift, and seconds that a gift has to itself. */
const PAUSE = 1.6;
export const GIFT = 4.6;
/** After how many lines each gift comes. */
const AFTER = { wide: [2, 4, 5, 6], narrow: [1, 2, 3, 4] };

/** The offering, in seconds: when each line rises, when each gift does, and how long it all takes. Lines and gifts take turns. */
export function programme(narrow: boolean) {
  const shape = narrow ? 'narrow' : 'wide';
  const lines: number[] = [];
  const gifts: number[] = [];
  let t = READING.first;
  for (let n = 1; n <= SKY[shape].at.length; n++) {
    lines.push(t);
    t += READING.every;
    if (!AFTER[shape].includes(n)) continue;
    gifts.push(t + PAUSE);
    t += PAUSE + GIFT;
  }
  return { lines, gifts, whole: t + READING.rest };
}
