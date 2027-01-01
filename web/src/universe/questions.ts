/** The three great questions, what the crowd offers up for each, and what comes of it. */
import type { Quote } from '../lib/data';

export type QuestionId = 'enlightenment' | 'self' | 'awake';

export interface Question {
  id: QuestionId;
  text: string;
  artefact: string;
  /** Real lines on these themes rise into the light. */
  themes: string[];
  clip: { video: string; title: string; from: number; to?: number; tall?: boolean };
  /** What the crowd murmurs at the answer. Ours, not theirs. */
  awe: string[];
}

export const QUESTIONS: Question[] = [
  {
    id: 'enlightenment',
    text: 'What is the secret to direct enlightenment?',
    artefact: 'The Final Scripture',
    themes: ['awakening', 'seeking', 'inquiry'],
    clip: { video: 'yPhLlniGGVs', title: 'A Man Who Enjoys a Continental Breakfast, by Key & Peele', from: 166, to: 185 },
    awe: [
      'It was never about the breakfast.', 'It was always about the breakfast.', 'And it is included. It was always included.', 'Every morning. It was there every morning.',
      'I have been skipping it.', 'Who is it that has breakfast?', 'So simple. So buffet.', 'He asked for nothing. He took two muffins.',
    ],
  },
  {
    id: 'self',
    text: 'What is the nature of self and suffering?',
    artefact: 'The Unstruck Song',
    themes: ['no-self', 'suffering', 'thoughts'],
    clip: { video: 'eKBbUdfvwrU', title: 'I’m Mr. Meeseeks, a Rick and Morty remix', from: 0 },
    awe: [
      'To arise. To serve. To vanish.', 'I, too, am Mr. Meeseeks.', 'So there never was a Meeseeks.', 'It gets one task, and then it is free.',
      'I have been here for days.', 'He was never not blue.', 'Look at me. No. Look at who is looking at me.', 'One holy “yessiree!” liberates all beings.',
    ],
  },
  {
    id: 'awake',
    text: 'If awakening is so wonderful, why isn’t everyone awake?',
    artefact: 'The Borrowed Glasses',
    themes: ['seeing', 'awakening', 'fear-loss'],
    // Filmed upright. The rest of it is an announcement of a show.
    clip: { video: 'TDse7XKyFXY', title: 'Never try on your friend’s glasses, by $20 Sandwich Comedy', from: 0, to: 28, tall: true },
    awe: [
      'To see. And then to hand them back.', 'I was offered those glasses. I said I was fine.', 'My face has always had features?', 'Kitchen or living room. Nobody has ever known.',
      'The black hole. So familiar. So cosy.', 'I only wanted to look good in them.', 'Thirty years I squinted, and called it practice.', 'Put them back. Put them back.',
    ],
  },
];

/** What the crowd murmurs before it has seen anything. */
export const HUSHED = ['Lifetimes. Lifetimes I have waited.', 'Is it glowing, or am I?', 'Nobody touch it. Nobody can.', 'I am weeping. Someone is weeping.', 'I felt that in my third eye.', 'It is smaller than I had hoped.', 'It is larger than I had hoped.'];

/** One short line each, in an order that changes, from as many people as there are. */
export function offered(question: Question, quotes: Quote[], tags: { quote: string; themes: string[] }[]): Quote[] {
  const themes = new Map(tags.map((t) => [t.quote, t.themes]));
  const fit = quotes.filter((q) => q.text.length <= 112 && /^[A-Z]/.test(q.text) && themes.get(q.id)?.some((t) => question.themes.includes(t)));
  const mixed = fit.map((q) => ({ q, k: Math.random() })).sort((a, b) => a.k - b.k).map(({ q }) => q);
  // Those that stay to be read come first, and are not too long.
  return [...new Map(mixed.map((q) => [q.person, q])).values()].sort((a, b) => Number(a.text.length > 90) - Number(b.text.length > 90)).slice(0, 32);
}
