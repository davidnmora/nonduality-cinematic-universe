/** The shape of a cinema screen, shared by the page's black bars and the world behind them. */

/** A window narrower than this is a phone's. */
export const NARROW = 720;
const WIDESCREEN = 2.39;

/** How much of the height each black bar takes: enough for the widest of cinema formats, or a sliver on a phone. Ritual.svelte has the same in CSS. */
export const bar = (width: number, height: number) => (width < NARROW ? 0.065 : Math.min(0.17, Math.max(0.065, (1 - width / WIDESCREEN / height) / 2)));

/** The lines that stay to be read: when the first rises, how long until the next, how long a rise takes, and how long all of them stay. */
export const READING = { first: 1, every: 3, rise: 2.6, rest: 3.9 };
/** Where they stay, across (-1 to 1) and down the picture (0 to 1), in the order they come. */
export const SKY = {
  wide: { size: 0.335, at: [[-0.65, 0.14], [0.65, 0.14], [0, 0.26], [-0.65, 0.4], [0.65, 0.4], [0, 0.52], [-0.65, 0.66], [0.65, 0.66], [0, 0.78]] },
  narrow: { size: 0.95, at: [[0, 0.13], [0, 0.245], [0, 0.36], [0, 0.475], [0, 0.59], [0, 0.705]] },
};
/** Seconds the offering takes. */
export const offeringOf = (narrow: boolean) => READING.first + (SKY[narrow ? 'narrow' : 'wide'].at.length - 1) * READING.every + READING.rise + READING.rest;
